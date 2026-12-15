import Schema from '../vendor/schemastery/lib/index.cjs'
import { defineTool } from './tool.js'
import { randomUUID } from 'node:crypto'
import { mkdir, readFile, readdir, rename, writeFile } from 'node:fs/promises'
import { readdirSync } from 'node:fs'
import { dirname, extname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { articlePreview } from './article-stream.js'
import { ingestImageSource, parseDataUrl, persistHtmlImages, saveAssetRecord } from './article-assets.js'
import { validatePlan, validateTasks } from './calendar-data.js'
import { normalizeMeetingReminderState } from './meeting-reminder-state.js'
import { validateVideoResult } from './video-data.js'
import { createHotTopics } from './hot-topics.js'
import { createRuntimeManager } from './runtime-manager.js'
import { createPythonRuntime } from '../services/shortvideo-engine/python-runtime.mjs'

export const name = 'dsh-yunying-workbench'
export const inject = ['connection', 'tools', 'systemPrompt']
export const Config = Schema.object({ root: Schema.string().required() })
const APP = resolve(dirname(fileURLToPath(import.meta.url)), '../app')
const SKILL = resolve(APP, '../skills/create-wechat-article')
const VIDEO_SKILL = resolve(APP, '../skills/script-writing-studio')
const runFile = promisify(execFile)
const PREFIX = '/api/dsh-yunying-workbench'
const MAX_ARTICLE_HTML_LENGTH = 5_000_000
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' }
const json = (value, status = 200) => new Response(JSON.stringify(value), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } })
const validId = (id) => typeof id === 'string' && /^[a-z0-9-]{1,80}$/i.test(id)
async function load(path, fallback) {
  try { return JSON.parse(await readFile(path, 'utf8')) } catch (e) { if (e.code === 'ENOENT') return fallback; throw e }
}
async function save(path, value) {
  await mkdir(dirname(path), { recursive: true })
  const temp = `${path}.${randomUUID()}.tmp`
  await writeFile(temp, JSON.stringify(value, null, 2))
  await rename(temp, path)
}
export function apply(ctx, config) {
  const root = resolve(config.root)
  const calendar = join(root, 'calendar.json')
  const calendarContext = join(root, 'calendar-context.json')
  const articles = join(root, 'articles.json')
  const candidateFile = join(root, 'candidates.json')
  const activeArticleFile = join(root, 'active-article.json')
  const draftFile = join(root, 'ai-drafts.json')
  const generationFile = join(root, 'article-generations.json')
  const videoFile = join(root, 'video-task.json')
  const meetingReminderStateFile = join(root, 'meeting-reminder-state.json')
  const hotTopicsFile = join(root, 'hot-topics.json')
  const hotTopics = createHotTopics({ readCache: () => load(hotTopicsFile, null), writeCache: value => save(hotTopicsFile, value) })
  const runtime = createRuntimeManager({ root })
  const articleRuntime = createPythonRuntime({
    bundledRoot: resolve(APP, '../services/shortvideo-engine'),
    requirements: resolve(APP, '../services/shortvideo-engine/requirements-min.txt'),
    requireBundledBrowser: false,
  })
  const publishIndexFile = join(root, 'publish', 'tasks-index.json')
  const liveBySession = new Map()
  const liveByArticle = new Map()
  let queue = Promise.resolve()
  const exclusive = (fn) => { const result = queue.then(fn); queue = result.catch(() => {}); return result }
  const handlePublishDashboard = async (kind, action, req) => {
    const url = new URL(req.url)
    if (kind === 'publish' && action === 'upload' && req.method === 'POST') {
      await runtime.ensure('shortvideo')
      // Match CreatorHub's UploadFile path: forward the multipart stream directly
      // so large videos are written in chunks by the local engine instead of being
      // buffered as one giant ArrayBuffer in the workbench process.
      const body = req.body
      if (!body) throw Object.assign(new Error('上传请求没有文件内容'), { status: 400, code: 'EMPTY_UPLOAD' })
      return await runtime.proxy('shortvideo', 'POST', '/api/publish/upload', body, '', {
        stream: true,
        // Large videos are forwarded as a stream; give slow connections enough time
        // to finish without buffering the request in memory.
        timeoutMs: 30 * 60 * 1000,
        headers: {
          'content-type': req.headers.get('content-type') || 'application/octet-stream',
          ...(req.headers.get('content-length') ? { 'content-length': req.headers.get('content-length') } : {}),
        },
      })
    }
    const data = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) ? await req.json().catch(() => ({})) : {}
    if (kind === 'runtime') {
      if (action === 'status') return await runtime.status()
      if (action === 'ensure') {
        const result = await runtime.ensureAll()
        return { ok: result.errors.length === 0, ...result, status: await runtime.status() }
      }
      throw Object.assign(new Error('未知 runtime 动作'), { status: 404 })
    }
    if (kind === 'publish') {
      await runtime.ensure('shortvideo')
      if (action === 'accounts') {
        if (req.method === 'GET') return await runtime.proxy('shortvideo', 'GET', '/api/accounts', undefined, url.search)
        if (req.method === 'POST') return await runtime.proxy('shortvideo', 'POST', '/api/accounts', data)
      }
      if (action === 'upload-base64' && req.method === 'POST') {
        return await runtime.proxy('shortvideo', 'POST', '/api/publish/upload-base64', data)
      }
      if (action === 'account-delete' && req.method === 'DELETE') {
        if (!data.id) throw Object.assign(new Error('缺少账号 ID'), { status: 400 })
        return await runtime.proxy('shortvideo', 'DELETE', `/api/accounts/${encodeURIComponent(data.id)}`)
      }
      if (action === 'login-start' && req.method === 'POST') {
        return await runtime.proxy('shortvideo', 'POST', '/api/login/start', data)
      }
      if (action === 'login-status' && req.method === 'GET') {
        const id = url.searchParams.get('id')
        if (!id) throw Object.assign(new Error('缺少登录会话 id'), { status: 400 })
        return await runtime.proxy('shortvideo', 'GET', `/api/login/${encodeURIComponent(id)}/status`)
      }
      if (action === 'login-complete' && req.method === 'POST') {
        if (!data.id) throw Object.assign(new Error('缺少登录会话 id'), { status: 400 })
        return await runtime.proxy('shortvideo', 'POST', `/api/login/${encodeURIComponent(data.id)}/complete`, data)
      }
      if (action === 'tasks') {
        if (req.method === 'GET') return await runtime.proxy('shortvideo', 'GET', '/api/publish', undefined, url.search)
        if (req.method === 'POST') {
          const videoTask = data.videoTaskId ? await load(videoFile, null) : null
          const videoTags = videoTask?.result?.tags || []
          const payload = {
            platform: data.platform,
            account_id: data.account_id ?? data.accountId,
            media_type: data.media_type ?? data.mediaType,
            title: data.title || videoTask?.result?.title || videoTask?.topic || '',
            desc: data.desc || data.body || videoTask?.result?.script || '',
            topics: Array.isArray(data.topics)
              ? data.topics.join(',')
              : data.topics || (Array.isArray(videoTags) ? videoTags.join(',') : videoTags),
            visibility: data.visibility,
            allow_save: data.allow_save ?? data.allowSave,
            scheduled_at: data.scheduled_at ?? data.scheduledAt ?? null,
            media_paths: data.media_paths ?? data.mediaPaths ?? [],
            location: data.location || '',
            videoTaskId: data.videoTaskId || videoTask?.id || null,
          }
          const task = await runtime.proxy('shortvideo', 'POST', '/api/publish', payload)
          const index = await load(publishIndexFile, [])
          index.unshift({
            id: randomUUID(),
            engineTaskId: task.id,
            platform: task.platform,
            accountId: task.accountId,
            videoTaskId: payload.videoTaskId,
            title: task.title,
            status: task.status,
            createdAt: task.createdAt,
            updatedAt: task.updatedAt,
          })
          await save(publishIndexFile, index.slice(0, 500))
          return task
        }
        if (req.method === 'PUT' && data.id) {
          const { id, ...updates } = data
          return await runtime.proxy('shortvideo', 'PUT', `/api/publish/${encodeURIComponent(id)}`, updates)
        }
      }
      if (action === 'defaults') {
        if (req.method === 'GET') return await runtime.proxy('shortvideo', 'GET', '/api/publish/defaults')
        if (req.method === 'POST' || req.method === 'PUT') return await runtime.proxy('shortvideo', req.method, '/api/publish/defaults', data)
      }
      if (action === 'batches') {
        if (req.method === 'GET') return await runtime.proxy('shortvideo', 'GET', '/api/publish/batches', undefined, url.search)
        if (req.method === 'POST') return await runtime.proxy('shortvideo', 'POST', '/api/publish/batches', data)
      }
      if (action === 'batch' && data.id) {
        if (req.method === 'GET') return await runtime.proxy('shortvideo', 'GET', `/api/publish/batches/${encodeURIComponent(data.id)}`)
        if (req.method === 'POST' && data.op === 'run') return await runtime.proxy('shortvideo', 'POST', `/api/publish/batches/${encodeURIComponent(data.id)}/run`, {})
      }
      if (action === 'queue') return await runtime.proxy('shortvideo', 'GET', '/api/task-queue')
      if (action === 'run' && data.id) return await runtime.proxy('shortvideo', 'POST', `/api/publish/${encodeURIComponent(data.id)}/run-now`, {}, '', { timeoutMs: 30 * 60 * 1000 })
      if (action === 'cancel' && data.id) return await runtime.proxy('shortvideo', 'POST', `/api/publish/${encodeURIComponent(data.id)}/cancel`, {})
      if (action === 'delete' && data.id) {
        if (String(data.id).startsWith('batch-')) return await runtime.proxy('shortvideo', 'DELETE', `/api/publish/batches/${encodeURIComponent(data.id)}`)
        return await runtime.proxy('shortvideo', 'DELETE', `/api/publish/${encodeURIComponent(data.id)}`)
      }
      if (action === 'confirm' && req.method === 'POST' && data.id) return await runtime.proxy('shortvideo', 'POST', `/api/publish/${encodeURIComponent(data.id)}/confirm`, {})
      if (action === 'retry' && req.method === 'POST' && data.id) return await runtime.proxy('shortvideo', 'POST', `/api/publish/${encodeURIComponent(data.id)}/retry`, {})
      if (action === 'index') return await load(publishIndexFile, [])
      throw Object.assign(new Error('未知 publish 动作'), { status: 404 })
    }
    if (kind === 'dashboard') {
      if (action === 'four-platform-data' && req.method === 'GET') {
        await runtime.ensure('shortvideo')
        return await runtime.proxy('shortvideo', 'GET', '/api/dashboard/data', undefined, url.search)
      }
      if (action === 'shortvideo-overview') {
        await runtime.ensure('shortvideo')
        return await runtime.proxy('shortvideo', 'GET', '/api/overview/summary', undefined, url.search)
      }
      if (action === 'shortvideo-works') {
        await runtime.ensure('shortvideo')
        return await runtime.proxy('shortvideo', 'GET', '/api/account-works', undefined, url.search)
      }
      if (action === 'shortvideo-sync') {
        await runtime.ensure('shortvideo')
        return await runtime.proxy('shortvideo', 'POST', '/api/account-works/sync', data)
      }
      if (action === 'shortvideo-social') {
        await runtime.ensure('shortvideo')
        if (req.method === 'POST') return await runtime.proxy('shortvideo', 'POST', '/api/account-social/sync', data)
        return await runtime.proxy('shortvideo', 'GET', '/api/account-social', undefined, url.search)
      }
      if (action === 'shortvideo-monitors') {
        await runtime.ensure('shortvideo')
        const op = String(data.op || data.action || '').trim()
        if (req.method === 'GET') return await runtime.proxy('shortvideo', 'GET', '/api/monitors', undefined, url.search)
        if (req.method === 'POST' && (!op || op === 'create')) {
          return await runtime.proxy('shortvideo', 'POST', '/api/monitors', data)
        }
        if (!data.id) throw Object.assign(new Error('缺少监控 ID'), { status: 400 })
        if (op === 'run-now' || op === 'run') {
          return await runtime.proxy('shortvideo', 'POST', `/api/monitors/${encodeURIComponent(data.id)}/run-now`, {})
        }
        if (op === 'toggle') {
          return await runtime.proxy('shortvideo', 'POST', `/api/monitors/${encodeURIComponent(data.id)}/toggle`, {})
        }
        if (op === 'delete') {
          const withRecords = data.withRecords ? '?with_records=true' : ''
          return await runtime.proxy('shortvideo', 'DELETE', `/api/monitors/${encodeURIComponent(data.id)}${withRecords}`)
        }
        if (op === 'update' || req.method === 'PATCH') {
          return await runtime.proxy('shortvideo', 'PATCH', `/api/monitors/${encodeURIComponent(data.id)}`, data)
        }
        throw Object.assign(new Error('未知监控动作'), { status: 400 })
      }
      if (action === 'shortvideo-monitor-contents') {
        await runtime.ensure('shortvideo')
        return await runtime.proxy('shortvideo', 'GET', '/api/monitor-contents', undefined, url.search)
      }
      if (action === 'shortvideo-monitor-comments') {
        await runtime.ensure('shortvideo')
        return await runtime.proxy('shortvideo', 'GET', '/api/monitor-comments', undefined, url.search)
      }
      if (action === 'shortvideo-export') {
        await runtime.ensure('shortvideo')
        return await runtime.proxy('shortvideo', 'GET', '/api/export/report', undefined, url.search)
      }
      if (action === 'shortvideo-health') {
        await runtime.ensure('shortvideo')
        return await runtime.proxy('shortvideo', 'GET', '/api/work-health')
      }
      if (action.startsWith('gzh-')) {
        await runtime.ensure('gzh')
        const gzhAction = action.slice('gzh-'.length)
        const map = {
          status: ['GET', '/api/status'],
          overview: ['GET', '/api/overview'],
          matrix: ['GET', '/api/matrix'],
          users: ['GET', '/api/users'],
          articles: ['GET', '/api/articles'],
          messages: ['GET', '/api/messages'],
          report: ['GET', '/api/report'],
          'egress-ip': ['GET', '/api/egress-ip'],
        }
        if (gzhAction === 'sync' && req.method === 'POST') return await runtime.proxy('gzh', 'POST', '/api/sync', data)
        if (gzhAction === 'demo' && req.method === 'POST') return await runtime.proxy('gzh', 'POST', '/api/demo', data)
        if (gzhAction === 'accounts' && req.method === 'POST') return await runtime.proxy('gzh', 'POST', '/api/accounts', data)
        if (gzhAction === 'test' && req.method === 'POST') return await runtime.proxy('gzh', 'POST', '/api/test', data)
        const mapped = map[gzhAction]
        if (mapped) return await runtime.proxy('gzh', mapped[0], mapped[1], undefined, url.search)
      }
      throw Object.assign(new Error('未知 dashboard 动作'), { status: 404 })
    }
    throw Object.assign(new Error('未知模块'), { status: 404 })
  }
  const handle = async (route, req) => exclusive(async () => {
    const data = req.method === 'POST' ? await req.json() : {}
    if (route === 'health') return { ok: true }
    if (route === 'video-task') {
      if (req.method === 'GET') return await load(videoFile, null)
      const topic = typeof data.topic === 'string' ? data.topic.trim() : ''
      if (!topic || topic.length > 1000) throw Error('请输入有效的选题')
      const task = { id: randomUUID(), topic, status: 'pending', createdAt: new Date().toISOString() }
      await save(videoFile, task)
      return task
    }
    if (route === 'generation-preview' && req.method === 'GET') {
      const id = new URL(req.url).searchParams.get('id')
      if (!validId(id)) throw Error('文章 ID 无效')
      const live = liveByArticle.get(id)
      return live ? { id: live.id, status: live.status, fields: live.fields, message: live.message || '' } : null
    }
    if (route === 'calendar-context') {
      const date = String(data.selectedDate || '')
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10) !== date) throw Error('选中日期无效')
      await save(calendarContext, { selectedDate: date, updatedAt: new Date().toISOString() })
      return { ok: true }
    }
    if (route === 'meeting-reminder-state') {
      const fallback = { version: 1, days: {} }
      if (req.method === 'GET') return normalizeMeetingReminderState(await load(meetingReminderStateFile, fallback))
      const state = normalizeMeetingReminderState(data.state)
      await save(meetingReminderStateFile, state)
      return { ok: true }
    }
    if (route === 'candidates') {
      const state = await load(candidateFile, { pending: [], committed: [] })
      if (req.method === 'GET') return state.pending
      if (data.action === 'dismiss') { state.pending = state.pending.filter(item => item.id !== data.id); await save(candidateFile, state); return { ok: true } }
      const batch = state.pending.find(item => item.id === data.requestId)
      if (state.committed.includes(data.requestId)) return { ok: true, duplicate: true }
      if (!batch || !Array.isArray(data.candidates) || !data.candidates.length) throw Error('候选计划不存在或未选择计划')
      const chosen = data.candidates.map(validatePlan)
      const plans = await load(calendar, [])
      if (!plans.some(p => p.batchId === data.requestId)) {
        plans.push(...chosen.map(p => ({ ...p, id: randomUUID(), batchId: data.requestId, done: false, createdAt: new Date().toISOString() })))
        await save(calendar, plans)
      }
      state.pending = state.pending.filter(item => item.id !== data.requestId)
      state.committed.push(data.requestId)
      await save(candidateFile, state)
      return { ok: true }
    }
    if (route === 'plans') {
      let plans = await load(calendar, null)
      if (plans === null) {
        plans = [
          { id: randomUUID(), date: '2026-11-04', title: '发布《智能体运营指南》推文', type: 'article', done: true, example: true },
          { id: randomUUID(), date: '2026-11-13', title: '《重塑内容运营》推文', time: '18:00', type: 'article', done: false, example: true },
          { id: randomUUID(), date: '2026-11-18', title: '短视频内容策划', type: 'video', done: false, example: true }
        ]
        await save(calendar, plans)
      }
      if (req.method === 'GET') return plans
      if (data.action === 'create') {
        const p = validatePlan(data.plan || {})
        const plan = { ...p, id: randomUUID(), done: !!p.done, createdAt: new Date().toISOString() }
        plans.push(plan); await save(calendar, plans); return plan
      }
      const i = plans.findIndex((p) => p.id === data.id)
      if (i < 0) throw Error('计划不存在')
      if (data.action === 'delete') plans.splice(i, 1)
      else if (data.action === 'update') {
        if (data.expectedVersion !== undefined && data.expectedVersion !== (plans[i].version || 0)) throw Error('计划已发生变化，请刷新后重试')
        plans[i] = { ...validatePlan({ ...plans[i], ...data.plan }), id: data.id, version: (plans[i].version || 0) + 1, updatedAt: new Date().toISOString() }
      }
      else throw Error('操作无效')
      await save(calendar, plans); return { ok: true }
    }
    if (route === 'articles') {
      const list = await load(articles, [])
      if (req.method === 'GET') return list
      const article = { id: randomUUID(), title: '未命名文章', html: '', version: 0, updatedAt: new Date().toISOString() }
      list.unshift(article); await save(articles, list); await save(activeArticleFile, { id: article.id }); return article
    }
    if (route === 'article') {
      if (!validId(data.id)) throw Error('文章 ID 无效')
      const list = await load(articles, [])
      const i = list.findIndex((a) => a.id === data.id)
      if (i < 0) throw Error('文章不存在')
      if (data.action === 'get') { await save(activeArticleFile, { id: data.id }); return list[i] }
      if (data.action !== 'save') throw Error('操作无效')
      if (data.data.expectedVersion !== undefined && data.data.expectedVersion !== (list[i].version || 0)) throw Error('文章版本冲突，请重新载入后再保存')
      const incoming = { ...data.data }
      if (typeof incoming.html === 'string' && incoming.html.includes('<img')) {
        const persisted = await persistHtmlImages(incoming.html, { root, articleId: data.id, save })
        incoming.html = persisted.html
        if (persisted.failed.length) incoming.imagePersistWarnings = persisted.failed.map((item) => item.error).slice(0, 5)
      }
      list[i] = { ...list[i], ...incoming, id: data.id, version: (list[i].version || 0) + 1, updatedAt: new Date().toISOString() }
      delete list[i].expectedVersion
      await save(articles, list); return list[i]
    }
    if (route === 'asset' && req.method === 'POST') {
      if (!validId(data.id)) throw Error('文章 ID 无效')
      const list = await load(articles, [])
      if (!list.some(a => a.id === data.id)) throw Error('文章不存在')
      if (data.source) {
        const ingested = await ingestImageSource({ root, articleId: data.id, source: data.source, save })
        return { url: ingested.url }
      }
      const match = parseDataUrl(data.data || '')
      if (!match) throw Error('图片格式不支持或超过 10 MB')
      const saved = await saveAssetRecord({ root, articleId: data.id, type: match.type, data: match.data, save })
      return { url: saved.url }
    }
    if (route === 'asset' && req.method === 'GET') {
      const url = new URL(req.url), article = url.searchParams.get('article'), id = url.searchParams.get('id')
      if (!validId(article) || !validId(id)) throw Error('图片 ID 无效')
      const asset = await load(join(root, 'assets', article, `${id}.json`), null)
      if (!asset) throw Error('图片不存在')
      return { asset }
    }
    if (route === 'ai-draft') {
      const drafts = await load(draftFile, [])
      if (req.method === 'GET') return drafts.filter(item => item.articleId === new URL(req.url).searchParams.get('id'))
      if (data.action === 'apply') {
        const draft = drafts.find(item => item.id === data.id)
        if (!draft) throw Error('生成结果不存在')
        const list = await load(articles, []), index = list.findIndex(item => item.id === draft.articleId)
        if (index < 0) throw Error('目标文章不存在')
        const current = list[index]
        if ((current.version || 0) !== draft.baseVersion || current.html !== draft.baseHtml) throw Error('文章已在生成期间修改，请检查生成结果后手动处理')
        if (current.html) throw Error('文章已有内容，不能自动替换')
        list[index] = { ...current, title: draft.title || current.title, html: draft.html, version: (current.version || 0) + 1, updatedAt: new Date().toISOString() }
        await save(articles, list)
        await save(draftFile, drafts.filter(item => item.id !== data.id))
        return { ok: true, article: list[index] }
      }
      if (data.action === 'replace') {
        const draft = drafts.find(item => item.id === data.id)
        if (!draft) throw Error('生成结果不存在')
        const list = await load(articles, []), index = list.findIndex(item => item.id === draft.articleId)
        if (index < 0) throw Error('目标文章不存在')
        const current = list[index]
        if ((current.version || 0) !== data.expectedVersion) throw Error('文章版本冲突，请重新载入后再替换')
        if (current.html) await save(join(root, 'article-history', current.id, `${Date.now()}-${current.version || 0}-${randomUUID()}.json`), current)
        list[index] = { ...current, title: draft.title || current.title, html: draft.html, version: (current.version || 0) + 1, updatedAt: new Date().toISOString() }
        await save(articles, list)
        await save(draftFile, drafts.filter(item => item.id !== data.id))
        return { ok: true, article: list[index] }
      }
      if (data.action === 'apply-edit') {
        const draft = drafts.find(item => item.id === data.id && item.kind === 'edit')
        if (!draft) throw Error('AI 修改候选不存在')
        const list = await load(articles, []), index = list.findIndex(item => item.id === draft.articleId)
        if (index < 0) throw Error('目标文章不存在')
        const current = list[index]
        if ((current.version || 0) !== draft.baseVersion || data.expectedVersion !== draft.baseVersion) throw Error('文章已发生变化，请重新让 AI 基于当前稿修改')
        if (current.html) await save(join(root, 'article-history', current.id, `${Date.now()}-${current.version || 0}-${randomUUID()}.json`), current)
        list[index] = { ...current, html: draft.html, title: draft.title || current.title, version: (current.version || 0) + 1, updatedAt: new Date().toISOString() }
        await save(articles, list)
        await save(draftFile, drafts.filter(item => item.id !== data.id))
        return { ok: true, article: list[index] }
      }
      if (data.action === 'create-article') {
        const draft = drafts.find(item => item.id === data.id)
        if (!draft) throw Error('生成结果不存在')
        const list = await load(articles, []), article = { id: randomUUID(), title: draft.title || '未命名文章', html: draft.html, version: 1, updatedAt: new Date().toISOString(), generatedFrom: draft.id }
        list.unshift(article); await save(articles, list); await save(activeArticleFile, { id: article.id })
        await save(draftFile, drafts.filter(item => item.id !== data.id))
        return article
      }
      if (data.action !== 'dismiss') throw Error('操作无效')
      await save(draftFile, drafts.filter(item => item.id !== data.id)); return { ok: true }
    }
    if (route === 'exports' && req.method === 'GET') {
      const url = new URL(req.url), id = url.searchParams.get('id'), version = url.searchParams.get('version'), kind = url.searchParams.get('kind')
      if (!validId(id)) throw Error('文章 ID 无效')
      const base = join(root, 'article-versions', id)
      if (!version) {
        let versions = []; try { versions = await readdir(base) } catch (e) { if (e.code !== 'ENOENT') throw e }
        return versions.filter(validId)
      }
      if (!validId(version)) throw Error('版本无效')
      const dir = join(base, version, 'delivery'), files = await readdir(dir)
      const name = kind === 'json' ? 'article.json' : files.find(f => f.endsWith(({ markdown: '_原稿.md', html: '_排版.html', preview: '_预览.html' })[kind] || '\u0000'))
      if (!name || !files.includes(name)) throw Error('导出文件不存在')
      return { download: { name, data: (await readFile(join(dir, name))).toString('base64') } }
    }
    throw Error('此功能尚未接入')
  })
  ctx.tools.register(defineTool({
    name: 'yunying_video_skill',
    description: 'Read the script-writing-studio skill. Read SKILL.md and references/00-direct-video-script.md before writing a video script.',
    parameters: { file: { type: 'string', description: 'SKILL.md or a file under references/' } },
    output: { schema: { type: 'string' }, render: (_args, value) => [{ type: 'text', text: String(value) }] },
    async execute(args) {
      const file = String(args.file || 'SKILL.md')
      if (file !== 'SKILL.md' && !/^references\/[\w.-]+\.md$/.test(file)) throw Error('文件路径无效')
      return readFile(join(VIDEO_SKILL, file), 'utf8')
    }
  }))
  ctx.tools.register(defineTool({
    name: 'yunying_video_submit',
    description: 'Submit a completed video script, matching per-shot video prompts, and at least 5 related hashtag topics to the workbench. Use the exact task ID supplied in the request. result is JSON with script (complete plain text, ending with 标签话题推荐：...), shots (array of {duration, prompt}), and optional tags (array of hashtag strings); tags are also extracted from the script ending when omitted.',
    parameters: { taskId: { type: 'string', description: 'Video task ID' }, result: { type: 'string', description: 'JSON script, shots, and optional tags array' } },
    output: { schema: { type: 'string' }, render: (_args, value) => [{ type: 'text', text: String(value) }] },
    async execute(args) {
      const result = validateVideoResult(JSON.parse(args.result || '{}'))
      return exclusive(async () => {
        const task = await load(videoFile, null)
        if (!task || task.id !== args.taskId || task.status !== 'pending') throw Error('选题任务已变更，请重新生成')
        await save(videoFile, { ...task, ...result, status: 'complete', completedAt: new Date().toISOString() })
        return '脚本、分镜提示词和标签话题已写入视频创作流水线。'
      })
    }
  }))
  ctx.tools.register(defineTool({
    name: 'yunying_calendar_read',
    description: 'Read actual calendar plans before changing an existing plan or reporting pending tasks. Returns the current local date and time zone. Resolve relative dates using this context; ask when the target plan or date is ambiguous.',
    parameters: {},
    output: { schema: { type: 'string' }, render: (_args, value) => [{ type: 'text', text: String(value) }] },
    async execute() {
      return exclusive(async () => {
        const now = new Date(), date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
        const context = await load(calendarContext, {})
        return JSON.stringify({ today: date, selectedDate: context.selectedDate || null, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone, plans: await load(calendar, []) })
      })
    }
  }))
  ctx.tools.register(defineTool({
    name: 'yunying_calendar_write',
    description: 'Create an explicit calendar plan or manage tasks on an existing plan. The five plan types are article (推文), video (视频), live (直播 / 活动), meeting (运营会议), and other (其他). The title is required; date and other details are optional. Use create with JSON {title,type?:article|video|live|meeting|other,date?:YYYY-MM-DD,time?:HH:MM,endTime?:HH:MM,tasks?:[{title}],location?,meetingUrl?,meetingCode?,meetingId?,joinUrl?,participants?,notes?} or add_tasks with {id,tasks:[{title}]}; update with {id,version,changes:{title?,type?,date?,time?,endTime?,location?,meetingUrl?,meetingCode?,meetingId?,joinUrl?,participants?,notes?}}, task with {id,version,taskId,changes:{title?,done?}}, undo with {id,version,operationId}. Read the calendar first to identify existing plans and versions. Each requestId must be a unique stable ID for this action and reused on retry. Never invent optional information; ask if the target or requested date is ambiguous. Never use for speculation or unconfirmed destructive changes.',
    parameters: { operation: { type: 'string', description: 'create, add_tasks, update, task, or undo' }, data: { type: 'string', description: 'JSON operation data' }, requestId: { type: 'string', description: 'Unique request ID, reused for retries' } },
    output: { schema: { type: 'string' }, render: (_args, value) => [{ type: 'text', text: String(value) }] },
    async execute(args) {
      const data = JSON.parse(args.data || '{}'), requestId = String(args.requestId || '')
      if (!validId(requestId)) throw Error('请提供有效且唯一的请求 ID')
      return exclusive(async () => {
        const plans = await load(calendar, [])
        const prior = plans.find(p => (p.operations || []).some(op => op.id === requestId))
        if (prior) return JSON.stringify({ ok: true, duplicate: true, plan: prior })
        let plan
        if (args.operation === 'create') {
          plan = validatePlan({ ...data, type: data.type || 'other', tasks: data.tasks || [] })
          plan = { ...plan, id: randomUUID(), done: false, version: 1, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), operations: [{ id: requestId, kind: 'create', version: 1 }] }
          plans.push(plan)
        } else {
          const index = plans.findIndex(p => p.id === data.id)
          if (index < 0) throw Error('未找到目标计划，请先查询并确认')
          const old = plans[index]
          if (data.version !== undefined && data.version !== (old.version || 0)) throw Error('计划已发生变化，请重新查询')
          if (['update', 'task', 'undo'].includes(args.operation) && data.version === undefined) throw Error('修改前请查询计划版本')
          const before = { ...old }; delete before.operations
          plan = { ...old, tasks: [...(old.tasks || [])] }
          if (args.operation === 'add_tasks') plan.tasks = validateTasks([...plan.tasks, ...validateTasks(data.tasks)])
          else if (args.operation === 'update') {
            const changes = data.changes || {}
            plan = validatePlan({ ...plan, ...Object.fromEntries(['date', 'time', 'title', 'type', 'location', 'endTime', 'meetingUrl', 'meetingCode', 'meetingId', 'joinUrl', 'participants', 'notes'].filter(key => key in changes).map(key => [key, changes[key]])) })
          } else if (args.operation === 'task') {
            const i = plan.tasks.findIndex(task => task.id === data.taskId)
            if (i < 0) throw Error('未找到目标待办')
            const changes = data.changes || {}, task = { ...plan.tasks[i] }
            if ('title' in changes) task.title = changes.title
            if ('done' in changes) task.done = !!changes.done
            plan.tasks[i] = validateTasks([task])[0]
          } else if (args.operation === 'undo') {
            const last = (old.operations || []).at(-1)
            if (!last || last.id !== data.operationId || last.version !== old.version) throw Error('记录已变化，无法直接撤销，请检查当前内容')
            if (last.kind === 'create') { plans.splice(index, 1); await save(calendar, plans); return JSON.stringify({ ok: true, removed: old.id }) }
            plan = { ...last.before, operations: old.operations }
          } else throw Error('不支持的日历操作')
          plan = { ...plan, version: (old.version || 0) + 1, updatedAt: new Date().toISOString(), operations: [...(old.operations || []), { id: requestId, kind: args.operation, before, version: (old.version || 0) + 1 }].slice(-30) }
          plans[index] = plan
        }
        await save(calendar, plans)
        return JSON.stringify({ ok: true, operationId: requestId, plan })
      })
    }
  }))
  ctx.tools.register(defineTool({
    name: 'yunying_calendar_propose',
    description: 'Propose calendar plans for the content workbench. This never writes plans; the user confirms them in the calendar UI. Input is JSON array with required title, optional type article/video/live/meeting/other, optional date YYYY-MM-DD, optional time HH:MM. Ask the user about ambiguous dates before calling.',
    parameters: { plans: { type: 'string', description: 'JSON array of proposed plans' } },
    output: { schema: { type: 'string' }, render: (_args, value) => [{ type: 'text', text: String(value) }] },
    async execute(args) {
      const items = JSON.parse(args.plans)
      if (!Array.isArray(items) || !items.length || items.length > 50) throw Error('请提供 1 至 50 条计划')
      const batch = { id: randomUUID(), plans: items.map(validatePlan), createdAt: new Date().toISOString() }
      await exclusive(async () => { const state = await load(candidateFile, { pending: [], committed: [] }); state.pending.push(batch); await save(candidateFile, state) })
      return '候选计划已送到运营日历，请在工作台检查并点击确认；尚未写入正式日历。'
    }
  }))
  ctx.tools.register(defineTool({
    name: 'yunying_wechat_skill',
    description: 'Read instructions for creating a WeChat article in the content workbench. Call with file SKILL.md first, then read relevant reference files. The skill contains required three-step interaction and article.json format.',
    parameters: { file: { type: 'string', description: 'SKILL.md or a relative path under references/ or scripts/' } },
    output: { schema: { type: 'string' }, render: (_args, value) => [{ type: 'text', text: String(value) }] },
    async execute(args) {
      const file = String(args.file || 'SKILL.md')
      if (file !== 'SKILL.md' && !/^(references|scripts)\/[\w\u4e00-\u9fff./-]+$/.test(file)) throw Error('文件路径无效')
      const path = resolve(SKILL, file)
      if (!path.startsWith(`${SKILL}/`)) throw Error('文件路径无效')
      const content = await readFile(path, 'utf8')
      if (content.length > 100000) throw Error('文件过长，请读取更具体的参考资料')
      return content
    }
  }))
  ctx.tools.register(defineTool({
    name: 'yunying_wechat_read_current',
    description: 'Read the current editable article from the content workbench. Use this before revising an existing WeChat article; return the latest title, HTML, article id, and version. Never use the original generated article.json as the current edit source.',
    parameters: {},
    output: { schema: { type: 'string' }, render: (_args, value) => [{ type: 'text', text: String(value) }] },
    async execute() {
      return exclusive(async () => {
        const active = await load(activeArticleFile, null), list = await load(articles, []), article = list.find(item => item.id === active?.id)
        if (!article) throw Error('请先在公众号页面打开一篇文章')
        const result = { articleId: article.id, version: article.version || 0, title: article.title || '', html: article.html || '' }
        if (result.html.length > 100000) throw Error('当前文章过长，无法通过会话完整传递；请在左侧选中需要修改的部分后再尝试')
        return JSON.stringify(result)
      })
    }
  }))
  ctx.tools.register(defineTool({
    name: 'yunying_wechat_ingest_image',
    description: 'Persist a generated or local image into the current WeChat article asset store and return a durable workbench asset URL. Always call this before embedding AI-generated images into article HTML. Accepts a local absolute file path, file:// URL, data URL, or HTTP(S) image URL. Do not leave session-temp paths or short-lived CDN links in the left editor HTML.',
    parameters: {
      source: { type: 'string', description: 'Local absolute image path, file:// URL, data URL, or HTTP(S) image URL' },
      articleId: { type: 'string', description: 'Optional article id; defaults to the article currently open in the workbench' },
    },
    output: { schema: { type: 'string' }, render: (_args, value) => [{ type: 'text', text: String(value) }] },
    async execute(args) {
      return exclusive(async () => {
        const list = await load(articles, [])
        let articleId = validId(args.articleId) ? args.articleId : null
        if (!articleId) {
          const active = await load(activeArticleFile, null)
          articleId = active?.id || null
        }
        if (!validId(articleId) || !list.some((item) => item.id === articleId)) throw Error('请先在公众号页面打开一篇文章')
        const ingested = await ingestImageSource({ root, articleId, source: args.source, save })
        return JSON.stringify({ articleId, url: ingested.url, message: '图片已写入工作台永久素材，请仅使用返回的 url 嵌入 HTML。' })
      })
    }
  }))
  ctx.tools.register(defineTool({
    name: 'yunying_wechat_propose_edit',
    description: 'Submit a complete replacement HTML candidate after reading the current article with yunying_wechat_read_current. The candidate is shown in the workbench for confirmation and never replaces content automatically. Any non-durable image URLs in the HTML are ingested into workbench assets before delivery.',
    parameters: { title: { type: 'string', description: 'Updated article title' }, html: { type: 'string', description: 'Complete edited article HTML, based on the current editable article' } },
    output: { schema: { type: 'string' }, render: (_args, value) => [{ type: 'text', text: String(value) }] },
    async execute(args) {
      if (typeof args.html !== 'string' || !args.html.trim() || args.html.length > MAX_ARTICLE_HTML_LENGTH) throw Error('修改结果为空或超过 5 MB')
      return exclusive(async () => {
        const active = await load(activeArticleFile, null), list = await load(articles, []), article = list.find(item => item.id === active?.id)
        if (!article) throw Error('请先在公众号页面打开一篇文章')
        const persisted = await persistHtmlImages(args.html, { root, articleId: article.id, save })
        const drafts = await load(draftFile, []), id = randomUUID()
        drafts.push({ id, kind: 'edit', articleId: article.id, title: String(args.title || article.title || '').slice(0, 200), html: persisted.html, baseVersion: article.version || 0, baseHtml: article.html || '', autoApply: false, createdAt: new Date().toISOString(), imagePersist: { rewritten: persisted.rewritten, failed: persisted.failed } })
        await save(draftFile, drafts)
        const warn = persisted.failed.length ? `；有 ${persisted.failed.length} 张图片未能持久化` : ''
        return `AI 修改候选已送达左侧文章 ${article.title || '未命名文章'}，当前内容未更改。请用户确认后再应用。候选编号：${id}${warn}`
      })
    }
  }))
  ctx.tools.register(defineTool({
    name: 'yunying_wechat_submit_html',
    description: 'Submit the final HTML produced by any WeChat writing, formatting, Word import, Markdown import, or gzh-design skill to the article captured by yunying_wechat_start. Always call yunying_wechat_start first so the result remains bound to the original article if the user switches articles. If the task is missing or already finished, this tool recovers by binding a fresh writing task to the current/original article. The HTML is shown as a left-side candidate preview and never silently replaces existing content. Non-durable image URLs are ingested into workbench assets before delivery.',
    parameters: { taskId: { type: 'string', description: 'Task id returned by yunying_wechat_start' }, title: { type: 'string', description: 'Article title' }, html: { type: 'string', description: 'Complete final article HTML' } },
    output: { schema: { type: 'string' }, render: (_args, value) => [{ type: 'text', text: String(value) }] },
    async execute(args) {
      if (typeof args.html !== 'string' || !args.html.trim() || args.html.length > MAX_ARTICLE_HTML_LENGTH) throw Error('HTML 为空或超过 5 MB')
      return exclusive(async () => {
        const tasks = await load(generationFile, [])
        let task = validId(args.taskId) ? tasks.find(item => item.id === args.taskId) : null
        let recovered = false
        if (!task || task.status !== 'writing') {
          const list = await load(articles, [])
          const active = await load(activeArticleFile, null)
          const article = list.find(item => item.id === (task?.articleId || active?.id))
          if (!article) throw Error('请先在公众号页面打开一篇文章，并调用 yunying_wechat_start')
          task = { id: randomUUID(), articleId: article.id, baseVersion: article.version || 0, baseHtml: article.html || '', status: 'writing', createdAt: new Date().toISOString(), recoveredFrom: validId(args.taskId) ? args.taskId : null }
          tasks.push(task)
          recovered = true
          const live = liveByArticle.get(article.id)
          if (live) { live.id = task.id; live.status = 'writing'; live.message = '已自动恢复排版任务并继续回写。' }
        }
        const list = await load(articles, []), article = list.find(item => item.id === task.articleId)
        if (!article) throw Error('原目标文章不存在')
        const persisted = await persistHtmlImages(args.html, { root, articleId: article.id, save })
        const drafts = await load(draftFile, []), id = randomUUID()
        drafts.push({ id, taskId: task.id, kind: 'format', articleId: article.id, title: String(args.title || article.title || '').slice(0, 200), html: persisted.html, baseVersion: task.baseVersion, baseHtml: task.baseHtml, autoApply: false, createdAt: new Date().toISOString(), imagePersist: { rewritten: persisted.rewritten, failed: persisted.failed } })
        await save(draftFile, drafts)
        task.status = 'complete'; task.completedAt = new Date().toISOString(); await save(generationFile, tasks)
        const live = liveByArticle.get(article.id); if (live?.id === task.id) live.status = 'complete'
        const warn = persisted.failed.length ? `；有 ${persisted.failed.length} 张图片未能持久化` : ''
        const recoverNote = recovered ? '（原任务已结束，已自动恢复绑定后回写）' : ''
        return `HTML 排版结果已送达左侧文章 ${article.title || '未命名文章'} 的候选预览，当前内容未更改。候选编号：${id}${recoverNote}${warn}`
      })
    }
  }))
  ctx.tools.register(defineTool({
    name: 'yunying_wechat_start',
    description: 'Start a WeChat article generation or formatting task before writing. This captures the article currently open in the workbench and its exact version. Use the returned task id in yunying_wechat_generate so results remain bound to the original article even if the user switches articles.',
    parameters: {},
    output: { schema: { type: 'string' }, render: (_args, value) => [{ type: 'text', text: String(value) }] },
    async execute(_args, exec) {
      return exclusive(async () => {
        const active = await load(activeArticleFile, null), list = await load(articles, [])
        const article = list.find(item => item.id === active?.id)
        if (!article) throw Error('请先在公众号页面打开一篇文章')
        const task = { id: randomUUID(), articleId: article.id, baseVersion: article.version || 0, baseHtml: article.html || '', status: 'writing', createdAt: new Date().toISOString() }
        const tasks = await load(generationFile, []); tasks.push(task); await save(generationFile, tasks)
        const sessionId = exec?.agent?.session?.id || exec?.agent?.id
        if (sessionId) {
          const previousSession = liveBySession.get(sessionId)
          if (previousSession) { previousSession.status = 'interrupted'; previousSession.message = '已开始新的文章任务，原文章未改变。' }
          const previous = liveByArticle.get(article.id)
          if (previous?.sessionId && liveBySession.get(previous.sessionId) === previous) liveBySession.delete(previous.sessionId)
          const live = { id: task.id, articleId: article.id, sessionId, status: 'preparing', fields: [], calls: new Map(), attemptId: null }
          liveBySession.set(sessionId, live); liveByArticle.set(article.id, live)
        }
        return JSON.stringify({ id: task.id, status: task.status, message: '任务已绑定当前文章。请在本轮完成写作后，将该 task id 传给 yunying_wechat_generate。' })
      })
    }
  }))
  ctx.tools.register(defineTool({
    name: 'yunying_wechat_generate',
    description: 'Generate a WeChat article from the complete article.json defined by the create-wechat-article skill. First call yunying_wechat_start and pass its task id here. Only use after the user has answered all three required choices.',
    parameters: { taskId: { type: 'string', description: 'Task id returned by yunying_wechat_start' }, article: { type: 'string', description: 'Complete article.json as a JSON string' } },
    output: { schema: { type: 'string' }, render: (_args, value) => [{ type: 'text', text: String(value) }] },
    async execute(args) {
      const payload = JSON.parse(args.article)
      if (!validId(args.taskId)) throw Error('请先调用 yunying_wechat_start 并提供返回的任务 ID')
      if (!payload.word_count_range || typeof payload.ai_image_prompts !== 'boolean' || !payload.theme || !payload.user_theme) throw Error('文章 JSON 缺少三步选择或主题')
      const task = await exclusive(async () => {
        const tasks = await load(generationFile, []), current = tasks.find(item => item.id === args.taskId)
        if (!current) throw Error('公众号创作任务不存在，请重新开始')
        if (current.status !== 'writing') throw Error('该任务已生成或失败，请重新开始创作')
        current.status = 'formatting'; current.title = payload.title || ''; await save(generationFile, tasks); return current
      })
      const live = liveByArticle.get(task.articleId)
      if (live?.id === task.id) live.status = 'formatting'
      const version = task.id, dir = join(root, 'article-versions', task.articleId, version)
      await mkdir(dir, { recursive: true }); const input = join(dir, 'article.json'); await save(input, payload)
      const delivery = join(dir, 'delivery')
      try {
        await articleRuntime.ensure()
        await runFile(articleRuntime.python, [join(SKILL, 'scripts/build_article.py'), input, '--output-dir', delivery], {
          timeout: 120000, maxBuffer: 1024 * 1024, env: articleRuntime.env, windowsHide: true,
        })
      }
      catch (e) {
        if (live?.id === task.id) { live.status = 'failed'; live.message = '排版失败，请在对话中查看原因并重试。' }
        await exclusive(async () => { const tasks = await load(generationFile, []), current = tasks.find(item => item.id === task.id); if (current) { current.status = 'failed'; current.error = String(e.stderr || e.message).slice(0, 1000); current.failedAt = new Date().toISOString(); await save(generationFile, tasks) } })
        throw Error(`文章排版失败：${String(e.stderr || e.message).slice(0, 4000)}`)
      }
      const files = await readdir(delivery)
      const layout = files.find(f => f.endsWith('_排版.html'))
      if (!layout) throw Error('生成脚本未输出排版 HTML')
      const rawHtml = await readFile(join(delivery, layout), 'utf8')
      const persisted = await persistHtmlImages(rawHtml, { root, articleId: task.articleId, save })
      await exclusive(async () => {
        const list = await load(articles, []), article = list.find(item => item.id === task.articleId)
        if (!article) throw Error('目标文章不存在，生成文件已保留')
        const unchanged = (article.version || 0) === task.baseVersion && (article.html || '') === task.baseHtml
        const drafts = await load(draftFile, [])
        drafts.push({ id: version, taskId: task.id, articleId: task.articleId, title: payload.title || '', html: persisted.html, baseVersion: task.baseVersion, baseHtml: task.baseHtml, autoApply: unchanged && !task.baseHtml, createdAt: new Date().toISOString(), imagePersist: { rewritten: persisted.rewritten, failed: persisted.failed } })
        await save(draftFile, drafts)
        const tasks = await load(generationFile, []), current = tasks.find(item => item.id === task.id)
        if (current) { current.status = 'complete'; current.completedAt = new Date().toISOString() }
        await save(generationFile, tasks)
      })
      if (live?.id === task.id) live.status = 'complete'
      const warn = persisted.failed.length ? `有 ${persisted.failed.length} 张图片未能持久化，请检查后重试。` : ''
      return `公众号文章已生成并发送到左侧工作台。空白且未变更的文章会自动显示；已有内容或发生修改时会保留现稿并等待用户选择。${warn}`
    }
  }))
  ctx.systemPrompt.section({ name: 'tool:yunying-workbench', order: 131, text: 'The operations calendar has exactly five plan types: article (推文), video (视频), live (直播 / 活动), meeting (运营会议), and other (其他). For any calendar plan, call yunying_calendar_read before changing an existing plan or reporting pending tasks. The title is required; date and other details are optional. Resolve relative dates using the returned local date and time zone, and ask when the date or target is ambiguous. When the user clearly requests a plan, create it with yunying_calendar_write using the explicitly requested type; do not default every plan to meeting. If the user proposes multiple plans or a non-explicit schedule, use yunying_calendar_propose with the correct type for each candidate. Report the exact date or that it is unset, and operation ID for undo. Add or update explicitly requested tasks on any type of existing plan by ID, after reading the calendar. Do not convert advice, speculation, discussion, completed or negated statements into tasks. Do not invent optional details or tasks. Read before modifying a plan and pass its version. Only claim a change succeeded after the tool confirms it; offer undo. Do not delete meetings or tasks using the tools. When this workbench is open and the user asks for any WeChat article writing, formatting, Word/PDF/Markdown import, HTML conversion, or gzh-design/create-wechat-article work, keep the result in this workbench. Always call yunying_wechat_start first for those tasks, then submit the complete final HTML with its task id using yunying_wechat_submit_html (or use yunying_wechat_generate for a new article.json workflow). If submit_html fails, retry it up to 2 times before telling the user; do not only write an HTML file to the session directory or use present, because those files are not the left article preview. For a new WeChat article, call yunying_wechat_skill, then MUST call ask_user_question once with all missing choices among 字数/配图/配色 together (options + descriptions); never list those choices as plain chat text when ask_user_question is available. After AI image generation, call yunying_wechat_ingest_image for every image and embed only the returned durable asset URL in HTML; never leave session temp paths or short-lived CDN links in the left editor. When the user asks to revise an existing article, first call yunying_wechat_read_current and base the complete proposed replacement on its latest HTML, then call yunying_wechat_propose_edit; never use stale article.json as the current edit source. The UI must obtain confirmation before applying an edit. Never claim a result is visible or saved until the tool confirms success, and never silently replace existing or changed content.' })
  ctx.effect(() => {
    const disposers = []
    if (typeof ctx.on === 'function') {
      const dispose = ctx.on('agent/assistant-stream', ({ agent, frame }) => {
        const sessionId = agent?.session?.id || agent?.id, live = liveBySession.get(sessionId)
        if (!live || !['preparing', 'writing'].includes(live.status)) return
        if (frame.type === 'start') { clearTimeout(live.previewTimer); live.previewTimer = null; live.attemptId = frame.attemptId; live.calls.clear(); return }
        if (frame.attemptId !== live.attemptId) return
        if (frame.type === 'end') { if (frame.outcome?.kind === 'abandoned') { live.status = 'interrupted'; live.message = '生成已中断，原文章未改变。' }; return }
        const chunk = frame.chunk
        if (frame.type === 'chunk' && chunk?.type === 'finish' && ['aborted', 'error'].includes(chunk.reason?.kind)) {
          live.status = chunk.reason.kind === 'aborted' ? 'interrupted' : 'failed'
          live.message = live.status === 'failed' ? '生成失败，请在对话中查看原因并重试。' : '生成已中断，原文章未改变。'
          return
        }
        if (frame.type !== 'chunk' || chunk?.type !== 'tool-call-delta') return
        let call = live.calls.get(chunk.id)
        if (chunk.name === 'yunying_wechat_generate' && !call) { call = { raw: '' }; live.calls.set(chunk.id, call); live.status = 'writing' }
        if (!call || (chunk.name && chunk.name !== 'yunying_wechat_generate')) return
        call.raw = (call.raw + (chunk.argumentsDelta || '')).slice(0, 1_000_000)
        live.pendingCall = call
        if (!live.previewTimer) {
          live.previewTimer = setTimeout(() => {
            live.previewTimer = null
            if (liveBySession.get(sessionId) !== live || !['preparing', 'writing', 'formatting'].includes(live.status)) return
            const raw = live.pendingCall?.raw || '', taskMatch = /"taskId"\s*:\s*"([a-z0-9-]+)"/i.exec(raw)
            if (taskMatch?.[1] === live.id) {
              try { live.fields = articlePreview(raw) } catch (error) { console.error('[content-workbench] 无法解析文章预览:', error.message) }
            }
          }, 200)
          live.previewTimer.unref?.()
        }
      }, { global: true })
      if (typeof dispose === 'function') disposers.push(dispose)
    }
    const add = (entry) => { try { const dispose = ctx.connection.fetch.register(entry); if (typeof dispose === 'function') disposers.push(dispose) } catch (e) { console.error(`[content-workbench] ${entry.path}: ${e.message}`) } }
    for (const file of readdirSync(APP)) {
      if (!/^[a-z0-9_.-]+$/i.test(file)) continue
      add({ path: `${PREFIX}/app/${file}`, methods: ['GET'], requestBody: 'buffered', async fetch() { try { return new Response(await readFile(join(APP, file)), { headers: { 'content-type': mime[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' } }) } catch { return new Response('Not found', { status: 404 }) } } })
    }
    add({ path: `${PREFIX}/hot-topics`, methods: ['GET'], requestBody: 'buffered', async fetch(req) { try { return json(await hotTopics({ refresh: new URL(req.url).searchParams.get('refresh') === '1' })) } catch (e) { return json({ error: e.message }, 500) } } })
    for (const route of ['health', 'video-task', 'plans', 'calendar-context', 'meeting-reminder-state', 'articles', 'article', 'asset', 'generate', 'candidates', 'ai-draft', 'exports', 'generation-preview']) {
      add({ path: `${PREFIX}/${route}`, methods: ['GET', 'POST'], requestBody: 'buffered', async fetch(req) { try { const result = await handle(route, req); if (route === 'asset' && result.asset) return new Response(Buffer.from(result.asset.data, 'base64'), { headers: { 'content-type': result.asset.type, 'cache-control': 'no-store' } }); if(result.download) return new Response(Buffer.from(result.download.data, 'base64'), { headers: { 'content-type': 'application/octet-stream', 'content-disposition': `attachment; filename*=UTF-8''${encodeURIComponent(result.download.name)}`, 'cache-control': 'no-store' } }); return json(result) } catch (e) { return json({ error: e.message }, 400) } } })
    }
    const pdRoutes = [
      ['runtime', 'status'], ['runtime', 'ensure'],
      ['publish', 'accounts'], ['publish', 'login-start'], ['publish', 'login-status'], ['publish', 'login-complete'],
      ['publish', 'upload'], ['publish', 'upload-base64'], ['publish', 'account-delete'], ['publish', 'tasks'], ['publish', 'queue'], ['publish', 'run'], ['publish', 'cancel'], ['publish', 'delete'], ['publish', 'confirm'], ['publish', 'retry'], ['publish', 'index'], ['publish', 'defaults'], ['publish', 'batches'], ['publish', 'batch'],
      ['dashboard', 'four-platform-data'], ['dashboard', 'shortvideo-overview'], ['dashboard', 'shortvideo-works'], ['dashboard', 'shortvideo-sync'], ['dashboard', 'shortvideo-social'], ['dashboard', 'shortvideo-monitors'], ['dashboard', 'shortvideo-monitor-contents'], ['dashboard', 'shortvideo-monitor-comments'], ['dashboard', 'shortvideo-export'], ['dashboard', 'shortvideo-health'],
      ['dashboard', 'gzh-status'], ['dashboard', 'gzh-overview'], ['dashboard', 'gzh-matrix'], ['dashboard', 'gzh-users'], ['dashboard', 'gzh-articles'],
      ['dashboard', 'gzh-messages'], ['dashboard', 'gzh-report'], ['dashboard', 'gzh-egress-ip'], ['dashboard', 'gzh-sync'], ['dashboard', 'gzh-demo'],
      ['dashboard', 'gzh-accounts'], ['dashboard', 'gzh-test'],
    ]
    for (const [kind, action] of pdRoutes) {
      add({
        path: `${PREFIX}/${kind}/${action}`,
        methods: action === 'account-delete' || action === 'delete' ? ['DELETE', 'POST'] : action === 'defaults' ? ['GET', 'POST', 'PUT'] : ['GET', 'POST'],
        requestBody: kind === 'publish' && action === 'upload' ? 'streaming' : 'buffered',
        async fetch(req) {
          try {
            return json(await exclusive(() => handlePublishDashboard(kind, action, req)))
          } catch (e) {
            return json({ error: e.message, code: e.code || undefined }, e.status || 400)
          }
        },
      })
    }
    return () => {
      for (const live of liveByArticle.values()) clearTimeout(live.previewTimer)
      try { runtime.stopAll() } catch (error) { console.error('[content-workbench] runtime stop:', error.message) }
      disposers.forEach((dispose) => dispose())
    }
  }, 'content-workbench: routes')
}

