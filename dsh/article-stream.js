// Extract only completed article text fields from the nested JSON tool argument.
export function articlePreview(raw) {
  const match = /"article"\s*:\s*"/.exec(raw)
  if (!match) return []
  const start = match.index + match[0].length
  let end = start
  while (end < raw.length) {
    if (raw[end] === '"') break
    if (raw[end] === '\\') {
      if (end + 1 >= raw.length) break
      if (raw[end + 1] === 'u') {
        if (!/^[0-9a-f]{4}$/i.test(raw.slice(end + 2, end + 6))) break
        end += 6
      } else end += 2
    } else end++
  }
  let article
  try { article = JSON.parse(`"${raw.slice(start, end)}"`) } catch { return [] }
  const fields = []
  let i = 0
  function skip() { while (/\s/.test(article[i] || '') && i < article.length) i++ }
  function string() {
    if (article[i] !== '"') return undefined
    const begin = i++
    while (i < article.length) {
      if (article[i] === '\\') { i += 2; continue }
      if (article[i++] === '"') {
        try { return JSON.parse(article.slice(begin, i)) } catch { return undefined }
      }
    }
  }
  function value(path) {
    if (path.length > 100) return false
    skip()
    if (article[i] === '"') {
      const text = string(), key = path.at(-1)
      if (typeof text === 'string' && text.trim() && ((path.length === 1 && ['title', 'summary', 'theme'].includes(key)) || (path[0] === 'sections' && ['heading', 'text'].includes(key) && !path.includes('figures') && !path.includes('covers')))) fields.push({ kind: key, text })
      return text !== undefined
    }
    if (article[i] === '{') {
      i++; skip()
      while (i < article.length && article[i] !== '}') {
        const key = string(); if (key === undefined) return false
        skip(); if (article[i++] !== ':') return false
        if (!value([...path, key])) return false
        skip(); if (article[i] === ',') { i++; skip() } else break
      }
      if (article[i] !== '}') return false
      i++; return true
    }
    if (article[i] === '[') {
      i++; skip()
      let index = 0
      while (i < article.length && article[i] !== ']') {
        if (!value([...path, index++])) return false
        skip(); if (article[i] === ',') { i++; skip() } else break
      }
      if (article[i] !== ']') return false
      i++; return true
    }
    const primitive = /^(?:true|false|null|-?\d+(?:\.\d+)?)/.exec(article.slice(i))
    if (!primitive) return false
    i += primitive[0].length
    return true
  }
  value([])
  return fields
}
