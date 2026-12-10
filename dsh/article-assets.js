import { randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { extname, join } from 'node:path'

export const ASSET_URL_PREFIX = '/api/dsh-yunying-workbench/asset'
const MAX_IMAGE_BYTES = 10 * 1024 * 1024
const MAX_BASE64_CHARS = 14_000_000
const FETCH_TIMEOUT_MS = 20_000
const MIME_BY_EXT = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
}

export function isDurableAssetUrl(url, articleId) {
  if (typeof url !== 'string' || !url.startsWith(ASSET_URL_PREFIX)) return false
  try {
    const parsed = new URL(url, 'https://workbench.local')
    if (parsed.pathname !== ASSET_URL_PREFIX) return false
    if (articleId && parsed.searchParams.get('article') !== articleId) return false
    return !!parsed.searchParams.get('id')
  } catch {
    return false
  }
}

export function dataUrlFromBuffer(type, buffer) {
  if (!/^image\/(png|jpeg|gif|webp)$/.test(type)) throw Error('图片格式不支持')
  if (!Buffer.isBuffer(buffer) || !buffer.length) throw Error('图片内容为空')
  if (buffer.length > MAX_IMAGE_BYTES) throw Error('图片超过 10 MB')
  const data = buffer.toString('base64')
  if (data.length > MAX_BASE64_CHARS) throw Error('图片超过 10 MB')
  return `data:${type};base64,${data}`
}

export function parseDataUrl(value) {
  const match = /^data:(image\/(?:png|jpeg|gif|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(value || ''))
  if (!match || match[2].length > MAX_BASE64_CHARS) return null
  return { type: match[1], data: match[2] }
}

export async function saveAssetRecord({ root, articleId, type, data, save }) {
  if (!articleId) throw Error('文章 ID 无效')
  const parsed = parseDataUrl(`data:${type};base64,${data}`) || { type, data }
  if (!/^image\/(png|jpeg|gif|webp)$/.test(parsed.type)) throw Error('图片格式不支持')
  if (!parsed.data || parsed.data.length > MAX_BASE64_CHARS) throw Error('图片格式不支持或超过 10 MB')
  const id = randomUUID()
  const path = join(root, 'assets', articleId, `${id}.json`)
  await save(path, { type: parsed.type, data: parsed.data })
  return { id, url: `${ASSET_URL_PREFIX}?article=${articleId}&id=${id}`, type: parsed.type }
}

function mimeFromPathOrType(filePath, contentType) {
  const fromHeader = String(contentType || '').split(';')[0].trim().toLowerCase()
  if (/^image\/(png|jpeg|gif|webp)$/.test(fromHeader)) return fromHeader
  return MIME_BY_EXT[extname(filePath || '').toLowerCase()] || null
}

function normalizeFilePath(source) {
  const raw = String(source || '').trim()
  if (!raw) return ''
  if (raw.startsWith('file://')) {
    try { return decodeURIComponent(new URL(raw).pathname) } catch { return '' }
  }
  if (raw.startsWith('/') || /^[A-Za-z]:[\\/]/.test(raw)) return raw
  return ''
}

export async function ingestImageSource({ root, articleId, source, save, fetchImpl = globalThis.fetch }) {
  const value = String(source || '').trim()
  if (!value) throw Error('请提供图片路径、data URL 或 HTTP(S) 地址')

  const dataUrl = parseDataUrl(value)
  if (dataUrl) return saveAssetRecord({ root, articleId, type: dataUrl.type, data: dataUrl.data, save })

  if (isDurableAssetUrl(value, articleId)) return { url: value, reused: true }

  if (/^https?:\/\//i.test(value)) {
    if (typeof fetchImpl !== 'function') throw Error('当前环境无法下载网络图片')
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS)
    try {
      const response = await fetchImpl(value, { signal: controller.signal, redirect: 'follow' })
      if (!response.ok) throw Error(`下载图片失败（${response.status}）`)
      const mime = mimeFromPathOrType(value, response.headers.get('content-type'))
      if (!mime) throw Error('网络图片格式不支持')
      const buffer = Buffer.from(await response.arrayBuffer())
      const encoded = dataUrlFromBuffer(mime, buffer)
      const parsed = parseDataUrl(encoded)
      return saveAssetRecord({ root, articleId, type: parsed.type, data: parsed.data, save })
    } finally {
      clearTimeout(timer)
    }
  }

  const filePath = normalizeFilePath(value)
  if (!filePath) throw Error('图片来源无效，请提供本地绝对路径、data URL 或 HTTP(S) 地址')
  const buffer = await readFile(filePath)
  const mime = mimeFromPathOrType(filePath)
  if (!mime) throw Error('本地图片格式不支持，仅支持 png/jpeg/gif/webp')
  const encoded = dataUrlFromBuffer(mime, buffer)
  const parsed = parseDataUrl(encoded)
  return saveAssetRecord({ root, articleId, type: parsed.type, data: parsed.data, save })
}

function decodeHtmlAttr(value) {
  return String(value || '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
}

function encodeHtmlAttr(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

export async function persistHtmlImages(html, { root, articleId, save, fetchImpl = globalThis.fetch }) {
  if (typeof html !== 'string' || !html.includes('<img')) return { html, rewritten: 0, failed: [] }
  const failed = []
  let rewritten = 0
  const cache = new Map()
  const pattern = /(<img\b[^>]*?\bsrc\s*=\s*)(["'])(.*?)\2/gi
  let result = ''
  let lastIndex = 0
  let match
  while ((match = pattern.exec(html))) {
    result += html.slice(lastIndex, match.index)
    lastIndex = pattern.lastIndex
    const prefix = match[1]
    const quote = match[2]
    const original = decodeHtmlAttr(match[3])
    if (isDurableAssetUrl(original, articleId)) {
      result += prefix + quote + match[3] + quote
      continue
    }
    try {
      let next = cache.get(original)
      if (!next) {
        const ingested = await ingestImageSource({ root, articleId, source: original, save, fetchImpl })
        next = ingested.url
        cache.set(original, next)
      }
      rewritten += 1
      result += prefix + quote + encodeHtmlAttr(next) + quote
    } catch (error) {
      failed.push({ src: original.slice(0, 300), error: error.message })
      result += prefix + quote + match[3] + quote
    }
  }
  result += html.slice(lastIndex)
  return { html: result, rewritten, failed }
}
