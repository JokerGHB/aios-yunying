const platforms = [{ id: 'weibo', name: '微博' }, { id: 'douyin', name: '抖音' }, { id: 'zhihu', name: '知乎' }]
const interval = 60 * 60 * 1000
const retryInterval = 60 * 1000

export function createHotTopics({ fetch: fetcher = fetch, now = Date.now, readCache = async () => null, writeCache = async () => {} } = {}) {
  let cache, lastAttempt = 0, pending
  return async ({ refresh = false } = {}) => {
    if (!cache) cache = await readCache() || { sources: [] }
    if (pending) return pending
    const current = now()
    if (lastAttempt && current - lastAttempt < retryInterval) return cache
    if (!refresh && cache.sources.length === platforms.length && cache.sources.every(source => source.updatedAt && current - Date.parse(source.updatedAt) < interval && !source.stale)) return cache
    lastAttempt = current
    pending = (async () => {
      const sources = await Promise.all(platforms.map(async platform => {
        const previous = cache.sources.find(source => source.id === platform.id)
        try {
          const response = await fetcher(`https://60s.viki.moe/v2/${platform.id}`, { signal: AbortSignal.timeout(10000) })
          if (!response.ok) throw Error('请求失败')
          const payload = await response.json()
          if (payload.code !== 200 || !Array.isArray(payload.data)) throw Error('数据格式无效')
          const items = payload.data.filter(item => typeof item?.title === 'string' && item.title.trim()).slice(0, 10).map(item => ({
            title: item.title.trim().slice(0, 500),
            heat: typeof item.hot_value_desc === 'string' ? item.hot_value_desc.slice(0, 100) : typeof item.hot_value === 'number' && Number.isFinite(item.hot_value) ? String(item.hot_value) : '',
            link: typeof item.link === 'string' && /^https?:\/\//i.test(item.link) ? item.link : ''
          }))
          if (!items.length) throw Error('榜单为空')
          return { ...platform, items, updatedAt: new Date(now()).toISOString(), stale: false }
        } catch {
          return { ...platform, items: previous?.items || [], updatedAt: previous?.updatedAt || null, stale: true }
        }
      }))
      cache = { sources }
      await writeCache(cache)
      return cache
    })().finally(() => { pending = null })
    return pending
  }
}
