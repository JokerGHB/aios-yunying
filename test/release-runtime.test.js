import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { createPythonRuntime } from '../services/shortvideo-engine/python-runtime.mjs'
import { RUNTIME_ARTIFACTS, RUNTIME_REQUIREMENTS, RUNTIME_SCHEMA, sha256File, validateRuntimeManifest } from '../services/shortvideo-engine/runtime-manifest.mjs'

async function fixture(t) {
  const root = await mkdtemp(join(tmpdir(), 'easywork-release-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  return root
}

test('default runtime never borrows Python from the customer machine', async (t) => {
  const root = await fixture(t)
  const calls = []
  const runtime = createPythonRuntime({ root, env: {}, run: async (...args) => { calls.push(args) } })
  await assert.rejects(runtime.ensure(), /内置 Python|运行包/)
  assert.equal(calls.length, 0)
})

test('release ignores host Python overrides and rejects an incomplete package', async (t) => {
  const root = await fixture(t)
  const calls = []
  const runtime = createPythonRuntime({
    root, env: { YUNYI_SHORTVIDEO_PYTHON: '/host/python', PYTHONHOME: '/host' },
    offline: true, run: async (...args) => { calls.push(args) },
  })
  await assert.rejects(runtime.ensure(), /内置 Python|运行包/)
  assert.equal(calls.length, 0)
})

test('a bundled interpreter alone is insufficient to qualify as a release', async (t) => {
  const root = await fixture(t)
  const path = process.platform === 'win32' ? 'python.exe' : 'bin/python3'
  await mkdir(join(root, 'python-runtime', 'bin'), { recursive: true })
  await writeFile(join(root, 'python-runtime', path), '')
  const runtime = createPythonRuntime({ root, env: {}, offline: true, run: async () => '' })
  await assert.rejects(runtime.ensure(), /清单|运行包|Chromium/)
})

async function releaseFixture(t, platform = process.platform, arch = process.arch) {
  const root = await fixture(t)
  const manifest = { schema: RUNTIME_SCHEMA, platform, arch, pythonVersion: '3.12.16', offline: true, requirements: {}, artifacts: {} }
  for (const path of RUNTIME_REQUIREMENTS) {
    await mkdir(dirname(join(root, path)), { recursive: true })
    await writeFile(join(root, path), 'example==1\n')
    manifest.requirements[path] = await sha256File(join(root, path))
  }
  for (const key of RUNTIME_ARTIFACTS) {
    const path = key === 'python'
      ? `python-runtime/${platform === 'win32' ? 'python.exe' : 'bin/python3'}`
      : key === 'browser' ? 'browsers/chrome' : `python-runtime/${key}`
    await mkdir(dirname(join(root, path)), { recursive: true })
    await writeFile(join(root, path), key)
    manifest.artifacts[key] = { path, size: Buffer.byteLength(key), sha256: await sha256File(join(root, path)) }
  }
  const save = () => writeFile(join(root, 'runtime-manifest.json'), JSON.stringify(manifest))
  await save()
  return { root, manifest, save }
}

test('all supported platform manifests are portable and reject the wrong CPU', async (t) => {
  for (const [platform, arch] of [['win32', 'x64'], ['darwin', 'arm64'], ['darwin', 'x64']]) {
    const { root } = await releaseFixture(t, platform, arch)
    await validateRuntimeManifest(root, { platform, arch, verifyHashes: true })
    await assert.rejects(validateRuntimeManifest(root, { platform, arch: arch === 'x64' ? 'arm64' : 'x64' }), /不匹配/)
  }
})

test('release checks dependency changes, corrupted binaries and escaping paths', async (t) => {
  const { root, manifest, save } = await releaseFixture(t)
  await writeFile(join(root, 'requirements-min.txt'), 'example==2\n')
  await assert.rejects(validateRuntimeManifest(root), /依赖清单已变化/)
  await writeFile(join(root, 'requirements-min.txt'), 'example==1\n')
  await writeFile(join(root, manifest.artifacts.browser.path), 'truncated')
  await assert.rejects(validateRuntimeManifest(root), /不完整/)
  await writeFile(join(root, manifest.artifacts.browser.path), 'BROWSER')
  await assert.rejects(validateRuntimeManifest(root, { verifyHashes: true }), /校验失败/)
  manifest.artifacts.browser.path = '../outside'
  await save()
  await assert.rejects(validateRuntimeManifest(root), /超出安装目录/)
})

test('complete release uses only bundled tools and strips inherited Python overrides', async (t) => {
  const { root, manifest } = await releaseFixture(t)
  const calls = []
  const runtime = createPythonRuntime({ root: join(root, 'cache'), bundledRoot: root, env: {
    PATH: '/host/bin', PYTHONHOME: '/host/python', PYTHONPATH: '/host/modules',
    YUNYI_SHORTVIDEO_PYTHON: '/host/interpreter', PLAYWRIGHT_NODEJS_PATH: '/host/node',
  }, run: async (command, args) => { calls.push({ command, args }) } })
  await runtime.ensure()
  assert.ok(calls.every(call => call.command === join(root, manifest.artifacts.python.path)))
  assert.equal(calls.some(call => call.args.includes('pip') || call.args.includes('venv')), false)
  assert.equal(runtime.env.PYTHONHOME, undefined)
  assert.equal(runtime.env.PYTHONPATH, undefined)
  assert.equal(runtime.env.PLAYWRIGHT_NODEJS_PATH, join(root, manifest.artifacts.node.path))
  assert.equal(runtime.env.YUNYI_BUNDLED_BROWSER, join(root, manifest.artifacts.browser.path))
  const originalPath = runtime.env.PATH
  await runtime.ensure()
  assert.equal(runtime.env.PATH, originalPath, 'rechecking must not grow PATH')
})

test('missing bundled browser blocks startup even when Python imports succeed', async (t) => {
  const { root } = await releaseFixture(t)
  const runtime = createPythonRuntime({ root: join(root, 'cache'), bundledRoot: root, env: {},
    requireBundledBrowser: false, run: async (_, args) => {
      if (args.at(-1).includes('with sync_playwright()')) throw new Error('Chromium missing')
    } })
  await assert.rejects(runtime.ensure(), /Chromium/)
})
