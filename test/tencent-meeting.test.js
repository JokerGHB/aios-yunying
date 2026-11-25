import test from 'node:test'
import assert from 'node:assert/strict'
import { mergeMeetings, normalizeMeeting, createTencentMeetingClient } from '../app/tencent-meeting.js'

test('normalizes Tencent Meeting fields to stable workbench fields', () => {
  const meeting = normalizeMeeting({ subject: '周会', start_time: '2026-11-19T10:00:00+08:00', end_time: '2026-11-19T11:00:00+08:00', join_url: 'https://meeting.tencent.com/dm/abc', meeting_code: '123 456', meeting_id: 'm1', status: 'scheduled' }, 'account-1')
  assert.deepEqual(meeting, { id: 'm1', title: '周会', startAt: '2026-11-19T02:00:00.000Z', endAt: '2026-11-19T03:00:00.000Z', joinUrl: 'https://meeting.tencent.com/dm/abc', meetingCode: '123 456', status: 'scheduled', connectionId: 'account-1' })
})

test('merges a local linked meeting with its remote meeting once', () => {
  const meetings = mergeMeetings([{ id: 'local-1', type: 'meeting', source: 'local', title: '我的周会', meetingId: 'm1', date: '2026-11-19', time: '10:00' }], [{ id: 'm1', source: 'tencent', title: '周会', startAt: '2026-11-19T02:00:00.000Z', meetingCode: '123' }])
  assert.equal(meetings.length, 1)
  assert.equal(meetings[0].title, '我的周会')
})

test('uses the external link as the identity when a local plan has its own id', () => {
  const meetings = mergeMeetings(
    [{ id: 'local-1', type: 'meeting', title: '周会', meetingUrl: 'https://meeting.tencent.com/dm/abc', date: '2026-11-19', time: '10:00' }],
    [{ id: 'remote-1', source: 'tencent', title: '周会', joinUrl: 'https://meeting.tencent.com/dm/abc', startAt: '2026-11-19T02:00:00.000Z' }]
  )
  assert.equal(meetings.length, 1)
  assert.equal(meetings[0].id, 'local-1')
})

test('calls the MCP proxy with a dynamic selected connection and paginates', async () => {
  const requests = []
  const payloads = [
    { result: { structuredContent: { connections: [{ name: 'account-1' }] } } },
    { result: { structuredContent: { meetings: [{ meeting_id: 'm1', subject: '一', start_time: '2026-11-19T01:00:00Z' }], next_page_token: 'next' } } },
    { result: { structuredContent: { meetings: [{ meeting_id: 'm2', subject: '二', start_time: '2026-11-19T02:00:00Z' }] } } }
  ]
  const client = createTencentMeetingClient({ storage: { getItem: () => '', setItem() {} }, fetchImpl: async (_url, options) => { requests.push(JSON.parse(options.body)); return { ok: true, text: async () => JSON.stringify(payloads.shift()) } } })
  const result = await client.listMeetings({ from: '2026-11-19T00:00:00+08:00', to: '2026-11-26T00:00:00+08:00' })
  assert.equal(result.meetings.length, 2)
  assert.equal(requests[0].params.arguments.service, 'tencent_meeting_mcp')
  assert.equal(requests[1].params.arguments.connectionName, 'account-1')
  assert.equal(requests[2].params.arguments.input.page_token, 'next')
})

test('accepts SSE data frames and ignores a terminal DONE frame', async () => {
  const requests = []
  const client = createTencentMeetingClient({
    storage: { getItem: () => '', setItem() {} },
    fetchImpl: async (_url, options) => {
      requests.push(JSON.parse(options.body))
      const body = requests.length === 1
        ? 'data: {"result":{"structuredContent":{"connections":[{"name":"account-1"}]}}}\n\n'
        : 'data: {"result":{"structuredContent":{"meetings":[{"meeting_id":"m1"}]}}}\n\ndata: [DONE]\n\n'
      return { ok: true, text: async () => body }
    }
  })
  const result = await client.listMeetings({ from: '2026-11-19T00:00:00+08:00', to: '2026-11-20T00:00:00+08:00' })
  assert.equal(result.meetings[0].id, 'm1')
})

test('rejects an unrecognized meeting list payload instead of reporting an empty calendar', async () => {
  const payloads = [
    { result: { structuredContent: { connections: [{ name: 'account-1' }] } } },
    { result: { structuredContent: { unexpected: true } } }
  ]
  const client = createTencentMeetingClient({
    storage: { getItem: () => '', setItem() {} },
    fetchImpl: async () => ({ ok: true, text: async () => JSON.stringify(payloads.shift()) })
  })
  await assert.rejects(client.listMeetings({ from: '2026-11-19', to: '2026-11-20' }), /无法识别/)
})

test('returns null when a meeting code has no matching result', async () => {
  const payloads = [
    { result: { structuredContent: { connections: [{ name: 'account-1' }] } } },
    { result: { structuredContent: {} } }
  ]
  const client = createTencentMeetingClient({
    storage: { getItem: () => '', setItem() {} },
    fetchImpl: async () => ({ ok: true, text: async () => JSON.stringify(payloads.shift()) })
  })
  assert.equal(await client.getMeetingByCode('123 456'), null)
})
