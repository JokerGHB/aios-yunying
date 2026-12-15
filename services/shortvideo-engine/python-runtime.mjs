import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, open, readFile, rename, unlink, writeFile } from 'node:fs/promises'
import { delimiter, dirname, join, resolve } from 'node:path'
import { homedir } from 'node:os'
import { createHash } from 'node:crypto'
import { runtimePath, validateRuntimeManifest } from './runtime-manifest.mjs'

export function runtimeDirectory(env = process.env, platform = process.platform) {
  if (env.YUNYI_SHORTVIDEO_RUNTIME_DIR) return resolve(env.YUNYI_SHORTVIDEO_RUNTIME_DIR)
  const base = platform === 'win32'
    ? env.LOCALAPPDATA || join(homedir(), 'AppData', 'Local')
    : env.XDG_CACHE_HOME || join(homedir(), '.cache')
  return join(base, 'Yunyi', 'sv', 'v1')
}

export function bundledPythonPath(root, env = process.env, platform = process.platform) {
  const configured = env.YUNYI_SHORTVIDEO_PYTHON || env.YUNYI_BUNDLED_PYTHON
  if (configured) return resolve(configured)
  const executablePaths = platform === 'win32'
    ? [join('python.exe'), join('Scripts', 'python.exe')]
    : [join('bin', 'python3'), join('bin', 'python'), join('bin', 'python3.12')]
  const candidates = [
    ...executablePaths.map((path) => join(resolve(root), 'python-runtime', path)),
    ...executablePaths.map((path) => join(resolve(root), 'bundled-python', path)),
  ]
  return candidates.find((candidate) => existsSync(candidate)) || null
}

export function bundledBrowserPath(root) {
  const candidates = [
    join(resolve(root), 'browsers'),
    join(resolve(root), 'python-runtime', 'browsers'),
    join(resolve(root), 'bundled-python', 'browsers'),
  ]
  return candidates.find((candidate) => existsSync(candidate)) || null
}

export function systemChromeAvailable(env = process.env, platform = process.platform) {
  const candidates = platform === 'win32'
    ? [env['PROGRAMFILES(X86)'], env.PROGRAMFILES, env.LOCALAPPDATA].filter(Boolean)
        .map((base) => join(base, 'Google', 'Chrome', 'Application', 'chrome.exe'))
    : ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome']
  const pathCandidates = (env.PATH || '').split(delimiter).map((dir) => join(dir, platform === 'win32' ? 'chrome.exe' : 'google-chrome'))
  return [...candidates, ...pathCandidates].some((path) => existsSync(path))
}

export function runtimeError(label, detail) {
  let hint = ''
  if (/WinError 206|ENAMETOOLONG|filename.*too long/i.test(detail)) {
    hint = '路径过长，请通过 YUNYI_SHORTVIDEO_RUNTIME_DIR 设置更短的环境目录。'
  } else if (/ENOENT|No module named venv|No module named ensurepip/i.test(detail)) {
    hint = '请检查 Python 是否已安装且包含 venv 和 ensurepip。'
  } else if (/EACCES|EPERM|PermissionError|Access is denied/i.test(detail)) {
    hint = '环境目录不可写，请检查目录权限。'
  } else if (/ENOTFOUND|ETIMEDOUT|CERTIFICATE_VERIFY_FAILED|connection|network|proxy|download/i.test(detail)) {
    hint = '请检查网络、代理或证书配置后重试。'
  }
  return new Error(`${label}：${hint}${detail}`)
}

export function runCommand(command, args, options) {
  return new Promise((resolveResult, reject) => {
    const child = spawn(command, args, {
      ...options, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'],
    })
    let output = ''
    const capture = (chunk) => { output = (output + String(chunk)).slice(-12000) }
    child.stdout?.on('data', capture)
    child.stderr?.on('data', capture)
    child.on('error', reject)
    child.on('close', (code, signal) => code === 0
      ? resolveResult(output)
      : reject(new Error(output.trim() || `退出码 ${code}，信号 ${signal || '无'}`)))
  })
}

