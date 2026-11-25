import test from 'node:test'
import assert from 'node:assert/strict'
import { normalizeMeetingReminderState } from '../dsh/meeting-reminder-state.js'

test('normalizes reminder state and retains at most 31 valid calendar days', () => {
  const days = Object.fromEntries(Array.from({ length: 40 }, (_, index) => {
    const date = new Date(Date.UTC(2026, 9, 1 + index)).toISOString().slice(0, 10)
    return [date, { seen: true }]
  }))
  days.invalid = { ignored: true }
  const state = normalizeMeetingReminderState({ version: 1, days })

  assert.equal(state.version, 1)
  assert.equal(Object.keys(state.days).length, 31)
  assert.equal(state.days['2026-10-01'], undefined)
  assert.deepEqual(state.days['2026-11-09'], { seen: true })
})

test('rejects malformed reminder state', () => {
  assert.throws(() => normalizeMeetingReminderState([]), /提醒状态/)
  assert.throws(() => normalizeMeetingReminderState({ version: 2, days: {} }), /提醒状态/)
  assert.throws(() => normalizeMeetingReminderState({ version: 1, days: [] }), /提醒状态/)
})
