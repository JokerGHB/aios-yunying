import test from 'node:test'
import assert from 'node:assert/strict'
import { xiaohongshuSummary, mergeXiaohongshuSync } from '../services/shortvideo-engine/xiaohongshu-dashboard.mjs'

test('Xiaohongshu sync maps note interactions and deduplicates daily snapshot', () => {
  const account = { id: 'xhs-9', name: 'Old', platform: 'xiaohongshu' }
  const result = mergeXiaohongshuSync([account], [], [{ accountId: account.id, capturedAt: '2026-12-10T01:00:00Z', followerCount: 3 }], account, {
    ok: true,
    profile: { nickname: 'Creator', follower_count: 12, aweme_count: 2 },
    works: [{ item_id: 'note-1', desc: '笔记', like_count: 8, collect_count: 5, comment_count: 2, create_time: 1796788800 }],
  }, '2026-12-10T03:00:00Z')
  assert.equal(result.accounts[0].name, 'Creator')
  assert.equal(result.works[0].collectCount, 5)
  assert.equal(result.snapshots.length, 1)
  assert.equal(result.snapshots[0].followerCount, 12)
})

test('Xiaohongshu summary preserves unavailable view count', () => {
  const now = Date.parse('2026-12-10T04:00:00Z')
  const account = { id: 'xhs-9', name: 'Creator' }
  const summary = xiaohongshuSummary(account, [{ id: 'a', createTime: Math.floor(now / 1000), title: 'Note', playCount: null, diggCount: 2, commentCount: 1 }], [], now)
  assert.equal(summary.fans, null)
  assert.equal(summary.bars.reduce((sum, count) => sum + count, 0), 1)
  assert.deepEqual(summary.rows[0].slice(1, 4), [null, 2, 1])
})

test('Xiaohongshu sync rejects incomplete upstream data', () => {
  assert.throws(() => mergeXiaohongshuSync([], [], [], { id: 'xhs-1' }, { ok: true, works: [] }), /同步响应不完整/)
})
