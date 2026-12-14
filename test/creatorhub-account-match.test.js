import test from 'node:test'
import assert from 'node:assert/strict'
import { matchCreatorHubAccount } from '../services/shortvideo-engine/creatorhub-account-match.mjs'

test('matches a live duplicate by stable Kuaishou UID when linked row is invalid', () => {
  const match = matchCreatorHubAccount([
    { id: 2, platform: 'kuaishou', sec_uid: '3xewvruqcgpu4be', status: 'invalid' },
    { id: 11, platform: 'kuaishou', sec_uid: '3xewvruqcgpu4be', status: 'active' },
  ], { engineAccountId: 2, engineUid: '3xewvruqcgpu4be' })
  assert.equal(match.id, 11)
})
