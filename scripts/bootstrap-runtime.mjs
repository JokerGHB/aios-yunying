import { access, copyFile, mkdir, readFile, rename, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { sha256File } from '../services/shortvideo-engine/runtime-manifest.mjs'
import { ROOT, SERVICE, target, runtimeRoot, assertTarget, pythonPath, buildEnvironment, command } from './runtime-common.mjs'
import { downloadRuntime } from './download-runtime.mjs'

assertTarget()
const config = JSON.parse(await readFile(join(ROOT, 'scripts', 'python-standalone.json'), 'utf8'))
const source = config.targets[target]
const filename = `cpython-${config.version}+${config.release}-${source.triple}-install_only_stripped.tar.gz`
const downloads = join(ROOT, 'build', 'downloads')
const archive = join(downloads, filename)
await mkdir(downloads, { recursive: true })
let cached = false
try { cached = await sha256File(archive) === source.sha256 } catch {}
if (!cached) {
  const url = `https://github.com/astral-sh/python-build-standalone/releases/download/${config.release}/${encodeURIComponent(filename)}`
  console.log(`下载 ${target} Python ${config.version}`)
  const temp = `${archive}.partial`
  if (process.env.EASYWORK_PYTHON_ARCHIVE) {
    await copyFile(process.env.EASYWORK_PYTHON_ARCHIVE, temp)
  } else {
    try { await downloadRuntime(url, temp) } catch (error) {
      throw new Error(`官方 Python 运行时下载失败：${error.message}\n可预先下载 ${url}，通过 EASYWORK_PYTHON_ARCHIVE 指定本地文件后重试`)
    }
  }
  if (await sha256File(temp) !== source.sha256) throw new Error('Python 下载文件 SHA-256 不匹配')
  await rename(temp, archive)
}

await mkdir(runtimeRoot, { recursive: true })
const pythonRoot = join(runtimeRoot, 'python-runtime')
try { await access(pythonPath()) } catch {
  await mkdir(pythonRoot, { recursive: true })
  await command('tar', ['-xzf', archive, '--strip-components=1', '-C', pythonRoot])
}
const env = buildEnvironment()
const actual = await command(pythonPath(), ['-I', '-c', 'import platform; print(platform.python_version())'], { env, capture: true })
if (actual !== config.version) throw new Error(`运行时版本不匹配：${actual}，应为 ${config.version}。请使用新的 EASYWORK_RUNTIME_DIR`)
await rm(join(runtimeRoot, 'runtime-manifest.json'), { force: true })
await command(pythonPath(), ['-I', '-m', 'pip', 'install', '--disable-pip-version-check', '--upgrade', 'pip', 'setuptools', 'wheel'], { env })
await command(pythonPath(), ['-I', '-m', 'pip', 'install', '--disable-pip-version-check', '--only-binary=:all:', '--no-binary=PyExecJS', '-r', join(SERVICE, 'upstream', 'requirements.txt')], { env })
await command(pythonPath(), ['-I', '-m', 'pip', 'check'], { env })
await command(pythonPath(), ['-I', '-m', 'patchright', 'install', 'chromium'], { env })
await command(process.execPath, [join(ROOT, 'scripts', 'prepare-runtime.mjs')])
