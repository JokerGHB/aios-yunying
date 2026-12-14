import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { spawn } from 'node:child_process'
import { mkdtemp, writeFile, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { once } from 'node:events'

async function listen(server) {
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  return `http://127.0.0.1:${server.address().port}`
}

test('publish bridge preserves account IDs and fields through upload, create, edit, run, refresh and delete', async t => {
  const calls = []
  let rows = []
  const upstream = createServer(async (req, res) => {
    let raw = ''
    for await (const chunk of req) raw += chunk
    const body = raw ? JSON.parse(raw) : undefined
    calls.push({ method: req.method, path: req.url, body })
    let result = {}
    if (req.url === '/api/login/cookie') result = { account_id: 17 }
    else if (req.url === '/api/accounts?platform=douyin') result = [{ id: 17, platform: 'douyin', nickname: 'fixture', has_creator: true }]
    else if (req.url === '/api/publish' && req.method === 'POST') {
      rows = [{ ...body, id: 41, platform: 'douyin', status: 'pending', created_at: '2026-12-11T01:00:00Z' }]
      result = rows[0]
    } else if (req.url.startsWith('/api/publish') && req.method === 'GET') result = rows
    else if (req.url === '/api/publish/41' && req.method === 'PUT') result = Object.assign(rows[0], body)
    else if (req.url === '/api/publish/41/run-now') {
      rows[0].status = 'uncertain'
      rows[0].error = 'confirm_platform_result'
      result = { ok: false, error: 'confirm_platform_result' }
    } else if (req.url === '/api/publish/41/confirm' && req.method === 'POST') {
      rows[0].status = 'done'
      result = rows[0]
    } else if (req.url === '/api/publish/41/retry' && req.method === 'POST') {
      res.statusCode = rows[0].status === 'uncertain' ? 200 : 409
      if (res.statusCode === 200) { rows[0].status = 'pending'; result = rows[0] }
      else result = { detail: 'only uncertain tasks can be retried' }
    } else if (req.url === '/api/publish/41' && req.method === 'DELETE') { rows = []; result = { ok: true } }
    else { res.statusCode = 404; result = { error: 'unhandled fixture route' } }
    res.setHeader('content-type', 'application/json')
    res.end(JSON.stringify(result))
  })
  const remote = await listen(upstream)
  t.after(() => upstream.close())
  const dataDir = await mkdtemp(join(tmpdir(), 'publish-integration-'))
  await writeFile(join(dataDir, 'accounts.json'), JSON.stringify([{ id: 'uuid-account', platform: 'douyin', name: 'fixture', cookie: 'fixture-only' }]))
  await writeFile(join(dataDir, 'publish-tasks.json'), JSON.stringify([{ id: 'old-task', platform: 'douyin', status: 'pending' }]))
  const child = spawn(process.execPath, ['services/shortvideo-engine/server.mjs'], {
    env: { ...process.env, DATA_DIR: dataDir, PORT: '0', HOST: '127.0.0.1', YUNYI_CREATORHUB_URL: remote },
    stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true,
  })
  t.after(() => child.kill())
  // server reports the assigned port when PORT=0.
  const base = await new Promise((resolve, reject) => {
    let output = ''
    child.stdout.on('data', chunk => {
      output += chunk
      const hit = /http:\/\/127\.0\.0\.1:(\d+)/.exec(output)
      if (hit) resolve(`http://127.0.0.1:${hit[1]}`)
    })
    child.on('error', reject)
    child.on('exit', code => reject(new Error(`engine exit ${code}`)))
  })
  async function api(method, path, body) {
    const response = await fetch(base + path, { method, headers: { 'content-type': 'application/json' }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) })
    return { status: response.status, data: await response.json() }
  }
  const form = new FormData()
  form.append('file', new Blob(['fixture'], { type: 'video/mp4' }), 'fixture.mp4')
  const streamedResponse = await fetch(base + '/api/publish/upload', { method: 'POST', body: form })
  const streamedUpload = await streamedResponse.json()
  assert.equal(streamedResponse.status, 200)
  assert.equal(await readFile(streamedUpload.files[0].path, 'utf8'), 'fixture')
  const legacyUpload = await api('POST', '/api/publish/upload-base64', { fileName: 'legacy.mp4', fileBase64: 'Zml4dHVyZQ==' })
  assert.equal(legacyUpload.status, 200)
  assert.equal(await readFile(legacyUpload.data.files[0].path, 'utf8'), 'fixture')
  const upload = { data: streamedUpload }
  const created = await api('POST', '/api/publish', { platform: 'douyin', account_id: 'uuid-account', title: 'fixture', desc: 'caption', topics: 'one,two', media_type: 'video', media_paths: [upload.data.files[0].path], allow_save: false, visibility: 'private', scheduled_at: '2026-12-12T10:30:00+08:00' })
  assert.equal(created.status, 200)
  assert.equal(created.data.accountId, 'uuid-account')
  assert.equal(created.data.allowSave, false)
  const submitted = calls.find(call => call.method === 'POST' && call.path === '/api/publish').body
  assert.equal(submitted.account_id, 17)
  assert.equal(submitted.allow_save, false)
  assert.equal(submitted.scheduled_at, '2026-12-12T10:30:00+08:00')
  assert.deepEqual(submitted.media_paths, [upload.data.files[0].path])
  const edited = await api('PUT', '/api/publish/41', { account_id: 'uuid-account', title: 'updated', scheduled_at: null })
  assert.equal(edited.status, 200)
  assert.equal(edited.data.title, 'updated')
  const run = await api('POST', '/api/publish/41/run-now', {})
  assert.deepEqual(run.data, { ok: false, error: 'confirm_platform_result' })
  const refreshed = await api('GET', '/api/publish?platform=douyin')
  assert.equal(refreshed.data.find(task => task.id === 41).status, 'uncertain')
  const retried = await api('POST', '/api/publish/41/retry', {})
  assert.equal(retried.status, 200)
  assert.equal(retried.data.status, 'pending')
  const retryRun = await api('POST', '/api/publish/41/run-now', {})
  assert.deepEqual(retryRun.data, { ok: false, error: 'confirm_platform_result' })
  const confirmed = await api('POST', '/api/publish/41/confirm', {})
  assert.equal(confirmed.status, 200)
  assert.equal(confirmed.data.status, 'done')
  assert.equal((await api('GET', '/api/publish?platform=douyin')).data.find(task => task.id === 41).status, 'done')
  assert.equal((await api('POST', '/api/publish/41/retry', {})).status, 409)
  assert.equal(calls.filter(call => call.path === '/api/publish/41/run-now').length, 2)
  assert.equal((await api('POST', '/api/publish/old-task/run-now', {})).status, 409)
  assert.equal((await api('POST', '/api/publish/old-task/cancel', {})).status, 200)
  assert.equal((await api('POST', '/api/publish/41/cancel', {})).status, 200)
  assert.deepEqual((await api('GET', '/api/publish')).data, [])
  assert.deepEqual((await api('GET', '/api/publish')).data, [])
  assert.equal(calls.filter(call => call.path === '/api/login/cookie').length, 1)
})
