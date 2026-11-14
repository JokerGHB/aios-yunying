import { randomUUID } from 'node:crypto'

const TYPES = ['article', 'video', 'live', 'other', 'meeting']
const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/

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
  return { ...value, date, time, title, type, ...(type === 'meeting' ? { tasks: validateTasks(value.tasks || []) } : {}) }
}
