import test from 'node:test'
import assert from 'node:assert/strict'
import { kuaishouSummary, mergeKuaishouSync } from '../services/shortvideo-engine/kuaishou-dashboard.mjs'

test('Kuaishou sync maps works and deduplicates the daily snapshot', () => {
  const account = { id: 'kuaishou-7', name: 'Old', platform: 'kuaishou' }
  const result = mergeKuaishouSync([account], [], [{ accountId: account.id, capturedAt: '2026-12-10T01:00:00Z', followerCount: 3 }], account, {
    ok: true,
    profile: { nickname: 'Creator', follower_count: 12, following_count: 4, aweme_count: 2 },
    works: [{ item_id: 'photo-1', desc: '第一条', like_count: 8, comment_count: 2, create_time: 1796788800 }],
  }, '2026-12-10T03:00:00Z')
  assert.equal(result.accounts[0].name, 'Creator')
  assert.equal(result.works[0].diggCount, 8)
  assert.equal(result.snapshots.length, 1)
  assert.equal(result.snapshots[0].followerCount, 12)
})

test('Kuaishou summary keeps unavailable play count empty', () => {
  const now = Date.parse('2026-12-10T04:00:00Z')
  const account = { id: 'kuaishou-7', name: 'Creator' }
  const summary = kuaishouSummary(account, [{ id: 'a', createTime: Math.floor(now / 1000), title: 'Clip', playCount: null, diggCount: 2, commentCount: 1 }], [], now)
  assert.equal(summary.fans, null)
  assert.equal(summary.bars.reduce((sum, count) => sum + count, 0), 1)
  assert.deepEqual(summary.rows[0].slice(1, 4), [null, 2, 1])
})

test('Kuaishou sync rejects incomplete upstream data', () => {
  assert.throws(() => mergeKuaishouSync([], [], [], { id: 'ks-1' }, { ok: true, works: [] }), /同步响应不完整/)
})
