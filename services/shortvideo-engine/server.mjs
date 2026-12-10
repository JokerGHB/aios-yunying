#!/usr/bin/env node
/**
 * 工作台内置短视频引擎（Node 本地桥）。
 * - 负责账号登记、发布队列、本账号作品/快照的本地持久化
 * - 浏览器自动化完整能力位于 ./upstream（CreatorHub 裁剪副本），由后续 bootstrap 接入
 * - 仅监听 127.0.0.1；DATA_DIR / PORT / HOST 由工作台 Runtime Manager 注入
 */
import { createServer } from 'node:http'
import { createServer as createNetServer } from 'node:net'
import { spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { mkdir, readFile, writeFile, rename } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { existsSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const HOST = process.env.HOST || '127.0.0.1'
const PORT = Number(process.env.PORT || 18901)
const DATA_DIR = process.env.DATA_DIR
  ? join(process.env.DATA_DIR)
  : join(HERE, 'data')

const FILES = {
  accounts: join(DATA_DIR, 'accounts.json'),
  tasks: join(DATA_DIR, 'publish-tasks.json'),
  works: join(DATA_DIR, 'account-works.json'),
  snapshots: join(DATA_DIR, 'account-snapshots.json'),
  health: join(DATA_DIR, 'work-health.json'),
  logins: join(DATA_DIR, 'login-sessions.json'),
  social: join(DATA_DIR, 'account-social.json'),
  monitors: join(DATA_DIR, 'monitor-targets.json'),
  monitorContents: join(DATA_DIR, 'monitor-contents.json'),
  monitorComments: join(DATA_DIR, 'monitor-comments.json'),
}

const MONITOR_INTERVAL_MS = {
  '每 10 分钟': 10 * 60 * 1000,
  '每小时': 60 * 60 * 1000,
  '每天': 24 * 60 * 60 * 1000,
}
const runningMonitorIds = new Set()

const LOGIN_URLS = {
  douyin: {
    qr: 'https://creator.douyin.com/',
    creator: 'https://creator.douyin.com/',
  },
  xiaohongshu: {
    qr: 'https://www.xiaohongshu.com/explore',
    creator: 'https://creator.xiaohongshu.com/login',
  },
  kuaishou: {
    qr: 'https://cp.kuaishou.com/',
    creator: 'https://cp.kuaishou.com/',
  },
  shipinhao: {
    qr: 'https://channels.weixin.qq.com/',
    creator: 'https://channels.weixin.qq.com/',
  },
}

function openExternal(url) {
  try {
    if (process.platform === 'darwin') spawn('open', [url], { detached: true, stdio: 'ignore' }).unref()
    else if (process.platform === 'win32') spawn('cmd', ['/c', 'start', '', url], { detached: true, stdio: 'ignore', windowsHide: true }).unref()
    else spawn('xdg-open', [url], { detached: true, stdio: 'ignore' }).unref()
    return true
  } catch {
    return false
  }
}

const PLATFORMS = new Set(['douyin', 'xiaohongshu', 'xhs', 'kuaishou', 'shipinhao'])
const DOUYIN_BRIDGE_HOST = process.env.DOUYIN_BRIDGE_HOST || '127.0.0.1'
let douyinBridge = null
let douyinBridgeBoot = null

function pythonBin() {
  const venvPy = process.platform === 'win32'
    ? join(HERE, '.venv', 'Scripts', 'python.exe')
    : join(HERE, '.venv', 'bin', 'python')
  if (existsSync(venvPy)) return venvPy
  return process.platform === 'win32' ? 'python' : 'python3'
}

function freePort() {
  return new Promise((resolve, reject) => {
    const server = createNetServer()
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address()
      server.close((error) => (error ? reject(error) : resolve(port)))
    })
    server.on('error', reject)
  })
}

function patchrightDriverOk() {
  if (process.platform === 'win32') {
    return existsSync(join(HERE, '.venv', 'Lib', 'site-packages', 'patchright', 'driver', 'node.exe'))
  }
  const libRoot = join(HERE, '.venv', 'lib')
  if (!existsSync(libRoot)) return false
  for (const name of readdirSync(libRoot)) {
    const candidate = join(libRoot, name, 'site-packages', 'patchright', 'driver', 'node')
    if (existsSync(candidate)) return true
  }
  return false
}

async function ensurePythonDeps() {
  const marker = join(HERE, '.venv', '.min-deps-ok')
  if (existsSync(marker) && patchrightDriverOk()) return
  const venvPy = process.platform === 'win32'
    ? join(HERE, '.venv', 'Scripts', 'python.exe')
    : join(HERE, '.venv', 'bin', 'python')
  if (!existsSync(venvPy)) {
    await new Promise((resolve, reject) => {
      const child = spawn(process.platform === 'win32' ? 'python' : 'python3', ['-m', 'venv', join(HERE, '.venv')], {
        cwd: HERE,
        stdio: ['ignore', 'pipe', 'pipe'],
        windowsHide: true,
      })
      child.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`创建 Python venv 失败 (${code})`))))
      child.on('error', reject)
    })
  }
  await new Promise((resolve, reject) => {
    const pip = process.platform === 'win32'
      ? join(HERE, '.venv', 'Scripts', 'pip.exe')
      : join(HERE, '.venv', 'bin', 'pip')
    const child = spawn(pip, ['install', '-q', '--force-reinstall', 'patchright', 'curl_cffi'], {
      cwd: HERE,
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
    })
    let err = ''
    child.stderr?.on('data', (chunk) => { err += String(chunk) })
    child.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`安装 Python 依赖失败: ${err || code}`))))
    child.on('error', reject)
  })
  await new Promise((resolve, reject) => {
    const child = spawn(pythonBin(), ['-m', 'patchright', 'install', 'chromium'], {
      cwd: HERE,
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
    })
    let err = ''
    child.stderr?.on('data', (chunk) => { err += String(chunk) })
    child.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`安装 Chromium 失败: ${err || code}`))))
    child.on('error', reject)
  })
  if (!patchrightDriverOk()) {
    throw new Error('Patchright 驱动未就绪（缺少 driver/node），请重装 shortvideo-engine 依赖')
  }
  await writeFile(marker, new Date().toISOString())
}

