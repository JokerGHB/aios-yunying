import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, resolve, sep } from 'node:path'
import { randomUUID } from 'node:crypto'
import { createHotTopics } from '../dsh/hot-topics.js'

const root = resolve('app')
const port = Number(process.env.PREVIEW_PORT || 8765)
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' }
let plans = []
let articles = [{ id: randomUUID(), title: '未命名文章', html: '', version: 0 }]
const hotTopics = createHotTopics()

createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://localhost:${port}`)
    if (url.pathname.startsWith('/api/dsh-yunying-workbench/')) {
      const route = url.pathname.split('/').pop()
      let body = ''
      for await (const chunk of req) body += chunk
      const data = body ? JSON.parse(body) : {}
      let result = { ok: true }
      if (route === 'hot-topics') result = await hotTopics({ refresh: url.searchParams.get('refresh') === '1' })
      else if (route === 'plans') {
        if (data.action === 'create') plans.push({ ...data.plan, id: randomUUID(), version: 0 })
        if (data.action === 'update') plans = plans.map(p => p.id === data.id ? { ...p, ...data.plan, version: p.version + 1 } : p)
        if (data.action === 'delete') plans = plans.filter(p => p.id !== data.id)
        result = req.method === 'GET' ? plans : result
      } else if (route === 'articles') {
        if (data.action === 'create') {
          result = { id: randomUUID(), title: '未命名文章', html: '', version: 0 }
          articles.unshift(result)
        } else result = articles
      } else if (route === 'article') {
        const article = articles.find(a => a.id === data.id)
        if (!article) throw new Error('文章不存在')
        if (data.action === 'save') Object.assign(article, data.data, { version: article.version + 1 })
        result = article
      } else if (route === 'video-task') {
        if (req.method === 'POST') throw new Error('浏览器预览不支持 AI 视频脚本生成，请在 DSH 中使用')
        result = null
      } else if (route === 'ai-draft' || route === 'exports' || route === 'candidates') result = []
      else if (route === 'generation-preview') result = null
      else if (route === 'asset') throw new Error('浏览器预览不支持图片上传')
      res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' })
      res.end(JSON.stringify(result))
      return
    }
    const path = resolve(root, `.${url.pathname === '/' ? '/index.html' : url.pathname}`)
    if (!path.startsWith(root + sep)) throw new Error('无效路径')
    const content = await readFile(path)
    res.writeHead(200, { 'content-type': `${types[extname(path)] || 'application/octet-stream'}; charset=utf-8`, 'cache-control': 'no-store' })
    res.end(content)
  } catch (error) {
    res.writeHead(404, { 'content-type': 'application/json; charset=utf-8' })
    res.end(JSON.stringify({ error: error.message }))
  }
}).listen(port, '127.0.0.1', () => console.log(`预览地址：http://127.0.0.1:${port}/`))
