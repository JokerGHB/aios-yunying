import { writeFile } from 'node:fs/promises'

// Small, bounded range requests also work on networks that stall large downloads.
export async function downloadRuntime(url, destination, { fetchFile = fetch, report = console.log } = {}) {
  const chunkSize = 256 * 1024
  async function part(start, end) {
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const response = await fetchFile(url, { headers: { Range: `bytes=${start}-${end}` }, signal: AbortSignal.timeout(30_000) })
        if (!response.ok) throw new Error(`Python 下载失败：HTTP ${response.status}`)
        const bytes = Buffer.from(await response.arrayBuffer())
        const range = /^bytes (\d+)-(\d+)\/(\d+)$/.exec(response.headers.get('content-range') || '')
        if (response.status === 206 && (!range || Number(range[1]) !== start || Number(range[2]) - start + 1 !== bytes.length)) {
          throw new Error('Python 下载分片范围不匹配')
        }
        return { bytes, total: range ? Number(range[3]) : bytes.length, partial: response.status === 206 }
      } catch (error) { if (attempt === 2) throw error }
    }
  }
  const first = await part(0, chunkSize - 1)
  if (!first.partial) {
    await writeFile(destination, first.bytes)
    return
  }
  if (first.total > 128 * 1024 * 1024 || first.total < first.bytes.length) throw new Error('Python 下载文件大小异常')
  const data = Buffer.alloc(first.total)
  first.bytes.copy(data)
  let cursor = first.bytes.length, completed = cursor, reported = 0
  await Promise.all(Array.from({ length: 6 }, async () => {
    while (cursor < first.total) {
      const start = cursor, end = Math.min(start + chunkSize, first.total) - 1
      cursor = end + 1
      const result = await part(start, end)
      if (!result.partial || result.total !== first.total || result.bytes.length !== end - start + 1) {
        throw new Error('Python 下载分片内容不匹配')
      }
      result.bytes.copy(data, start)
      completed += result.bytes.length
      if (completed - reported >= 5 * 1024 * 1024) {
        report(`Python 已下载 ${Math.round(completed / 1024 / 1024)} MB`)
        reported = completed
      }
    }
  }))
  await writeFile(destination, data)
}
