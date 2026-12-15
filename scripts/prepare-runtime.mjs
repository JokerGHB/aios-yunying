import { access, mkdir, readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(fileURLToPath(new URL('..', import.meta.url)))
const service = join(root, 'services', 'shortvideo-engine')
const pythonRoot = join(service, 'python-runtime')
const requirements = join(service, 'upstream', 'requirements.txt')
const platform = process.env.RUNTIME_PLATFORM || process.platform
const arch = process.env.RUNTIME_ARCH || process.arch

if (platform !== process.platform) {
  throw new Error(`请在目标平台执行：当前 ${process.platform}/${process.arch}，目标 ${platform}/${arch}`)
}

const executable = platform === 'win32'
  ? (await firstExisting(join(pythonRoot, 'python.exe'), join(pythonRoot, 'Scripts', 'python.exe')))
  : (await firstExisting(join(pythonRoot, 'bin', 'python3'), join(pythonRoot, 'bin', 'python'), join(pythonRoot, 'bin', 'python3.12')))
try { await access(executable) } catch {
  throw new Error(`缺少内置 Python：${executable}\n请先准备 ${platform}/${arch} 的 Python 3.12 运行时`) 
}
const sitePackages = [
  join(pythonRoot, 'Lib', 'site-packages'),
  join(pythonRoot, 'lib', 'python3.12', 'site-packages'),
]
if (!(await anyExisting(sitePackages))) {
  throw new Error('内置 Python 缺少 Lib/site-packages，请先离线安装 requirements.txt')
}
try { await access(join(service, 'browsers')) } catch {
  throw new Error('缺少 services/shortvideo-engine/browsers，请先执行 patchright install chromium')
}
const hash = createHash('sha256').update(await readFile(requirements)).digest('hex')
await mkdir(service, { recursive: true })
await writeFile(join(service, 'runtime-manifest.json'), JSON.stringify({
  schema: 1, platform, arch, python: '3.12', requirementsSha256: hash,
  bundledPython: executable,
  offline: true,
}, null, 2) + '\n')
console.log(`Prepared runtime manifest for ${platform}/${arch}`)

async function firstExisting(...paths) {
  for (const path of paths) {
    try { await access(path); return path } catch {}
  }
  return paths[0]
}

async function anyExisting(paths) {
  for (const path of paths) {
    try { await access(path); return true } catch {}
  }
  return false
}
