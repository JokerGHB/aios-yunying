import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import {
  ingestImageSource,
  isDurableAssetUrl,
  persistHtmlImages,
} from '../dsh/article-assets.js'

async function save(path, value) {
  await mkdir(dirname(path), { recursive: true })
  const temp = `${path}.${randomUUID()}.tmp`
  await writeFile(temp, JSON.stringify(value, null, 2))
  await rename(temp, path)
}

test('durable asset urls are detected only for workbench asset routes', () => {
  assert.equal(isDurableAssetUrl('/api/dsh-yunying-workbench/asset?article=a1&id=i1', 'a1'), true)
  assert.equal(isDurableAssetUrl('/api/dsh-yunying-workbench/asset?article=a1&id=i1', 'other'), false)
  assert.equal(isDurableAssetUrl('https://cdn.example/tmp.png', 'a1'), false)
})

test('ingestImageSource stores local files as durable assets', async () => {
  const root = mkdtempSync(join(tmpdir(), 'article-assets-'))
  const articleId = 'article-1'
  const imagePath = join(root, 'figure.png')
  // 1x1 PNG
  writeFileSync(imagePath, Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64'))
  try {
    const ingested = await ingestImageSource({ root, articleId, source: imagePath, save })
    assert.match(ingested.url, /^\/api\/dsh-yunying-workbench\/asset\?article=article-1&id=[a-z0-9-]+$/i)
    const id = new URL(ingested.url, 'https://local').searchParams.get('id')
    const stored = JSON.parse(await readFile(join(root, 'assets', articleId, `${id}.json`), 'utf8'))
    assert.equal(stored.type, 'image/png')
    assert.ok(stored.data.length > 20)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('persistHtmlImages rewrites temporary src values to durable asset urls', async () => {
  const root = mkdtempSync(join(tmpdir(), 'article-html-'))
  const articleId = 'article-2'
  const imagePath = join(root, 'cover.png')
  writeFileSync(imagePath, Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64'))
  const html = `<section><img src="${imagePath}" alt="图一"><img src="/api/dsh-yunying-workbench/asset?article=${articleId}&id=keep-me" alt="已入库"></section>`
  try {
    const result = await persistHtmlImages(html, { root, articleId, save })
    assert.equal(result.rewritten, 1)
    assert.equal(result.failed.length, 0)
    assert.match(result.html, /\/api\/dsh-yunying-workbench\/asset\?article=article-2&id=[a-z0-9-]+/i)
    assert.match(result.html, /id=keep-me/)
    assert.doesNotMatch(result.html, new RegExp(imagePath.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})

test('skill and system prompt require ask_user_question and image ingest', () => {
  const skill = readFileSync(new URL('../skills/create-wechat-article/SKILL.md', import.meta.url), 'utf8')
  const interaction = readFileSync(new URL('../skills/create-wechat-article/references/06-三步交互.md', import.meta.url), 'utf8')
  const backend = readFileSync(new URL('../dsh/index.js', import.meta.url), 'utf8')
  assert.match(skill, /ask_user_question/)
  assert.match(skill, /yunying_wechat_ingest_image/)
  assert.match(interaction, /ask_user_question/)
  assert.match(backend, /name: 'yunying_wechat_ingest_image'/)
  assert.match(backend, /MUST call ask_user_question/)
  assert.match(backend, /yunying_wechat_ingest_image/)
})
