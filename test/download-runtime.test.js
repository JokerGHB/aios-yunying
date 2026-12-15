import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { downloadRuntime } from '../scripts/download-runtime.mjs'

test('range download reconstructs exact bytes even when chunks complete out of order', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'easywork-download-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const data = Buffer.alloc(900_000)
  for (let i = 0; i < data.length; i++) data[i] = i % 251
  const file = join(root, 'runtime.gz')
  const attempts = new Map()
  await downloadRuntime('https://example.invalid/runtime', file, {
    report() {}, fetchFile: async (_, options) => {
      const [, first, last] = /bytes=(\d+)-(\d+)/.exec(options.headers.Range)
      const start = Number(first), end = Math.min(Number(last), data.length - 1)
      attempts.set(start, (attempts.get(start) || 0) + 1)
      if (start === 262144 && attempts.get(start) === 1) throw new Error('temporary disconnect')
      await new Promise(resolve => setTimeout(resolve, start === 262144 ? 10 : 1))
      return new Response(data.subarray(start, end + 1), { status: 206,
        headers: { 'content-range': `bytes ${start}-${end}/${data.length}` } })
    },
  })
  assert.deepEqual(await readFile(file), data)
  assert.equal(attempts.get(262144), 2)
})

test('download accepts servers without range support and rejects incorrect ranges', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'easywork-download-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const file = join(root, 'runtime.gz')
  await downloadRuntime('https://example.invalid/runtime', file, { fetchFile: async () => new Response('complete') })
  assert.equal(await readFile(file, 'utf8'), 'complete')
  await assert.rejects(downloadRuntime('https://example.invalid/runtime', file, {
    fetchFile: async () => new Response('wrong', { status: 206, headers: { 'content-range': 'bytes 10-14/50' } }),
  }), /范围不匹配/)
})
