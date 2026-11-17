import test from 'node:test'
import assert from 'node:assert/strict'
import { createHotTopics } from '../dsh/hot-topics.js'

test('fetches and caches normalized platform results without comparing heat across platforms', async () => {
  let calls = 0
  const get = createHotTopics({ fetch: async url => {
    calls++
    const source = url.split('/').pop()
    return { ok: true, json: async () => ({ code: 200, data: [{ title: `${source} 热点`, hot_value: 123, hot_value_desc: '热门', link: 'https://example.com/topic' }] }) }
  }, now: () => 100000 })
  const first = await get()
  assert.equal(calls, 3)
  assert.deepEqual(first.sources.map(s => s.name), ['微博', '抖音', '知乎'])
  assert.equal(first.sources[0].items[0].title, 'weibo 热点')
  assert.equal(first.sources[2].items[0].heat, '热门')
  await get()
  assert.equal(calls, 3)
})

test('retains the last successful source and marks it stale on refresh failure', async () => {
  let now = 100000, failed = false
  const get = createHotTopics({ now: () => now, fetch: async () => {
    if (failed) throw Error('offline')
    return { ok: true, json: async () => ({ code: 200, data: [{ title: '热点' }] }) }
  } })
  await get()
  failed = true
  now += 3600001
  const result = await get()
  assert.equal(result.sources[0].items[0].title, '热点')
  assert.equal(result.sources[0].stale, true)
  assert.equal(result.sources[0].updatedAt, new Date(100000).toISOString())
})
