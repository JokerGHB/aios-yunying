const isDateKey = value => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
}

export function normalizeMeetingReminderState(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value) || value.version !== 1 || !value.days || typeof value.days !== 'object' || Array.isArray(value.days)) throw Error('提醒状态无效')
  const days = Object.entries(value.days)
    .filter(([date, entries]) => isDateKey(date) && entries && typeof entries === 'object' && !Array.isArray(entries))
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-31)
  return { version: 1, days: Object.fromEntries(days) }
}
