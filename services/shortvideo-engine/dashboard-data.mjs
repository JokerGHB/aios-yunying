// Read-only dashboard model: cumulative work metrics and observed daily snapshots.
export const PLATFORM_IDS = ['douyin', 'shipinhao', 'xiaohongshu', 'kuaishou']
const platformId = value => value === 'xhs' ? 'xiaohongshu' : value
export const dayOf = stamp => {
  const date = new Date(stamp)
  return Number.isFinite(date.getTime()) ? date.toLocaleDateString('en-CA', { timeZone: 'Asia/Shanghai' }) : ''
}
export const measured = value => value == null || value === '' || typeof value === 'boolean' || !Number.isFinite(Number(value)) || Number(value) < 0 ? null : Number(value)
const fields = ['playCount', 'diggCount', 'commentCount', 'collectCount', 'shareCount']
const total = values => values.length && values.every(v => v != null) ? values.reduce((a, b) => a + b, 0) : null
const stampOf = value => { const n = Number(value); return Number.isFinite(n) && n > 0 ? (n < 1e12 ? n * 1000 : n) : Date.parse(value) }

export function captureWorkHistory(history, works, now = new Date().toISOString()) {
  const date = dayOf(now)
  const map = new Map(history.filter(item => Date.parse(item.capturedAt) >= Date.parse(now) - 120 * 86400000)
    .map(item => [JSON.stringify([item.accountId, item.id, item.date]), item]))
  for (const work of works) {
    if (!work.id || !work.accountId) continue
    const record = { id: String(work.id), accountId: work.accountId, platform: platformId(work.platform), date, capturedAt: now }
    for (const field of fields) record[field] = measured(work[field])
    map.set(JSON.stringify([record.accountId, record.id, date]), record)
  }
  return [...map.values()]
}

