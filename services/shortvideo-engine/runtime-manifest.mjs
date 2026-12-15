import { createHash } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { readFile, stat } from 'node:fs/promises'
import { isAbsolute, join, relative, resolve, sep } from 'node:path'

export const RUNTIME_SCHEMA = 2
export const RUNTIME_REQUIREMENTS = ['requirements-min.txt', 'upstream/requirements.txt']
export const RUNTIME_ARTIFACTS = ['python', 'node', 'driverCli', 'browser', 'ffmpeg']

export async function sha256File(path) {
  const hash = createHash('sha256')
  for await (const chunk of createReadStream(path)) hash.update(chunk)
  return hash.digest('hex')
}

export function runtimePath(root, path) {
  if (typeof path !== 'string' || !path || isAbsolute(path) || path.includes('\\')) {
    throw new Error('运行包清单含无效路径')
  }
  const absolute = resolve(root, path)
  const rel = relative(resolve(root), absolute)
  if (!rel || rel === '..' || rel.startsWith(`..${sep}`) || isAbsolute(rel)) {
    throw new Error('运行包清单路径超出安装目录')
  }
  return absolute
}

export async function validateRuntimeManifest(root, {
  platform = process.platform, arch = process.arch, verifyHashes = false,
} = {}) {
  let manifest
  try { manifest = JSON.parse(await readFile(join(root, 'runtime-manifest.json'), 'utf8')) } catch {
    throw new Error('运行包缺少有效的内置 Python 清单，请重新安装对应系统的完整工作台运行包')
  }
  if (manifest.schema !== RUNTIME_SCHEMA || manifest.offline !== true || !/^3\.12\./.test(manifest.pythonVersion || '')) {
    throw new Error('运行包清单版本无效，请重新安装完整工作台运行包')
  }
  if (manifest.platform !== platform || manifest.arch !== arch) {
    throw new Error(`运行包不匹配：当前 Easywork 运行架构 ${platform}/${arch}，安装包 ${manifest.platform}/${manifest.arch}。请安装对应版本`)
  }
  for (const path of RUNTIME_REQUIREMENTS) {
    let hash
    try { hash = await sha256File(join(root, path)) } catch {
      throw new Error('运行包缺少依赖清单，请重新安装完整工作台运行包')
    }
    if (manifest.requirements?.[path] !== hash) {
      throw new Error('运行包依赖清单已变化，请重新构建完整工作台运行包')
    }
  }
  for (const key of RUNTIME_ARTIFACTS) {
    const entry = manifest.artifacts?.[key]
    const path = runtimePath(root, entry?.path)
    let info
    try { info = await stat(path) } catch {
      throw new Error(`运行包缺少 ${key}，请重新安装完整工作台运行包`)
    }
    if (!info.isFile() || info.size !== entry.size || !/^[a-f0-9]{64}$/.test(entry.sha256 || '')) {
      throw new Error(`运行包 ${key} 不完整，请重新安装完整工作台运行包`)
    }
    if (verifyHashes && entry.sha256 !== await sha256File(path)) {
      throw new Error(`运行包 ${key} 校验失败，请重新安装完整工作台运行包`)
    }
  }
  return manifest
}
