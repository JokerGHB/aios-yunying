import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))

test('left article workbench exposes task progress and updates it on generation status changes', () => {
  const frontend = readFileSync(`${root}/app/wechat.js`, 'utf8')

  assert.match(frontend, /class="generation-progress"/)
  assert.match(frontend, /role="progressbar"/)
  assert.match(frontend, /generationProgress\.value\s*=\s*progressByStatus\[current\.status\]/)
  assert.match(frontend, /generationProgress\.setAttribute\('aria-valuetext', liveStatus\.textContent\)/)
  assert.match(frontend, /generationProgress\.hidden\s*=\s*\['failed', 'interrupted'\]\.includes\(current\.status\)/)
  assert.match(frontend, /withRetry/)
  assert.match(frontend, /setInterval\(pollDraft,2000\)/)
  assert.match(frontend, /draft\.kind==='format'&&activeCandidate\?\.id===draft\.id/)
})
