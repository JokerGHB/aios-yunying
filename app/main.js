import { mountCalendar } from './calendar.js'
import { mountWechat } from './wechat.js'

const root = document.getElementById('content')
const errorBox = document.getElementById('global-error')
const sendHost = (type) => window.parent.postMessage({ channel: 'dsh-yunying-workbench', type }, window.location.origin)
let darkTheme = false
function syncDemoTheme() {
  document.querySelector('.demo-frame')?.contentWindow?.postMessage({ channel: 'dsh-yunying-workbench', type: 'theme', dark: darkTheme }, location.origin)
}
function syncDemoAIState() {
  document.querySelector('.demo-frame')?.contentWindow?.postMessage({ channel: 'dsh-yunying-workbench', type: 'ai-state', open: document.body.classList.contains('ai-open') }, location.origin)
}
const request = async (path, options = {}) => {
  const response = await fetch(`/api/dsh-yunying-workbench/${path}`, { credentials: 'same-origin', cache: 'no-store', ...options })
  const data = await response.json().catch(() => null)
  if (!response.ok) throw new Error(data?.error || `请求失败 (${response.status})`)
  return data
}
const post = (path, data) => request(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) })
const api = {
  getPlans: () => request('plans'),
  setCalendarContext: (selectedDate) => post('calendar-context', { selectedDate }),
  getMeetingReminderState: () => request('meeting-reminder-state'),
  saveMeetingReminderState: (state) => post('meeting-reminder-state', { state }),
  createPlan: (plan) => post('plans', { action: 'create', plan }),
  updatePlan: (id, plan, expectedVersion) => post('plans', { action: 'update', id, plan, expectedVersion }),
  deletePlan: (id) => post('plans', { action: 'delete', id }),
  commitCandidates: (candidates, requestId) => post('candidates', { candidates, requestId }),
  getCandidates: () => request('candidates'),
  dismissCandidate: (id) => post('candidates', { action: 'dismiss', id }),
  listArticles: () => request('articles'),
  createArticle: () => post('articles', { action: 'create' }),
  getArticle: (id) => post('article', { action: 'get', id }),
  saveArticle: (id, data) => post('article', { action: 'save', id, data }),
  uploadAsset: async (id, file) => {
    const data = await new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result)
      reader.onerror = () => reject(reader.error)
      reader.readAsDataURL(file)
    })
    return post('asset', { id, name: file.name, data })
  },
  generateArticle: (id, data) => post('generate', { id, data }),
  getAIDrafts: (id) => request(`ai-draft?id=${encodeURIComponent(id)}`),
  getGenerationPreview: (id) => request(`generation-preview?id=${encodeURIComponent(id)}`),
  dismissAIDraft: (id) => post('ai-draft', { action: 'dismiss', id }),
  applyAIDraft: (id) => post('ai-draft', { action: 'apply', id }),
  replaceWithAIDraft: (id, expectedVersion) => post('ai-draft', { action: 'replace', id, expectedVersion }),
  applyAIEdit: (id, expectedVersion) => post('ai-draft', { action: 'apply-edit', id, expectedVersion }),
  createArticleFromAIDraft: (id) => post('ai-draft', { action: 'create-article', id }),
  listExports: (id) => request(`exports?id=${encodeURIComponent(id)}`),
  exportUrl: (id, version, kind) => `/api/dsh-yunying-workbench/exports?id=${encodeURIComponent(id)}&version=${encodeURIComponent(version)}&kind=${encodeURIComponent(kind)}`,
  addToCalendar: (plan) => post('plans', { action: 'create', plan }),
  openAI: () => sendHost('open-ai')
}
function showError(error) {
  errorBox.textContent = error?.message || String(error)
  errorBox.hidden = false
}
let cleanup = null
async function showPage(page) {
  try { if (typeof cleanup === 'function') await cleanup() } catch (error) { showError(error); return }
  cleanup = null
  root.replaceChildren()
  document.querySelectorAll('.nav').forEach((item) => item.classList.toggle('active', item.dataset.page === page))
  document.getElementById('ai-toggle').hidden = !['calendar', 'wechat', 'video'].includes(page)
  sendHost('close-ai')
  try {
    if (page === 'calendar') cleanup = await mountCalendar(root, api)
    else if (page === 'wechat') cleanup = await mountWechat(root, api)
    else {
      const frame = document.createElement('iframe')
      frame.className = 'demo-frame'
      frame.title = page === 'dash' ? '四平台运营数据看板' : '内容运营工作台'
      frame.src = page === 'dash' ? './four-platform-dashboard.html' : `./demo.html?page=${encodeURIComponent(page)}`
      frame.onload = () => { syncDemoTheme(); syncDemoAIState() }
      root.append(frame)
    }
  } catch (error) { showError(error) }
}
document.querySelectorAll('.nav').forEach((button) => button.addEventListener('click', () => showPage(button.dataset.page)))
document.getElementById('ai-toggle').addEventListener('click', () => sendHost('toggle-ai'))
window.addEventListener('message', (event) => {
  if (event.origin === location.origin && event.source === document.querySelector('.demo-frame')?.contentWindow && event.data?.channel === 'dsh-yunying-workbench' && event.data.type === 'open-publish') { showPage('publish'); return }
  if (event.origin === location.origin && event.source === document.querySelector('.demo-frame')?.contentWindow && event.data?.channel === 'dsh-yunying-workbench' && ['open-ai', 'video-prompt'].includes(event.data.type)) { window.parent.postMessage(event.data, location.origin); return }
  if (event.origin !== location.origin || event.source !== window.parent || event.data?.channel !== 'dsh-yunying-workbench') return
  if (event.data.type === 'ai-state') {
    document.body.classList.toggle('ai-open', event.data.open)
    syncDemoAIState()
  }
  if (event.data.type === 'video-prompt-result') document.querySelector('.demo-frame')?.contentWindow?.postMessage(event.data, location.origin)
  if (event.data.type === 'theme') {
    darkTheme = !!event.data.dark
    document.documentElement.dataset.theme = darkTheme ? 'dark' : 'light'
    syncDemoTheme()
  }
})
showPage('calendar')
