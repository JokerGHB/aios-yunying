import { copyFile, mkdir, stat, writeFile } from 'node:fs/promises'
import { dirname, isAbsolute, join, relative, sep } from 'node:path'
import { RUNTIME_SCHEMA, RUNTIME_REQUIREMENTS, sha256File, validateRuntimeManifest } from '../services/shortvideo-engine/runtime-manifest.mjs'
import { SERVICE, runtimeRoot, target, assertTarget, pythonPath, buildEnvironment, command } from './runtime-common.mjs'

assertTarget()
const probe = JSON.parse(await command(pythonPath(), ['-I', join(SERVICE, 'check_runtime.py'), '--smoke'], { env: buildEnvironment(), capture: true }))
const expectedMachine = process.arch === 'arm64' ? /^(arm64|aarch64)$/i : /^(amd64|x86_64)$/i
if (!expectedMachine.test(probe.machine)) throw new Error(`Python 处理器架构错误：${probe.machine}`)
const manifest = {
  schema: RUNTIME_SCHEMA, platform: process.platform, arch: process.arch,
  pythonVersion: probe.pythonVersion, offline: true, requirements: {}, artifacts: {},
  dependencies: probe.dependencies,
}
for (const path of RUNTIME_REQUIREMENTS) {
  const destination = join(runtimeRoot, path)
  await mkdir(dirname(destination), { recursive: true })
  await copyFile(join(SERVICE, path), destination)
  manifest.requirements[path] = await sha256File(destination)
}
for (const [name, path] of Object.entries(probe.artifacts)) {
  const rel = relative(runtimeRoot, path)
  if (!rel || isAbsolute(rel) || rel === '..' || rel.startsWith(`..${sep}`)) throw new Error(`发现运行包外部依赖：${name}`)
  manifest.artifacts[name] = { path: rel.split(sep).join('/'), size: (await stat(path)).size, sha256: await sha256File(path) }
}
await writeFile(join(runtimeRoot, 'runtime-manifest.json'), JSON.stringify(manifest, null, 2) + '\n')
await validateRuntimeManifest(runtimeRoot, { verifyHashes: true })
console.log(`运行时就绪：${target}，Python ${probe.pythonVersion}，${Object.keys(probe.dependencies).length} 个依赖；Chromium 启动通过`)
