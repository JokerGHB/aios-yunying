import { spawn } from 'node:child_process'
import { mkdir, readFile, writeFile, rename, access } from 'node:fs/promises'
import { constants as fsConstants } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { randomUUID } from 'node:crypto'
import { createServer } from 'node:net'

const HERE = dirname(fileURLToPath(import.meta.url))
const SERVICES = resolve(HERE, '../services')
const GZH_SERVER = join(SERVICES, 'gzh-analytics', 'server.js')
const SHORTVIDEO_SERVER = join(SERVICES, 'shortvideo-engine', 'server.mjs')

async function pathExists(path) {
  try {
    await access(path, fsConstants.F_OK)
    return true
  } catch {
    return false
  }
}

async function loadJson(path, fallback) {
  try {
    return JSON.parse(await readFile(path, 'utf8'))
  } catch (error) {
    if (error.code === 'ENOENT') return fallback
    throw error
  }
}

async function saveJson(path, value) {
  await mkdir(dirname(path), { recursive: true })
  const temp = `${path}.${randomUUID()}.tmp`
  await writeFile(temp, JSON.stringify(value, null, 2))
  await rename(temp, path)
}

function freePort() {
  return new Promise((resolvePort, reject) => {
    const server = createServer()
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address()
      server.close((error) => (error ? reject(error) : resolvePort(port)))
    })
    server.on('error', reject)
  })
}

async function waitHealth(url, timeoutMs = 15_000) {
  const started = Date.now()
  let lastError = null
  while (Date.now() - started < timeoutMs) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(1500) })
      if (response.ok) return await response.json().catch(() => ({ ok: true }))
      lastError = new Error(`HTTP ${response.status}`)
    } catch (error) {
      lastError = error
    }
    await new Promise((resolveWait) => setTimeout(resolveWait, 250))
  }
  throw new Error(lastError?.message || '引擎健康检查超时')
}

function createManagedProcess({ name, command, args, cwd, env, port }) {
  const child = spawn(command, args, {
    cwd,
    env: { ...process.env, ...env },
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  })
  const logs = []
  const push = (chunk, stream) => {
    const text = String(chunk || '')
    if (!text) return
    logs.push({ at: new Date().toISOString(), stream, text: text.slice(0, 2000) })
    if (logs.length > 80) logs.shift()
  }
  child.stdout?.on('data', (chunk) => push(chunk, 'stdout'))
  child.stderr?.on('data', (chunk) => push(chunk, 'stderr'))
  const state = {
    name,
    port,
    pid: child.pid || null,
    status: 'starting',
    startedAt: new Date().toISOString(),
    lastError: '',
    logs,
    child,
  }
  child.on('exit', (code, signal) => {
    state.status = 'stopped'
    state.pid = null
    state.lastError = `进程退出 code=${code} signal=${signal || ''}`
  })
  child.on('error', (error) => {
    state.status = 'error'
    state.lastError = error.message
  })
  return state
}

