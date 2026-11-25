import test from 'node:test'
import assert from 'node:assert/strict'
import { getTodayMeetings, getTodaySummary, getDueMeetingReminders, snoozeMeetingReminder, muteMeetingForToday } from '../app/meeting-reminders.js'

const now = new Date('2026-11-19T01:45:00.000Z')

test('today summary includes local meetings without a time and excludes canceled remote meetings', () => {
  const meetings = [
    { id: 'local-no-time', type: 'meeting', date: '2026-11-19', title: '无时间会议' },
    { id: 'cancelled', source: 'tencent', startAt: '2026-11-19T03:00:00.000Z', status: 'cancelled' },
    { id: 'active', source: 'tencent', startAt: '2026-11-19T03:00:00.000Z', endAt: '2026-11-19T04:00:00.000Z', status: 'scheduled' }
  ]
  assert.deepEqual(getTodayMeetings(meetings, now).map(meeting => meeting.id), ['active', 'local-no-time'])
  assert.equal(getTodaySummary(meetings, {}, now).meetings.length, 2)
})

test('uses Shanghai calendar day and includes a meeting still in progress across midnight', () => {
  const meetings = [{ id: 'overnight', source: 'tencent', startAt: '2026-11-18T15:30:00.000Z', endAt: '2026-11-19T02:30:00.000Z', status: 'scheduled' }]
  assert.deepEqual(getTodayMeetings(meetings, now).map(meeting => meeting.id), ['overnight'])
})

test('fires only the nearest due milestone and deduplicates by meeting and kind', () => {
  const meeting = { id: 'm1', source: 'tencent', startAt: '2026-11-19T02:00:00.000Z', endAt: '2026-11-19T03:00:00.000Z', status: 'scheduled' }
  const due = getDueMeetingReminders([meeting], {}, now)
  assert.deepEqual(due.map(item => item.kind), ['15m'])
  const state = { version: 1, days: { '2026-11-19': { 'm1:15m': true } } }
  assert.deepEqual(getDueMeetingReminders([meeting], state, now), [])
})

test('snooze schedules a reminder ten minutes later and mute suppresses the meeting for today', () => {
  const state = snoozeMeetingReminder({}, '2026-11-19', 'm1', now)
  const dueAt = new Date(state.days['2026-11-19']['m1:snooze']).getTime()
  assert.equal(dueAt, now.getTime() + 10 * 60_000)
  const muted = muteMeetingForToday(state, '2026-11-19', 'm1')
  assert.equal(muted.days['2026-11-19']['m1:muted'], true)
})
