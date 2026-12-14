import test from 'node:test'
import assert from 'node:assert/strict'
import { creatorHubSocialPlan } from '../services/shortvideo-engine/platform-social.mjs'

test('Kuaishou follows and fans use platform session directions', () => {
  assert.deepEqual(creatorHubSocialPlan('kuaishou', ['following']), {
    supported: true,
    directions: [{ kind: 'following', direction: 'following' }],
  })
  assert.deepEqual(creatorHubSocialPlan('kuaishou', ['fans']), {
    supported: true,
    directions: [{ kind: 'fans', direction: 'fan' }],
  })
})

test('Kuaishou private messages report unsupported without requesting Douyin auth', () => {
  const plan = creatorHubSocialPlan('kuaishou', ['messages'])
  assert.equal(plan.supported, true)
  assert.match(plan.message, /暂不支持私信同步/)
})

test('Xiaohongshu relation lists are explicitly unsupported on the web', () => {
  for (const kind of ['fans', 'following']) {
    const plan = creatorHubSocialPlan('xiaohongshu', [kind])
    assert.equal(plan.supported, false)
    assert.equal(plan.code, 'UNSUPPORTED_SOCIAL_LIST')
    assert.match(plan.message, /网页端不提供关注\/粉丝列表/)
  }
})

test('Xiaohongshu private messages have an explicit unsupported result', () => {
  const plan = creatorHubSocialPlan('xiaohongshu', ['messages'])
  assert.equal(plan.supported, false)
  assert.equal(plan.code, 'UNSUPPORTED_SOCIAL_DATA')
  assert.match(plan.message, /暂不支持私信同步/)
})

test('Other platforms remain on their existing social sync path', () => {
  assert.equal(creatorHubSocialPlan('douyin', ['fans']), null)
})

test('Video accounts expose an explicit relation-list limitation', () => {
  const relations = creatorHubSocialPlan('shipinhao', ['fans', 'following'])
  assert.equal(relations.supported, false)
  assert.equal(relations.code, 'UNSUPPORTED_SOCIAL_LIST')
  assert.match(relations.message, /视频号.*不提供.*粉丝.*列表/)
  const messages = creatorHubSocialPlan('shipinhao', ['messages'])
  assert.equal(messages.supported, false)
  assert.match(messages.message, /视频号.*私信/)
})