export function createRuntimeManager({ root }) {
  const runtimeRoot = resolve(root, 'runtime')
  const portsFile = join(runtimeRoot, 'ports.json')
  const engines = {
    gzh: null,
    shortvideo: null,
  }
  let starting = null

  async function ensureDirs() {
    await mkdir(join(runtimeRoot, 'shortvideo'), { recursive: true })
    await mkdir(join(root, 'analytics', 'gzh'), { recursive: true })
    await mkdir(join(root, 'publish', 'uploads'), { recursive: true })
  }

  async function readPorts() {
    return loadJson(portsFile, { gzh: null, shortvideo: null })
  }

  async function writePorts(ports) {
    await saveJson(portsFile, ports)
  }

  async function startEngine(key) {
    await ensureDirs()
    const existing = engines[key]
    if (existing?.status === 'ready' && existing.child && !existing.child.killed) return existing
    if (existing?.child && !existing.child.killed) {
      try { existing.child.kill('SIGTERM') } catch { /* ignore */ }
    }

    const ports = await readPorts()
    const port = ports[key] || await freePort()
    ports[key] = port
    await writePorts(ports)

    if (key === 'gzh') {
      if (!(await pathExists(GZH_SERVER))) {
        throw Object.assign(new Error('未找到公众号分析服务'), { code: 'RUNTIME_MISSING', status: 500 })
      }
      const state = createManagedProcess({
        name: 'gzh',
        command: process.execPath,
        args: [GZH_SERVER],
        cwd: dirname(GZH_SERVER),
        port,
        env: {
          HOST: '127.0.0.1',
          PORT: String(port),
          DATA_DIR: join(root, 'analytics', 'gzh'),
        },
      })
      engines.gzh = state
      try {
        await waitHealth(`http://127.0.0.1:${port}/api/status`)
        state.status = 'ready'
        state.lastError = ''
      } catch (error) {
        state.status = 'error'
        state.lastError = error.message
        throw Object.assign(new Error(`公众号分析服务启动失败：${error.message}`), { code: 'RUNTIME_DOWN', status: 503 })
      }
      return state
    }

    if (key === 'shortvideo') {
      if (!(await pathExists(SHORTVIDEO_SERVER))) {
        throw Object.assign(new Error('未找到短视频引擎'), { code: 'RUNTIME_MISSING', status: 500 })
      }
      const state = createManagedProcess({
        name: 'shortvideo',
        command: process.execPath,
        args: [SHORTVIDEO_SERVER],
        cwd: dirname(SHORTVIDEO_SERVER),
        port,
        env: {
          HOST: '127.0.0.1',
          PORT: String(port),
          DATA_DIR: join(runtimeRoot, 'shortvideo'),
        },
      })
      engines.shortvideo = state
      try {
        await waitHealth(`http://127.0.0.1:${port}/health`)
        state.status = 'ready'
        state.lastError = ''
      } catch (error) {
        state.status = 'error'
        state.lastError = error.message
        throw Object.assign(new Error(`短视频引擎启动失败：${error.message}`), { code: 'RUNTIME_DOWN', status: 503 })
      }
      return state
    }

    throw new Error(`未知引擎: ${key}`)
  }

  async function ensureAll() {
    if (!starting) {
      starting = (async () => {
        const result = { gzh: null, shortvideo: null, errors: [] }
        for (const key of ['gzh', 'shortvideo']) {
          try {
            result[key] = await startEngine(key)
          } catch (error) {
            result.errors.push({ engine: key, code: error.code || 'RUNTIME_DOWN', message: error.message })
          }
        }
        return result
      })().finally(() => { starting = null })
    }
    return starting
  }

  async function status() {
    const ports = await readPorts()
    const summarize = (key) => {
      const engine = engines[key]
      return {
        name: key,
        status: engine?.status || (ports[key] ? 'unknown' : 'stopped'),
        port: engine?.port || ports[key] || null,
        pid: engine?.pid || null,
        lastError: engine?.lastError || '',
        startedAt: engine?.startedAt || null,
      }
    }
    return {
      ok: true,
      root,
      servicesDir: SERVICES,
      engines: {
        gzh: summarize('gzh'),
        shortvideo: summarize('shortvideo'),
      },
      isolation: {
        teacherBundled: false,
        servicesPresent: {
          gzh: await pathExists(GZH_SERVER),
          shortvideo: await pathExists(SHORTVIDEO_SERVER),
          upstream: await pathExists(join(SERVICES, 'shortvideo-engine', 'upstream', 'app')),
        },
      },
    }
  }

  async function proxy(key, method, path, body, search = '', opts = {}) {
    const engine = await startEngine(key)
    const url = `http://127.0.0.1:${engine.port}${path}${search || ''}`
    const timeoutMs = Number(opts.timeoutMs) > 0 ? Number(opts.timeoutMs) : (/account-works\/sync|account-social\/sync|\/login\/.*\/complete/.test(path) ? 240_000 : /run-now|monitor\/scan|account-social\/sync/.test(path) ? 120_000 : 30_000)
    const init = {
      method,
      headers: { accept: 'application/json' },
      signal: AbortSignal.timeout(timeoutMs),
    }
    if (opts.stream) {
      init.headers = { ...init.headers, ...(opts.headers || {}) }
      init.body = body
      // Node fetch requires half-duplex for a Web ReadableStream request body.
      // Keep Buffer/Uint8Array uploads compatible with older EasyWork runtimes.
      if (!Buffer.isBuffer(body) && !(body instanceof Uint8Array)) init.duplex = 'half'
    } else if (body !== undefined && method !== 'GET' && method !== 'HEAD') {
      init.headers['content-type'] = 'application/json; charset=utf-8'
      init.body = JSON.stringify(body ?? {})
    }
    const response = await fetch(url, init)
    const text = await response.text()
    let data = null
    try { data = text ? JSON.parse(text) : null } catch { data = { raw: text } }
    if (!response.ok) {
      const error = new Error(data?.error || `引擎请求失败 (${response.status})`)
      error.status = response.status
      error.code = data?.code || 'ENGINE_HTTP'
      error.data = data
      throw error
    }
    return data
  }

  function stopAll() {
    for (const key of Object.keys(engines)) {
      const engine = engines[key]
      if (!engine?.child || engine.child.killed) continue
      try { engine.child.kill('SIGTERM') } catch { /* ignore */ }
      engine.status = 'stopped'
      engine.pid = null
    }
  }

  return {
    ensureAll,
    ensure: startEngine,
    status,
    proxy,
    stopAll,
    paths: {
      services: SERVICES,
      gzhServer: GZH_SERVER,
      shortvideoServer: SHORTVIDEO_SERVER,
      runtimeRoot,
    },
  }
}
