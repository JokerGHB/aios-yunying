export function chinaDay(stamp) {
  const date = new Date(stamp)
  return Number.isFinite(date.getTime()) ? date.toLocaleDateString('en-CA', { timeZone: 'Asia/Shanghai' }) : ''
}

export function mergeChannelsSync(accounts, works, snapshots, account, remote, now = new Date().toISOString()) {
  if (!remote?.ok || !Array.isArray(remote.works) || remote.complete === undefined) throw new Error('视频号同步响应不完整，保留上次数据')
  const byId = new Map(works.filter(w => w.accountId === account.id).map(w => [String(w.id), w]))
  for (const work of remote.works) {
    if (!work.id) throw new Error('视频号作品缺少 ID，保留上次数据')
    // Unknown current metrics remain unknown; do not present an old value as freshly read.
    byId.set(String(work.id), { ...work, id: String(work.id), accountId: account.id, platform: 'shipinhao', capturedAt: now })
  }
  const next = { ...account, name: remote.profile?.nickname || account.name, lastSyncedAt: now,
    syncError: '', status: 'connected', syncComplete: remote.complete,
    syncedWorkCount: byId.size, awemeCount: remote.totalCount ?? null }
  const measuredFollowers = remote.profile?.followerCount ?? numberFromAccount(remote.profile)
  const snapshot = { accountId: account.id, platform: 'shipinhao', capturedAt: now, date: chinaDay(now),
    awemeCount: remote.totalCount ?? null, syncedWorkCount: byId.size, complete: remote.complete }
  // Only retain measured fan counts. The source account DB defaults missing profile fields to zero.
  if (measuredFollowers != null) snapshot.followerCount = measuredFollowers
  return {
    accounts: [...accounts.filter(a => a.id !== account.id), next],
    works: [...works.filter(w => w.accountId !== account.id), ...byId.values()],
    snapshots: [...snapshots.filter(s => !(s.accountId === account.id && chinaDay(s.capturedAt) === snapshot.date)), snapshot]
      .filter(s => Date.parse(s.capturedAt) >= Date.parse(now) - 366 * 86400000),
    account: next,
  }
}

function numberFromAccount(profile = {}) {
  const value = profile.followerCount
  return Number.isSafeInteger(value) && value >= 0 ? value : null
}

export function channelsSummary(account, works, snapshots, now = Date.now()) {
  const recent = snapshots.filter(s => Date.parse(s.capturedAt) >= now - 30 * 86400000).sort((a,b) => Date.parse(a.capturedAt)-Date.parse(b.capturedAt))
  const bars = Array(7).fill(0), comments = Array(7).fill(0)
  const today = chinaDay(now)
  const days = Array.from({length:7}, (_,i) => chinaDay(Date.parse(`${today}T12:00:00+08:00`) - (6-i)*86400000))
  for (const work of works) {
    let ts = Number(work.createTime)
    if (!ts) continue
    if (ts < 1e12) ts *= 1000
    const i = days.indexOf(chinaDay(ts))
    if (i >= 0) { bars[i]++; comments[i] = work.commentCount == null || comments[i] == null ? null : comments[i] + work.commentCount }
  }
  const fans = recent.filter(s => s.followerCount != null)
  return { accountId: account?.id || '', accountName: account?.name || '', works: account?.awemeCount ?? works.length,
    fans: fans.at(-1)?.followerCount ?? null, following: null, messages: null,
    snap: recent.length, snapshots: recent, fanTrend: fans.map(s => s.followerCount), fanTrendDates: fans.map(s => chinaDay(s.capturedAt)),
    lastSyncedAt: account?.lastSyncedAt || '', syncError: account?.syncError || '', complete: account?.syncComplete === true,
    collectedWorks: works.length, bars, commentBars: comments, days: days.map(d => d.slice(5)),
    rows: [...works].sort((a,b)=>Number(b.createTime||0)-Number(a.createTime||0)).map(w => [w.title || '未命名作品', w.playCount ?? '—', w.diggCount ?? '—', w.commentCount ?? '—', w.status || '—']),
    workItems: [...works].sort((a,b)=>Number(b.createTime||0)-Number(a.createTime||0)).slice(0, 20) }
}