export function buildDashboard({ accounts = [], works = [], snapshots = [], history = [], comments = [], monitors = [], tasks = [], social = {} }, query = {}, now = Date.now()) {
  const platform = platformId(query.platform || 'all')
  if (platform !== 'all' && !PLATFORM_IDS.includes(platform)) throw new Error('无效的平台')
  const days = [7, 30, 90].includes(Number(query.days)) ? Number(query.days) : 7
  const today = dayOf(now)
  const dates = Array.from({ length: days }, (_, i) => dayOf(Date.parse(`${today}T12:00:00+08:00`) - (days - 1 - i) * 86400000))
  const eligibleAccounts = accounts.filter(a => PLATFORM_IDS.includes(platformId(a.platform)) && (platform === 'all' || platformId(a.platform) === platform))
  const selected = eligibleAccounts.filter(a => !query.accountId || a.id === query.accountId)
  if (query.accountId && !selected.length) throw new Error('账号已删除或不属于当前平台，请重新选择')
  const ids = new Set(selected.map(a => a.id))
  const mapAccount = a => ({ id: a.id, platform: platformId(a.platform), name: a.name || a.nickname || '未命名账号',
    status: a.status || '', ready: a.status !== 'invalid' && !!(a.ready || a.cookie || a.hasCookie || a.engineAccountId), followerCount: measured(a.followerCount),
    lastSyncedAt: a.lastSyncedAt || '', syncError: a.syncError || '', complete: a.syncComplete ?? null })
  const safeAccounts = selected.map(mapAccount)
  const accountSnaps = snapshots.filter(s => ids.has(s.accountId)).sort((a, b) => Date.parse(a.capturedAt) - Date.parse(b.capturedAt))
  const fansFor = (a, date) => {
    const snap = accountSnaps.filter(s => s.accountId === a.id && dayOf(s.capturedAt) <= date && measured(s.followerCount) != null).at(-1)
    return snap ? measured(snap.followerCount) : null
  }
  const currentFans = total(selected.map(a => fansFor(a, today) ?? measured(a.followerCount)))
  const fans = dates.map(date => ({ date, value: total(selected.map(a => {
    // Do not manufacture measurements on unsampled days.
    const snap = accountSnaps.filter(s => s.accountId === a.id && dayOf(s.capturedAt) === date).at(-1)
    return measured(snap?.followerCount)
  })) }))
  const beforeDate = dayOf(Date.parse(`${dates[0]}T12:00:00+08:00`) - 86400000)
  const baseline = total(selected.map(a => fansFor(a, beforeDate)))
  const netFans = baseline != null && currentFans != null ? currentFans - baseline : null
  const selectedWorks = works.filter(w => ids.has(w.accountId))
  const publishTasks = tasks.filter(t => ids.has(t.accountId))
  const normalizedWorks = selectedWorks.map(w => {
    const result = { id: String(w.id), accountId: w.accountId, platform: platformId(w.platform),
      title: String(w.title || w.desc || '未命名作品'), createTime: stampOf(w.createTime) || null,
      mediaType: w.mediaType || '', status: w.status || '', capturedAt: w.capturedAt || '', cover: w.cover || '' }
    for (const field of fields) result[field] = measured(w[field])
    result.interactions = total(['diggCount', 'commentCount', 'collectCount', 'shareCount'].map(f => result[f]))
    result.interactionRate = result.interactions != null && result.playCount > 0 ? result.interactions / result.playCount : null
    // Link only when an actual platform ID or URL confirms the identity.
    const task = publishTasks.find(t => String(t.engineItemId || t.itemId || '') === result.id || String(t.resultUrl || '').split(/[/?#]/).includes(result.id))
    result.publishTaskId = task?.id || null
    return result
  }).sort((a, b) => (b.createTime || 0) - (a.createTime || 0))
  const periodWorks = normalizedWorks.filter(w => w.createTime && dayOf(w.createTime) >= dates[0] && dayOf(w.createTime) <= today)
  const metrics = Object.fromEntries(fields.map(f => [f, total(periodWorks.map(w => w[f]))]))
  metrics.interactions = total(['diggCount', 'commentCount', 'collectCount', 'shareCount'].map(f => metrics[f]))
  const historyRows = history.filter(h => ids.has(h.accountId))
  const daily = dates.map(date => {
    const previous = dayOf(Date.parse(`${date}T12:00:00+08:00`) - 86400000)
    const current = historyRows.filter(h => h.date === date)
    const prior = new Map(historyRows.filter(h => h.date === previous).map(h => [JSON.stringify([h.accountId, h.id]), h]))
    const delta = field => {
      if (!selected.length || !selected.every(a => current.some(h => h.accountId === a.id))) return null
      return total(current.map(h => { const prev = prior.get(JSON.stringify([h.accountId, h.id]));
        const value = measured(h[field]), old = measured(prev?.[field]);
        return value != null && old != null && value >= old ? value - old : null
      }))
    }
    const row = { date, published: periodWorks.filter(w => dayOf(w.createTime) === date).length }
    for (const field of fields) row[field] = delta(field)
    row.interactions = total(['diggCount', 'commentCount', 'collectCount', 'shareCount'].map(f => row[f]))
    return row
  })
  const ownedIds = new Set(normalizedWorks.map(w => `${w.platform}:${w.id}`))
  const allowedMonitors = new Map(monitors.filter(m => ids.has(m.accountId)).map(m => [m.id, m]))
  const ownedComments = comments.filter(c => {
    const m = allowedMonitors.get(c.monitorId)
    return m && ownedIds.has(`${platformId(c.platform || m.platform)}:${c.workId || c.awemeId || c.itemId || ''}`)
  }).map(c => ({ id: c.id, platform: platformId(c.platform || allowedMonitors.get(c.monitorId)?.platform),
    name: c.nickname || c.userName || '用户', text: c.text || c.content || '', likes: measured(c.diggCount ?? c.likeCount), createTime: c.createTime || null }))
  return { mode: 'real', platform, days, dates, accounts: safeAccounts, accountOptions: eligibleAccounts.map(mapAccount),
    summary: { fans: currentFans, netFans, published: periodWorks.length, collectedWorks: normalizedWorks.length, ...metrics },
    fans, daily, works: periodWorks, allWorks: normalizedWorks, comments: ownedComments,
    coverage: { accounts: selected.length, syncedAccounts: safeAccounts.filter(a => a.lastSyncedAt).length,
      lastSyncedAt: safeAccounts.map(a => a.lastSyncedAt).filter(Boolean).sort().at(-1) || '',
    partial: safeAccounts.some(a => a.complete === false), playMeasured: periodWorks.filter(w => w.playCount != null).length, periodWorks: periodWorks.length },
    unavailable: ['新增/取关人数', '去重互动人数', '流量与粉丝来源', '完播率', '回复率与响应时长'],
    notices: ['播放/阅读为各平台计数合计，非去重触达人数。', '内容表为所选期间发布作品的最新累计数据；每日趋势为相邻两天实测快照差值，缺失不补零。', '粉丝数为账号合计，跨平台不去重；首次接入不能补出此前的完整历史。'] }
}
