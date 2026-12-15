import test from 'node:test'
import assert from 'node:assert/strict'
import { buildDashboard, captureWorkHistory } from '../services/shortvideo-engine/dashboard-data.mjs'

const day = (offset, now) => new Date(now - offset * 86400000).toISOString()

test('four-platform dashboard uses only selected real accounts and leaves missing metrics unknown', () => {
  const now = Date.parse('2026-12-14T12:00:00+08:00')
  const accounts = [
    { id: 'dy-a', platform: 'douyin', name: 'Douyin A', followerCount: 120, ready: true },
    { id: 'xhs-a', platform: 'xhs', name: 'XHS A', followerCount: 90, ready: true },
  ]
  const works = [
    { id: 'work-a', accountId: 'dy-a', platform: 'douyin', title: 'A', createTime: now - 86400000, playCount: 500, diggCount: 30, commentCount: 5, collectCount: 10, shareCount: 2 },
    { id: 'work-b', accountId: 'xhs-a', platform: 'xiaohongshu', title: 'B', createTime: now - 86400000, playCount: 300, diggCount: 20, commentCount: 4, collectCount: 8, shareCount: null },
  ]
  const snapshots = [
    { accountId: 'dy-a', capturedAt: day(2, now), followerCount: 110 },
    { accountId: 'dy-a', capturedAt: day(0, now), followerCount: 120 },
  ]
  let history = captureWorkHistory([], works, day(1, now))
  history = captureWorkHistory(history, works.map(work => ({ ...work, playCount: work.playCount + 100 })), day(0, now))
  const combined = buildDashboard({ accounts, works, snapshots, history }, { platform: 'all', days: 7 }, now)
  assert.equal(combined.accounts.length, 2)
  assert.equal(combined.summary.published, 2)
  assert.equal(combined.summary.fans, 210)
  assert.equal(combined.summary.netFans, null)
  assert.equal(combined.summary.shareCount, null)
  assert.equal(combined.daily.at(-1).playCount, 200)
  assert.equal(combined.daily.at(-1).interactions, null)

  const single = buildDashboard({ accounts, works, snapshots, history }, { platform: 'douyin', accountId: 'dy-a', days: 7 }, now)
  assert.equal(single.accounts.length, 1)
  assert.equal(single.summary.fans, 120)
  assert.equal(single.summary.published, 1)
})

test('dashboard rejects stale account filters rather than silently showing another account', () => {
  assert.throws(() => buildDashboard({ accounts: [], works: [] }, { platform: 'all', accountId: 'deleted' }), /账号已删除/)
})

test('work history stores measured platform snapshots only and is idempotent within one day', () => {
  const now = '2026-12-14T10:00:00.000Z'
  const works = [{ id: 'w1', accountId: 'a1', platform: 'douyin', playCount: 12, diggCount: null }]
  const first = captureWorkHistory([], works, now)
  const sameDay = captureWorkHistory(first, works, now)
  assert.equal(first.length, 1)
  assert.equal(sameDay.length, 1)
  assert.equal(first[0].diggCount, null)
})
