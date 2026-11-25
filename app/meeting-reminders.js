const SHANGHAI = 'Asia/Shanghai'
const MINUTE = 60_000
const first = (...values) => values.find(value => value !== undefined && value !== null && value !== '')

export function localDateKey(value = new Date(), timeZone = SHANGHAI) {
  const date = value instanceof Date ? value : new Date(value)
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date)
}

function startTimestamp(meeting) {
  if (meeting.startAt) return new Date(meeting.startAt).getTime()
  if (meeting.date && meeting.time) return new Date(`${meeting.date}T${meeting.time}:00+08:00`).getTime()
  return NaN
}

function endTimestamp(meeting) {
  if (meeting.endAt) return new Date(meeting.endAt).getTime()
  if (meeting.date && meeting.endTime) return new Date(`${meeting.date}T${meeting.endTime}:00+08:00`).getTime()
  return NaN
}

function identity(meeting) {
  return String(first(meeting.meetingId, meeting.meeting_id, meeting.joinUrl, meeting.meetingUrl, /^https?:\/\//i.test(meeting.location || '') ? meeting.location : '', meeting.id, `${meeting.title || ''}|${meeting.startAt || meeting.date || ''}`))
}

function isCanceled(meeting) {
  return ['cancelled', 'canceled', 'ended', 'finished', 'completed', 'deleted'].includes(String(meeting.status || '').toLowerCase())
}

export function getTodayMeetings(meetings = [], now = new Date(), timeZone = SHANGHAI) {
  const today = localDateKey(now, timeZone)
  const nowMs = new Date(now).getTime()
  return meetings.filter(meeting => {
    if (!meeting || isCanceled(meeting)) return false
    const start = startTimestamp(meeting), end = endTimestamp(meeting)
    if (meeting.date === today) return true
    if (meeting.date) return Number.isFinite(start) && start <= nowMs && Number.isFinite(end) && end > nowMs
    return Number.isFinite(start) && (localDateKey(start, timeZone) === today || (start <= nowMs && Number.isFinite(end) && end > nowMs))
  }).sort((a, b) => (startTimestamp(a) || Number.MAX_SAFE_INTEGER) - (startTimestamp(b) || Number.MAX_SAFE_INTEGER))
}

export function getTodaySummary(meetings = [], state = {}, now = new Date(), timeZone = SHANGHAI) {
  const date = localDateKey(now, timeZone)
  const today = getTodayMeetings(meetings, now, timeZone)
  const seen = state?.days?.[date]?.summary
  return { date, meetings: today, shouldShow: today.length > 0 && !seen }
}

function dayState(state, date) {
  const days = state?.days && typeof state.days === 'object' ? state.days : {}
  return { version: 1, days: { ...days, [date]: { ...(days[date] || {}) } } }
}

export function markSummaryShown(state = {}, date) {
  const next = dayState(state, date)
  next.days[date].summary = true
  return next
}

export function snoozeMeetingReminder(state = {}, date, meetingId, now = new Date()) {
  const next = dayState(state, date)
  next.days[date][`${meetingId}:snooze`] = new Date(new Date(now).getTime() + 10 * MINUTE).toISOString()
  return next
}

export function muteMeetingForToday(state = {}, date, meetingId) {
  const next = dayState(state, date)
  next.days[date][`${meetingId}:muted`] = true
  return next
}

export function getDueMeetingReminders(meetings = [], state = {}, now = new Date(), timeZone = SHANGHAI) {
  const nowMs = new Date(now).getTime(), date = localDateKey(now, timeZone), day = state?.days?.[date] || {}, due = []
  for (const meeting of getTodayMeetings(meetings, now, timeZone)) {
    const id = identity(meeting), start = startTimestamp(meeting)
    if (!Number.isFinite(start) || day[`${id}:muted`]) continue
    const end = endTimestamp(meeting)
    if (Number.isFinite(end) && end <= nowMs) continue
    const delta = start - nowMs
    const milestones = delta <= 0 ? [['start', 0]] : delta <= 5 * MINUTE ? [['5m', 5]] : delta <= 15 * MINUTE ? [['15m', 15]] : []
    const snooze = day[`${id}:snooze`]
    if (snooze && new Date(snooze).getTime() <= nowMs && !day[`${id}:snooze:shown`]) milestones.push(['snooze', 10])
    const item = milestones.find(([kind]) => !day[`${id}:${kind}`])
    if (item) due.push({ meeting, meetingId: id, kind: item[0], minutes: item[1] })
  }
  return due
}

export function markReminderShown(state = {}, date, meetingId, kind) {
  const next = dayState(state, date)
  next.days[date][`${meetingId}:${kind}`] = true
  if (kind === 'snooze') next.days[date][`${meetingId}:snooze:shown`] = true
  return next
}