// The lock is outside venv so rebuilding an incomplete environment never removes it.
// A live owner is never evicted just because a browser download takes a long time.
async function acquireLock(root) {
  const path = join(root, 'bootstrap.lock')
  const started = Date.now()
  while (true) {
    let handle
    try {
      handle = await open(path, 'wx')
    } catch (error) {
      if (error.code !== 'EEXIST') throw error
      try {
        const { pid } = JSON.parse(await readFile(path, 'utf8'))
        if (Number.isInteger(pid) && pid > 0) {
          try { process.kill(pid, 0) } catch (error) {
            if (error.code === 'ESRCH') {
              // Recheck the owner before removing a lock left by a crashed process.
              const current = JSON.parse(await readFile(path, 'utf8'))
              if (current.pid === pid) await unlink(path)
            }
          }
        }
      } catch (error) { if (error.code !== 'ENOENT' && !(error instanceof SyntaxError)) throw error }
      if (Date.now() - started > 10 * 60 * 1000) throw new Error('另一个工作台正在初始化 Python 环境，请稍后重试')
      await new Promise((done) => setTimeout(done, 200))
      continue
    }
    try { await handle.writeFile(JSON.stringify({ pid: process.pid })) } catch (error) {
      await handle.close()
      await unlink(path)
      throw error
    }
    return async () => { await handle.close(); await unlink(path) }
  }
}

async function installFingerprint(requirements, platform, bundledPython) {
  const hash = createHash('sha256')
  hash.update(`platform=${platform};python=${bundledPython || 'system'};`)
  try { hash.update(await readFile(requirements)) } catch { hash.update(String(requirements || '')) }
  return hash.digest('hex')
}

const CHECK_PYTHON = 'import sys; assert sys.prefix != sys.base_prefix, "Python is not running in a virtual environment"'
export const CHECK_DEPS = `import os, subprocess, sys
assert sys.version_info[:2] == (3, 12), 'Python 3.12 required'
import curl_cffi
from importlib.metadata import version
from patchright.sync_api import sync_playwright
from patchright._impl._driver import compute_driver_executable
assert version('patchright') == '1.61.2', 'Patchright version mismatch'
assert tuple(map(int, version('curl_cffi').split('.')[:2])) >= (0, 15), 'curl_cffi version mismatch'
driver, cli = compute_driver_executable()
assert os.path.isfile(cli), 'Patchright CLI missing'
subprocess.run([str(driver), '--version'], check=True)
`
export const CHECK_BROWSER = `import os
from patchright.sync_api import sync_playwright
with sync_playwright() as p:
    assert os.path.isfile(p.chromium.executable_path), 'Chromium missing'
`
export const CREATORHUB_CHECK_DEPS = `${CHECK_DEPS.replace('from patchright.sync_api import sync_playwright', '')}\nimport fastapi, sqlmodel, yaml, multipart, PIL, cv2`

