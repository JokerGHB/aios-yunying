const interval = 60 * 60 * 1000
const retryInterval = 60 * 1000
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36'

const platforms = [
  {
    id: 'weibo',
    name: '微博',
    endpoints: [
      {
        id: 'weibo-ajax',
        url: 'https://weibo.com/ajax/side/hotSearch',
        headers: { Referer: 'https://weibo.com/', Accept: 'application/json, text/plain, */*' },
        parse: parseWeiboAjax,
      },
      {
        id: '60s',
        url: 'https://60s.viki.moe/v2/weibo',
        parse: parse60s,
      },
    ],
  },
  {
    id: 'douyin',
    name: '抖音',
    endpoints: [
      {
        id: 'douyin-web',
        url: 'https://www.douyin.com/aweme/v1/web/hot/search/list/',
        headers: { Referer: 'https://www.douyin.com/', Accept: 'application/json, text/plain, */*' },
        parse: parseDouyinWeb,
      },
      {
        id: '60s',
        url: 'https://60s.viki.moe/v2/douyin',
        parse: parse60s,
      },
    ],
  },
  {
    id: 'zhihu',
    name: '知乎',
    endpoints: [
      {
        id: 'zhihu-api',
        url: 'https://api.zhihu.com/topstory/hot-list?limit=30',
        headers: { Referer: 'https://www.zhihu.com/hot', Accept: 'application/json, text/plain, */*' },
        parse: parseZhihuApi,
      },
      {
        id: '60s',
        url: 'https://60s.viki.moe/v2/zhihu',
        parse: parse60s,
      },
    ],
  },
]

function asText(value, limit = 500) {
  if (typeof value !== 'string') return ''
  const text = value.trim()
  return text ? text.slice(0, limit) : ''
}

function asLink(value) {
  return typeof value === 'string' && /^https?:\/\//i.test(value) ? value : ''
}

function normalizeItems(rawItems) {
  const items = []
  for (const item of rawItems || []) {
    const title = asText(item?.title)
    if (!title) continue
    items.push({
      title,
      heat: asText(item?.heat, 100),
      link: asLink(item?.link),
    })
    if (items.length >= 10) break
  }
  return items
}

function parse60s(payload) {
  if (payload?.code !== 200 || !Array.isArray(payload.data)) throw Error('60s 数据格式无效')
  return normalizeItems(payload.data.map((item) => ({
    title: item?.title,
    heat: typeof item?.hot_value_desc === 'string'
      ? item.hot_value_desc
      : (typeof item?.hot_value === 'number' && Number.isFinite(item.hot_value) ? String(item.hot_value) : ''),
    link: item?.link,
  })))
}

function parseWeiboAjax(payload) {
  if (!payload || payload.ok !== 1 || !Array.isArray(payload.data?.realtime)) throw Error('微博热搜格式无效')
  return normalizeItems(payload.data.realtime
    .filter((item) => !item?.is_ad)
    .map((item) => {
      const title = item?.word || item?.note || ''
      return {
        title,
        heat: typeof item?.num === 'number' && Number.isFinite(item.num) ? String(item.num) : asText(item?.label_name, 100),
        link: title ? `https://s.weibo.com/weibo?q=${encodeURIComponent(title)}` : '',
      }
    }))
}

function parseDouyinWeb(payload) {
  const list = payload?.data?.word_list
  if (!Array.isArray(list)) throw Error('抖音热榜格式无效')
  return normalizeItems(list.map((item) => {
    const title = item?.word || ''
    const sentenceId = item?.sentence_id
    return {
      title,
      heat: typeof item?.hot_value === 'number' && Number.isFinite(item.hot_value) ? String(item.hot_value) : '',
      link: sentenceId
        ? `https://www.douyin.com/hot/${encodeURIComponent(String(sentenceId))}`
        : (title ? `https://www.douyin.com/search/${encodeURIComponent(title)}` : ''),
    }
  }))
}

function parseZhihuApi(payload) {
  if (!Array.isArray(payload?.data)) throw Error('知乎热榜格式无效')
  return normalizeItems(payload.data.map((item) => {
    const title = item?.target?.title || item?.target?.excerpt_title || ''
    const apiUrl = asLink(item?.target?.url)
    const link = apiUrl.includes('api.zhihu.com/questions/')
      ? apiUrl.replace('https://api.zhihu.com/questions/', 'https://www.zhihu.com/question/')
      : apiUrl
    return {
      title,
      heat: asText(item?.detail_text, 100),
      link,
    }
  }))
}

async function fetchEndpoint(fetcher, endpoint) {
  const response = await fetcher(endpoint.url, {
    headers: {
      'User-Agent': UA,
      ...(endpoint.headers || {}),
    },
    signal: AbortSignal.timeout(10000),
  })
  if (!response.ok) throw Error(`${endpoint.id} HTTP ${response.status}`)
  const payload = await response.json()
  const items = endpoint.parse(payload)
  if (!items.length) throw Error(`${endpoint.id} 榜单为空`)
  return items
}

export function createHotTopics({ fetch: fetcher = fetch, now = Date.now, readCache = async () => null, writeCache = async () => {} } = {}) {
  let cache, lastAttempt = 0, pending
  return async ({ refresh = false } = {}) => {
    if (!cache) cache = await readCache() || { sources: [] }
    if (pending) return pending
    const current = now()
    if (lastAttempt && current - lastAttempt < retryInterval) return cache
    if (!refresh && cache.sources.length === platforms.length && cache.sources.every((source) => source.updatedAt && current - Date.parse(source.updatedAt) < interval && !source.stale)) return cache
    lastAttempt = current
    pending = (async () => {
      const sources = await Promise.all(platforms.map(async (platform) => {
        const previous = cache.sources.find((source) => source.id === platform.id)
        const errors = []
        for (const endpoint of platform.endpoints) {
          try {
            const items = await fetchEndpoint(fetcher, endpoint)
            return {
              ...platform,
              items,
              updatedAt: new Date(now()).toISOString(),
              stale: false,
              provider: endpoint.id,
              error: '',
            }
          } catch (error) {
            errors.push(`${endpoint.id}: ${error.message || error}`)
          }
        }
        return {
          ...platform,
          items: previous?.items || [],
          updatedAt: previous?.updatedAt || null,
          stale: true,
          provider: previous?.provider || '',
          error: errors.join(' | '),
        }
      }))
      // 若某平台本次全失败但还有历史缓存，不要把整表写成全空
      cache = { sources }
      await writeCache(cache)
      return cache
    })().finally(() => { pending = null })
    return pending
  }
}
