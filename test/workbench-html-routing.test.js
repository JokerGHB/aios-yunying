import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))

test('workbench exposes a generic HTML submission tool for formatting and import skills', () => {
  const backend = readFileSync(`${root}/dsh/index.js`, 'utf8')

  assert.ok(/name: 'yunying_wechat_submit_html'/.test(backend))
  assert.ok(/taskId: \{ type: 'string'/.test(backend))
  assert.ok(/task\.status !== 'writing'/.test(backend))
  assert.ok(/recoveredFrom/.test(backend))
  assert.ok(/persistHtmlImages/.test(backend))
  assert.ok(/kind: 'format'/.test(backend))
  assert.ok(/article\.version \|\| 0/.test(backend))
  assert.ok(/article\.html \|\| ''/.test(backend))
  assert.ok(/const MAX_ARTICLE_HTML_LENGTH = 5_000_000/.test(backend))
  assert.equal((backend.match(/args\.html\.length > MAX_ARTICLE_HTML_LENGTH/g) || []).length, 2)
})

test('workbench routing sends document formatting results back to the left article preview', () => {
  const backend = readFileSync(`${root}/dsh/index.js`, 'utf8')
  const frontend = readFileSync(`${root}/app/wechat.js`, 'utf8')

  assert.ok(/Word|Markdown|PDF|HTML.*工作台|工作台.*HTML/.test(backend))
  assert.ok(/yunying_wechat_submit_html/.test(backend))
  assert.ok(/generation-frame/.test(frontend))
  assert.ok(/srcdoc/.test(frontend))
  assert.ok(/draft\.html|current\.html/.test(frontend))
  assert.ok(/withRetry/.test(frontend))
  assert.ok(/回写失败，已重试仍未成功/.test(frontend))
})
