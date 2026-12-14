import test from 'node:test'
import assert from 'node:assert/strict'
import { douyinSummary, mergeDouyinSync } from '../services/shortvideo-engine/douyin-dashboard.mjs'

test('Douyin sync upserts account works and keeps one measured snapshot per day', () => {
  const account = { id: 'dy-1', name: 'Old name', platform: 'douyin', followerCount: 10 }
  const oldWork = { id: 'old', accountId: account.id, platform: 'douyin' }
  const otherWork = { id: 'other', accountId: 'dy-2', platform: 'douyin' }
  const today = '2026-12-10T03:00:00.000Z'
  const previousSnapshot = { accountId: account.id, platform: 'douyin', capturedAt: '2026-12-10T01:00:00.000Z', followerCount: 9 }
  const result = mergeDouyinSync([account], [oldWork, otherWork], [previousSnapshot], account, {
    ok: true,
    profile: { nickname: 'Creator', followerCount: 12, awemeCount: 2 },
    works: [{ id: 'new', playCount: 100 }],
    snapshot: { followerCount: 12, awemeCount: 2, capturedAt: today },
  }, today)

  assert.deepEqual(result.works.map(work => work.id), ['other', 'old', 'new'])
  assert.equal(result.accounts[0].name, 'Creator')
  assert.equal(result.snapshots.length, 1)
  assert.equal(result.snapshots[0].followerCount, 12)
  assert.equal(result.synced, 2)
})

test('Douyin dashboard leaves unavailable metrics empty and computes seven-day publishing bars', () => {
  const now = Date.parse('2026-12-10T04:00:00.000Z')
  const account = { id: 'dy-1', name: 'Creator', awemeCount: 1 }
  const works = [{ id: 'a', createTime: Math.floor(now / 1000), title: 'Clip', playCount: null, diggCount: 3, commentCount: 2 }]
  const summary = douyinSummary(account, works, [], now)

  assert.equal(summary.fans, null)
  assert.equal(summary.bars.reduce((sum, count) => sum + count, 0), 1)
  assert.deepEqual(summary.rows[0].slice(1, 4), [null, 3, 2])
})

test('Douyin sync rejects incomplete responses without overwriting saved data', () => {
  assert.throws(() => mergeDouyinSync([], [], [], { id: 'dy-1' }, { ok: true, works: [] }), /同步响应不完整/)
})
