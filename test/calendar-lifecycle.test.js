import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))

test('calendar removes delegated listeners when the page is unmounted', () => {
  const source = readFileSync(`${root}/app/calendar.js`, 'utf8')

  assert.match(source, /const onClick\s*=\s*e\s*=>/)
  assert.match(source, /const onChange\s*=\s*e\s*=>/)
  assert.match(source, /root\.addEventListener\('click', onClick\)/)
  assert.match(source, /root\.addEventListener\('change', onChange\)/)
  assert.match(source, /createMeetingHub\(\{ root, api, getPlans:/)
  assert.match(source, /root\.removeEventListener\('click', onClick\)/)
  assert.match(source, /root\.removeEventListener\('change', onChange\)/)
})
