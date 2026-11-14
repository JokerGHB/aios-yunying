import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const source = readFileSync(new URL('../dsh/index.js', import.meta.url), 'utf8')

test('all registered agent tools use the Yunying namespace', () => {
  const names = [...source.matchAll(/name:\s*'([^']+)'/g)].map((match) => match[1])
    .filter((name) => name.startsWith('content_') || name.startsWith('yunying_'))

  assert.ok(names.length > 0)
  assert.ok(names.every((name) => name.startsWith('yunying_')), `Unexpected tool names: ${names.join(', ')}`)
  assert.equal(new Set(names).size, names.length)
})

test('article generation stream listener follows the namespaced generation tool', () => {
  assert.match(source, /chunk\.name === 'yunying_wechat_generate'/)
  assert.match(source, /chunk\.name !== 'yunying_wechat_generate'/)
})
