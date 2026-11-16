import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

test('article choices can be presented and submitted together, with partial answers validated atomically', () => {
  const dir = mkdtempSync(join(tmpdir(), 'article-choices-'))
  const state = join(dir, 'state.json')
  const script = resolve('skills/create-wechat-article/scripts/interaction.py')
  const run = (...args) => spawnSync('python3', [script, '--state', state, ...args], { encoding: 'utf8' })
  try {
    const started = JSON.parse(run('start', '人工智能').stdout)
    assert.deepEqual(started.steps.map(step => step.id), ['word_count_range', 'ai_image_prompts', 'theme'])
    const partial = JSON.parse(run('choose-many', '{"ai_image_prompts":false}').stdout)
    assert.deepEqual(partial.steps.map(step => step.id), ['word_count_range', 'theme'])
    const before = readFileSync(state, 'utf8')
    assert.notEqual(run('choose-many', '{"word_count_range":"500-800","theme":"invalid"}').status, 0)
    assert.equal(readFileSync(state, 'utf8'), before)
    const done = JSON.parse(run('choose-many', '{"word_count_range":"1000-1500","theme":"graphite-minimal"}').stdout)
    assert.equal(done.status, 'ready_to_write')
    assert.equal(done.request.ai_image_prompts, false)
    assert.equal(done.request.theme, 'graphite-minimal')
  } finally { rmSync(dir, { recursive: true, force: true }) }
})
