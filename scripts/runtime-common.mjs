import { spawn } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)))
export const SERVICE = join(ROOT, 'services', 'shortvideo-engine')
export const TARGETS = ['win32-x64', 'darwin-arm64', 'darwin-x64']
export const target = `${process.platform}-${process.arch}`
export const runtimeRoot = resolve(process.env.EASYWORK_RUNTIME_DIR || join(ROOT, 'build', 'runtime', target))

export function assertTarget() {
  if (!TARGETS.includes(target)) throw new Error(`不支持的构建平台 ${target}，可用：${TARGETS.join(', ')}`)
  if ((process.env.RUNTIME_PLATFORM && process.env.RUNTIME_PLATFORM !== process.platform)
      || (process.env.RUNTIME_ARCH && process.env.RUNTIME_ARCH !== process.arch)) {
    throw new Error('必须在与安装包相同的系统和处理器架构上构建运行时')
  }
}

export function pythonPath(root = runtimeRoot) {
  return join(root, 'python-runtime', process.platform === 'win32' ? 'python.exe' : 'bin/python3')
}

export function buildEnvironment(root = runtimeRoot) {
  const env = { ...process.env }
  for (const key of Object.keys(env)) {
    if (/^(PYTHONHOME|PYTHONPATH|PYTHONUSERBASE|VIRTUAL_ENV|__PYVENV_LAUNCHER__|PLAYWRIGHT_NODEJS_PATH|IMAGEIO_FFMPEG_EXE|NODE_OPTIONS|NODE_PATH)$/i.test(key)) delete env[key]
  }
  return { ...env, PYTHONUTF8: '1', PYTHONIOENCODING: 'utf-8', PLAYWRIGHT_BROWSERS_PATH: join(root, 'browsers') }
}

export async function command(file, args, { cwd = ROOT, env = process.env, capture = false } = {}) {
  return new Promise((done, reject) => {
    const child = spawn(file, args, { cwd, env, windowsHide: true, stdio: ['ignore', capture ? 'pipe' : 'inherit', 'pipe'] })
    let output = '', errors = ''
    child.stdout?.on('data', chunk => { output += chunk })
    child.stderr.on('data', chunk => { errors = (errors + chunk).slice(-16000); if (!capture) process.stderr.write(chunk) })
    child.on('error', reject)
    child.on('close', code => code === 0 ? done(output.trim()) : reject(new Error(`${file} 执行失败 (${code})\n${errors}`)))
  })
}

export async function packageInfo() {
  return JSON.parse(await readFile(join(ROOT, 'package.json'), 'utf8'))
}
