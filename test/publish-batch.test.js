import assert from 'node:assert/strict'
import test from 'node:test'
import { createServer } from 'node:http'
import { spawn } from 'node:child_process'
import { mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { once } from 'node:events'

async function listen(server) {
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  return `http://127.0.0.1:${server.address().port}`
}

test('publish batches continue after a platform rejection and preserve a selected platform subset', async t => {
  const submitted = []
  let nextTaskId = 100
  const rows = []
  const accounts = {
    douyin: [{ id: 1, platform: 'douyin', nickname: '抖音账号', sec_uid: 'dy-uid' }],
    xhs: [{ id: 2, platform: 'xhs', nickname: '小红书账号', sec_uid: 'xhs-uid' }],
    kuaishou: [{ id: 3, platform: 'kuaishou', nickname: '快手账号', sec_uid: 'ks-uid' }],
    shipinhao: [{ id: 4, platform: 'shipinhao', nickname: '视频号账号', status: 'active', has_creator: true }],
  }
  const upstream = createServer(async (req, res) => {
    let raw = ''
    for await (const chunk of req) raw += chunk
    const body = raw ? JSON.parse(raw) : undefined
    const url = new URL(req.url, 'http://127.0.0.1')
    let result = {}
    if (req.method === 'GET' && url.pathname === '/api/accounts') {
      result = accounts[url.searchParams.get('platform')] || []
    } else if (req.method === 'GET' && url.pathname === '/api/publish') {
      result = rows
    } else if (req.method === 'POST' && url.pathname === '/api/publish') {
      submitted.push(body)
      if (body.account_id === 2 && body.title === 'subset fixture') {
        res.statusCode = 422
        result = { detail: '小红书拒绝发布：测试业务错误' }
      } else {
        result = {
          ...body, id: nextTaskId++, status: 'pending',
          created_at: new Date().toISOString(), error: '', blocked_reason: '',
        }
        rows.push(result)
      }
    } else {
      res.statusCode = 404
      result = { detail: `unhandled fixture route: ${req.method} ${req.url}` }
    }
    res.setHeader('content-type', 'application/json')
    res.end(JSON.stringify(result))
  })
  const remote = await listen(upstream)
  t.after(() => upstream.close())

  const dataDir = await mkdtemp(join(tmpdir(), 'publish-batch-'))
  const localAccounts = [
    { id: 'dy-local', platform: 'douyin', name: '抖音账号', cookie: 'cookie', ready: true, status: 'connected', engineAccountId: 1, engineUid: 'dy-uid' },
    { id: 'xhs-local', platform: 'xiaohongshu', name: '小红书账号', cookie: 'cookie', ready: true, status: 'connected', engineAccountId: 2, engineUid: 'xhs-uid' },
    { id: 'ks-local', platform: 'kuaishou', name: '快手账号', cookie: 'cookie', ready: true, status: 'connected', engineAccountId: 3, engineUid: 'ks-uid' },
    { id: 'shipinhao-4', platform: 'shipinhao', name: '视频号账号', ready: true, status: 'connected', engineAccountId: 4 },
  ]
  await writeFile(join(dataDir, 'accounts.json'), JSON.stringify(localAccounts))
  const childProcess = spawn(process.execPath, ['services/shortvideo-engine/server.mjs'], {
    env: { ...process.env, DATA_DIR: dataDir, PORT: '18991', HOST: '127.0.0.1', YUNYI_CREATORHUB_URL: remote },
    stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true,
  })
  t.after(() => childProcess.kill())
  const base = await new Promise((resolve, reject) => {
    let output = ''
    childProcess.stdout.on('data', chunk => {
      output += chunk
      const hit = /http:\/\/127\.0\.0\.1:(\d+)/.exec(output)
      if (hit) resolve(`http://127.0.0.1:${hit[1]}`)
    })
    childProcess.on('error', reject)
    childProcess.on('exit', code => reject(new Error(`engine exit ${code}`)))
  })
  async function api(method, path, body) {
    const response = await fetch(base + path, {
      method,
      headers: { 'content-type': 'application/json' },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    })
    return { status: response.status, data: await response.json() }
  }

  const created = await api('POST', '/api/publish/batches', {
    platforms: [
      { platform: 'douyin', accountId: 'dy-local' },
      { platform: 'xiaohongshu', accountId: 'xhs-local' },
      { platform: 'kuaishou', accountId: 'ks-local' },
    ],
    platformOrder: ['douyin', 'xiaohongshu', 'kuaishou'],
    title: 'subset fixture', desc: 'test body', mediaPaths: ['fixture.mp4'],
  })
  assert.equal(created.status, 200)
  assert.deepEqual(created.data.children.map(item => item.platform), ['douyin', 'xiaohongshu', 'kuaishou'])

  let batch = created.data
  for (let attempt = 0; attempt < 50 && batch.status !== 'partial_failed'; attempt += 1) {
    await new Promise(resolve => setTimeout(resolve, 50))
    batch = (await api('GET', `/api/publish/batches/${encodeURIComponent(created.data.id)}`)).data
  }
  assert.equal(batch.status, 'partial_failed')
  assert.deepEqual(batch.children.map(item => item.status), ['submitted', 'failed', 'submitted'])
  assert.match(batch.children[1].error, /小红书拒绝发布/)
  assert.deepEqual(submitted.map(item => item.account_id), [1, 2, 3])

  const multiVideo = await api('POST', '/api/publish/batches', {
    platforms: [{ platform: 'kuaishou', accountId: 'ks-local' }],
    platformOrder: ['kuaishou'], mode: 'serial', title: 'multi video',
    videos: [
      { title: 'clip one', mediaPaths: ['one.mp4'] },
      { title: 'clip two', mediaPaths: ['two.mp4'] },
    ],
  })
  assert.equal(multiVideo.status, 200)
  assert.deepEqual(multiVideo.data.children.map(item => item.title), ['clip one', 'clip two'])
  assert.deepEqual(multiVideo.data.children.map(item => item.payload.mediaPaths), [['one.mp4'], ['two.mp4']])
  batch = multiVideo.data
  for (let attempt = 0; attempt < 200 && batch.status !== 'submitted'; attempt += 1) {
    await new Promise(resolve => setTimeout(resolve, 25))
    batch = (await api('GET', `/api/publish/batches/${encodeURIComponent(multiVideo.data.id)}`)).data
  }
  assert.equal(batch.status, 'submitted', JSON.stringify(batch.children))
  assert.deepEqual(batch.children.map(item => item.status), ['submitted', 'submitted'])
  assert.deepEqual(submitted.slice(-2).map(item => item.title), ['clip one', 'clip two'])
  assert.deepEqual(submitted.slice(-2).map(item => item.media_paths), [['one.mp4'], ['two.mp4']])

  const crossPlatform = await api('POST', '/api/publish/batches', {
    platforms: [
      { platform: 'douyin', accountId: 'dy-local' },
      { platform: 'shipinhao', accountId: 'shipinhao-4' },
      { platform: 'xiaohongshu', accountId: 'xhs-local' },
      { platform: 'kuaishou', accountId: 'ks-local' },
    ],
    platformOrder: ['douyin', 'shipinhao', 'xiaohongshu', 'kuaishou'], mode: 'serial', title: 'cross platform',
    videos: [
      { title: 'platform clip one', mediaPaths: ['p1.mp4'] },
      { title: 'platform clip two', mediaPaths: ['p2.mp4'] },
    ],
  })
  assert.equal(crossPlatform.status, 200)
  assert.deepEqual(crossPlatform.data.children.map(item => [item.platform, item.title]), [
    ['douyin', 'platform clip one'], ['douyin', 'platform clip two'],
    ['shipinhao', 'platform clip one'], ['shipinhao', 'platform clip two'],
    ['xiaohongshu', 'platform clip one'], ['xiaohongshu', 'platform clip two'],
    ['kuaishou', 'platform clip one'], ['kuaishou', 'platform clip two'],
  ])
  batch = crossPlatform.data
  for (let attempt = 0; attempt < 50 && batch.status !== 'submitted'; attempt += 1) {
    await new Promise(resolve => setTimeout(resolve, 50))
    batch = (await api('GET', `/api/publish/batches/${encodeURIComponent(crossPlatform.data.id)}`)).data
  }
  assert.equal(batch.status, 'submitted', JSON.stringify(batch.children))
  assert.deepEqual(batch.children.map(item => item.status), Array(8).fill('submitted'))
  assert.deepEqual(submitted.slice(-8).map(item => [item.account_id, item.title, item.media_paths]), [
    [1, 'platform clip one', ['p1.mp4']], [1, 'platform clip two', ['p2.mp4']],
    [4, 'platform clip one', ['p1.mp4']], [4, 'platform clip two', ['p2.mp4']],
    [2, 'platform clip one', ['p1.mp4']], [2, 'platform clip two', ['p2.mp4']],
    [3, 'platform clip one', ['p1.mp4']], [3, 'platform clip two', ['p2.mp4']],
  ])
})