export function createPythonRuntime({
  root = runtimeDirectory(), platform = process.platform, arch = process.arch, env = process.env,
  requirements, run = runCommand, checkDeps = CHECK_DEPS,
  requireBundledBrowser = true,
  bundledRoot = root,
  offline = env.YUNYI_RELEASE_RUNTIME === '1' || env.YUNYI_ALLOW_SYSTEM_PYTHON !== '1',
} = {}) {
  root = resolve(root)
  bundledRoot = resolve(bundledRoot)
  const venv = join(root, 'venv')
  // A release must not inherit a developer's Python override or cached venv.
  const bundledPython = bundledPythonPath(bundledRoot, offline ? {} : env, platform)
  const usingBundledPython = Boolean(bundledPython)
  const python = bundledPython || (platform === 'win32' ? join(venv, 'Scripts', 'python.exe') : join(venv, 'bin', 'python'))
  const bootstrapPython = bundledPython || (platform === 'win32' ? 'python' : 'python3')
  const marker = join(root, '.runtime-install.json')
  const browserRoot = bundledBrowserPath(bundledRoot) || join(root, 'browsers')
  const environment = {
    ...env, PYTHONUTF8: '1', PYTHONIOENCODING: 'utf-8',
    PYTHONNOUSERSITE: '1', PYTHONDONTWRITEBYTECODE: '1',
    PLAYWRIGHT_BROWSERS_PATH: browserRoot,
  }
  // Do not inherit a host application's Python installation or virtualenv overrides.
  for (const key of Object.keys(environment)) {
    if (/^(PYTHONHOME|PYTHONPATH|PYTHONUSERBASE|VIRTUAL_ENV|__PYVENV_LAUNCHER__|PLAYWRIGHT_NODEJS_PATH|NODE_OPTIONS|NODE_PATH)$/i.test(key)) delete environment[key]
  }
  let pending
  const execute = async (command, args, label) => {
    // CreatorHub can use an installed system Chrome; only the Douyin bridge needs bundled Chromium.
    if (requireBundledBrowser === false && args.includes('install') && args.includes('chromium')) return ''
    try { return await run(command, args, { cwd: root, env: environment }) } catch (error) {
      throw runtimeError(label, error.message)
    }
  }
  const check = async (args) => {
    try { await execute(python, ['-I', ...args], '检查 Python 环境失败'); return true } catch { return false }
  }
  async function bootstrap() {
    if (offline && !usingBundledPython) {
      throw new Error('发行版缺少内置 Python：请重新安装包含 python-runtime 的工作台安装包')
    }
    if (offline) {
      const manifest = await validateRuntimeManifest(bundledRoot, { platform, arch })
      if (resolve(python) !== runtimePath(bundledRoot, manifest.artifacts.python.path)) {
        throw new Error('运行包内置 Python 路径与清单不一致，请重新安装完整工作台运行包')
      }
      environment.PLAYWRIGHT_NODEJS_PATH = runtimePath(bundledRoot, manifest.artifacts.node.path)
      environment.YUNYI_BUNDLED_BROWSER = runtimePath(bundledRoot, manifest.artifacts.browser.path)
      environment.IMAGEIO_FFMPEG_EXE = runtimePath(bundledRoot, manifest.artifacts.ffmpeg.path)
      // PyExecJS also needs Node. Use Patchright's bundled Node, even on a clean machine.
      const pathKey = Object.keys(environment).find(key => key.toUpperCase() === 'PATH') || 'PATH'
      const nodeDir = dirname(environment.PLAYWRIGHT_NODEJS_PATH)
      environment[pathKey] = [nodeDir, ...(environment[pathKey] || '').split(delimiter).filter(path => path !== nodeDir)].join(delimiter)
    }
    await mkdir(root, { recursive: true })
    const unlock = await acquireLock(root)
    try {
      if (!usingBundledPython && !await check(['-c', CHECK_PYTHON])) {
        // Preserve a broken environment for diagnosis; account data lives elsewhere.
        try { await rename(venv, join(root, `broken-${Date.now()}`)) } catch (error) {
          if (error.code !== 'ENOENT') throw error
        }
        await execute(bootstrapPython, ['-m', 'venv', venv], '创建 Python 虚拟环境失败')
        await execute(python, ['-I', '-c', CHECK_PYTHON], '验证 Python 虚拟环境失败')
      }
      if (!usingBundledPython && !await check(['-m', 'pip', '--version'])) {
        await execute(python, ['-I', '-m', 'ensurepip', '--upgrade'], '自动修复 pip 失败')
        await execute(python, ['-I', '-m', 'pip', '--version'], '验证 pip 失败')
      }
      const fingerprint = await installFingerprint(requirements, platform, bundledPython)
      let markerMatches = false
      try { markerMatches = JSON.parse(await readFile(marker, 'utf8')).fingerprint === fingerprint } catch {}
      const depsReady = await check(['-c', checkDeps])
      const browserReady = !(offline || requireBundledBrowser) || await check(['-c', CHECK_BROWSER])
      if (!depsReady || !browserReady) {
        if (usingBundledPython || offline) {
          throw new Error('发行包内置 Python 环境不完整：请重新安装完整工作台运行包（需包含依赖和 Chromium）')
        }
        await execute(python, ['-I', '-m', 'pip', 'install', '--force-reinstall', '-r', requirements], '安装 Python 依赖失败')
        await execute(python, ['-I', '-m', 'patchright', 'install', 'chromium'], '安装 Chromium 失败')
        await execute(python, ['-I', '-c', checkDeps], '验证 Python 依赖和浏览器失败')
        await writeFile(marker, JSON.stringify({ fingerprint, python: bundledPython || 'system' }))
      } else if (usingBundledPython && !markerMatches) {
        await writeFile(marker, JSON.stringify({ fingerprint, python: bundledPython }))
      }
    } finally { await unlock() }
  }
  return {
    root, python, env: environment,
    ensure() {
      if (!pending) pending = bootstrap().finally(() => { pending = null })
      return pending
    },
  }
}
