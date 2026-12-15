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
  await assert.rejects(runtime.proxy('shortvideo', 'POST', '/api/publish', {
    platform: 'douyin',
    title: '测试发布',
    desc: 'hello',
    topics: ['运营'],
  }), { code: 'NO_ACCOUNT' })
  await assert.rejects(runtime.proxy('shortvideo', 'POST', '/api/publish', {
    platform: 'douyin', account_id: accounts.id, title: '测试发布',
  }), { code: 'NO_CREATOR_LOGIN' })
  const gzh = await runtime.proxy('gzh', 'GET', '/api/status')
  assert.ok(gzh)

  const listed = await runtime.proxy('shortvideo', 'GET', '/api/accounts')
  assert.ok(listed.some((item) => item.id === accounts.id))

  const dashboard = await runtime.proxy('shortvideo', 'GET', '/api/dashboard/data', undefined, '?platform=all&days=7')
  assert.equal(dashboard.mode, 'real')
  assert.equal(dashboard.accounts.length, 1)
  assert.equal(dashboard.accounts[0].id, accounts.id)
  assert.equal(dashboard.summary.fans, null)
  assert.deepEqual(dashboard.works, [])

})
