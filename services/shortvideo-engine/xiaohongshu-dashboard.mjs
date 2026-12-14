export function chinaDay(stamp) {
  const date = new Date(stamp)
  return Number.isFinite(date.getTime()) ? date.toLocaleDateString('en-CA', { timeZone: 'Asia/Shanghai' }) : ''
}

function number(value) {
  if (value == null || value === '' || typeof value === 'boolean') return null
  const parsed = Number(value)
  return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : null
}

export function mapXiaohongshuWork(work = {}, accountId, now = new Date().toISOString()) {
  const id = String(work.item_id ?? work.itemId ?? work.id ?? '')
  if (!id) return null
  return {
    id,
    accountId,
    platform: 'xiaohongshu',
    title: String(work.desc ?? work.title ?? work.caption ?? ''),
    cover: String(work.cover_url ?? work.coverUrl ?? ''),
    playCount: number(work.play_count ?? work.playCount ?? work.view_count),
    diggCount: number(work.like_count ?? work.likeCount ?? work.diggCount),
    commentCount: number(work.comment_count ?? work.commentCount),
    collectCount: number(work.collect_count ?? work.collectCount),
    shareCount: number(work.share_count ?? work.shareCount),
    createTime: number(work.create_time ?? work.createTime),
    status: String(work.status ?? ''),
    mediaType: String(work.media_type ?? work.mediaType ?? ''),
    capturedAt: now,
  }
}

export function mergeXiaohongshuSync(accounts, works, snapshots, account, remote, now = new Date().toISOString()) {
  if (!remote?.ok || !Array.isArray(remote.works) || !remote.profile) throw new Error('小红书同步响应不完整，保留上次数据')
  const byId = new Map(works.filter(item => item.accountId === account.id).map(item => [String(item.id), item]))
  for (const raw of remote.works) {
    const work = mapXiaohongshuWork(raw, account.id, now)
    if (work) byId.set(work.id, work)
  }
  const profile = remote.profile
  const next = {
    ...account,
    name: profile.nickname || profile.user_name || account.name,
    followerCount: number(profile.followerCount ?? profile.follower_count) ?? account.followerCount ?? null,
    awemeCount: number(profile.awemeCount ?? profile.aweme_count) ?? account.awemeCount ?? null,
    lastSyncedAt: now,
    syncError: '', status: 'connected',
  }
  const snapshot = {
    accountId: account.id, platform: 'xiaohongshu', capturedAt: now, date: chinaDay(now),
    followerCount: next.followerCount, awemeCount: next.awemeCount,
  }
  const retained = snapshots
    .filter(item => !(item.accountId === account.id && chinaDay(item.capturedAt) === snapshot.date))
    .filter(item => !item.capturedAt || Date.parse(item.capturedAt) >= Date.parse(now) - 366 * 86400000)
  return {
    accounts: [...accounts.filter(item => item.id !== account.id), next],
    works: [...works.filter(item => item.accountId !== account.id), ...byId.values()],
    snapshots: [...retained, snapshot].slice(-1000), account: next, snapshot, synced: byId.size,
  }
}

export function xiaohongshuSummary(account, works, snapshots, now = Date.now()) {
  const recent = snapshots.filter(item => item.accountId === account?.id && Date.parse(item.capturedAt) >= now - 30 * 86400000)
    .sort((a, b) => Date.parse(a.capturedAt) - Date.parse(b.capturedAt))
  const days = Array.from({ length: 7 }, (_, index) => chinaDay(now - (6 - index) * 86400000).slice(5))
  const bars = Array(7).fill(0), commentBars = Array(7).fill(0)
  for (const work of works) {
    let stamp = Number(work.createTime || 0)
    if (stamp && stamp < 1e12) stamp *= 1000
    const index = days.indexOf(chinaDay(stamp).slice(5))
    if (index >= 0) { bars[index]++; if (work.commentCount != null) commentBars[index] += Number(work.commentCount) || 0 }
  }
  const measured = recent.filter(item => item.followerCount != null)
  const latest = recent.at(-1)
  return {
    accountId: account?.id || '', accountName: account?.name || '', syncError: account?.syncError || '', lastSyncedAt: account?.lastSyncedAt || '',
    // The profile endpoint can lag behind the notes list (or report zero for
    // an account that has posts). Prefer the locally verified synced notes.
    works: Math.max(works.length, latest?.awemeCount ?? 0, account?.awemeCount ?? 0),
    fans: latest?.followerCount ?? account?.followerCount ?? null,
    following: null, messages: null, snap: recent.length, snapshots: recent,
    fanTrend: measured.map(item => item.followerCount), fanTrendDates: measured.map(item => chinaDay(item.capturedAt)),
    bars, commentBars, days,
    rows: [...works].sort((a, b) => Number(b.createTime || 0) - Number(a.createTime || 0)).slice(0, 20)
      .map(work => [work.title || '未命名笔记', work.playCount, work.diggCount, work.commentCount, work.status || 'published']),
    workItems: [...works].sort((a, b) => Number(b.createTime || 0) - Number(a.createTime || 0)).slice(0, 20),
  }
}
