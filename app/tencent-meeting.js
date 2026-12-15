const DEFAULT_ENDPOINT = '/dsh-connectors/mcp'
const SERVICE = 'tencent_meeting_mcp'

const asObject = value => value && typeof value === 'object' && !Array.isArray(value) ? value : {}
const first = (...values) => values.find(value => value !== undefined && value !== null && value !== '')
const meetingUrl = meeting => meeting?.joinUrl || meeting?.meetingUrl || (/^https?:\/\//i.test(meeting?.location || '') ? meeting.location : '')

function parseResponse(value) {
  if (typeof value !== 'string') return value
  const lines = value.split(/\r?\n/)
    .filter(line => /^data:\s?/.test(line))
    .map(line => line.replace(/^data:\s?/, '').trim())
    .filter(line => line && line !== '[DONE]')
  for (const text of (lines.length ? [...lines].reverse() : [value])) {
    try { return JSON.parse(text) } catch {}
  }
  return value
}

function extractResult(value) {
  const parsed = parseResponse(value)
  const result = parsed?.result || parsed
  if (result?.isError) throw Error(result.content?.[0]?.text || '腾讯会议连接器调用失败')
  if (result?.structuredContent !== undefined) return result.structuredContent
  if (Array.isArray(result?.content)) {
    const text = result.content.find(item => item.type === 'text')?.text
    if (text) return parseResponse(text)
  }
  return result
}

function contentText(value) {
  const blocks = Array.isArray(value) ? value : value?.content
  if (!Array.isArray(blocks)) return ''
  return blocks.find(item => item?.type === 'text' && item.text)?.text || ''
}

function unwrapPayload(value) {
  let current = extractResult(value)
  for (let depth = 0; depth < 6; depth++) {
    if (!current || typeof current !== 'object') break
    if (current.ok === false) {
      const message = current.error?.message || current.error?.code || contentText(current) || '腾讯会议连接器调用失败'
      throw Error(message)
    }
    if (Array.isArray(current) || Array.isArray(current.meeting_info_list) || Array.isArray(current.meetings) || Array.isArray(current.items) || Array.isArray(current.results)) break
    if (current.meeting_info_list === null || current.meetings === null) break
    const text = contentText(current) || contentText(current.result) || contentText(current.data?.result)
    if (text) {
      current = parseResponse(text)
      continue
    }
    if (typeof current.body === 'string') {
      current = parseResponse(current.body)
      continue
    }
    if (typeof current.data?.body === 'string') {
      current = parseResponse(current.data.body)
      continue
    }
    if (current.data && typeof current.data === 'object') {
      current = current.data
      continue
    }
    if (current.result && typeof current.result === 'object') {
      current = current.result
      continue
    }
    break
  }
  return current
}

export function normalizeMeeting(raw = {}, connectionId = '') {
  const value = asObject(raw.meeting || raw)
  const start = first(value.start_time, value.startTime, value.start_at, value.startAt)
  const end = first(value.end_time, value.endTime, value.end_at, value.endAt)
  const toIso = input => {
    if (input === undefined || input === null || input === '') return ''
    if (typeof input === 'number' || /^[0-9]+$/.test(String(input))) {
      const numeric = Number(input)
      const millis = numeric < 1e12 ? numeric * 1000 : numeric
      const date = new Date(millis)
      return Number.isNaN(date.getTime()) ? '' : date.toISOString()
    }
    const date = new Date(input)
    return Number.isNaN(date.getTime()) ? '' : date.toISOString()
  }
  return {
    id: String(first(value.meeting_id, value.meetingId, value.id, '') || ''),
    title: String(first(value.subject, value.title, value.name, '腾讯会议') || '腾讯会议'),
    startAt: toIso(start),
    endAt: toIso(end),
    joinUrl: String(first(value.join_url, value.joinUrl, value.url, '') || ''),
    meetingCode: String(first(value.meeting_code, value.meetingCode, value.code, '') || ''),
    status: String(first(value.status, 'scheduled') || 'scheduled').toLowerCase(),
    connectionId: String(connectionId || value.connectionName || value.connection_id || '')
  }
}

function listFrom(value) {
  const result = unwrapPayload(value)
  if (Array.isArray(result)) return result
  for (const key of ['meeting_info_list', 'meetings', 'items', 'data', 'results']) {
    if (Array.isArray(result?.[key])) return result[key]
    if (result?.[key] === null && (key === 'meeting_info_list' || key === 'meetings')) return []
  }
  if (Array.isArray(result?.data?.meeting_info_list)) return result.data.meeting_info_list
  if (result?.data?.meeting_info_list === null) return []
  if (Array.isArray(result?.data?.meetings)) return result.data.meetings
  if (Array.isArray(result?.data?.items)) return result.data.items
  return null
}

function nextToken(value) {
  const result = unwrapPayload(value)
  return first(result?.next_page_token, result?.nextPageToken, result?.page_token, result?.next?.page_token, result?.data?.next_page_token) || ''
}

function connectionKey(connection) {
  return String(first(connection.connectionName, connection.name, connection.id, connection.connection_id, connection.key, '') || '')
}

export function createTencentMeetingClient({ fetchImpl = globalThis.fetch, endpoint = DEFAULT_ENDPOINT, storage = globalThis.localStorage } = {}) {
  if (typeof fetchImpl !== 'function') throw Error('当前环境不支持腾讯会议连接器请求')
  const call = async (name, arguments_) => {
    const response = await fetchImpl(endpoint, { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' }, body: JSON.stringify({ jsonrpc: '2.0', id: Date.now(), method: 'tools/call', params: { name, arguments: arguments_ } }) })
    if (!response.ok) throw Error(`腾讯会议连接器请求失败（${response.status}）`)
    return extractResult(await response.text())
  }
  const getConnections = async () => {
    try {
      const result = await call('list_connections', { service: SERVICE })
      const raw = Array.isArray(result) ? result : result?.connections || result?.data?.connections || (Array.isArray(result?.data) ? result.data : [])
      const connections = raw.filter(Boolean).map(connection => ({ ...connection, key: connectionKey(connection) })).filter(connection => connection.key)
      const saved = storage?.getItem?.('yunying.tencentMeetingConnection') || ''
      const selectedConnection = connections.find(connection => connection.key === saved) || connections[0] || null
      if (selectedConnection?.key) storage?.setItem?.('yunying.tencentMeetingConnection', selectedConnection.key)
      return { status: connections.length ? 'ready' : 'not_connected', connections, selectedConnection }
    } catch (error) {
      return { status: 'error', connections: [], selectedConnection: null, error }
    }
  }
  const listMeetings = async ({ from, to, connectionId, pageToken = '' } = {}) => {
    const account = connectionId || (await getConnections()).selectedConnection?.key
    if (!account) return { meetings: [], nextPageToken: '', status: 'not_connected' }
    const meetings = []
    let nextPage = pageToken || ''
    const seenTokens = new Set()
    // get_user_meetings schema rejects start_time/end_time; filter the window client-side.
    const fromMs = from ? Date.parse(from) : NaN
    const toMs = to ? Date.parse(to) : NaN
    do {
      const result = await call('execute_action', { actionId: 'tencent_meeting_mcp.get_user_meetings', connectionName: account, input: { ...(nextPage ? { page_token: nextPage } : {}), page_size: 20, timezone: 'Asia/Shanghai' } })
      const page = listFrom(result)
      if (!page) throw Error('腾讯会议连接器返回了无法识别的数据')
      meetings.push(...page.map(item => normalizeMeeting(item, account)))
      const token = nextToken(result)
      if (!token || seenTokens.has(token)) break
      seenTokens.add(token)
      nextPage = token
    } while (nextPage)
    const filtered = meetings.filter(meeting => {
      if (!meeting.startAt) return true
      const startMs = Date.parse(meeting.startAt)
      if (Number.isNaN(startMs)) return true
      if (!Number.isNaN(fromMs) && startMs < fromMs) return false
      if (!Number.isNaN(toMs) && startMs >= toMs) return false
      return true
    })
    return { meetings: filtered, nextPageToken: '', status: 'ready', connectionId: account }
  }
  const getMeetingByCode = async (code, { connectionId } = {}) => {
    const account = connectionId || (await getConnections()).selectedConnection?.key
    if (!account) return null
    const result = await call('execute_action', { actionId: 'tencent_meeting_mcp.get_meeting_by_code', connectionName: account, input: { meeting_code: String(code).trim() } })
    const items = listFrom(result)
    const raw = (items || [])[0] || result?.meeting || result?.data?.meeting || result?.data || result
    if (!raw || typeof raw !== 'object') return null
    const meeting = normalizeMeeting(raw, account)
    return meeting.id || meeting.joinUrl || meeting.meetingCode ? meeting : null
  }
  return { getConnections, listMeetings, getMeetingByCode }
}

export function meetingIdentity(meeting) {
  return String(first(meeting.meetingId, meeting.meeting_id, meeting.joinUrl, meeting.meetingUrl, /^https?:\/\//i.test(meeting.location || '') ? meeting.location : '', meeting.id, `${meeting.title}|${meeting.startAt || meeting.date || ''}`))
}

export function mergeMeetings(localPlans = [], remoteMeetings = []) {
  const merged = new Map()
  for (const item of [...remoteMeetings, ...localPlans.filter(plan => plan.type === 'meeting')]) {
    const key = meetingIdentity(item)
    const existing = merged.get(key)
    if (!existing) { merged.set(key, { ...item, id: item.id || key, source: item.source || (remoteMeetings.includes(item) ? 'tencent' : 'local') }); continue }
    const preferred = item.source === 'local' || item.type === 'meeting' ? item : existing
    const fallback = preferred === item ? existing : item
    const localUrl = meetingUrl(preferred) || meetingUrl(existing) || meetingUrl(fallback)
    merged.set(key, { ...fallback, ...existing, ...item, title: preferred.title || fallback.title, joinUrl: preferred.joinUrl || item.joinUrl || localUrl, meetingUrl: preferred.meetingUrl || existing.meetingUrl || fallback.meetingUrl || localUrl, meetingCode: preferred.meetingCode || fallback.meetingCode, startAt: preferred.startAt || fallback.startAt, endAt: preferred.endAt || fallback.endAt })
  }
  return [...merged.values()].sort((a, b) => String(a.startAt || a.date || '').localeCompare(String(b.startAt || b.date || '')))
}
