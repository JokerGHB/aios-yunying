import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))

test('monthly overview and quick insert expose all five plan categories', () => {
  const source = readFileSync(`${root}/app/calendar.js`, 'utf8')
  const categories = [
    ['article', '推文'],
    ['video', '视频'],
    ['live', '直播 / 活动'],
    ['meeting', '运营会议'],
    ['other', '其他'],
  ]

  for (const [type, label] of categories) {
    assert.ok(source.includes(`type: '${type}'`), `missing category type ${type}`)
    assert.ok(source.includes(`label: '${label}'`), `missing category label ${label}`)
  }
  assert.match(source, /data-quick="\$\{type\}"/)
  assert.match(source, /PLAN_CATEGORIES\.map/)
  assert.match(source, /monthly\.filter\(p => p\.type === type\)/)
})

test('calendar AI create instructions accept all five plan types', () => {
  const source = readFileSync(`${root}/dsh/index.js`, 'utf8')

  assert.match(source, /type: data\.type \|\| 'other'/)
  assert.match(source, /type\?:article\|video\|live\|meeting\|other/)
  assert.match(source, /'type', 'location'/)
  assert.match(source, /type article\/video\/live\/meeting\/other/)
})