async function waitDouyinHealth(port, timeoutMs = 15000) {
  const started = Date.now()
  let last = null
  while (Date.now() - started < timeoutMs) {
    try {
      const response = await fetch(`http://${DOUYIN_BRIDGE_HOST}:${port}/health`, {
        signal: AbortSignal.timeout(1500),
      })
      if (response.ok) return await response.json()
      last = new Error(`HTTP ${response.status}`)
    } catch (error) {
      last = error
    }
    await new Promise((r) => setTimeout(r, 250))
  }
  throw new Error(last?.message || '抖音扫码服务启动超时')
}

async function ensureDouyinBridge() {
  if (douyinBridge?.child && !douyinBridge.child.killed && douyinBridge.port) {
    try {
      await waitDouyinHealth(douyinBridge.port, 2000)
      return douyinBridge
    } catch {
      try { douyinBridge.child.kill('SIGTERM') } catch { /* ignore */ }
      douyinBridge = null
    }
  }
  if (douyinBridgeBoot) return douyinBridgeBoot
  douyinBridgeBoot = (async () => {
    await ensurePythonDeps()
    const port = await freePort()
    let bootLog = ''
    const child = spawn(pythonBin(), [join(HERE, 'douyin_bridge.py'), '--host', DOUYIN_BRIDGE_HOST, '--port', String(port)], {
      cwd: HERE,
      env: { ...process.env },
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
    })
    child.stdout?.on('data', (chunk) => { bootLog += String(chunk).slice(0, 1000) })
    child.stderr?.on('data', (chunk) => { bootLog += String(chunk).slice(0, 1000) })
    douyinBridge = { child, port, startedAt: new Date().toISOString() }
    child.on('exit', (code, signal) => {
      if (douyinBridge?.child === child) douyinBridge = null
      if (code && code !== 0) bootLog += ` exit=${code} signal=${signal || ''}`
    })
    try {
      await waitDouyinHealth(port)
    } catch (error) {
      try { child.kill('SIGTERM') } catch { /* ignore */ }
      douyinBridge = null
      throw new Error(`抖音扫码服务启动失败：${error.message}${bootLog ? ` (${bootLog.trim()})` : ''}`)
    }
    return douyinBridge
  })()
  try {
    return await douyinBridgeBoot
  } finally {
    douyinBridgeBoot = null
  }
}

async function douyinBridgeFetch(method, path, body, timeoutMs = 60_000) {
  const bridge = await ensureDouyinBridge()
  const init = {
    method,
    headers: { accept: 'application/json' },
    signal: AbortSignal.timeout(timeoutMs),
  }
  if (body !== undefined) {
    init.headers['content-type'] = 'application/json; charset=utf-8'
    init.body = JSON.stringify(body)
  }
  let response
  try {
    response = await fetch(`http://${DOUYIN_BRIDGE_HOST}:${bridge.port}${path}`, init)
  } catch (error) {
    throw Object.assign(new Error(`抖音扫码服务连接失败：${error.message}`), {
      status: 503,
      code: 'DOUYIN_BRIDGE_FETCH',
    })
  }
  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw Object.assign(new Error(data.error || `抖音桥请求失败 (${response.status})`), {
      status: response.status,
      code: data.code || 'DOUYIN_BRIDGE',
      data,
    })
  }
  return data
}

async function persistDouyinSync(account, sync) {
  const worksAll = await load(FILES.works, [])
  const snapshots = await load(FILES.snapshots, [])
  const nextWorks = worksAll.filter((item) => item.accountId !== account.id)
  for (const work of sync.works || []) {
    nextWorks.push({ ...work, accountId: account.id, platform: 'douyin' })
  }
  snapshots.push({
    ...(sync.snapshot || {}),
    accountId: account.id,
    platform: 'douyin',
  })
  await save(FILES.works, nextWorks)
  await save(FILES.snapshots, snapshots.slice(-200))
  const accounts = await load(FILES.accounts, [])
  const target = accounts.find((item) => item.id === account.id)
  if (target) {
    target.name = sync.profile?.nickname || target.name
    target.secUid = sync.profile?.secUid || target.secUid
    target.uniqueId = sync.profile?.uniqueId || target.uniqueId
    target.avatar = sync.profile?.avatar || target.avatar
    target.followerCount = sync.profile?.followerCount ?? target.followerCount
    target.awemeCount = sync.profile?.awemeCount ?? target.awemeCount
    target.lastSyncedAt = new Date().toISOString()
    target.status = 'connected'
    await save(FILES.accounts, accounts)
  }
  return {
    ok: true,
    synced: sync.synced || 0,
    works: sync.works || [],
    snapshot: sync.snapshot,
    profile: sync.profile,
    message: sync.message,
  }
}

async function load(path, fallback) {
  try {
    return JSON.parse(await readFile(path, 'utf8'))
  } catch (error) {
    if (error.code === 'ENOENT') return fallback
    throw error
  }
}

async function save(path, value) {
  await mkdir(dirname(path), { recursive: true })
  const temp = `${path}.${randomUUID()}.tmp`
  await writeFile(temp, JSON.stringify(value, null, 2))
  await rename(temp, path)
}

function json(res, status, body) {
  const payload = JSON.stringify(body)
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'content-length': Buffer.byteLength(payload),
  })
  res.end(payload)
}

async function readBody(req) {
  const chunks = []
  for await (const chunk of req) chunks.push(chunk)
  if (!chunks.length) return {}
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    throw Object.assign(new Error('请求体不是合法 JSON'), { status: 400 })
  }
}

function normalizePlatform(value) {
  const raw = String(value || 'douyin').toLowerCase()
  if (raw === 'xhs') return 'xiaohongshu'
  return raw
}

function accountRecency(account) {
  // 优先按最近登录，避免「同步旧号」把看板切回去
  const stamp = account?.connectedAt || account?.lastSyncedAt || account?.updatedAt || ''
  const ts = Date.parse(stamp)
  return Number.isFinite(ts) ? ts : 0
}

function pickAccount(accounts, { accountId, accountName } = {}) {
  if (!accounts.length) return null
  if (accountId) {
    const byId = accounts.find((item) => item.id === accountId)
    if (byId) return byId
  }
  if (accountName) {
    const byName = accounts.find((item) => item.name === accountName)
    if (byName) return byName
  }
  return [...accounts].sort((a, b) => accountRecency(b) - accountRecency(a))[0]
}

function queueStats(tasks) {
  const counts = { pending: 0, publishing: 0, blocked: 0, failed: 0, done: 0, uncertain: 0, total: tasks.length }
  for (const task of tasks) {
    if (task.blockedReason && task.status === 'pending') counts.blocked += 1
    else if (counts[task.status] != null) counts[task.status] += 1
  }
  return counts
}

