import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rm } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { ROOT, command } from './runtime-common.mjs'

const archive = process.argv[2]
if (!archive) throw new Error('用法：node scripts/test-release.mjs <安装包.tgz>')
const parent = join(ROOT, 'build', 'smoke')
await mkdir(parent, { recursive: true })
const temp = await mkdtemp(join(parent, 'relocated space-'))
try {
  await command('tar', ['-xzf', resolve(archive), '-C', temp])
  const service = join(temp, 'package', 'services', 'shortvideo-engine')
  const { validateRuntimeManifest } = await import(pathToFileURL(join(service, 'runtime-manifest.mjs')))
  const { createPythonRuntime, CREATORHUB_CHECK_DEPS } = await import(pathToFileURL(join(service, 'python-runtime.mjs')))
  await validateRuntimeManifest(service, { verifyHashes: true })
  const env = {
    ...process.env,
    PATH: process.platform === 'win32' ? join(process.env.SystemRoot || 'C:\\Windows', 'System32') : '/usr/bin:/bin',
    PYTHONHOME: join(temp, 'nonexistent-python'), PYTHONPATH: join(temp, 'nonexistent-modules'),
    YUNYI_SHORTVIDEO_PYTHON: join(temp, 'nonexistent-interpreter'),
    PLAYWRIGHT_NODEJS_PATH: join(temp, 'nonexistent-node'),
    YUNYI_ALLOW_SYSTEM_PYTHON: '0',
  }
  // Remove Windows' case-insensitive duplicate Path before spawning subprocesses.
  for (const key of Object.keys(env)) if (key !== 'PATH' && key.toUpperCase() === 'PATH') delete env[key]
  const runtime = createPythonRuntime({ root: join(temp, 'cache'), bundledRoot: service,
    requirements: join(service, 'upstream', 'requirements.txt'), env, offline: true,
    checkDeps: CREATORHUB_CHECK_DEPS })
  await runtime.ensure()
  const probe = JSON.parse(await command(runtime.python, ['-I', join(service, 'check_runtime.py'), '--smoke'], {
    cwd: temp, env: runtime.env, capture: true,
  }))
  assert.match(probe.pythonVersion, /^3\.12\./)
  await command(runtime.python, ['-I', '-c', 'import execjs; assert execjs.eval("1 + 1") == 2'], { cwd: temp, env: runtime.env })
  await command(runtime.python, [join(temp, 'package', 'skills', 'create-wechat-article', 'scripts', 'build_article.py'), '--help'], {
    cwd: temp, env: runtime.env, capture: true,
  })
  console.log(`迁移安装包验证通过：${process.platform}/${process.arch}；未使用系统 Python、Node 或浏览器缓存`)
} finally {
  await rm(temp, { recursive: true, force: true })
}
