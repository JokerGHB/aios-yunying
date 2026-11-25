import { randomUUID } from 'node:crypto'

const TYPES = ['article', 'video', 'live', 'meeting', 'other']
const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/
const MEETING_CODE_PATTERN = /^\d[\d -]{2,79}$/
const MEETING_ID_PATTERN = /^[a-z0-9_-]{1,120}$/i

function optionalString(value, label, maxLength, pattern) {
  const text = String(value || '').trim()
  if (text.length > maxLength || (text && pattern && !pattern.test(text))) throw Error(`${label}无效`)
  return text
}

function validWebUrl(value, label) {
  const text = optionalString(value, label, 300)
  if (!text) return ''
  let url
  try { url = new URL(text) } catch { throw Error(`${label}无效`) }
  if (!['http:', 'https:'].includes(url.protocol)) throw Error(`${label}必须是 HTTP 或 HTTPS 链接`)
  return url.toString()
}

export function validateTasks(tasks) {
  if (!Array.isArray(tasks) || tasks.length > 100) throw Error('待办必须是最多 100 项的列表')
  return tasks.map((item) => {
    const title = String(item?.title || '').trim()
    if (!title || title.length > 200) throw Error('待办内容须为 1 至 200 字')
    return { ...item, id: typeof item.id === 'string' && /^[a-z0-9-]{1,80}$/i.test(item.id) ? item.id : randomUUID(), title, done: !!item.done }
  })
}

export function validatePlan(value) {
  const date = String(value?.date || '').trim()
  const title = String(value?.title || value?.text || value?.content || '').trim()
  if (!title || title.length > 200) throw Error('计划必须包含 1 至 200 字的名称')
  if (date) {
    const match = DATE_PATTERN.exec(date)
    const parsed = match && new Date(Date.UTC(+match[1], +match[2] - 1, +match[3]))
    if (!match || parsed.toISOString().slice(0, 10) !== date) throw Error('日期无效')
  }
  const time = String(value?.time || '').trim()
  if (time && !TIME_PATTERN.test(time)) throw Error('计划时间无效')
  const type = TYPES.includes(value?.type) ? value.type : 'other'
  const meetingUrl = validWebUrl(value?.meetingUrl || (type === 'meeting' && /^https?:\/\//i.test(String(value?.location || '')) ? value.location : ''), '会议链接')
  const joinUrl = validWebUrl(value?.joinUrl, '入会链接')
  const meetingCode = optionalString(value?.meetingCode, '会议号', 80, MEETING_CODE_PATTERN)
  const meetingId = optionalString(value?.meetingId, '腾讯会议 ID', 120, MEETING_ID_PATTERN)
  const endTime = String(value?.endTime || '').trim()
  if (endTime && !TIME_PATTERN.test(endTime)) throw Error('结束时间无效')
  const source = ['local', 'tencent'].includes(value?.source) ? value.source : 'local'
  const syncStatus = ['linked', 'unlinked', 'error'].includes(value?.syncStatus) ? value.syncStatus : (meetingId || joinUrl ? 'linked' : 'unlinked')
  return { ...value, date, time, title, type, meetingUrl, joinUrl, meetingCode, meetingId, endTime, timeZone: 'Asia/Shanghai', source, syncStatus, tasks: validateTasks(value.tasks || []) }
}
