export function chinaDay(stamp) {
  const date = new Date(stamp)
  return Number.isFinite(date.getTime())
    ? date.toLocaleDateString('en-CA', { timeZone: 'Asia/Shanghai' })
    : ''
}

function nonNegative(value) {
  if (value == null || value === '' || typeof value === 'boolean') return null
  const number = Number(value)
  return Number.isSafeInteger(number) && number >= 0 ? number : null
}

function measured(value, fallback = null) {
  const number = nonNegative(value)
  return number == null ? fallback : number
}

export function normalizeDouyinSnapshot(snapshot = {}, accountId, now = new Date().toISOString()) {
  const capturedAt = snapshot.capturedAt || now
  return {
    accountId,
    platform: 'douyin',
    capturedAt,
    date: chinaDay(capturedAt),
    followerCount: measured(snapshot.followerCount),
    followingCount: measured(snapshot.followingCount),
    totalFavorited: measured(snapshot.totalFavorited),
    awemeCount: measured(snapshot.awemeCount),
  }
}

export function mergeDouyinSync(accounts, works, snapshots, account, remote, now = new Date().toISOString()) {
  if (!remote?.ok || !Array.isArray(remote.works) || !remote.snapshot) {
    throw new Error('抖音同步响应不完整，保留上次数据')
  }
  const byId = new Map(works.filter(item => item.accountId === account.id).map(item => [String(item.id), item]))
  for (const work of remote.works) {
    if (!work?.id) continue
    byId.set(String(work.id), {
      ...work,
      id: String(work.id),
      accountId: account.id,
      platform: 'douyin',
      capturedAt: now,
    })
  }
  const next = {
    ...account,
    name: remote.profile?.nickname || account.name,
    followerCount: measured(remote.profile?.followerCount, account.followerCount),
    awemeCount: measured(remote.profile?.awemeCount, account.awemeCount),
    lastSyncedAt: now,
    syncError: '',
    status: 'connected',
  }
  const snapshot = normalizeDouyinSnapshot({ ...remote.snapshot, awemeCount: remote.profile?.awemeCount ?? remote.snapshot.awemeCount }, account.id, now)
  const day = snapshot.date
  const retained = snapshots
    .filter(item => !(item.accountId === account.id && chinaDay(item.capturedAt) === day))
    .filter(item => !item.capturedAt || Date.parse(item.capturedAt) >= Date.parse(now) - 366 * 86400000)
  return {
    accounts: [...accounts.filter(item => item.id !== account.id), next],
    works: [...works.filter(item => item.accountId !== account.id), ...byId.values()],
    snapshots: [...retained, snapshot].slice(-1000),
    account: next,
    snapshot,
    synced: byId.size,
  }
}

export function douyinSummary(account, works, snapshots, now = Date.now()) {
  const recent = snapshots
    .filter(item => item.accountId === account?.id && Date.parse(item.capturedAt) >= now - 30 * 86400000)
    .sort((a, b) => Date.parse(a.capturedAt) - Date.parse(b.capturedAt))
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(now - (6 - index) * 86400000)
    return chinaDay(date).slice(5)
  })
  const bars = Array(7).fill(0)
  const commentBars = Array(7).fill(0)
  for (const work of works) {
    let stamp = Number(work.createTime || 0)
    if (stamp && stamp < 1e12) stamp *= 1000
    const day = chinaDay(stamp).slice(5)
    const index = days.indexOf(day)
    if (index >= 0) {
      bars[index] += 1
      if (work.commentCount != null) commentBars[index] += Number(work.commentCount) || 0
    }
  }
  const measuredSnapshots = recent.filter(item => item.followerCount != null)
  const latest = recent.at(-1)
  return {
    accountId: account?.id || '', accountName: account?.name || '',
    works: latest?.awemeCount ?? account?.awemeCount ?? works.length,
    fans: latest?.followerCount ?? account?.followerCount ?? null,
    following: latest?.followingCount ?? account?.followingCount ?? null,
    messages: null, snap: recent.length, snapshots: recent,
    fanTrend: measuredSnapshots.map(item => item.followerCount),
    fanTrendDates: measuredSnapshots.map(item => chinaDay(item.capturedAt)),
    bars, commentBars, days,
    rows: [...works].sort((a, b) => Number(b.createTime || 0) - Number(a.createTime || 0)).slice(0, 20)
      .map(work => [work.title || '未命名作品', work.playCount, work.diggCount, work.commentCount, work.status || 'published']),
    workItems: [...works].sort((a, b) => Number(b.createTime || 0) - Number(a.createTime || 0)).slice(0, 20),
  }
}
