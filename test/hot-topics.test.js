import test from 'node:test'
import assert from 'node:assert/strict'
import { createHotTopics } from '../dsh/hot-topics.js'

function jsonResponse(payload, ok = true, status = 200) {
  return {
    ok,
    status,
    json: async () => payload,
  }
}

test('uses official platform endpoints first and caches normalized results', async () => {
  let calls = 0
  const get = createHotTopics({
    now: () => 100000,
    fetch: async (url) => {
      calls += 1
      if (url.includes('weibo.com/ajax/side/hotSearch')) {
        return jsonResponse({ ok: 1, data: { realtime: [{ word: '微博官方热点', num: 12345, is_ad: false }] } })
      }
      if (url.includes('douyin.com/aweme/v1/web/hot/search/list')) {
        return jsonResponse({ data: { word_list: [{ word: '抖音官方热点', hot_value: 88, sentence_id: '123' }] } })
      }
      if (url.includes('api.zhihu.com/topstory/hot-list')) {
        return jsonResponse({
          data: [{
            detail_text: '100 万热度',
            target: { title: '知乎官方热点', url: 'https://api.zhihu.com/questions/42' },
          }],
        })
      }
      throw Error(`unexpected url ${url}`)
    },
  })
  const first = await get()
  assert.equal(calls, 3)
  assert.deepEqual(first.sources.map((s) => s.name), ['微博', '抖音', '知乎'])
  assert.equal(first.sources[0].items[0].title, '微博官方热点')
  assert.equal(first.sources[0].provider, 'weibo-ajax')
  assert.equal(first.sources[1].items[0].link, 'https://www.douyin.com/hot/123')
  assert.equal(first.sources[2].items[0].link, 'https://www.zhihu.com/question/42')
  assert.equal(first.sources[2].items[0].heat, '100 万热度')
  await get()
  assert.equal(calls, 3)
})

test('falls back to 60s when the official endpoint fails', async () => {
  const get = createHotTopics({
    now: () => 100000,
    fetch: async (url) => {
      if (url.includes('weibo.com/ajax/side/hotSearch')) return jsonResponse({}, false, 500)
      if (url.includes('60s.viki.moe/v2/weibo')) {
        return jsonResponse({ code: 200, data: [{ title: '微博备用热点', hot_value_desc: '热门', link: 'https://example.com/weibo' }] })
      }
      if (url.includes('douyin.com/aweme/v1/web/hot/search/list')) {
        return jsonResponse({ data: { word_list: [{ word: '抖音官方热点', hot_value: 1 }] } })
      }
      if (url.includes('api.zhihu.com/topstory/hot-list')) {
        return jsonResponse({ data: [{ target: { title: '知乎官方热点', url: 'https://www.zhihu.com/question/1' }, detail_text: '热' }] })
      }
      throw Error(`unexpected url ${url}`)
    },
  })
  const result = await get()
  assert.equal(result.sources[0].provider, '60s')
  assert.equal(result.sources[0].items[0].title, '微博备用热点')
  assert.equal(result.sources[0].stale, false)
})

test('retains the last successful source and marks it stale on refresh failure', async () => {
  let now = 100000
  let failed = false
  const get = createHotTopics({
    now: () => now,
    fetch: async (url) => {
      if (failed) throw Error('offline')
      if (url.includes('weibo.com/ajax/side/hotSearch')) {
        return jsonResponse({ ok: 1, data: { realtime: [{ word: '热点', num: 1 }] } })
      }
      if (url.includes('douyin.com/aweme/v1/web/hot/search/list')) {
        return jsonResponse({ data: { word_list: [{ word: '热点', hot_value: 1 }] } })
      }
      if (url.includes('api.zhihu.com/topstory/hot-list')) {
        return jsonResponse({ data: [{ target: { title: '热点', url: 'https://www.zhihu.com/question/1' }, detail_text: '热' }] })
      }
      throw Error(`unexpected url ${url}`)
    },
  })
  await get()
  failed = true
  now += 3600001
  const result = await get()
  assert.equal(result.sources[0].items[0].title, '热点')
  assert.equal(result.sources[0].stale, true)
  assert.equal(result.sources[0].updatedAt, new Date(100000).toISOString())
  assert.match(result.sources[0].error, /weibo-ajax|offline|60s/)
})
