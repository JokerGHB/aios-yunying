import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRuntimeManager } from '../dsh/runtime-manager.js'

const root = fileURLToPath(new URL('..', import.meta.url))

test('package isolation keeps teacher out of files and ships services', async () => {
  const manifest = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'))
  assert.ok(manifest.files.includes('services'))
  assert.ok(!manifest.files.includes('teacher'))
  const ignore = await readFile(join(root, '.npmignore'), 'utf8')
  assert.match(ignore, /^teacher\/$/m)
})

test('runtime manager can start both local engines and proxy health', async (t) => {
  const dataRoot = await mkdtemp(join(tmpdir(), 'yunying-runtime-'))
  t.after(async () => {
    runtime.stopAll()
    await rm(dataRoot, { recursive: true, force: true })
  })
  const runtime = createRuntimeManager({ root: dataRoot })
  const ensured = await runtime.ensureAll()
  assert.equal(ensured.errors.length, 0, JSON.stringify(ensured.errors))
  const status = await runtime.status()
  assert.equal(status.engines.gzh.status, 'ready')
  assert.equal(status.engines.shortvideo.status, 'ready')
  assert.equal(status.isolation.teacherBundled, false)
  assert.equal(status.isolation.servicesPresent.gzh, true)
  assert.equal(status.isolation.servicesPresent.shortvideo, true)

  const accounts = await runtime.proxy('shortvideo', 'POST', '/api/accounts', {
    platform: 'douyin',
    name: '测试账号',
  })
  assert.ok(accounts.id)
  const tasks = await runtime.proxy('shortvideo', 'POST', '/api/publish', {
    platform: 'douyin',
    title: '测试发布',
    desc: 'hello',
    topics: ['运营'],
  })
  assert.equal(tasks.status, 'pending')
  const gzh = await runtime.proxy('gzh', 'GET', '/api/status')
  assert.ok(gzh)

  const login = await runtime.proxy('shortvideo', 'POST', '/api/login/start', {
    platform: 'xiaohongshu',
    mode: 'qr',
  })
  assert.ok(login.id)
  assert.match(login.loginUrl, /xiaohongshu/)
  const completed = await runtime.proxy('shortvideo', 'POST', `/api/login/${login.id}/complete`, {
    name: '小红书授权号',
  })
  assert.equal(completed.account.name, '小红书授权号')
  assert.equal(completed.account.platform, 'xiaohongshu')
  const listed = await runtime.proxy('shortvideo', 'GET', '/api/accounts')
  assert.ok(listed.some((item) => item.id === completed.account.id))
})
