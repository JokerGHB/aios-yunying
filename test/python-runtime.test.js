import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, mkdir, readFile, writeFile, access, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { bundledBrowserPath, bundledPythonPath, createPythonRuntime, runtimeDirectory, runtimeError, runCommand, systemChromeAvailable } from '../services/shortvideo-engine/python-runtime.mjs'

// These legacy bootstrap tests exercise the explicit source-development mode.
const developmentRuntime = (options) => createPythonRuntime({ offline: false, ...options })

async function fixture(t) {
  const root = await mkdtemp(join(tmpdir(), 'sv-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  return root
}

test('Windows runtime uses a stable short user directory independent of package generations', () => {
  assert.equal(runtimeDirectory({ LOCALAPPDATA: 'C:\\Users\\test\\AppData\\Local' }, 'win32'), join('C:\\Users\\test\\AppData\\Local', 'Yunyi', 'sv', 'v1'))
  assert.equal(runtimeDirectory({ YUNYI_SHORTVIDEO_RUNTIME_DIR: 'C:\\sv' }, 'win32'), 'C:\\sv')
})

test('bundled Python is preferred over the host interpreter', async (t) => {
  const root = await fixture(t)
  const bundled = join(root, 'python-runtime', 'Scripts', 'python.exe')
  await mkdir(join(root, 'python-runtime', 'Scripts'), { recursive: true })
  await writeFile(bundled, '')
  assert.equal(bundledPythonPath(root, {}, 'win32'), bundled)
  const calls = []
  const runtime = developmentRuntime({ root, platform: 'win32', requirements: 'requirements-min.txt', run: async (command, args) => {
    calls.push({ command, args })
    if (args.includes('-c') && args.at(-1).includes('raise RuntimeError')) throw new Error('missing bundled deps')
    if (args.includes('venv')) return ''
    if (args.includes('pip')) return ''
    return ''
  }, checkDeps: 'import sys; raise RuntimeError("test")' })
  await assert.rejects(runtime.ensure(), /内置 Python 环境不完整/)
  assert.equal(calls.some((call) => call.args.includes('venv')), false)
  assert.ok(calls.every((call) => call.command === bundled))
})

test('bundled Chromium is preferred over the user cache', async (t) => {
  const root = await fixture(t)
  const browsers = join(root, 'browsers')
  await mkdir(browsers, { recursive: true })
  assert.equal(bundledBrowserPath(root), browsers)
  const runtime = developmentRuntime({ root: join(root, 'cache'), bundledRoot: root, env: {}, requirements: 'requirements-min.txt', run: async () => '' })
  assert.equal(runtime.env.PLAYWRIGHT_BROWSERS_PATH, browsers)
})

test('detects installed system Chrome without searching outside known locations', async (t) => {
  const root = await fixture(t)
  const chrome = join(root, 'Google', 'Chrome', 'Application', 'chrome.exe')
  await mkdir(join(root, 'Google', 'Chrome', 'Application'), { recursive: true })
  await writeFile(chrome, '')
  assert.equal(systemChromeAvailable({ PROGRAMFILES: root, PATH: '' }, 'win32'), true)
  assert.equal(systemChromeAvailable({ PROGRAMFILES: join(root, 'missing'), PATH: '' }, 'win32'), false)
})

function simulatedRuntime(root, options = {}) {
  let pythonOk = options.pythonOk ?? true
  let pipOk = options.pipOk ?? false
  let depsOk = options.depsOk ?? false
  let installs = 0
  const calls = []
  const runtime = developmentRuntime({ root, requirements: 'requirements-min.txt', requireBundledBrowser: options.requireBundledBrowser, run: async (command, args, execOptions) => {
    calls.push({ command, args, options: execOptions })
    await new Promise((done) => setTimeout(done, 2))
    const text = args.join(' ')
    if (text.includes('sys.base_prefix') && !pythonOk) throw new Error('broken interpreter')
    if (args.includes('venv')) pythonOk = true
    if (text.includes('pip --version') && !pipOk) throw new Error('No module named pip')
    if (args.includes('ensurepip')) pipOk = true
    if (text.includes('sync_playwright') && !depsOk) throw new Error('Chromium missing')
    if (args.includes('--force-reinstall')) {
      installs++
      if (options.failFirstInstall && installs === 1) throw new Error('download connection failed')
      depsOk = true
    }
    return ''
  } })
  return { runtime, calls }
}

test('repairs missing pip, installs dependencies and uses the same short path and browser cache', async (t) => {
  const root = await fixture(t)
  const { runtime, calls } = simulatedRuntime(root)
  await Promise.all([runtime.ensure(), runtime.ensure()])
  assert.equal(calls.filter(c => c.args.includes('ensurepip')).length, 1)
  assert.equal(calls.filter(c => c.args.includes('--force-reinstall')).length, 1)
  assert.ok(calls.every(c => c.command === runtime.python))
  assert.ok(calls.every(c => c.options.cwd === root && c.options.env.PLAYWRIGHT_BROWSERS_PATH === join(root, 'browsers')))
  await assert.rejects(access(join(root, 'bootstrap.lock')), { code: 'ENOENT' })
  const count = calls.length
  await runtime.ensure()
  assert.ok(calls.length > count, 'must recheck usable modules even after initialization')
  assert.equal(calls.filter(c => c.args.includes('--force-reinstall')).length, 1)
})

test('quarantines a broken interpreter without touching account data', async (t) => {
  const root = await fixture(t)
  await mkdir(join(root, 'venv'))
  await writeFile(join(root, 'venv', 'diagnostic.txt'), 'old environment')
  await writeFile(join(root, 'accounts.json'), '["account"]')
  const { runtime, calls } = simulatedRuntime(root, { pythonOk: false })
  await runtime.ensure()
  assert.ok(calls.some(c => c.args.includes('venv') && c.args.at(-1) === join(root, 'venv')))
  assert.equal(await readFile(join(root, 'accounts.json'), 'utf8'), '["account"]')
})

test('failed downloads release the lock and allow retry', async (t) => {
  const root = await fixture(t)
  const { runtime } = simulatedRuntime(root, { failFirstInstall: true })
  await assert.rejects(runtime.ensure(), /网络/)
  await assert.rejects(access(join(root, 'bootstrap.lock')), { code: 'ENOENT' })
  await runtime.ensure()
})

test('system Chrome runtime skips the bundled Chromium download', async (t) => {
  const root = await fixture(t)
  const { runtime, calls } = simulatedRuntime(root, { requireBundledBrowser: false })
  await runtime.ensure()
  assert.equal(calls.some(call => call.args.includes('chromium')), false)
})

test('independent runtime instances serialize shared environment initialization', async (t) => {
  const root = await fixture(t)
  let active = 0
  let maximum = 0
  const run = async () => {
    active++
    maximum = Math.max(maximum, active)
    await new Promise(done => setTimeout(done, 5))
    active--
  }
  const a = developmentRuntime({ root, run })
  const b = developmentRuntime({ root, run })
  await Promise.all([a.ensure(), b.ensure()])
  assert.equal(maximum, 1)
})

test('path length, permission and missing Python errors have distinct guidance', () => {
  assert.match(runtimeError('安装失败', 'OSError: [WinError 206]').message, /路径过长/)
  assert.doesNotMatch(runtimeError('安装失败', 'OSError: [WinError 206]').message, /安装.*Python/)
  assert.match(runtimeError('失败', 'EACCES').message, /权限/)
  assert.match(runtimeError('失败', 'spawn python ENOENT').message, /Python.*venv/)
})

test('real Python venv created without pip is repaired successfully', async (t) => {
  const root = await fixture(t)
  const hostPython = process.platform === 'win32' ? 'python' : 'python3'
  await runCommand(hostPython, ['-m', 'venv', '--without-pip', join(root, 'venv')], { cwd: root })
  let repaired = false
  const runtime = developmentRuntime({ root, requireBundledBrowser: false, checkDeps: 'import sys', run: async (command, args, options) => {
    // Package downloads are covered separately; this regression exercises real ensurepip.
    if (args.includes('--force-reinstall')) return ''
    const output = await runCommand(command, args, options)
    if (args.includes('ensurepip')) repaired = true
    return output
  } })
  await runtime.ensure()
  assert.equal(repaired, true)
  assert.match(await runCommand(runtime.python, ['-m', 'pip', '--version'], { cwd: root }), /pip /)
})
