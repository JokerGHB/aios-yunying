export function matchCreatorHubAccount(candidates, account) {
  const rows = Array.isArray(candidates) ? candidates : []
  const engineId = account?.engineAccountId || account?.upstreamAccountId || ''
  const linked = rows.find(item => String(item.id) === String(engineId))
  const stableUid = String(account?.engineUid || linked?.sec_uid || '')
  const live = rows.filter(item => item.status !== 'invalid')
  return live.find(item => String(item.id) === String(engineId)
    && (stableUid ? String(item.sec_uid) === stableUid : item.nickname === account?.name))
    || (stableUid && live.find(item => String(item.sec_uid || '') === stableUid))
    || (!stableUid && live.filter(item => item.nickname === account?.name).length === 1
      ? live.find(item => item.nickname === account?.name) : null)
}