function parseRecentCount(value) {
  const raw = String(value || '')
  if (raw.includes('50')) return 50
  if (raw.includes('10')) return 10
  const n = Number(raw)
  return Number.isFinite(n) && n > 0 ? Math.min(50, Math.floor(n)) : 20
}

function csvEscape(value) {
  const text = String(value ?? '')
  if (/[",\n]/.test(text)) return `"${text.replace(/"/g, '""')}"`
  return text
}

function toCsv(rows) {
  return rows.map((row) => row.map(csvEscape).join(',')).join('\n')
}

function fanTrendFromSnapshots(snapshots, points = 15) {
  const sorted = [...snapshots]
    .filter((item) => item && (item.followerCount != null || item.follower_count != null))
    .sort((a, b) => Date.parse(a.capturedAt || 0) - Date.parse(b.capturedAt || 0))
  if (!sorted.length) return Array.from({ length: points }, () => 0)
  const values = sorted.map((item) => Number(item.followerCount ?? item.follower_count ?? 0))
  if (values.length >= points) return values.slice(-points)
  const first = values[0]
  const pad = Array.from({ length: points - values.length }, () => first)
  return pad.concat(values)
}

async function persistMonitorScan(monitor, remote) {
  const now = new Date().toISOString()
  const contents = await load(FILES.monitorContents, [])
  const comments = await load(FILES.monitorComments, [])
  let newWorks = 0
  let newComments = 0
  const seenWork = new Set(contents.filter((item) => item.monitorId === monitor.id).map((item) => item.id))
  for (const work of remote.works || []) {
    if (!work?.id) continue
    if (seenWork.has(work.id)) {
      const idx = contents.findIndex((item) => item.monitorId === monitor.id && item.id === work.id)
      if (idx >= 0) contents[idx] = { ...contents[idx], ...work, monitorId: monitor.id, scannedAt: now }
      continue
    }
    contents.unshift({
      ...work,
      monitorId: monitor.id,
      platform: monitor.platform || 'douyin',
      scannedAt: now,
      sourceTarget: monitor.target,
    })
    seenWork.add(work.id)
    newWorks += 1
  }
  const seenComment = new Set(comments.filter((item) => item.monitorId === monitor.id).map((item) => item.id))
  for (const comment of remote.comments || []) {
    if (!comment?.id || seenComment.has(comment.id)) continue
    comments.unshift({
      ...comment,
      monitorId: monitor.id,
      platform: monitor.platform || 'douyin',
      scannedAt: now,
      sourceTarget: monitor.target,
    })
    seenComment.add(comment.id)
    newComments += 1
  }
  await save(FILES.monitorContents, contents.slice(0, 2000))
  await save(FILES.monitorComments, comments.slice(0, 5000))

  const monitors = await load(FILES.monitors, [])
  const target = monitors.find((item) => item.id === monitor.id)
  if (target) {
    const display = remote.resolved?.display || remote.resolved?.nickname || target.displayName || ''
    target.displayName = display || target.displayName
    target.resolvedSecUid = remote.resolved?.secUid || target.resolvedSecUid || ''
    target.resolvedAwemeId = remote.resolved?.awemeId || target.resolvedAwemeId || ''
    target.lastScanAt = now
    target.lastError = ''
    if (target.type === 'comment') {
      target.workCount = comments.filter((item) => item.monitorId === target.id).length
    } else {
      target.workCount = contents.filter((item) => item.monitorId === target.id).length
    }
    target.status = target.status === '已暂停' ? '已暂停' : '监控中'
    await save(FILES.monitors, monitors)
  }
  return {
    ok: true,
    monitor: target || monitor,
    newWorks,
    newComments,
    totalWorks: (remote.works || []).length,
    totalComments: (remote.comments || []).length,
    message: remote.message || `抓取完成：作品 ${(remote.works || []).length} · 评论 ${(remote.comments || []).length}`,
    resolved: remote.resolved || null,
  }
}

async function runMonitorNow(monitorId, { force = true } = {}) {
  if (!monitorId) throw Object.assign(new Error('缺少监控 ID'), { status: 400, code: 'MONITOR_ID' })
  if (runningMonitorIds.has(monitorId)) {
    return { ok: false, code: 'BUSY', message: '该监控正在抓取中' }
  }
  const monitors = await load(FILES.monitors, [])
  const monitor = monitors.find((item) => item.id === monitorId)
  if (!monitor) throw Object.assign(new Error('监控不存在'), { status: 404, code: 'NOT_FOUND' })
  if (!force && monitor.status === '已暂停') {
    return { ok: false, code: 'PAUSED', message: '监控已暂停' }
  }
  if (normalizePlatform(monitor.platform) !== 'douyin') {
    throw Object.assign(new Error('目前仅抖音支持真实抓取'), { status: 400, code: 'PLATFORM' })
  }
  const accounts = await load(FILES.accounts, [])
  const account = pickAccount(
    accounts.filter((item) => normalizePlatform(item.platform) === 'douyin' && item.cookie),
    { accountName: monitor.accountName || '' },
  )
  if (!account?.cookie) {
    throw Object.assign(new Error('没有可用的已授权抖音账号，请先扫码登录'), { status: 400, code: 'NO_COOKIE' })
  }
  runningMonitorIds.add(monitorId)
  try {
    let target = monitor.target
    // 监控对象写的是本账号昵称时，直接用已同步的 secUid，避免搜索接口昵称匹配失败
    if (account.secUid && (
      target === account.name
      || target === account.uniqueId
      || target === `@${account.uniqueId || ''}`
    )) {
      target = account.secUid
    }
    let remote
    try {
      remote = await douyinBridgeFetch('POST', '/api/monitor/scan', {
        cookie: account.cookie,
        target,
        type: monitor.type || 'work',
        maxCount: parseRecentCount(monitor.recentCount),
        maxCommentPages: monitor.type === 'comment' ? 8 : 3,
      }, 120_000)
    } catch (error) {
      // 本账号作品监控：公开接口被拦时，回退到本机已同步作品
      if (monitor.type !== 'comment' && account.secUid && (target === account.secUid || target === account.name)) {
        const localWorks = (await load(FILES.works, []))
          .filter((item) => item.accountId === account.id)
          .slice(0, parseRecentCount(monitor.recentCount))
        if (localWorks.length) {
          remote = {
            ok: true,
            works: localWorks,
            comments: [],
            resolved: { secUid: account.secUid, nickname: account.name, uniqueId: account.uniqueId || '', display: account.name },
            message: `公开接口不可用，已用本机已同步作品 ${localWorks.length} 条`,
          }
        } else {
          throw error
        }
      } else {
        throw error
      }
    }
    return await persistMonitorScan(monitor, remote)
  } catch (error) {
    const list = await load(FILES.monitors, [])
    const target = list.find((item) => item.id === monitorId)
    if (target) {
      target.lastError = error.message || String(error)
      target.lastScanAt = new Date().toISOString()
      await save(FILES.monitors, list)
    }
    throw error
  } finally {
    runningMonitorIds.delete(monitorId)
  }
}

function intervalDue(monitor, now = Date.now()) {
  if (monitor.status === '已暂停') return false
  const span = MONITOR_INTERVAL_MS[monitor.interval] || MONITOR_INTERVAL_MS['每 10 分钟']
  const last = Date.parse(monitor.lastScanAt || 0)
  if (!Number.isFinite(last) || !last) return true
  return now - last >= span
}

async function tickMonitors() {
  try {
    const monitors = await load(FILES.monitors, [])
    const due = monitors.filter((item) => normalizePlatform(item.platform) === 'douyin' && intervalDue(item)).slice(0, 2)
    for (const item of due) {
      try {
        await runMonitorNow(item.id, { force: false })
      } catch (_) {
        // 后台轮询失败保留 lastError，不中断其他任务
      }
    }
  } catch (_) {}
}

async function handle(req, res, url) {
  const path = url.pathname
  if (req.method === 'GET' && (path === '/health' || path === '/api/health')) {
    return json(res, 200, {
      ok: true,
      engine: 'shortvideo-node-bridge',
      upstreamPresent: existsSync(join(HERE, 'upstream', 'app')),
      dataDir: DATA_DIR,
      platforms: ['douyin', 'xiaohongshu', 'kuaishou', 'shipinhao'],
    })
  }

  if (req.method === 'GET' && path === '/api/accounts') {
    const accounts = await load(FILES.accounts, [])
    const decorated = accounts.map((item) => ({
      ...item,
      ready: normalizePlatform(item.platform) === 'douyin' ? Boolean(item.cookie) : true,
      hasCookie: Boolean(item.cookie),
    }))
    const rawPlatform = url.searchParams.get('platform')
    const filtered = !rawPlatform
      ? decorated
      : (PLATFORMS.has(normalizePlatform(rawPlatform))
        ? decorated.filter((item) => normalizePlatform(item.platform) === normalizePlatform(rawPlatform))
        : decorated)
    filtered.sort((a, b) => accountRecency(b) - accountRecency(a))
    return json(res, 200, filtered)
  }

  if (req.method === 'POST' && path === '/api/accounts') {
    const body = await readBody(req)
    const platform = normalizePlatform(body.platform)
    if (!PLATFORMS.has(platform) && platform !== 'xiaohongshu') {
      return json(res, 400, { error: '不支持的平台', code: 'UNSUPPORTED_PLATFORM' })
    }
    const name = String(body.name || '').trim() || `${platform} 账号`
    const accounts = await load(FILES.accounts, [])
    const account = {
      id: randomUUID(),
      platform: platform === 'xhs' ? 'xiaohongshu' : platform,
      name,
      status: 'connected',
      loginMode: body.loginMode || 'manual',
      connectedAt: new Date().toISOString(),
      note: body.note || '本机授权账号',
    }
    accounts.push(account)
    await save(FILES.accounts, accounts)
    return json(res, 200, account)
  }

  if (req.method === 'POST' && path === '/api/login/start') {
    const body = await readBody(req)
    const platform = normalizePlatform(body.platform || 'douyin')
    const mode = body.mode === 'creator' ? 'creator' : 'qr'
    if (!LOGIN_URLS[platform]) {
      return json(res, 400, { error: '不支持的平台', code: 'UNSUPPORTED_PLATFORM' })
    }

    // 抖音扫码：走真二维码，拿到 Cookie 后才能同步作品/粉丝
    if (platform === 'douyin' && mode === 'qr') {
      const started = await douyinBridgeFetch('POST', '/api/qr/start', {})
      const session = {
        id: randomUUID(),
        platform,
        mode,
        status: 'waiting',
        loginStyle: started.loginStyle || 'browser-window',
        bridgeSessionId: started.id,
        qrcodeBase64: started.qrcodeBase64 || '',
        qrcodeUrl: started.qrcodeUrl || '',
        loginUrl: '',
        opened: true,
        startedAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
        message: started.message || '已打开抖音扫码窗口，请在弹出浏览器中完成登录',
      }
      const sessions = await load(FILES.logins, [])
      sessions.unshift(session)
      await save(FILES.logins, sessions.slice(0, 50))
      return json(res, 200, session)
    }

    const loginUrl = LOGIN_URLS[platform][mode]
    const session = {
      id: randomUUID(),
      platform,
      mode,
      status: 'waiting',
      loginStyle: 'browser',
      loginUrl,
      opened: openExternal(loginUrl),
      startedAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
      message: mode === 'creator'
        ? '已打开创作者平台，请在浏览器中登录后回到工作台确认。'
        : '已打开平台页面，请在浏览器中扫码登录后回到工作台确认。',
    }
    const sessions = await load(FILES.logins, [])
    sessions.unshift(session)
    await save(FILES.logins, sessions.slice(0, 50))
    return json(res, 200, session)
  }

  if (req.method === 'GET' && path.startsWith('/api/login/') && path.endsWith('/status')) {
    const id = path.slice('/api/login/'.length, -'/status'.length)
    const sessions = await load(FILES.logins, [])
    const session = sessions.find((item) => item.id === id)
    if (!session) return json(res, 404, { error: '登录会话不存在', code: 'LOGIN_NOT_FOUND' })
    if (session.status === 'waiting' && Date.parse(session.expiresAt) < Date.now()) {
      session.status = 'expired'
      await save(FILES.logins, sessions)
    }
    if (session.platform === 'douyin' && session.bridgeSessionId && session.status === 'waiting') {
      try {
        const polled = await douyinBridgeFetch('GET', `/api/qr/${encodeURIComponent(session.bridgeSessionId)}/poll`)
        session.bridgeStatus = polled.status
        session.message = polled.message || session.message
        if (polled.status === 'confirmed' && polled.cookie) {
          session.status = 'confirmed'
          session.cookie = polled.cookie
          session.nickname = polled.nickname || ''
          session.message = '扫码成功，正在接入账号并同步数据'
        } else if (polled.status === 'expired' || polled.status === 'error') {
          session.status = polled.status
        }
        await save(FILES.logins, sessions)
      } catch (error) {
        session.message = `扫码状态检查失败：${error.message}`
        await save(FILES.logins, sessions)
      }
    }
    return json(res, 200, session)
  }

  if (req.method === 'POST' && path.startsWith('/api/login/') && path.endsWith('/complete')) {
    const id = path.slice('/api/login/'.length, -'/complete'.length)
    const body = await readBody(req)
    const sessions = await load(FILES.logins, [])
    const session = sessions.find((item) => item.id === id)
    if (!session) return json(res, 404, { error: '登录会话不存在', code: 'LOGIN_NOT_FOUND' })
    if (session.status === 'expired') return json(res, 400, { error: '登录已过期，请重新发起', code: 'LOGIN_EXPIRED' })

    // 抖音真扫码：若还在 waiting，先再 poll 一次
    if (session.platform === 'douyin' && session.bridgeSessionId && !session.cookie) {
      const polled = await douyinBridgeFetch('GET', `/api/qr/${encodeURIComponent(session.bridgeSessionId)}/poll`)
      if (polled.status === 'confirmed' && polled.cookie) {
        session.status = 'confirmed'
        session.cookie = polled.cookie
        session.nickname = polled.nickname || session.nickname || ''
      } else {
        return json(res, 400, {
          error: polled.message || '请先用抖音 App 完成扫码确认',
          code: 'LOGIN_NOT_CONFIRMED',
          status: polled.status,
        })
      }
    }

    const name = String(body.name || session.nickname || '').trim() || `${session.platform} 已授权账号`
    const accounts = await load(FILES.accounts, [])
    // 同平台同名账号：覆盖登录态，避免看板仍停在旧号
    let account = accounts.find((item) => (
      normalizePlatform(item.platform) === normalizePlatform(session.platform)
      && item.name === name
    ))
    if (account) {
      account.status = 'connected'
      account.loginMode = session.mode
      account.loginStyle = session.loginStyle || 'browser'
      account.loginSessionId = session.id
      account.cookie = session.cookie || account.cookie || ''
      account.connectedAt = new Date().toISOString()
      account.note = session.cookie
        ? '抖音扫码登录成功，已更新本机登录态'
        : '用户在系统浏览器完成平台授权后确认接入'
    } else {
      account = {
        id: randomUUID(),
        platform: session.platform,
        name,
        status: 'connected',
        loginMode: session.mode,
        loginStyle: session.loginStyle || 'browser',
        loginSessionId: session.id,
        cookie: session.cookie || '',
        connectedAt: new Date().toISOString(),
        note: session.cookie
          ? '抖音扫码登录成功，已保存本机登录态用于数据同步'
          : '用户在系统浏览器完成平台授权后确认接入',
      }
      accounts.push(account)
    }
    session.status = 'completed'
    session.accountId = account.id
    session.completedAt = new Date().toISOString()
    await save(FILES.accounts, accounts)
    await save(FILES.logins, sessions)

    let sync = null
    if (account.platform === 'douyin' && account.cookie) {
      try {
        const remote = await douyinBridgeFetch('POST', '/api/sync', {
          cookie: account.cookie,
          accountId: account.id,
          name: account.name,
        })
        sync = await persistDouyinSync(account, remote)
        // 若同步后发现 secUid 与已有账号重复，合并到旧账号并去掉新副本
        const refreshed = await load(FILES.accounts, [])
        let latest = refreshed.find((item) => item.id === account.id)
        if (latest?.secUid) {
          const twin = refreshed.find((item) => (
            item.id !== latest.id
            && normalizePlatform(item.platform) === 'douyin'
            && item.secUid === latest.secUid
          ))
          if (twin) {
            twin.cookie = latest.cookie || twin.cookie
            twin.name = latest.name || twin.name
            twin.followerCount = latest.followerCount ?? twin.followerCount
            twin.awemeCount = latest.awemeCount ?? twin.awemeCount
            twin.avatar = latest.avatar || twin.avatar
            twin.uniqueId = latest.uniqueId || twin.uniqueId
            twin.lastSyncedAt = latest.lastSyncedAt || twin.lastSyncedAt
            twin.connectedAt = latest.connectedAt || twin.connectedAt
            twin.status = 'connected'
            const kept = refreshed.filter((item) => item.id !== latest.id)
            await save(FILES.accounts, kept)
            const worksAll = await load(FILES.works, [])
            await save(FILES.works, worksAll.map((item) => (
              item.accountId === latest.id ? { ...item, accountId: twin.id } : item
            )))
            const snaps = await load(FILES.snapshots, [])
            await save(FILES.snapshots, snaps.map((item) => (
              item.accountId === latest.id ? { ...item, accountId: twin.id } : item
            )))
            latest = twin
            account = twin
            session.accountId = twin.id
            await save(FILES.logins, sessions)
          }
        }
        if (latest) Object.assign(account, latest)
      } catch (error) {
        sync = { ok: false, synced: 0, error: error.message, code: error.code || 'SYNC_FAILED' }
      }
    }

    return json(res, 200, { session, account, sync })
  }

  if (req.method === 'DELETE' && path.startsWith('/api/accounts/')) {
    const id = path.slice('/api/accounts/'.length)
    const accounts = await load(FILES.accounts, [])
    const next = accounts.filter((item) => item.id !== id)
    await save(FILES.accounts, next)
    return json(res, 200, { ok: true })
  }

  if (path === '/api/publish') {
    const tasks = await load(FILES.tasks, [])
    if (req.method === 'GET') {
      const rawPlatform = url.searchParams.get('platform')
      if (!rawPlatform) return json(res, 200, tasks)
      const platform = normalizePlatform(rawPlatform)
      return json(res, 200, tasks.filter((item) => normalizePlatform(item.platform) === platform))
    }
    if (req.method === 'POST') {
      const body = await readBody(req)
      const platform = normalizePlatform(body.platform || 'douyin')
      const task = {
        id: randomUUID(),
        platform,
        accountId: body.accountId || null,
        mediaType: body.mediaType || 'video',
        title: String(body.title || '').slice(0, 80),
        desc: String(body.desc || body.body || '').slice(0, 5000),
        topics: Array.isArray(body.topics) ? body.topics : String(body.topics || '').split(/[,#\s]+/).filter(Boolean),
        mediaPaths: Array.isArray(body.mediaPaths) ? body.mediaPaths : [],
        visibility: body.visibility || 'public',
        allowSave: body.allowSave !== false,
        scheduledAt: body.scheduledAt || null,
        status: 'pending',
        blockedReason: '',
        resultUrl: '',
        error: '',
        sourceVideoTaskId: body.videoTaskId || null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }
      tasks.unshift(task)
      await save(FILES.tasks, tasks)
      return json(res, 200, task)
    }
  }

  if (req.method === 'POST' && /^\/api\/publish\/[^/]+\/run$/.test(path)) {
    const id = path.split('/')[3]
    const tasks = await load(FILES.tasks, [])
    const task = tasks.find((item) => item.id === id)
    if (!task) return json(res, 404, { error: '任务不存在', code: 'NOT_FOUND' })
    // 本地桥：无浏览器自动化时标记为 uncertain，避免假装已发成功
    task.status = 'uncertain'
    task.error = '短视频浏览器发布引擎尚未完成 bootstrap；任务已入队，请稍后在 upstream 就绪后重试或到平台核对。'
    task.updatedAt = new Date().toISOString()
    await save(FILES.tasks, tasks)
    return json(res, 200, task)
  }

  if (req.method === 'POST' && /^\/api\/publish\/[^/]+\/cancel$/.test(path)) {
    const id = path.split('/')[3]
    const tasks = await load(FILES.tasks, [])
    const task = tasks.find((item) => item.id === id)
    if (!task) return json(res, 404, { error: '任务不存在' })
    task.status = 'canceled'
    task.updatedAt = new Date().toISOString()
    await save(FILES.tasks, tasks)
    return json(res, 200, task)
  }

  if (req.method === 'GET' && path === '/api/task-queue') {
    const tasks = await load(FILES.tasks, [])
    return json(res, 200, {
      items: tasks.map((task) => ({
        queue: 'publishes',
        queue_label: '内容发布',
        id: task.id,
        platform: task.platform,
        status: task.status,
        title: task.title,
        blocked_reason: task.blockedReason || '',
        created_at: task.createdAt,
        scheduled_at: task.scheduledAt,
      })),
      stats: queueStats(tasks),
    })
  }

  if (req.method === 'GET' && path === '/api/overview/summary') {
    const platform = normalizePlatform(url.searchParams.get('platform') || 'douyin')
    const accountId = url.searchParams.get('accountId') || ''
    const accountName = url.searchParams.get('accountName') || ''
    const accounts = (await load(FILES.accounts, [])).filter((item) => normalizePlatform(item.platform) === platform)
    const account = pickAccount(accounts, { accountId, accountName })
    const tasks = (await load(FILES.tasks, [])).filter((item) => normalizePlatform(item.platform) === platform)
    const allWorks = await load(FILES.works, [])
    const allSnapshots = await load(FILES.snapshots, [])
    const works = allWorks.filter((item) => {
      if (normalizePlatform(item.platform) !== platform) return false
      if (!account) return true
      return item.accountId === account.id
    })
    const snapshots = allSnapshots.filter((item) => {
      if (normalizePlatform(item.platform) !== platform) return false
      if (!account) return true
      return item.accountId === account.id
    })
    const latest = snapshots.at(-1) || null
    const bars = Array.from({ length: 7 }, () => 0)
    const commentBars = Array.from({ length: 7 }, () => 0)
    const now = Date.now()
    const sortedWorks = [...works].sort((a, b) => Number(b.createTime || 0) - Number(a.createTime || 0))
    for (const work of works) {
      let ts = Number(work.createTime || 0)
      if (!ts) continue
      if (ts < 1e12) ts *= 1000
      const dayIndex = Math.floor((now - ts) / 86400000)
      if (dayIndex >= 0 && dayIndex < 7) {
        bars[6 - dayIndex] += 1
        commentBars[6 - dayIndex] += Number(work.commentCount || 0)
      }
    }
    return json(res, 200, {
      platform,
      accounts: accounts.length,
      accountId: account?.id || '',
      accountName: account?.name || '',
      works: latest?.awemeCount ?? account?.awemeCount ?? works.length ?? 0,
      fans: latest?.followerCount ?? account?.followerCount ?? 0,
      following: account?.followingCount ?? 0,
      messages: account?.messageCount ?? 0,
      snap: snapshots.length,
      pendingTasks: tasks.filter((item) => item.status === 'pending' || item.status === 'publishing').length,
      snapshots: snapshots.slice(-30),
      fanTrend: fanTrendFromSnapshots(snapshots, 15),
      bars,
      commentBars,
      rows: sortedWorks.slice(0, 20).map((work) => [
        work.title || '未命名作品',
        String(work.playCount ?? 0),
        String(work.diggCount ?? 0),
        String(work.commentCount ?? 0),
      ]),
    })
  }

  if (req.method === 'GET' && path === '/api/account-works') {
    const works = await load(FILES.works, [])
    const accountId = url.searchParams.get('accountId')
    return json(res, 200, accountId ? works.filter((item) => item.accountId === accountId) : works)
  }

  if (req.method === 'POST' && path === '/api/account-works/sync') {
    const body = await readBody(req)
    const accounts = await load(FILES.accounts, [])
    const platformAccounts = accounts.filter((item) => normalizePlatform(item.platform) === normalizePlatform(body.platform || 'douyin'))
    const account = body.accountId
      ? accounts.find((item) => item.id === body.accountId)
      : pickAccount(
        platformAccounts.filter((item) => normalizePlatform(item.platform) !== 'douyin' || item.cookie),
        { accountName: body.accountName || body.name || '' },
      )
    if (!account) {
      return json(res, 400, { error: '没有可同步的已授权账号', code: 'NO_ACCOUNT' })
    }
    if (normalizePlatform(account.platform) !== 'douyin') {
      return json(res, 200, {
        ok: true,
        synced: 0,
        code: 'SYNC_DEFERRED',
        message: `${account.platform} 真实同步尚未接入，当前仅抖音支持扫码后拉数。`,
      })
    }
    if (!account.cookie) {
      return json(res, 400, {
        error: '该抖音账号没有可用登录态，请重新扫码登录',
        code: 'NO_COOKIE',
      })
    }
    const remote = await douyinBridgeFetch('POST', '/api/sync', {
      cookie: account.cookie,
      accountId: account.id,
      name: account.name,
    })
    return json(res, 200, await persistDouyinSync(account, remote))
  }

  if (req.method === 'GET' && path === '/api/account-social') {
    const accountId = url.searchParams.get('accountId') || ''
    const kind = url.searchParams.get('kind') || ''
    const all = await load(FILES.social, {})
    const entry = accountId ? (all[accountId] || null) : null
    if (!entry) return json(res, 200, { accountId, fans: [], following: [], messages: [], syncedAt: '' })
    if (kind === 'fans') return json(res, 200, { accountId, items: entry.fans || [], syncedAt: entry.syncedAt || '' })
    if (kind === 'following') return json(res, 200, { accountId, items: entry.following || [], syncedAt: entry.syncedAt || '' })
    if (kind === 'messages') return json(res, 200, { accountId, items: entry.messages || [], syncedAt: entry.syncedAt || '' })
    return json(res, 200, { accountId, ...entry })
  }

  if (req.method === 'POST' && path === '/api/account-social/sync') {
    const body = await readBody(req)
    const accounts = await load(FILES.accounts, [])
    const account = body.accountId
      ? accounts.find((item) => item.id === body.accountId)
      : pickAccount(accounts.filter((item) => normalizePlatform(item.platform) === 'douyin' && item.cookie), {
        accountName: body.accountName || '',
      })
    if (!account) return json(res, 400, { error: '没有可同步的已授权账号', code: 'NO_ACCOUNT' })
    if (!account.cookie) return json(res, 400, { error: '该抖音账号没有可用登录态，请重新扫码登录', code: 'NO_COOKIE' })
    const kinds = Array.isArray(body.kinds) ? body.kinds : ['fans', 'following', 'messages']
    const remote = await douyinBridgeFetch('POST', '/api/social', {
      cookie: account.cookie,
      kinds,
    })
    const all = await load(FILES.social, {})
    const prev = all[account.id] || { fans: [], following: [], messages: [] }
    all[account.id] = {
      fans: kinds.includes('fans') ? (remote.fans || []) : (prev.fans || []),
      following: kinds.includes('following') ? (remote.following || []) : (prev.following || []),
      messages: kinds.includes('messages') ? (remote.messages || []) : (prev.messages || []),
      syncedAt: new Date().toISOString(),
      profile: remote.profile || prev.profile || {},
    }
    await save(FILES.social, all)
    const targetAccounts = await load(FILES.accounts, [])
    const target = targetAccounts.find((item) => item.id === account.id)
    if (target) {
      target.followerCount = remote.profile?.followerCount ?? target.followerCount
      target.followingCount = remote.profile?.followingCount ?? target.followingCount
      target.messageCount = (all[account.id].messages || []).length
      await save(FILES.accounts, targetAccounts)
    }
    return json(res, 200, {
      ok: true,
      accountId: account.id,
      ...all[account.id],
      counts: remote.counts || {
        fans: (all[account.id].fans || []).length,
        following: (all[account.id].following || []).length,
        messages: (all[account.id].messages || []).length,
      },
      message: remote.message || '关系数据已同步',
    })
  }

  if (req.method === 'GET' && path === '/api/monitors') {
    const platform = normalizePlatform(url.searchParams.get('platform') || '')
    const q = String(url.searchParams.get('q') || '').trim().toLowerCase()
    const status = String(url.searchParams.get('status') || '').trim()
    let items = await load(FILES.monitors, [])
    if (platform) items = items.filter((item) => normalizePlatform(item.platform) === platform)
    if (status && status !== '全部状态') items = items.filter((item) => item.status === status)
    if (q) {
      items = items.filter((item) => {
        const hay = `${item.target || ''} ${item.note || ''} ${item.displayName || ''} ${item.accountName || ''}`.toLowerCase()
        return hay.includes(q)
      })
    }
    return json(res, 200, items)
  }

  if (req.method === 'POST' && path === '/api/monitors') {
    const body = await readBody(req)
    const items = await load(FILES.monitors, [])
    const item = {
      id: randomUUID(),
      platform: normalizePlatform(body.platform || 'douyin'),
      type: body.type === 'comment' ? 'comment' : 'work',
      target: String(body.target || '').trim(),
      targetType: body.targetType || 'auto',
      accountName: body.accountName || '',
      interval: body.interval || '每 10 分钟',
      recentCount: body.recentCount || '最近 20 条',
      note: body.note || '',
      displayName: '',
      status: '监控中',
      createdAt: new Date().toISOString(),
      lastScanAt: '',
      lastError: '',
      workCount: 0,
    }
    if (!item.target) return json(res, 400, { error: '请填写监控目标链接或文案', code: 'TARGET_REQUIRED' })
    items.unshift(item)
    await save(FILES.monitors, items.slice(0, 200))
    let scan = null
    if (normalizePlatform(item.platform) === 'douyin' && body.runNow !== false) {
      try {
        scan = await runMonitorNow(item.id, { force: true })
      } catch (error) {
        scan = { ok: false, message: error.message || String(error) }
      }
    }
    const saved = (await load(FILES.monitors, [])).find((row) => row.id === item.id) || item
    return json(res, 200, { ...saved, scan })
  }

  if (req.method === 'PATCH' && path.startsWith('/api/monitors/')) {
    const id = path.slice('/api/monitors/'.length).split('/')[0]
    const body = await readBody(req)
    const items = await load(FILES.monitors, [])
    const item = items.find((row) => row.id === id)
    if (!item) return json(res, 404, { error: '监控不存在', code: 'NOT_FOUND' })
    for (const key of ['target', 'note', 'interval', 'accountName', 'recentCount', 'targetType', 'status', 'displayName']) {
      if (body[key] != null) item[key] = body[key]
    }
    if (body.type === 'comment' || body.type === 'work') item.type = body.type
    await save(FILES.monitors, items)
    return json(res, 200, item)
  }

  if (req.method === 'POST' && /^\/api\/monitors\/[^/]+\/toggle$/.test(path)) {
    const id = path.split('/')[3]
    const items = await load(FILES.monitors, [])
    const item = items.find((row) => row.id === id)
    if (!item) return json(res, 404, { error: '监控不存在', code: 'NOT_FOUND' })
    item.status = item.status === '已暂停' ? '监控中' : '已暂停'
    await save(FILES.monitors, items)
    return json(res, 200, item)
  }

  if (req.method === 'POST' && /^\/api\/monitors\/[^/]+\/run-now$/.test(path)) {
    const id = path.split('/')[3]
    const result = await runMonitorNow(id, { force: true })
    return json(res, 200, result)
  }

  if (req.method === 'DELETE' && path.startsWith('/api/monitors/')) {
    const id = path.slice('/api/monitors/'.length).split('/')[0]
    const withRecords = url.searchParams.get('with_records') === 'true'
    const items = await load(FILES.monitors, [])
    const next = items.filter((row) => row.id !== id)
    if (next.length === items.length) return json(res, 404, { error: '监控不存在', code: 'NOT_FOUND' })
    await save(FILES.monitors, next)
    if (withRecords) {
      const contents = await load(FILES.monitorContents, [])
      const comments = await load(FILES.monitorComments, [])
      await save(FILES.monitorContents, contents.filter((row) => row.monitorId !== id))
      await save(FILES.monitorComments, comments.filter((row) => row.monitorId !== id))
    }
    return json(res, 200, { ok: true, id })
  }

  if (req.method === 'GET' && path === '/api/monitor-contents') {
    const platform = normalizePlatform(url.searchParams.get('platform') || '')
    const monitorId = url.searchParams.get('monitorId') || ''
    const q = String(url.searchParams.get('q') || '').trim().toLowerCase()
    const from = Date.parse(url.searchParams.get('from') || '')
    const to = Date.parse(url.searchParams.get('to') || '')
    let rows = await load(FILES.monitorContents, [])
    if (platform) rows = rows.filter((item) => normalizePlatform(item.platform) === platform)
    if (monitorId) rows = rows.filter((item) => item.monitorId === monitorId)
    if (Number.isFinite(from) && from) rows = rows.filter((item) => Date.parse(item.scannedAt || 0) >= from)
    if (Number.isFinite(to) && to) rows = rows.filter((item) => Date.parse(item.scannedAt || 0) <= to + 86400000)
    if (q) rows = rows.filter((item) => `${item.title || ''} ${item.id || ''}`.toLowerCase().includes(q))
    return json(res, 200, rows.slice(0, 500))
  }

  if (req.method === 'GET' && path === '/api/monitor-comments') {
    const platform = normalizePlatform(url.searchParams.get('platform') || '')
    const monitorId = url.searchParams.get('monitorId') || ''
    const q = String(url.searchParams.get('q') || '').trim().toLowerCase()
    const from = Date.parse(url.searchParams.get('from') || '')
    const to = Date.parse(url.searchParams.get('to') || '')
    let rows = await load(FILES.monitorComments, [])
    if (platform) rows = rows.filter((item) => normalizePlatform(item.platform) === platform)
    if (monitorId) rows = rows.filter((item) => item.monitorId === monitorId)
    if (Number.isFinite(from) && from) rows = rows.filter((item) => Date.parse(item.scannedAt || 0) >= from)
    if (Number.isFinite(to) && to) rows = rows.filter((item) => Date.parse(item.scannedAt || 0) <= to + 86400000)
    if (q) rows = rows.filter((item) => `${item.text || ''} ${item.nickname || ''}`.toLowerCase().includes(q))
    return json(res, 200, rows.slice(0, 800))
  }

  if (req.method === 'GET' && path === '/api/export/report') {
    const platform = normalizePlatform(url.searchParams.get('platform') || 'douyin')
    const accountId = url.searchParams.get('accountId') || ''
    const kind = url.searchParams.get('kind') || 'works'
    if (kind === 'monitors') {
      const monitors = (await load(FILES.monitors, [])).filter((item) => normalizePlatform(item.platform) === platform)
      const csv = toCsv([
        ['id', 'type', 'target', 'displayName', 'status', 'interval', 'workCount', 'lastScanAt', 'note'],
        ...monitors.map((item) => [item.id, item.type, item.target, item.displayName || '', item.status, item.interval, item.workCount, item.lastScanAt || '', item.note || '']),
      ])
      return json(res, 200, { ok: true, filename: `monitors-${platform}.csv`, csv })
    }
    if (kind === 'monitor-contents') {
      const rows = (await load(FILES.monitorContents, [])).filter((item) => normalizePlatform(item.platform || 'douyin') === platform)
      const csv = toCsv([
        ['id', 'monitorId', 'title', 'playCount', 'diggCount', 'commentCount', 'scannedAt'],
        ...rows.map((item) => [item.id, item.monitorId, item.title, item.playCount, item.diggCount, item.commentCount, item.scannedAt || '']),
      ])
      return json(res, 200, { ok: true, filename: `monitor-contents-${platform}.csv`, csv })
    }
    if (kind === 'monitor-comments') {
      const rows = (await load(FILES.monitorComments, [])).filter((item) => normalizePlatform(item.platform || 'douyin') === platform)
      const csv = toCsv([
        ['id', 'monitorId', 'awemeId', 'nickname', 'text', 'diggCount', 'scannedAt'],
        ...rows.map((item) => [item.id, item.monitorId, item.awemeId, item.nickname, item.text, item.diggCount, item.scannedAt || '']),
      ])
      return json(res, 200, { ok: true, filename: `monitor-comments-${platform}.csv`, csv })
    }
    const works = (await load(FILES.works, [])).filter((item) => {
      if (normalizePlatform(item.platform) !== platform) return false
      if (!accountId) return true
      return item.accountId === accountId
    })
    const csv = toCsv([
      ['id', 'title', 'playCount', 'diggCount', 'commentCount', 'shareCount', 'createTime'],
      ...works.map((item) => [item.id, item.title, item.playCount, item.diggCount, item.commentCount, item.shareCount, item.createTime]),
    ])
    return json(res, 200, { ok: true, filename: `account-works-${platform}.csv`, csv, count: works.length })
  }

  if (req.method === 'GET' && path.startsWith('/api/account-stats/')) {
    const accountId = path.slice('/api/account-stats/'.length)
    const snapshots = (await load(FILES.snapshots, [])).filter((item) => item.accountId === accountId)
    return json(res, 200, { accountId, snapshots, fanTrend: fanTrendFromSnapshots(snapshots, 15) })
  }

  if (req.method === 'GET' && path === '/api/work-health') {
    return json(res, 200, await load(FILES.health, []))
  }

  return json(res, 404, { error: 'Not Found' })
}

await mkdir(DATA_DIR, { recursive: true })
const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url || '/', `http://${HOST}:${PORT}`)
    await handle(req, res, url)
  } catch (error) {
    json(res, error.status || 500, { error: error.message || String(error), code: error.code || 'INTERNAL' })
  }
})

server.listen(PORT, HOST, () => {
  console.log(`[shortvideo-engine] http://${HOST}:${PORT} data=${DATA_DIR}`)
  setInterval(() => { tickMonitors().catch(() => {}) }, 60_000)
})
