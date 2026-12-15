#!/usr/bin/env node
/**
 * 工作台内置短视频引擎（Node 本地桥）。
 * - 负责账号登记、发布队列、本账号作品/快照的本地持久化
 * - 浏览器自动化完整能力位于 ./upstream（CreatorHub 裁剪副本），由后续 bootstrap 接入
 * - 仅监听 127.0.0.1；DATA_DIR / PORT / HOST 由工作台 Runtime Manager 注入
 */
import { createServer } from 'node:http'
import { createServer as createNetServer } from 'node:net'
import { spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { appendFile, mkdir, readFile, writeFile, rename, open, unlink } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { existsSync } from 'node:fs'
import { createPythonRuntime, CREATORHUB_CHECK_DEPS, systemChromeAvailable } from './python-runtime.mjs'
import { fileURLToPath } from 'node:url'
import { mergeChannelsSync, channelsSummary } from './channels-dashboard.mjs'
import { mergeDouyinSync, douyinSummary } from './douyin-dashboard.mjs'
import { mergeKuaishouSync, kuaishouSummary } from './kuaishou-dashboard.mjs'
import { mergeXiaohongshuSync, xiaohongshuSummary } from './xiaohongshu-dashboard.mjs'
import { creatorHubSocialPlan } from './platform-social.mjs'
import { matchCreatorHubAccount } from './creatorhub-account-match.mjs'
import { buildDashboard, captureWorkHistory } from './dashboard-data.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const HOST = process.env.HOST || '127.0.0.1'
const PORT = Number(process.env.PORT || 18901)
const DATA_DIR = process.env.DATA_DIR
  ? join(process.env.DATA_DIR)
  : join(HERE, 'data')

const FILES = {
  accounts: join(DATA_DIR, 'accounts.json'),
  tasks: join(DATA_DIR, 'publish-tasks.json'),
  works: join(DATA_DIR, 'account-works.json'),
  snapshots: join(DATA_DIR, 'account-snapshots.json'),
  health: join(DATA_DIR, 'work-health.json'),
  logins: join(DATA_DIR, 'login-sessions.json'),
  social: join(DATA_DIR, 'account-social.json'),
  workHistory: join(DATA_DIR, 'account-work-history.json'),
  monitors: join(DATA_DIR, 'monitor-targets.json'),
  monitorContents: join(DATA_DIR, 'monitor-contents.json'),
  monitorComments: join(DATA_DIR, 'monitor-comments.json'),
  hiddenPublishTasks: join(DATA_DIR, 'hidden-publish-tasks.json'),
  publishDefaults: join(DATA_DIR, 'publish-defaults.json'),
  publishBatches: join(DATA_DIR, 'publish-batches.json'),
}

const MONITOR_INTERVAL_MS = {
  '每 10 分钟': 10 * 60 * 1000,
  '每小时': 60 * 60 * 1000,
  '每天': 24 * 60 * 60 * 1000,
}
const runningMonitorIds = new Set()

const LOGIN_URLS = {
  douyin: {
    qr: 'https://creator.douyin.com/',
    creator: 'https://creator.douyin.com/',
  },
  xiaohongshu: {
    qr: 'https://www.xiaohongshu.com/explore',
    creator: 'https://creator.xiaohongshu.com/login',
  },
  kuaishou: {
    qr: 'https://cp.kuaishou.com/',
    creator: 'https://cp.kuaishou.com/',
  },
  shipinhao: {
    qr: 'https://channels.weixin.qq.com/',
    creator: 'https://channels.weixin.qq.com/',
  },
}

function openExternal(url) {
  try {
    if (process.platform === 'darwin') spawn('open', [url], { detached: true, stdio: 'ignore' }).unref()
    else if (process.platform === 'win32') spawn('cmd', ['/c', 'start', '', url], { detached: true, stdio: 'ignore', windowsHide: true }).unref()
    else spawn('xdg-open', [url], { detached: true, stdio: 'ignore' }).unref()
    return true
  } catch {
    return false
  }
}

const PLATFORMS = new Set(['douyin', 'xiaohongshu', 'xhs', 'kuaishou', 'shipinhao'])
// Video publishing may include upload, platform transcoding, and a delayed
// confirmation page. Keep the bridge request alive long enough for that flow.
const PUBLISH_RUN_TIMEOUT_MS = 10 * 60 * 1000
const DOUYIN_BRIDGE_HOST = process.env.DOUYIN_BRIDGE_HOST || '127.0.0.1'
let douyinBridge = null
let douyinBridgeBoot = null
let creatorHub = null
let creatorHubBoot = null
const runningChannelsSync = new Set()
let channelsPersistence = Promise.resolve()
const runningKuaishouSync = new Set()
let kuaishouPersistence = Promise.resolve()
const runningXhsSync = new Set()
let xhsPersistence = Promise.resolve()
// CreatorHub-backed platforms do not have the Douyin bridge's monitor loop.
// Keep their account work/profile snapshots fresh in the same local service.
const ACCOUNT_SYNC_INTERVAL_MS = 10 * 60 * 1000
const ACCOUNT_SYNC_RETRY_MS = 2 * 60 * 1000
const runningAccountSync = new Set()
const accountSyncNextAt = new Map()

async function syncChannelsAccount(account) {
  if (!account.engineAccountId) throw Object.assign(new Error('旧视频号账号没有有效会话，请重新扫码登录'), { status: 400 })
  if (runningChannelsSync.has(account.id)) throw Object.assign(new Error('该视频号正在同步，请稍候'), { status: 409 })
  runningChannelsSync.add(account.id)
  try {
    const remote = await creatorHubFetch('POST', `/api/accounts/${account.engineAccountId}/dashboard-sync`, undefined, 230_000)
    const persist = channelsPersistence.catch(() => {}).then(async () => {
      const accounts = await load(FILES.accounts, [])
      const next = mergeChannelsSync(accounts, await load(FILES.works, []), await load(FILES.snapshots, []), accounts.find(a => a.id === account.id) || account, remote)
      await save(FILES.works, next.works)
      await save(FILES.snapshots, next.snapshots)
      await save(FILES.accounts, next.accounts)
      await captureAccountWorkHistory(account.id)
      return { ok: true, synced: remote.works.length, complete: remote.complete,
        message: `已同步 ${remote.works.length} 条作品${remote.complete ? '（已确认全量）' : '（部分采集，账号总数以后台为准）'}` }
    })
    channelsPersistence = persist
    return await persist
  } catch (error) {
    const persist = channelsPersistence.catch(() => {}).then(async () => {
      const accounts = await load(FILES.accounts, [])
      const target = accounts.find(a => a.id === account.id)
      if (target) { target.syncError = error.message; await save(FILES.accounts, accounts) }
    })
    channelsPersistence = persist
    await persist
    throw error
  } finally { runningChannelsSync.delete(account.id) }
}

async function resolveCreatorHubAccountId(account, platform) {
  const upstreamPlatform = platform === 'xiaohongshu' ? 'xhs' : platform
  const remote = await creatorHubFetch('GET', `/api/accounts?platform=${upstreamPlatform}`)
  const candidates = (Array.isArray(remote) ? remote : []).filter(item => normalizePlatform(item.platform) === platform)
  const matched = matchCreatorHubAccount(candidates, account)
  const storedAccounts = await load(FILES.accounts, [])
  const stored = storedAccounts.find(item => item.id === account.id)
  if (!matched) {
    const message = '采集会话中找不到对应平台账号，请重新授权登录'
    Object.assign(account, { ready: false, status: 'invalid', syncError: message })
    if (stored) { Object.assign(stored, account); await save(FILES.accounts, storedAccounts) }
    throw Object.assign(new Error(message), { status: 400, code: 'NO_ENGINE_ACCOUNT' })
  }
  Object.assign(account, { engineAccountId: matched.id, engineUid: matched.sec_uid || '', ready: true, status: 'connected' })
  if (stored) { Object.assign(stored, account); await save(FILES.accounts, storedAccounts) }
  return String(matched.id)
}

async function captureAccountWorkHistory(accountId) {
  const [history, works] = await Promise.all([load(FILES.workHistory, []), load(FILES.works, [])])
  await save(FILES.workHistory, captureWorkHistory(history, works.filter(item => item.accountId === accountId)))
}

async function syncKuaishouAccount(account) {
  const engineAccountId = await resolveCreatorHubAccountId(account, 'kuaishou')
  if (!engineAccountId) throw Object.assign(new Error('该快手账号尚未绑定采集会话，请重新登录接入'), { status: 400, code: 'NO_ENGINE_ACCOUNT' })
  if (runningKuaishouSync.has(account.id)) throw Object.assign(new Error('该快手账号正在同步，请稍候'), { status: 409 })
  runningKuaishouSync.add(account.id)
  try {
    const engineId = encodeURIComponent(engineAccountId)
    const sync = await creatorHubFetch('POST', `/api/accounts/${engineId}/works/sync`, undefined, 230_000)
    await creatorHubFetch('POST', `/api/accounts/${engineId}/refresh-profile`, undefined, 25_000).catch(() => null)
    if (sync?.skipped) {
      throw new Error(`快手作品同步被暂缓：${sync.reason || '采集风控限制'}，请稍后重试`)
    }
    const [remoteWorks, remoteAccounts] = await Promise.all([
      creatorHubFetch('GET', `/api/account-works?account_id=${engineId}&limit=500`),
      creatorHubFetch('GET', '/api/accounts?platform=kuaishou'),
    ])
    const profile = (Array.isArray(remoteAccounts) ? remoteAccounts : []).find(item => String(item.id) === String(engineAccountId))
    if (!profile) throw new Error('快手账号资料读取失败，保留上次数据')
    if (!remoteWorks.length && Number(sync?.fetched || 0) === 0) {
      throw new Error('快手作品接口未返回作品，已保留上次数据；请检查登录态或快手网页端是否能打开“我的作品”')
    }
    const remote = {
      ok: true,
      profile: {
        nickname: profile.nickname,
        followerCount: profile.follower_count,
        followingCount: profile.following_count,
        awemeCount: profile.aweme_count,
      },
      works: Array.isArray(remoteWorks) ? remoteWorks : [],
      fetched: sync.fetched,
    }
    const persist = kuaishouPersistence.catch(() => {}).then(async () => {
      const accounts = await load(FILES.accounts, [])
      const target = accounts.find(item => item.id === account.id) || account
      const merged = mergeKuaishouSync(accounts, await load(FILES.works, []), await load(FILES.snapshots, []), target, remote)
      await save(FILES.works, merged.works)
      await save(FILES.snapshots, merged.snapshots)
      await save(FILES.accounts, merged.accounts)
      await captureAccountWorkHistory(account.id)
      return { ok: true, synced: remote.fetched ?? remote.works.length, account: merged.account,
        message: `已同步 ${remote.fetched ?? remote.works.length} 条快手作品` }
    })
    kuaishouPersistence = persist
    return await persist
  } catch (error) {
    const persist = kuaishouPersistence.catch(() => {}).then(async () => {
      const accounts = await load(FILES.accounts, [])
      const target = accounts.find(item => item.id === account.id)
      if (target) { target.syncError = error.message; await save(FILES.accounts, accounts) }
    })
    kuaishouPersistence = persist
    await persist
    throw error
  } finally { runningKuaishouSync.delete(account.id) }
}

async function syncXiaohongshuAccount(account) {
  const engineAccountId = await resolveCreatorHubAccountId(account, 'xiaohongshu')
  if (!engineAccountId) throw Object.assign(new Error('该小红书账号尚未绑定采集会话，请重新登录接入'), { status: 400, code: 'NO_ENGINE_ACCOUNT' })
  if (runningXhsSync.has(account.id)) throw Object.assign(new Error('该小红书账号正在同步，请稍候'), { status: 409 })
  runningXhsSync.add(account.id)
  try {
    const engineId = encodeURIComponent(engineAccountId)
    const sync = await creatorHubFetch('POST', `/api/accounts/${engineId}/works/sync`, undefined, 230_000)
    await creatorHubFetch('POST', `/api/accounts/${engineId}/refresh-profile`, undefined, 25_000).catch(() => null)
    const [remoteWorks, remoteAccounts] = await Promise.all([
      creatorHubFetch('GET', `/api/account-works?account_id=${engineId}&limit=500`),
      creatorHubFetch('GET', '/api/accounts?platform=xhs'),
    ])
    const profile = (Array.isArray(remoteAccounts) ? remoteAccounts : []).find(item => String(item.id) === String(engineAccountId))
    if (!profile) throw new Error('小红书账号资料读取失败，保留上次数据')
    const remote = {
      ok: true,
      profile: { nickname: profile.nickname, followerCount: profile.follower_count, awemeCount: profile.aweme_count },
      works: Array.isArray(remoteWorks) ? remoteWorks : [],
      fetched: sync.fetched,
    }
    const persist = xhsPersistence.catch(() => {}).then(async () => {
      const accounts = await load(FILES.accounts, [])
      const target = accounts.find(item => item.id === account.id) || account
      target.engineAccountId = engineAccountId
      target.ready = true
      target.hasCookie = true
      const merged = mergeXiaohongshuSync(accounts, await load(FILES.works, []), await load(FILES.snapshots, []), target, remote)
      await save(FILES.works, merged.works)
      await save(FILES.snapshots, merged.snapshots)
      await save(FILES.accounts, merged.accounts)
      await captureAccountWorkHistory(account.id)
      return { ok: true, synced: remote.fetched ?? remote.works.length, account: merged.account,
        message: `已同步 ${remote.fetched ?? remote.works.length} 篇小红书笔记` }
    })
    xhsPersistence = persist
    return await persist
  } catch (error) {
    const persist = xhsPersistence.catch(() => {}).then(async () => {
      const accounts = await load(FILES.accounts, [])
      const target = accounts.find(item => item.id === account.id)
      if (target) { target.syncError = error.message; await save(FILES.accounts, accounts) }
    })
    xhsPersistence = persist
    await persist
    throw error
  } finally { runningXhsSync.delete(account.id) }
}

function accountSyncDue(account, now = Date.now()) {
  // CreatorHub accounts can be persisted before their remote id is resolved
  // (for example when the first sync is interrupted). Keep connected accounts
  // eligible so the next tick can resolve the session and recover automatically.
  const platform = normalizePlatform(account?.platform)
  const creatorHubAccount = ['xiaohongshu', 'kuaishou', 'shipinhao'].includes(platform)
  if ((!account?.engineAccountId && !creatorHubAccount) || account.ready === false || account.status === 'invalid') return false
  if (creatorHubAccount && account.status && account.status !== 'connected') return false
  const scheduled = accountSyncNextAt.get(account.id)
  if (scheduled && scheduled > now) return false
  const last = Date.parse(account.lastSyncedAt || '')
  return !Number.isFinite(last) || now - last >= ACCOUNT_SYNC_INTERVAL_MS
}

async function tickAccountSync() {
  const now = Date.now()
  const accounts = await load(FILES.accounts, [])
  const due = accounts
    .filter((account) => ['xiaohongshu', 'kuaishou', 'shipinhao'].includes(normalizePlatform(account.platform)))
    .filter((account) => accountSyncDue(account, now))
    .filter((account) => !runningAccountSync.has(account.id))
    .sort((a, b) => Date.parse(a.lastSyncedAt || 0) - Date.parse(b.lastSyncedAt || 0))
    .slice(0, 1)
  for (const account of due) {
    runningAccountSync.add(account.id)
    accountSyncNextAt.set(account.id, now + ACCOUNT_SYNC_RETRY_MS)
    try {
      const platform = normalizePlatform(account.platform)
      if (platform === 'shipinhao') await syncChannelsAccount(account)
      else if (platform === 'kuaishou') await syncKuaishouAccount(account)
      else await syncXiaohongshuAccount(account)
      accountSyncNextAt.set(account.id, Date.now() + ACCOUNT_SYNC_INTERVAL_MS)
    } catch (_) {
      // The platform sync functions persist the diagnostic error. A short
      // retry keeps transient outages from being presented as a login expiry.
      accountSyncNextAt.set(account.id, Date.now() + ACCOUNT_SYNC_RETRY_MS)
    } finally {
      runningAccountSync.delete(account.id)
    }
  }
}

const bundledRuntimeOptions = {
  bundledRoot: HERE,
  offline: process.env.YUNYI_RELEASE_RUNTIME === '1' || process.env.YUNYI_ALLOW_SYSTEM_PYTHON !== '1',
}
const pythonRuntime = createPythonRuntime({ requirements: join(HERE, 'requirements-min.txt'), ...bundledRuntimeOptions })
const creatorHubRuntime = createPythonRuntime({ requirements: join(HERE, 'upstream', 'requirements.txt'), checkDeps: CREATORHUB_CHECK_DEPS, requireBundledBrowser: !systemChromeAvailable(), ...bundledRuntimeOptions })
const CREATORHUB_DIR = join(DATA_DIR, 'creatorhub')
const CREATORHUB_CONFIG = join(CREATORHUB_DIR, 'config.json')

function freePort() {
  return new Promise((resolve, reject) => {
    const server = createNetServer()
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address()
      server.close((error) => (error ? reject(error) : resolve(port)))
    })
    server.on('error', reject)
  })
}

async function waitDouyinHealth(port, timeoutMs = 15000) {
  const started = Date.now()
  let last = null
  while (Date.now() - started < timeoutMs) {
    try {
      const response = await fetch(`http://${DOUYIN_BRIDGE_HOST}:${port}/health`, {
        signal: AbortSignal.timeout(1500),
      })
      if (response.ok) return await response.json()
      last = new Error(`HTTP ${response.status}`)
    } catch (error) {
      last = error
    }
    await new Promise((r) => setTimeout(r, 250))
  }
  throw new Error(last?.message || '抖音扫码服务启动超时')
}

async function ensureDouyinBridge() {
  if (douyinBridge?.child && !douyinBridge.child.killed && douyinBridge.port) {
    try {
      await waitDouyinHealth(douyinBridge.port, 2000)
      return douyinBridge
    } catch {
      try { douyinBridge.child.kill('SIGTERM') } catch { /* ignore */ }
      douyinBridge = null
    }
  }
  if (douyinBridgeBoot) return douyinBridgeBoot
  douyinBridgeBoot = (async () => {
    await pythonRuntime.ensure()
    const port = await freePort()
    let bootLog = ''
    const child = spawn(pythonRuntime.python, [join(HERE, 'douyin_bridge.py'), '--host', DOUYIN_BRIDGE_HOST, '--port', String(port)], {
      cwd: HERE,
      env: pythonRuntime.env,
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
    })
    child.stdout?.on('data', (chunk) => { bootLog += String(chunk).slice(0, 1000) })
    child.stderr?.on('data', (chunk) => { bootLog += String(chunk).slice(0, 1000) })
    douyinBridge = { child, port, startedAt: new Date().toISOString() }
    child.on('exit', (code, signal) => {
      if (douyinBridge?.child === child) douyinBridge = null
      if (code && code !== 0) bootLog += ` exit=${code} signal=${signal || ''}`
    })
    try {
      await waitDouyinHealth(port)
    } catch (error) {
      try { child.kill('SIGTERM') } catch { /* ignore */ }
      douyinBridge = null
      throw new Error(`抖音扫码服务启动失败：${error.message}${bootLog ? ` (${bootLog.trim()})` : ''}`)
    }
    return douyinBridge
  })()
  try {
    return await douyinBridgeBoot
  } finally {
    douyinBridgeBoot = null
  }
}

async function douyinBridgeFetch(method, path, body, timeoutMs = 60_000) {
  const bridge = await ensureDouyinBridge()
  const init = {
    method,
    headers: { accept: 'application/json' },
    signal: AbortSignal.timeout(timeoutMs),
  }
  if (body !== undefined) {
    init.headers['content-type'] = 'application/json; charset=utf-8'
    init.body = JSON.stringify(body)
  }
  let response
  try {
    response = await fetch(`http://${DOUYIN_BRIDGE_HOST}:${bridge.port}${path}`, init)
  } catch (error) {
    throw Object.assign(new Error(`抖音扫码服务连接失败：${error.message}`), {
      status: 503,
      code: 'DOUYIN_BRIDGE_FETCH',
    })
  }
  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw Object.assign(new Error(data.error || `抖音桥请求失败 (${response.status})`), {
      status: response.status,
      code: data.code || 'DOUYIN_BRIDGE',
      data,
    })
  }
  return data
}

async function ensureCreatorHub() {
  if (creatorHub?.child && !creatorHub.child.killed && creatorHub.port) {
    try {
      const response = await fetch(`http://127.0.0.1:${creatorHub.port}/health`, { signal: AbortSignal.timeout(1500) })
      if (response.ok) return creatorHub
    } catch { /* restart below */ }
    try { creatorHub.child.kill('SIGTERM') } catch { /* ignore */ }
    creatorHub = null
  }
  if (creatorHubBoot) return creatorHubBoot
  creatorHubBoot = (async () => {
    await creatorHubRuntime.ensure()
    await mkdir(join(CREATORHUB_DIR, 'profiles'), { recursive: true })
    await mkdir(join(CREATORHUB_DIR, 'uploads'), { recursive: true })
    const config = {
      server: { host: '127.0.0.1', port: 0 },
      engine: { profiles_dir: join(CREATORHUB_DIR, 'profiles'), media_dir: join(CREATORHUB_DIR, 'media') },
      storage: { db_path: join(CREATORHUB_DIR, 'creatorhub.db') },
    }
    await mkdir(join(CREATORHUB_DIR, 'media'), { recursive: true })
    await writeFile(CREATORHUB_CONFIG, JSON.stringify(config), 'utf8')
    await new Promise((resolve, reject) => {
      const migration = spawn(creatorHubRuntime.python, [join(HERE, 'migrate_creatorhub.py'),
        join(HERE, 'upstream', 'data', 'creatorhub.db'), config.storage.db_path], {
        env: creatorHubRuntime.env, stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true,
      })
      let error = ''
      migration.stderr.on('data', chunk => { error += String(chunk) })
      migration.on('error', reject)
      migration.on('exit', code => code === 0 ? resolve() : reject(new Error(`采集数据库迁移失败：${error}`)))
    })
    const port = await freePort()
    let bootLog = ''
    const child = spawn(creatorHubRuntime.python, ['-u', '-m', 'uvicorn', 'app.main:app', '--host', '127.0.0.1', '--port', String(port)], {
      cwd: join(HERE, 'upstream'),
      env: { ...creatorHubRuntime.env, CREATORHUB_CONFIG_PATH: CREATORHUB_CONFIG },
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
    })
    const logDir = join(CREATORHUB_DIR, 'logs')
    const logFile = join(logDir, 'creatorhub.log')
    await mkdir(logDir, { recursive: true })
    const captureLog = (chunk) => {
      const text = String(chunk || '')
      bootLog = (bootLog + text).slice(-6000)
      void appendFile(logFile, text, 'utf8').catch(() => {})
    }
    child.stdout?.on('data', captureLog)
    child.stderr?.on('data', captureLog)
    creatorHub = { child, port }
    child.on('exit', () => { if (creatorHub?.child === child) creatorHub = null })
    try {
      const started = Date.now()
      let lastError
      while (Date.now() - started < 30_000) {
        try {
          const response = await fetch(`http://127.0.0.1:${port}/health`, { signal: AbortSignal.timeout(1500) })
          if (response.ok) return creatorHub
          lastError = new Error(`HTTP ${response.status}`)
        } catch (error) { lastError = error }
        await new Promise((resolve) => setTimeout(resolve, 250))
      }
      throw new Error(lastError?.message || 'CreatorHub 启动超时')
    } catch (error) {
      try { child.kill('SIGTERM') } catch { /* ignore */ }
      creatorHub = null
      throw new Error(`CreatorHub 启动失败：${error.message}${bootLog ? ` (${bootLog.trim().slice(-1800)})` : ''}`)
    }
  })()
  try { return await creatorHubBoot } finally { creatorHubBoot = null }
}

async function creatorHubFetch(method, path, body, timeoutMs = 30_000) {
  // Optional externally managed local CreatorHub (also used by integration tests).
  if (process.env.YUNYI_CREATORHUB_URL) {
    const base = new URL(process.env.YUNYI_CREATORHUB_URL)
    if (base.protocol !== 'http:' || !['127.0.0.1', 'localhost', '[::1]'].includes(base.hostname)) throw new Error('CreatorHub 必须使用本机 HTTP 地址')
    const response = await fetch(new URL(path, base), {
      method, headers: { 'content-type': 'application/json' },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }), signal: AbortSignal.timeout(timeoutMs),
    })
    const data = await response.json()
    if (!response.ok) throw Object.assign(new Error(data.detail || data.error || `CreatorHub 请求失败 (${response.status})`), { status: response.status })
    return data
  }
  const service = await ensureCreatorHub()
  const init = { method, headers: { accept: 'application/json' }, signal: AbortSignal.timeout(timeoutMs) }
  if (body !== undefined) {
    init.headers['content-type'] = 'application/json; charset=utf-8'
    init.body = JSON.stringify(body)
  }
  const response = await fetch(`http://127.0.0.1:${service.port}${path}`, init)
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw Object.assign(new Error(data.detail || data.error || `CreatorHub 请求失败 (${response.status})`), { status: response.status, code: data.code || 'CREATORHUB' })
  return data
}

function mapCreatorHubAccount(account) {
  const ready = account.status === 'active' && account.has_creator === true
  return {
    id: `shipinhao-${account.id}`, engineAccountId: account.id,
    platform: 'shipinhao', name: account.nickname || '视频号账号',
    status: ready ? 'connected' : 'invalid',
    ready, hasCookie: ready,
    syncError: ready ? '' : '视频号登录态已失效，请重新扫码授权',
    loginStyle: 'browser-window', connectedAt: account.created_at || '',
  }
}

function mapCreatorHubTask(task) {
  return {
    id: task.id, platform: normalizePlatform(task.platform || 'shipinhao'), accountId: task.account_id,
    accountName: task.account_name || '', mediaType: task.media_type,
    title: task.title, desc: task.desc, topics: String(task.topics || '').split(/[,，#\s]+/).filter(Boolean),
    scheduledAt: task.scheduled_at, createdAt: task.created_at,
    status: task.status, error: task.error || task.blocked_reason || '',
    resultUrl: task.result_url || '',
  }
}

function mapCreatorHubPublishTask(task, accounts) {
  const mapped = mapCreatorHubTask(task)
  const account = accounts.find(item => normalizePlatform(item.platform) === mapped.platform
    && String(item.engineAccountId || '') === String(task.account_id))
  return {
    ...mapped,
    accountId: account?.id || task.account_id,
    accountName: task.account_name || account?.name || '',
    mediaPaths: task.media_paths || [],
    visibility: task.visibility || 'public',
    allowSave: task.allow_save !== false,
    blockedReason: task.blocked_reason || '',
    nextAllowedAt: task.next_allowed_at || null,
    topics: String(task.topics || '').split(/[,，#\s]+/).filter(Boolean),
  }
}

async function attachDouyinPublishAccount(account, refresh = false) {
  if (account.engineAccountId && !refresh) {
    const remote = await creatorHubFetch('GET', '/api/accounts?platform=douyin')
    const found = (Array.isArray(remote) ? remote : []).find(item => String(item.id) === String(account.engineAccountId)
      && item.platform === 'douyin' && (account.engineUid ? String(item.sec_uid) === String(account.engineUid) : item.nickname === account.name))
    if (found) return String(found.id)
    throw Object.assign(new Error('发布账号映射已失效，请重新扫码授权后再发布'), { status: 400, code: 'NO_CREATOR_LOGIN' })
  }
  if (!account.cookie) throw Object.assign(new Error('该抖音账号没有可用于发布的登录态，请重新扫码登录'), { status: 400, code: 'NO_CREATOR_LOGIN' })
  const linked = await creatorHubFetch('POST', '/api/login/cookie', {
    account_id: account.engineAccountId || undefined,
    cookie: account.cookie,
    nickname: account.name,
    platform: 'douyin',
  }, 30_000)
  account.engineAccountId = linked.account_id
  account.ready = true
  account.hasCookie = true
  const accounts = await load(FILES.accounts, [])
  const stored = accounts.find(item => item.id === account.id)
  if (stored) {
    stored.engineAccountId = linked.account_id
    stored.ready = true
    stored.hasCookie = true
    await save(FILES.accounts, accounts)
  }
  return String(linked.account_id)
}

async function persistDouyinSync(account, sync) {
  const works = await load(FILES.works, [])
  const snapshots = await load(FILES.snapshots, [])
  const accounts = await load(FILES.accounts, [])
  const target = accounts.find((item) => item.id === account.id) || account
  const now = new Date().toISOString()
  const merged = mergeDouyinSync(accounts, works, snapshots, target, sync, now)
  const updated = merged.accounts.find((item) => item.id === account.id)
  Object.assign(updated, {
    secUid: sync.profile?.secUid || updated.secUid,
    uniqueId: sync.profile?.uniqueId || updated.uniqueId,
    avatar: sync.profile?.avatar || updated.avatar,
  })
  await save(FILES.works, merged.works)
  await save(FILES.snapshots, merged.snapshots)
  await save(FILES.accounts, merged.accounts)
  await captureAccountWorkHistory(account.id)
  return {
    ok: true,
    synced: sync.synced ?? merged.synced,
    works: sync.works || [],
    snapshot: merged.snapshot,
    profile: sync.profile,
    message: sync.message,
  }
}

async function load(path, fallback) {
  try {
    return JSON.parse(await readFile(path, 'utf8'))
  } catch (error) {
    if (error.code === 'ENOENT') return fallback
    throw error
  }
}

async function save(path, value) {
  await mkdir(dirname(path), { recursive: true })
  const temp = `${path}.${randomUUID()}.tmp`
  await writeFile(temp, JSON.stringify(value, null, 2))
  await rename(temp, path)
}

function json(res, status, body) {
  const payload = JSON.stringify(body)
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'content-length': Buffer.byteLength(payload),
  })
  res.end(payload)
}

async function readBody(req) {
  const chunks = []
  for await (const chunk of req) chunks.push(chunk)
  if (!chunks.length) return {}
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    throw Object.assign(new Error('请求体不是合法 JSON'), { status: 400 })
  }
}

async function saveMultipartUpload(req) {
  const type = String(req.headers['content-type'] || '')
  const boundary = /multipart\/form-data\s*;\s*boundary=(?:"([^"]+)"|([^;]+))/i.exec(type)
  if (!boundary) throw Object.assign(new Error('上传请求缺少有效的 multipart boundary'), { status: 400 })
  const marker = Buffer.from(`\r\n--${(boundary[1] || boundary[2]).trim()}`)
  const headerEnd = Buffer.from('\r\n\r\n')
  const maxBytes = 1024 * 1024 * 1024
  let buffer = Buffer.alloc(0)
  let state = 'headers'
  let bytes = 0
  let filename = ''
  let file = null
  let dest = ''
  const write = async (chunk) => {
    if (!chunk.length) return
    bytes += chunk.length
    if (bytes > maxBytes) throw Object.assign(new Error('视频文件超过 1 GB 限制'), { status: 413, code: 'MEDIA_TOO_LARGE' })
    let offset = 0
    while (offset < chunk.length) {
      const result = await file.write(chunk, offset)
      offset += result.bytesWritten
    }
  }
  try {
    for await (const chunk of req) {
      buffer = Buffer.concat([buffer, chunk])
      while (true) {
        if (state === 'headers') {
          const start = buffer.indexOf(Buffer.from('\r\n'))
          if (start < 0) {
            if (buffer.length > 4096) throw Object.assign(new Error('multipart 起始边界无效'), { status: 400 })
            break
          }
          const first = buffer.subarray(0, start).toString('ascii')
          if (first !== `--${(boundary[1] || boundary[2]).trim()}`) throw Object.assign(new Error('multipart 起始边界无效'), { status: 400 })
          buffer = buffer.subarray(start + 2)
          state = 'part-headers'
        } else if (state === 'part-headers') {
          const end = buffer.indexOf(headerEnd)
          if (end < 0) {
            if (buffer.length > 16 * 1024) throw Object.assign(new Error('multipart 文件头过大'), { status: 400 })
            break
          }
          const headers = buffer.subarray(0, end).toString('utf8')
          const disposition = /content-disposition:\s*form-data;[^\r\n]*\bname="file"[^\r\n]*\bfilename="([^"]*)"/i.exec(headers)
          if (!disposition) throw Object.assign(new Error('multipart 请求中缺少 file 文件'), { status: 400 })
          filename = disposition[1].split(/[\\/]/).pop() || 'upload.bin'
          const safeName = filename.replace(/[^\w.\-\u4e00-\u9fff]/g, '_')
          dest = join(DATA_DIR, 'uploads', `${randomUUID()}-${safeName}`)
          await mkdir(dirname(dest), { recursive: true })
          file = await open(dest, 'w')
          buffer = buffer.subarray(end + headerEnd.length)
          state = 'file-data'
        } else if (state === 'file-data') {
          const end = buffer.indexOf(marker)
          if (end >= 0) {
            await write(buffer.subarray(0, end))
            buffer = buffer.subarray(end + marker.length)
            state = 'complete'
            break
          }
          const retain = marker.length + 4
          if (buffer.length > retain) {
            const count = buffer.length - retain
            await write(buffer.subarray(0, count))
            buffer = buffer.subarray(count)
          }
          break
        } else break
      }
      if (state === 'complete') break
    }
    if (state === 'complete') {
      for await (const _chunk of req) {}
    }
    if (state !== 'complete' || !file || bytes === 0) throw Object.assign(new Error('上传文件不完整或为空'), { status: 400 })
    await file.close()
    file = null
    return { files: [{ path: dest, name: filename }] }
  } catch (error) {
    if (file) await file.close().catch(() => {})
    if (dest) await unlink(dest).catch(() => {})
    throw error
  }
}

function normalizePlatform(value) {
  const raw = String(value || 'douyin').toLowerCase()
  if (raw === 'xhs') return 'xiaohongshu'
  if (raw === 'ks') return 'kuaishou'
  return raw
}

function accountRecency(account) {
  // 优先按最近登录，避免「同步旧号」把看板切回去
  const stamp = account?.connectedAt || account?.lastSyncedAt || account?.updatedAt || ''
  const ts = Date.parse(stamp)
  return Number.isFinite(ts) ? ts : 0
}

function pickAccount(accounts, { accountId, accountName } = {}) {
  if (!accounts.length) return null
  if (accountId) {
    const byId = accounts.find((item) => item.id === accountId)
    if (byId) return byId
  }
  if (accountName) {
    const byName = accounts.find((item) => item.name === accountName)
    if (byName) return byName
  }
  return [...accounts].sort((a, b) => accountRecency(b) - accountRecency(a))[0]
}

function queueStats(tasks) {
  const counts = { pending: 0, publishing: 0, blocked: 0, failed: 0, done: 0, uncertain: 0, total: tasks.length }
  for (const task of tasks) {
    if (task.blockedReason && task.status === 'pending') counts.blocked += 1
    else if (counts[task.status] != null) counts[task.status] += 1
  }
  return counts
}

const BATCH_PLATFORMS = ['douyin', 'shipinhao', 'xiaohongshu', 'kuaishou']
async function getPublishDefaults() {
  const value = await load(FILES.publishDefaults, {})
  return value && typeof value === 'object' ? value : {}
}
function accountReadyForPublish(account, platform) {
  if (!account || normalizePlatform(account.platform) !== platform) return false
  if (platform === 'douyin') return Boolean(account.cookie || account.hasCookie || account.ready)
  return Boolean(account.ready && account.status === 'connected')
}
async function runPublishBatch(batchId) {
  const batches = await load(FILES.publishBatches, [])
  const batch = batches.find(item => item.id === batchId)
  if (!batch || batch.status === 'completed' || batch.status === 'canceled') return batch
  batch.status = 'running'; batch.startedAt ||= new Date().toISOString()
  await save(FILES.publishBatches, batches)
  for (const child of [...batch.children].sort((a, b) => a.sortOrder - b.sortOrder)) {
    if (child.status === 'submitted' || child.status === 'published' || child.status === 'skipped' || child.status === 'blocked') continue
    child.status = 'publishing'; child.startedAt = new Date().toISOString()
    await save(FILES.publishBatches, batches)
    try {
      const response = await fetch(`http://${HOST}:${PORT}/api/publish`, {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ...batch.payload, ...(child.payload || {}), platform: child.platform, accountId: child.accountId }),
        signal: AbortSignal.timeout(PUBLISH_RUN_TIMEOUT_MS),
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw Object.assign(new Error(data.error || `发布失败 (${response.status})`), { code: data.code, status: response.status })
      child.taskId = data.id
      child.taskStatus = data.status || 'pending'
      child.error = data.error || data.blockedReason || ''
      child.status = data.status === 'failed' ? 'failed' : data.status === 'uncertain' ? 'uncertain' : 'submitted'
    } catch (error) {
      // A transport error may occur after the engine accepted the task. Keep
      // that result distinct so the queue can ask the user to verify it.
      child.status = error.status ? 'failed' : 'uncertain'
      child.error = error.message || String(error)
      child.finishedAt = new Date().toISOString()
    }
    await save(FILES.publishBatches, batches)
  }
  const hasFailures = batch.children.some(item => ['failed', 'blocked', 'uncertain'].includes(item.status))
  batch.status = hasFailures ? 'partial_failed' : 'submitted'
  batch.finishedAt = new Date().toISOString()
  await save(FILES.publishBatches, batches)
  return batch
}

function parseRecentCount(value) {
  const raw = String(value || '')
  if (raw.includes('50')) return 50
  if (raw.includes('10')) return 10
  const n = Number(raw)
  return Number.isFinite(n) && n > 0 ? Math.min(50, Math.floor(n)) : 20
}

function csvEscape(value) {
  const text = String(value ?? '')
  if (/[",\n]/.test(text)) return `"${text.replace(/"/g, '""')}"`
  return text
}

function toCsv(rows) {
  return rows.map((row) => row.map(csvEscape).join(',')).join('\n')
}

function fanTrendFromSnapshots(snapshots, points = 15) {
  const sorted = [...snapshots]
    .filter((item) => item && (item.followerCount != null || item.follower_count != null))
    .sort((a, b) => Date.parse(a.capturedAt || 0) - Date.parse(b.capturedAt || 0))
  if (!sorted.length) return Array.from({ length: points }, () => 0)
  const values = sorted.map((item) => Number(item.followerCount ?? item.follower_count ?? 0))
  if (values.length >= points) return values.slice(-points)
  const first = values[0]
  const pad = Array.from({ length: points - values.length }, () => first)
  return pad.concat(values)
}

async function persistMonitorScan(monitor, remote) {
  const now = new Date().toISOString()
  const contents = await load(FILES.monitorContents, [])
  const comments = await load(FILES.monitorComments, [])
  let newWorks = 0
  let newComments = 0
  const seenWork = new Set(contents.filter((item) => item.monitorId === monitor.id).map((item) => item.id))
  for (const work of remote.works || []) {
    if (!work?.id) continue
    if (seenWork.has(work.id)) {
      const idx = contents.findIndex((item) => item.monitorId === monitor.id && item.id === work.id)
      if (idx >= 0) contents[idx] = { ...contents[idx], ...work, monitorId: monitor.id, scannedAt: now }
      continue
    }
    contents.unshift({
      ...work,
      monitorId: monitor.id,
      platform: monitor.platform || 'douyin',
      scannedAt: now,
      sourceTarget: monitor.target,
    })
    seenWork.add(work.id)
    newWorks += 1
  }
  const seenComment = new Set(comments.filter((item) => item.monitorId === monitor.id).map((item) => item.id))
  for (const comment of remote.comments || []) {
    if (!comment?.id || seenComment.has(comment.id)) continue
    comments.unshift({
      ...comment,
      monitorId: monitor.id,
      platform: monitor.platform || 'douyin',
      scannedAt: now,
      sourceTarget: monitor.target,
    })
    seenComment.add(comment.id)
    newComments += 1
  }
  await save(FILES.monitorContents, contents.slice(0, 2000))
  await save(FILES.monitorComments, comments.slice(0, 5000))

  const monitors = await load(FILES.monitors, [])
  const target = monitors.find((item) => item.id === monitor.id)
  if (target) {
    const display = remote.resolved?.display || remote.resolved?.nickname || target.displayName || ''
    target.displayName = display || target.displayName
    target.resolvedSecUid = remote.resolved?.secUid || target.resolvedSecUid || ''
    target.resolvedAwemeId = remote.resolved?.awemeId || target.resolvedAwemeId || ''
    target.lastScanAt = now
    target.lastAttemptAt = now
    target.lastError = ''
    if (target.type === 'comment') {
      target.workCount = comments.filter((item) => item.monitorId === target.id).length
    } else {
      target.workCount = contents.filter((item) => item.monitorId === target.id).length
    }
    target.status = target.status === '已暂停' ? '已暂停' : '监控中'
    await save(FILES.monitors, monitors)
  }
  return {
    ok: true,
    monitor: target || monitor,
    newWorks,
    newComments,
    totalWorks: (remote.works || []).length,
    totalComments: (remote.comments || []).length,
    message: remote.message || `抓取完成：作品 ${(remote.works || []).length} · 评论 ${(remote.comments || []).length}`,
    resolved: remote.resolved || null,
  }
}

async function runMonitorNow(monitorId, { force = true } = {}) {
  if (!monitorId) throw Object.assign(new Error('缺少监控 ID'), { status: 400, code: 'MONITOR_ID' })
  if (runningMonitorIds.has(monitorId)) {
    return { ok: false, code: 'BUSY', message: '该监控正在抓取中' }
  }
  const monitors = await load(FILES.monitors, [])
  const monitor = monitors.find((item) => item.id === monitorId)
  if (!monitor) throw Object.assign(new Error('监控不存在'), { status: 404, code: 'NOT_FOUND' })
  if (!force && monitor.status === '已暂停') {
    return { ok: false, code: 'PAUSED', message: '监控已暂停' }
  }
  if (normalizePlatform(monitor.platform) !== 'douyin') {
    throw Object.assign(new Error('目前仅抖音支持真实抓取'), { status: 400, code: 'PLATFORM' })
  }
  const accounts = await load(FILES.accounts, [])
  const account = pickAccount(
    accounts.filter((item) => normalizePlatform(item.platform) === 'douyin' && item.cookie),
    { accountName: monitor.accountName || '' },
  )
  if (!account?.cookie) {
    throw Object.assign(new Error('没有可用的已授权抖音账号，请先扫码登录'), { status: 400, code: 'NO_COOKIE' })
  }
  runningMonitorIds.add(monitorId)
  try {
    let target = monitor.target
    // 监控对象写的是本账号昵称时，直接用已同步的 secUid，避免搜索接口昵称匹配失败
    if (account.secUid && (
      target === account.name
      || target === account.uniqueId
      || target === `@${account.uniqueId || ''}`
    )) {
      target = account.secUid
    }
    let remote
    try {
      remote = await douyinBridgeFetch('POST', '/api/monitor/scan', {
        cookie: account.cookie,
        target,
        type: monitor.type || 'work',
        maxCount: parseRecentCount(monitor.recentCount),
        maxCommentPages: monitor.type === 'comment' ? 8 : 3,
      }, 120_000)
    } catch (error) {
      // 本账号作品监控：公开接口被拦时，回退到本机已同步作品
      if (monitor.type !== 'comment' && account.secUid && (target === account.secUid || target === account.name)) {
        const localWorks = (await load(FILES.works, []))
          .filter((item) => item.accountId === account.id)
          .slice(0, parseRecentCount(monitor.recentCount))
        if (localWorks.length) {
          remote = {
            ok: true,
            works: localWorks,
            comments: [],
            resolved: { secUid: account.secUid, nickname: account.name, uniqueId: account.uniqueId || '', display: account.name },
            message: `公开接口不可用，已用本机已同步作品 ${localWorks.length} 条`,
          }
        } else {
          throw error
        }
      } else {
        throw error
      }
    }
    return await persistMonitorScan(monitor, remote)
  } catch (error) {
    const list = await load(FILES.monitors, [])
    const target = list.find((item) => item.id === monitorId)
    if (target) {
      target.lastError = error.message || String(error)
      // Keep lastScanAt as the last successful scan. Failed attempts use a
      // separate timestamp so the scheduler retries at the configured interval.
      target.lastAttemptAt = new Date().toISOString()
      await save(FILES.monitors, list)
    }
    throw error
  } finally {
    runningMonitorIds.delete(monitorId)
  }
}

function intervalDue(monitor, now = Date.now()) {
  if (monitor.status === '已暂停') return false
  const span = MONITOR_INTERVAL_MS[monitor.interval] || MONITOR_INTERVAL_MS['每 10 分钟']
  const last = Date.parse(monitor.lastAttemptAt || monitor.lastScanAt || 0)
  if (!Number.isFinite(last) || !last) return true
  return now - last >= span
}

async function tickMonitors() {
  try {
    const monitors = await load(FILES.monitors, [])
    const due = monitors.filter((item) => normalizePlatform(item.platform) === 'douyin' && intervalDue(item)).slice(0, 2)
    for (const item of due) {
      try {
        await runMonitorNow(item.id, { force: false })
      } catch (_) {
        // 后台轮询失败保留 lastError，不中断其他任务
      }
    }
  } catch (_) {}
}

async function handle(req, res, url) {
  const path = url.pathname
  if (req.method === 'GET' && (path === '/health' || path === '/api/health')) {
    return json(res, 200, {
      ok: true,
      engine: 'shortvideo-node-bridge',
      upstreamPresent: existsSync(join(HERE, 'upstream', 'app')),
      dataDir: DATA_DIR,
      platforms: ['douyin', 'xiaohongshu', 'kuaishou', 'shipinhao'],
    })
  }

  if (req.method === 'GET' && path === '/api/accounts') {
    const requested = normalizePlatform(url.searchParams.get('platform') || '')
    const accounts = await load(FILES.accounts, [])
    let remoteChannels = null
    let remoteXhs = null
    if (!requested || requested === 'shipinhao') {
      try { remoteChannels = await creatorHubFetch('GET', '/api/accounts?platform=shipinhao') } catch (_) {}
    }
    if (!requested || requested === 'xiaohongshu') {
      try { remoteXhs = await creatorHubFetch('GET', '/api/accounts?platform=xhs') } catch (_) {}
    }
    const decorated = accounts.map((item) => {
      const remote = normalizePlatform(item.platform) === 'shipinhao' && Array.isArray(remoteChannels)
        ? remoteChannels.find((candidate) => String(candidate.id) === String(item.engineAccountId))
        : null
      const xhsRemote = normalizePlatform(item.platform) === 'xiaohongshu' && Array.isArray(remoteXhs)
        ? remoteXhs.find((candidate) => String(candidate.id) === String(item.engineAccountId))
        : null
      const channelReady = remote
        ? remote.status === 'active' && remote.has_creator === true
        : Boolean(item.engineAccountId && item.ready)
      const xhsReady = xhsRemote
        ? xhsRemote.status === 'active' && Boolean(xhsRemote.has_read_login || xhsRemote.has_creator)
        : Boolean(item.engineAccountId && item.ready)
      return {
      ...item,
      status: remote && normalizePlatform(item.platform) === 'shipinhao' && !channelReady ? 'invalid'
        : xhsRemote && !xhsReady ? 'invalid' : item.status,
      ready: normalizePlatform(item.platform) === 'douyin' ? Boolean(item.cookie)
        : normalizePlatform(item.platform) === 'xiaohongshu' ? xhsReady
        : ['shipinhao', 'kuaishou'].includes(normalizePlatform(item.platform)) ? channelReady : true,
      hasCookie: Boolean(item.cookie),
      syncError: remote && !channelReady ? '视频号登录态已失效，请重新扫码授权'
        : xhsRemote && !xhsReady ? '小红书登录态已失效，请重新扫码授权' : (item.syncError || ''),
      }
    })
    const rawPlatform = url.searchParams.get('platform')
    const filtered = !rawPlatform
      ? decorated
      : (PLATFORMS.has(normalizePlatform(rawPlatform))
        ? decorated.filter((item) => normalizePlatform(item.platform) === normalizePlatform(rawPlatform))
        : decorated)
    filtered.sort((a, b) => {
      // Prefer an account that is currently usable, then the most recently
      // connected record.  This also makes the result deterministic when
      // old login records were written more than once.
      if (Boolean(a.ready) !== Boolean(b.ready)) return a.ready ? -1 : 1
      return accountRecency(b) - accountRecency(a)
    })
    // A repeated login used to append another local row with the same
    // platform and display name.  The publish selectors only display the
    // name, so those rows looked like many different accounts.  Collapse
    // duplicate labels at the API boundary while retaining the newest,
    // usable record selected above.
    const seenLabels = new Set()
    const unique = filtered.filter((item) => {
      const key = `${normalizePlatform(item.platform)}\u0000${String(item.name || '').trim()}`
      if (seenLabels.has(key)) return false
      seenLabels.add(key)
      return true
    })
    return json(res, 200, unique)
  }

  if (req.method === 'POST' && path === '/api/accounts') {
    const body = await readBody(req)
    const platform = normalizePlatform(body.platform)
    if (!PLATFORMS.has(platform) && platform !== 'xiaohongshu') {
      return json(res, 400, { error: '不支持的平台', code: 'UNSUPPORTED_PLATFORM' })
    }
    const name = String(body.name || '').trim() || `${platform} 账号`
    const accounts = await load(FILES.accounts, [])
    const account = {
      id: randomUUID(),
      platform: platform === 'xhs' ? 'xiaohongshu' : platform,
      name,
      status: 'connected',
      loginMode: body.loginMode || 'manual',
      connectedAt: new Date().toISOString(),
      note: body.note || '本机授权账号',
    }
    accounts.push(account)
    await save(FILES.accounts, accounts)
    return json(res, 200, account)
  }

  if (req.method === 'POST' && path === '/api/login/start') {
    const body = await readBody(req)
    const platform = normalizePlatform(body.platform || 'douyin')
    const mode = body.mode === 'creator' ? 'creator' : 'qr'
    if (!LOGIN_URLS[platform]) {
      return json(res, 400, { error: '不支持的平台', code: 'UNSUPPORTED_PLATFORM' })
    }

    if (platform === 'shipinhao' || platform === 'kuaishou' || platform === 'xiaohongshu') {
      const enginePlatform = platform === 'xiaohongshu' ? 'xhs' : platform
      const path = platform === 'shipinhao' ? '/api/login/shipinhao/start'
        : platform === 'kuaishou'
          ? (mode === 'creator' ? '/api/login/kuaishou-creator/start' : '/api/login/kuaishou/start')
          : (mode === 'creator' ? '/api/login/xhs-creator/start' : '/api/login/xhs/start')
      const started = await creatorHubFetch('POST', path, undefined, 15_000)
      const session = {
        id: randomUUID(), platform: enginePlatform, mode, status: 'waiting', loginStyle: 'browser-window',
        creatorHubTaskId: started.task_id, loginUrl: '', opened: true,
        startedAt: new Date().toISOString(), expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
        message: started.hint || (platform === 'shipinhao' ? '已打开视频号助手窗口，请用微信扫码登录。' : platform === 'kuaishou' ? '已打开快手登录窗口，请完成扫码登录。' : '已打开小红书登录窗口，请完成扫码登录。'),
      }
      const sessions = await load(FILES.logins, [])
      sessions.unshift(session); await save(FILES.logins, sessions.slice(0, 50))
      return json(res, 200, session)
    }

    // 抖音扫码：走真二维码，拿到 Cookie 后才能同步作品/粉丝
    if (platform === 'douyin' && mode === 'qr') {
      const started = await douyinBridgeFetch('POST', '/api/qr/start', {})
      const session = {
        id: randomUUID(),
        platform,
        mode,
        status: 'waiting',
        loginStyle: started.loginStyle || 'browser-window',
        bridgeSessionId: started.id,
        qrcodeBase64: started.qrcodeBase64 || '',
        qrcodeUrl: started.qrcodeUrl || '',
        loginUrl: '',
        opened: true,
        startedAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
        message: started.message || '已打开抖音扫码窗口，请在弹出浏览器中完成登录',
      }
      const sessions = await load(FILES.logins, [])
      sessions.unshift(session)
      await save(FILES.logins, sessions.slice(0, 50))
      return json(res, 200, session)
    }

    const loginUrl = LOGIN_URLS[platform][mode]
    const session = {
      id: randomUUID(),
      platform,
      mode,
      status: 'waiting',
      loginStyle: 'browser',
      loginUrl,
      opened: openExternal(loginUrl),
      startedAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
      message: mode === 'creator'
        ? '已打开创作者平台，请在浏览器中登录后回到工作台确认。'
        : '已打开平台页面，请在浏览器中扫码登录后回到工作台确认。',
    }
    const sessions = await load(FILES.logins, [])
    sessions.unshift(session)
    await save(FILES.logins, sessions.slice(0, 50))
    return json(res, 200, session)
  }

  if (req.method === 'GET' && path.startsWith('/api/login/') && path.endsWith('/status')) {
    const id = path.slice('/api/login/'.length, -'/status'.length)
    const sessions = await load(FILES.logins, [])
    const session = sessions.find((item) => item.id === id)
    if (!session) return json(res, 404, { error: '登录会话不存在', code: 'LOGIN_NOT_FOUND' })
    if (session.status === 'waiting' && Date.parse(session.expiresAt) < Date.now()) {
      session.status = 'expired'
      await save(FILES.logins, sessions)
    }
    if (session.platform === 'douyin' && session.bridgeSessionId && session.status === 'waiting') {
      try {
        const polled = await douyinBridgeFetch('GET', `/api/qr/${encodeURIComponent(session.bridgeSessionId)}/poll`)
        session.bridgeStatus = polled.status
        session.message = polled.message || session.message
        if (polled.status === 'confirmed' && polled.cookie) {
          session.status = 'confirmed'
          session.cookie = polled.cookie
          session.nickname = polled.nickname || ''
          session.message = '扫码成功，正在接入账号并同步数据'
        } else if (polled.status === 'expired' || polled.status === 'error') {
          session.status = polled.status
        }
        await save(FILES.logins, sessions)
      } catch (error) {
        session.message = `扫码状态检查失败：${error.message}`
        await save(FILES.logins, sessions)
      }
    }
    if (['shipinhao', 'kuaishou', 'xhs'].includes(session.platform) && session.creatorHubTaskId && session.status === 'waiting') {
      try {
        const polled = await creatorHubFetch('GET', `/api/login/browser/poll?task_id=${encodeURIComponent(session.creatorHubTaskId)}`, undefined, 10_000)
        session.bridgeStatus = polled.status
        session.message = polled.hint || polled.message || session.message
        if (polled.status === 'confirmed') { session.status = 'confirmed'; session.engineAccountId = polled.account_id; session.message = session.platform === 'shipinhao' ? '扫码成功，可以接入视频号账号' : session.platform === 'kuaishou' ? '登录成功，可以接入快手账号' : '登录成功，可以接入小红书账号' }
        else if (['expired', 'error'].includes(polled.status)) session.status = polled.status
        await save(FILES.logins, sessions)
      } catch (error) {
        // Upstream removes terminal tasks after polling. Do not leave the
        // dashboard polling a dead QR session forever.
        const detail = String(error?.message || error || '')
        if (/task\s*(不存在|涓嶅瓨鍦)|404|LOGIN_NOT_FOUND/i.test(detail)) {
          session.status = 'expired'
          session.bridgeStatus = 'expired'
          session.message = '登录会话已失效，请重新授权'
        } else {
          session.message = `小红书登录状态检查失败：${detail}`
        }
        await save(FILES.logins, sessions)
      }
    }
    return json(res, 200, session)
  }

  if (req.method === 'POST' && path.startsWith('/api/login/') && path.endsWith('/complete')) {
    const id = path.slice('/api/login/'.length, -'/complete'.length)
    const body = await readBody(req)
    const sessions = await load(FILES.logins, [])
    const session = sessions.find((item) => item.id === id)
    if (!session) return json(res, 404, { error: '登录会话不存在', code: 'LOGIN_NOT_FOUND' })
    if (session.status === 'expired') return json(res, 400, { error: '登录已过期，请重新发起', code: 'LOGIN_EXPIRED' })

    if (['shipinhao', 'kuaishou', 'xhs'].includes(session.platform)) {
      if (session.status !== 'confirmed') return json(res, 400, { error: session.platform === 'shipinhao' ? '请先在视频号助手中完成微信扫码' : session.platform === 'kuaishou' ? '请先在快手登录窗口完成扫码' : '请先在小红书登录窗口完成扫码', code: 'LOGIN_NOT_CONFIRMED' })
      const remote = await creatorHubFetch('GET', `/api/accounts?platform=${session.platform}`)
      const latest = (Array.isArray(remote) ? remote : []).find(a => a.id === session.engineAccountId)
      if (!latest?.id) return json(res, 400, { error: `${session.platform} 登录成功但未找到账号记录，请重试`, code: 'ACCOUNT_NOT_FOUND' })
      const account = session.platform === 'shipinhao'
        ? mapCreatorHubAccount(latest)
        : session.platform === 'kuaishou'
          ? {
          id: `kuaishou-${latest.id}`, engineAccountId: latest.id, engineUid: latest.sec_uid || '', platform: 'kuaishou',
          name: latest.nickname || '快手账号', status: 'connected', ready: Boolean(latest.has_creator),
          hasCookie: Boolean(latest.has_creator), loginStyle: 'browser-window',
          followerCount: latest.follower_count ?? null, followingCount: latest.following_count ?? null,
          awemeCount: latest.aweme_count ?? null, connectedAt: new Date().toISOString(),
        }
          : {
            id: `xhs-${latest.id}`, engineAccountId: latest.id, engineUid: latest.sec_uid || '', platform: 'xiaohongshu',
            name: latest.nickname || '小红书账号',
            status: latest.status === 'active' ? 'connected' : 'invalid',
            // Normal XHS login has the main-site read session but may not
            // have creator cookies. Read readiness accepts either state.
            ready: latest.status === 'active' && Boolean(latest.has_read_login || latest.has_creator),
            hasCookie: Boolean(latest.has_read_login || latest.has_creator), loginStyle: 'browser-window',
            followerCount: latest.follower_count ?? null, awemeCount: latest.aweme_count ?? null,
            connectedAt: new Date().toISOString(),
          }
      const accounts = await load(FILES.accounts, [])
      const existing = accounts.find((item) => item.id === account.id)
      const merged = existing ? { ...existing, ...account, connectedAt: new Date().toISOString() } : { ...account, connectedAt: new Date().toISOString() }
      const normalizedPlatform = normalizePlatform(session.platform)
      const staleAccounts = accounts.filter((item) => normalizePlatform(item.platform) === normalizedPlatform && item.id !== merged.id)
      const staleAccountIds = new Set(staleAccounts.flatMap(item => [item.id, item.engineAccountId].filter(value => value != null).map(String)))
      const nextAccounts = [merged, ...accounts.filter((item) => (
        item.id !== account.id
        && !(normalizePlatform(item.platform) === normalizedPlatform && String(item.name || '').trim() === String(merged.name || '').trim())
      ))]
      await save(FILES.accounts, nextAccounts)
      // A successful re-login creates/returns a new CreatorHub account id.
      // Make it the default and move queued tasks off the stale account so a
      // QR login actually repairs the publish queue the user is looking at.
      const defaults = await getPublishDefaults()
      defaults[normalizedPlatform] = merged.id
      await save(FILES.publishDefaults, defaults)
      const tasks = await load(FILES.tasks, [])
      let tasksChanged = false
      for (const task of tasks) {
        if (normalizePlatform(task.platform) !== normalizedPlatform) continue
        if (task.status === 'done' || task.status === 'published' || task.status === 'canceled') continue
        if (staleAccountIds.has(String(task.accountId ?? task.account_id ?? ''))) {
          task.accountId = merged.id
          task.account_id = merged.id
          if (task.status === 'failed' && /登录|重新/.test(String(task.error || task.blockedReason || ''))) {
            task.status = 'pending'; task.error = ''; task.blockedReason = ''
          }
          tasksChanged = true
        }
      }
      if (tasksChanged) await save(FILES.tasks, tasks)
      let reboundCreatorHubTasks = 0
      try {
        const remoteTasks = await creatorHubFetch('GET', '/api/publish')
        for (const task of Array.isArray(remoteTasks) ? remoteTasks : []) {
          if (normalizePlatform(task.platform) !== normalizedPlatform) continue
          const oldAccountId = String(task.accountId ?? task.account_id ?? '')
          if (!staleAccountIds.has(oldAccountId)) continue
          const authFailure = task.status === 'failed' && /登录|重新/.test(String(task.error || task.blockedReason || ''))
          if (task.status !== 'pending' && !authFailure) continue
          await creatorHubFetch('PUT', `/api/publish/${encodeURIComponent(task.id)}`, { account_id: merged.id })
          reboundCreatorHubTasks += 1
        }
      } catch (error) {
        console.warn(`[publish] account ${merged.id} connected, queued task rebind failed: ${error.message}`)
      }
      const batches = await load(FILES.publishBatches, [])
      let batchesChanged = false
      for (const batch of batches) {
        for (const child of (batch.children || [])) {
          if (normalizePlatform(child.platform) !== normalizedPlatform) continue
          if (staleAccountIds.has(String(child.accountId ?? '')) && !child.taskId) {
            child.accountId = merged.id; child.accountName = merged.name; batchesChanged = true
            if (child.status === 'failed' && /登录|重新/.test(String(child.error || ''))) {
              child.status = 'pending'; child.error = ''
            }
          }
        }
      }
      if (batchesChanged) await save(FILES.publishBatches, batches)
      session.status = 'completed'; session.accountId = account.id; session.completedAt = new Date().toISOString()
      await save(FILES.logins, sessions)
      let sync = null
      try { sync = session.platform === 'shipinhao' ? await syncChannelsAccount(merged) : session.platform === 'kuaishou' ? await syncKuaishouAccount(merged) : await syncXiaohongshuAccount(merged) }
      catch (error) { sync = { ok: false, error: error.message, message: `账号已接入，首次同步未完成：${error.message}` } }
      return json(res, 200, { session, account: merged, sync, reboundPublishTasks: reboundCreatorHubTasks })
    }

    // 抖音真扫码：若还在 waiting，先再 poll 一次
    if (session.platform === 'douyin' && session.bridgeSessionId && !session.cookie) {
      const polled = await douyinBridgeFetch('GET', `/api/qr/${encodeURIComponent(session.bridgeSessionId)}/poll`)
      if (polled.status === 'confirmed' && polled.cookie) {
        session.status = 'confirmed'
        session.cookie = polled.cookie
        session.nickname = polled.nickname || session.nickname || ''
      } else {
        return json(res, 400, {
          error: polled.message || '请先用抖音 App 完成扫码确认',
          code: 'LOGIN_NOT_CONFIRMED',
          status: polled.status,
        })
      }
    }

    const name = String(body.name || session.nickname || '').trim() || `${session.platform} 已授权账号`
    const accounts = await load(FILES.accounts, [])
    // 同平台同名账号：覆盖登录态，避免看板仍停在旧号
    let account = accounts.find((item) => (
      normalizePlatform(item.platform) === normalizePlatform(session.platform)
      && item.name === name
    ))
    if (account) {
      account.status = 'connected'
      account.loginMode = session.mode
      account.loginStyle = session.loginStyle || 'browser'
      account.loginSessionId = session.id
      account.cookie = session.cookie || account.cookie || ''
      account.connectedAt = new Date().toISOString()
      account.note = session.cookie
        ? '抖音扫码登录成功，已更新本机登录态'
        : '用户在系统浏览器完成平台授权后确认接入'
    } else {
      account = {
        id: randomUUID(),
        platform: session.platform,
        name,
        status: 'connected',
        loginMode: session.mode,
        loginStyle: session.loginStyle || 'browser',
        loginSessionId: session.id,
        cookie: session.cookie || '',
        connectedAt: new Date().toISOString(),
        note: session.cookie
          ? '抖音扫码登录成功，已保存本机登录态用于数据同步'
          : '用户在系统浏览器完成平台授权后确认接入',
      }
      accounts.push(account)
    }
    session.status = 'completed'
    session.accountId = account.id
    session.completedAt = new Date().toISOString()
    await save(FILES.accounts, accounts)
    await save(FILES.logins, sessions)

    let sync = null
    if (account.platform === 'douyin' && account.cookie) {
      try {
        await attachDouyinPublishAccount(account, true)
        account.publishSetupError = ''
      } catch (error) {
        account.publishSetupError = error.message
      }
      await save(FILES.accounts, accounts)
      try {
        const remote = await douyinBridgeFetch('POST', '/api/sync', {
          cookie: account.cookie,
          accountId: account.id,
          name: account.name,
        })
        sync = await persistDouyinSync(account, remote)
        // 若同步后发现 secUid 与已有账号重复，合并到旧账号并去掉新副本
        const refreshed = await load(FILES.accounts, [])
        let latest = refreshed.find((item) => item.id === account.id)
        if (latest?.secUid) {
          const twin = refreshed.find((item) => (
            item.id !== latest.id
            && normalizePlatform(item.platform) === 'douyin'
            && item.secUid === latest.secUid
          ))
          if (twin) {
            twin.cookie = latest.cookie || twin.cookie
            twin.name = latest.name || twin.name
            twin.followerCount = latest.followerCount ?? twin.followerCount
            twin.awemeCount = latest.awemeCount ?? twin.awemeCount
            twin.avatar = latest.avatar || twin.avatar
            twin.uniqueId = latest.uniqueId || twin.uniqueId
            twin.lastSyncedAt = latest.lastSyncedAt || twin.lastSyncedAt
            twin.connectedAt = latest.connectedAt || twin.connectedAt
            twin.status = 'connected'
            const kept = refreshed.filter((item) => item.id !== latest.id)
            await save(FILES.accounts, kept)
            const worksAll = await load(FILES.works, [])
            await save(FILES.works, worksAll.map((item) => (
              item.accountId === latest.id ? { ...item, accountId: twin.id } : item
            )))
            const snaps = await load(FILES.snapshots, [])
            await save(FILES.snapshots, snaps.map((item) => (
              item.accountId === latest.id ? { ...item, accountId: twin.id } : item
            )))
            latest = twin
            account = twin
            session.accountId = twin.id
            await save(FILES.logins, sessions)
          }
        }
        if (latest) Object.assign(account, latest)
      } catch (error) {
        sync = { ok: false, synced: 0, error: error.message, code: error.code || 'SYNC_FAILED' }
      }
    }

    return json(res, 200, { session, account, sync })
  }

  if (req.method === 'DELETE' && path.startsWith('/api/accounts/')) {
    const id = path.slice('/api/accounts/'.length)
    const accounts = await load(FILES.accounts, [])
    const next = accounts.filter((item) => item.id !== id)
    await save(FILES.accounts, next)
    return json(res, 200, { ok: true })
  }

  if (req.method === 'POST' && path === '/api/publish/upload') {
    return json(res, 200, await saveMultipartUpload(req))
  }

  if (req.method === 'POST' && path === '/api/publish/upload-base64') {
    const body = await readBody(req)
    const encoded = String(body.fileBase64 || '')
    if (!encoded || encoded.length > 400 * 1024 * 1024) return json(res, 400, { error: '素材为空或超过 300MB 限制', code: 'INVALID_MEDIA' })
    const clean = encoded.includes(',') ? encoded.slice(encoded.indexOf(',') + 1) : encoded
    const name = String(body.fileName || 'upload.mp4').replace(/[^\w.\-\u4e00-\u9fff]/g, '_')
    const dest = join(DATA_DIR, 'uploads', `${randomUUID()}-${name}`)
    await mkdir(dirname(dest), { recursive: true })
    await writeFile(dest, Buffer.from(clean, 'base64'))
    return json(res, 200, { files: [{ path: dest, name: body.fileName || name }] })
  }

  if (path === '/api/publish/defaults') {
    if (req.method === 'GET') return json(res, 200, await getPublishDefaults())
    if (req.method === 'PUT' || req.method === 'POST') {
      const body = await readBody(req)
      const platform = normalizePlatform(body.platform)
      if (!BATCH_PLATFORMS.includes(platform) || !body.accountId) return json(res, 400, { error: '平台或默认账号无效', code: 'INVALID_DEFAULT' })
      const accounts = await load(FILES.accounts, [])
      const account = accounts.find(item => String(item.id) === String(body.accountId) && accountReadyForPublish(item, platform))
      if (!account) return json(res, 400, { error: '默认账号不存在或尚未授权', code: 'INVALID_DEFAULT_ACCOUNT' })
      const defaults = await getPublishDefaults(); defaults[platform] = account.id
      await save(FILES.publishDefaults, defaults)
      return json(res, 200, defaults)
    }
  }

  if (path === '/api/publish/batches') {
    const batches = await load(FILES.publishBatches, [])
    if (req.method === 'GET') return json(res, 200, batches.slice().reverse())
    if (req.method === 'POST') {
      const body = await readBody(req)
      const accounts = await load(FILES.accounts, [])
      const defaults = await getPublishDefaults()
      const requested = Array.isArray(body.platforms) ? body.platforms : BATCH_PLATFORMS
      const platforms = [...new Set(requested.map(item => normalizePlatform(typeof item === 'string' ? item : item.platform)).filter(p => BATCH_PLATFORMS.includes(p)))]
      if (!platforms.length) return json(res, 400, { error: '请至少选择一个发布平台', code: 'NO_PLATFORMS' })
      const order = Array.isArray(body.platformOrder) ? body.platformOrder.map(normalizePlatform) : platforms
      const ordered = [...new Set([...order, ...platforms])].filter(p => platforms.includes(p))
      const videos = Array.isArray(body.videos) && body.videos.length
        ? body.videos : [body]
      if (videos.some(video => !Array.isArray(video.mediaPaths || video.media_paths)
        || !(video.mediaPaths || video.media_paths).length)) {
        return json(res, 400, { error: '请为每个视频选择素材', code: 'NO_MEDIA' })
      }
      const children = ordered.flatMap((platform, platformIndex) => {
        const requestedItem = (Array.isArray(body.platforms) ? body.platforms : []).find(item => normalizePlatform(typeof item === 'string' ? item : item.platform) === platform)
        const accountId = typeof requestedItem === 'object' && requestedItem.accountId ? requestedItem.accountId : defaults[platform]
        const account = accounts.find(item => String(item.id) === String(accountId) && accountReadyForPublish(item, platform))
        return videos.map((video, videoIndex) => ({
          id: randomUUID(), platform, accountId: account?.id || accountId || '',
          accountName: account?.name || '', sortOrder: platformIndex * videos.length + videoIndex + 1,
          videoIndex, title: String(video.title || body.title || ''),
          status: account ? 'pending' : 'blocked',
          error: account ? '' : '请先设置或授权默认账号',
          payload: {
            title: String(video.title || body.title || ''),
            desc: video.desc ?? body.desc ?? '', topics: video.topics ?? body.topics ?? [],
            mediaType: video.mediaType || video.media_type || body.mediaType || body.media_type || 'video',
            mediaPaths: video.mediaPaths || video.media_paths,
            visibility: video.visibility || body.visibility || 'public',
            allowSave: video.allowSave ?? video.allow_save ?? body.allowSave ?? body.allow_save ?? true,
            scheduledAt: video.scheduledAt ?? video.scheduled_at ?? body.scheduledAt ?? body.scheduled_at ?? null,
          },
        }))
      })
      const mediaPaths = Array.isArray(body.mediaPaths) ? body.mediaPaths : (videos[0].mediaPaths || videos[0].media_paths || [])
      const batchPayload = { ...body, mediaPaths }
      delete batchPayload.videos
      const now = new Date().toISOString()
      const hasPending = children.some(item => item.status === 'pending')
      const batch = { id: `batch-${randomUUID()}`, status: hasPending ? 'queued' : 'partial_failed', mode: body.mode === 'parallel' ? 'parallel' : 'serial', createdAt: now, ...(!hasPending ? { finishedAt: now } : {}), title: String(body.title || ''), payload: batchPayload, children }
      batches.push(batch); await save(FILES.publishBatches, batches)
      if (body.autoRun !== false && hasPending) runPublishBatch(batch.id).catch(() => {})
      return json(res, 200, batch)
    }
  }

  const batchRun = /^\/api\/publish\/batches\/([^/]+)\/run$/.exec(path)
  if (req.method === 'POST' && batchRun) {
    const id = decodeURIComponent(batchRun[1]); const batch = (await load(FILES.publishBatches, [])).find(item => item.id === id)
    if (!batch) return json(res, 404, { error: '批次不存在' })
    runPublishBatch(id).catch(() => {}); return json(res, 202, { ...batch, status: 'running' })
  }
  const batchDelete = /^\/api\/publish\/batches\/([^/]+)$/.exec(path)
  if (req.method === 'DELETE' && batchDelete) {
    const id = decodeURIComponent(batchDelete[1])
    const batches = await load(FILES.publishBatches, [])
    const batch = batches.find(item => item.id === id)
    if (!batch) return json(res, 404, { error: '批次不存在' })
    if (batch.status === 'running') return json(res, 409, { error: '批次正在执行，不能删除，请先停止任务', code: 'BATCH_RUNNING' })
    batch.status = 'canceled'; batch.finishedAt = new Date().toISOString()
    for (const child of batch.children || []) {
      if (['queued', 'pending', 'publishing'].includes(child.status)) child.status = 'canceled'
    }
    await save(FILES.publishBatches, batches)
    return json(res, 200, { ok: true, id, deleted: true })
  }
  if (req.method === 'GET' && /^\/api\/publish\/batches\/[^/]+$/.test(path)) {
    const id = decodeURIComponent(path.split('/').pop()); const batch = (await load(FILES.publishBatches, [])).find(item => item.id === id)
    return batch ? json(res, 200, batch) : json(res, 404, { error: '批次不存在' })
  }

  if (path === '/api/publish') {
    const tasks = await load(FILES.tasks, [])
    if (req.method === 'GET') {
      const rawPlatform = url.searchParams.get('platform')
      const accounts = await load(FILES.accounts, [])
      const hasCreatorHubAccounts = accounts.some(item => item.engineAccountId)
      let remoteTasks = []
      if (normalizePlatform(rawPlatform || '') === 'shipinhao' || hasCreatorHubAccounts) {
        const remote = await creatorHubFetch('GET', `/api/publish${rawPlatform ? `?platform=${encodeURIComponent(normalizePlatform(rawPlatform) === 'xiaohongshu' ? 'xhs' : normalizePlatform(rawPlatform))}` : ''}`)
        const hidden = new Set((await load(FILES.hiddenPublishTasks, [])).map(String))
        remoteTasks = (Array.isArray(remote) ? remote : [])
          .filter(task => !hidden.has(String(task.id)))
          .map(task => mapCreatorHubPublishTask(task, accounts))
      }
      const remoteIds = new Set(remoteTasks.map(task => String(task.id)))
      const localTasks = tasks.filter(task => task.status !== 'canceled' && !task.creatorHubTaskId && !remoteIds.has(String(task.id)))
      const combined = [...remoteTasks, ...localTasks]
      return json(res, 200, rawPlatform
        ? combined.filter(item => normalizePlatform(item.platform) === normalizePlatform(rawPlatform))
        : combined)
    }
    if (req.method === 'POST') {
      const input = await readBody(req)
      const body = { ...input, accountId: input.account_id ?? input.accountId, mediaType: input.media_type ?? input.mediaType, mediaPaths: input.media_paths ?? input.mediaPaths, allowSave: input.allow_save ?? input.allowSave, scheduledAt: input.scheduled_at ?? input.scheduledAt }
      const platform = normalizePlatform(body.platform || 'douyin')
      if (platform === 'shipinhao') {
        const accounts = await creatorHubFetch('GET', '/api/accounts?platform=shipinhao')
        const accountId = String(body.accountId || '').replace(/^shipinhao-/, '')
        const account = (Array.isArray(accounts) ? accounts : []).find((item) => String(item.id) === accountId)
          || (Array.isArray(accounts) ? accounts.find((item) => item.status === 'active' && item.has_creator) : null)
        if (!account?.id || !account.has_creator) return json(res, 400, { error: '请先完成视频号登录', code: 'NO_CREATOR_LOGIN' })
        const paths = Array.isArray(body.mediaPaths) ? body.mediaPaths : []
        if (!paths.length) return json(res, 400, { error: '请先选择视频素材', code: 'NO_MEDIA' })
        const remote = await creatorHubFetch('POST', '/api/publish', {
          account_id: Number(account.id), media_type: body.mediaType || 'video', title: String(body.title || '').slice(0, 20),
          desc: String(body.desc || '').slice(0, 5000), topics: Array.isArray(body.topics) ? body.topics.join(',' ) : String(body.topics || ''),
          location: String(body.location || ''), media_paths: paths, visibility: body.visibility || 'public',
          allow_save: body.allowSave !== false, scheduled_at: body.scheduledAt || null,
        }, 30_000)
        return json(res, 200, { ...mapCreatorHubTask({ ...remote, platform: 'shipinhao', account_name: account.nickname }), accountId: `shipinhao-${account.id}` })
      }
      const platformAccount = (await load(FILES.accounts, [])).find(item => String(item.id) === String(body.accountId) && normalizePlatform(item.platform) === platform)
      if (!platformAccount && ['douyin', 'xiaohongshu', 'kuaishou'].includes(platform)) return json(res, 400, { error: '请选择有效的已授权发布账号', code: 'NO_ACCOUNT' })
      if (platform !== 'shipinhao' && platformAccount && ['douyin', 'xiaohongshu', 'kuaishou'].includes(platform)) {
        let accountId = platformAccount.engineAccountId
        if (platform === 'douyin') accountId = await attachDouyinPublishAccount(platformAccount)
        else accountId = await resolveCreatorHubAccountId(platformAccount, platform)
        if (!accountId) return json(res, 400, { error: '发布账号尚未关联 CreatorHub 登录态，请重新登录后再创建任务', code: 'NO_CREATOR_LOGIN' })
        const paths = Array.isArray(body.mediaPaths) ? body.mediaPaths : []
        if (!paths.length) return json(res, 400, { error: '请先选择视频素材', code: 'NO_MEDIA' })
        const remote = await creatorHubFetch('POST', '/api/publish', {
          account_id: Number(accountId), media_type: body.mediaType || 'video',
          title: String(body.title || '').slice(0, platform === 'douyin' ? 30 : 80),
          desc: String(body.desc || body.body || '').slice(0, 5000),
          topics: Array.isArray(body.topics) ? body.topics.join(',') : String(body.topics || ''),
          media_paths: paths, visibility: body.visibility || 'public', allow_save: body.allowSave !== false,
          scheduled_at: body.scheduledAt || null,
        }, 30_000)
        return json(res, 200, mapCreatorHubPublishTask({ ...remote, platform }, await load(FILES.accounts, [])))
      }
      return json(res, 400, { error: '不支持的平台或发布账号无效', code: 'UNSUPPORTED_PLATFORM' })

    }
  }

  const publishTaskMatch = /^\/api\/publish\/([^/]+)$/.exec(path)
  if (req.method === 'DELETE' && publishTaskMatch) {
    const id = decodeURIComponent(publishTaskMatch[1])
    if (/^\d+$/.test(id)) {
      try {
        const result = await creatorHubFetch('DELETE', `/api/publish/${encodeURIComponent(id)}`)
        return json(res, 200, result)
      } catch (error) {
        if (error?.status !== 404) throw error
        const hidden = await load(FILES.hiddenPublishTasks, [])
        if (!hidden.some(item => String(item) === String(id))) hidden.push(String(id))
        await save(FILES.hiddenPublishTasks, hidden.slice(-1000))
        return json(res, 200, { ok: true, id: Number(id), deleted: false, hidden: true })
      }
    }
    const tasks = await load(FILES.tasks, [])
    const index = tasks.findIndex(item => String(item.id) === String(id))
    if (index < 0) return json(res, 404, { error: '任务不存在' })
    tasks.splice(index, 1)
    await save(FILES.tasks, tasks)
    return json(res, 200, { ok: true, id, deleted: true })
  }
  if (req.method === 'PUT' && publishTaskMatch) {
    const id = decodeURIComponent(publishTaskMatch[1])
    if (!/^\d+$/.test(id)) return json(res, 409, { error: '该旧任务尚未关联真实发布引擎，请重新创建发布任务', code: 'TASK_NOT_LINKED' })
    const body = await readBody(req)
    const updates = { ...body }
    if (updates.account_id) {
      const accounts = await load(FILES.accounts, [])
      const account = accounts.find(item => String(item.id) === String(updates.account_id))
      if (!account) return json(res, 400, { error: '找不到所选发布账号', code: 'NO_ACCOUNT' })
      updates.account_id = Number(account.engineAccountId || (account.platform === 'douyin' ? await attachDouyinPublishAccount(account) : await resolveCreatorHubAccountId(account, account.platform)))
      if (!updates.account_id) return json(res, 400, { error: '发布账号尚未关联 CreatorHub 登录态，请重新登录', code: 'NO_CREATOR_LOGIN' })
    }
    const remote = await creatorHubFetch('PUT', `/api/publish/${encodeURIComponent(id)}`, updates)
    return json(res, 200, mapCreatorHubPublishTask(remote, await load(FILES.accounts, [])))
  }

  if (req.method === 'POST' && /^\/api\/publish\/[^/]+\/(run|run-now)$/.test(path)) {
    const id = path.split('/')[3]
    if (id && /^\d+$/.test(id)) {
      const result = await creatorHubFetch('POST', `/api/publish/${id}/run-now`, undefined, PUBLISH_RUN_TIMEOUT_MS)
      return json(res, 200, result)
    }
    return json(res, 409, { error: '该旧任务没有真实发布引擎映射，不能立即发布；请重新创建任务', code: 'TASK_NOT_LINKED' })
  }

  if (req.method === 'POST' && /^\/api\/publish\/[^/]+\/confirm$/.test(path)) {
    const id = path.split('/')[3]
    if (id && /^\d+$/.test(id)) {
      const result = await creatorHubFetch('POST', `/api/publish/${id}/confirm`)
      return json(res, 200, mapCreatorHubPublishTask(result, await load(FILES.accounts, [])))
    }
    return json(res, 409, { error: '该任务没有真实发布引擎映射，无法确认' })
  }

  if (req.method === 'POST' && /^\/api\/publish\/[^/]+\/retry$/.test(path)) {
    const id = path.split('/')[3]
    if (id && /^\d+$/.test(id)) {
      const result = await creatorHubFetch('POST', `/api/publish/${id}/retry`)
      return json(res, 200, mapCreatorHubPublishTask(result, await load(FILES.accounts, [])))
    }
    return json(res, 409, { error: '该任务没有真实发布引擎映射，无法重新发布' })
  }

  if (req.method === 'POST' && /^\/api\/publish\/[^/]+\/cancel$/.test(path)) {
    const id = path.split('/')[3]
    if (id && /^\d+$/.test(id)) {
      try {
        const result = await creatorHubFetch('DELETE', `/api/publish/${id}`)
        return json(res, 200, result)
      } catch (error) {
        // Older CreatorHub builds, or already-removed tasks, return 404. Keep
        // the workbench usable by hiding that stale remote row locally.
        if (error?.status !== 404) throw error
        const hidden = await load(FILES.hiddenPublishTasks, [])
        if (!hidden.some(item => String(item) === String(id))) {
          hidden.push(String(id))
          await save(FILES.hiddenPublishTasks, hidden.slice(-1000))
        }
        return json(res, 200, { ok: true, id: Number(id), deleted: false, hidden: true })
      }
    }
    const tasks = await load(FILES.tasks, [])
    const task = tasks.find((item) => item.id === id)
    if (!task) return json(res, 404, { error: '任务不存在' })
    task.status = 'canceled'
    task.updatedAt = new Date().toISOString()
    await save(FILES.tasks, tasks)
    return json(res, 200, task)
  }

  if (req.method === 'GET' && path === '/api/task-queue') {
    const accounts = await load(FILES.accounts, [])
    const localTasks = (await load(FILES.tasks, [])).filter(task => task.status !== 'canceled')
    const remoteTasks = accounts.some(account => account.engineAccountId)
      ? (await creatorHubFetch('GET', '/api/publish')).map(task => mapCreatorHubPublishTask(task, accounts)) : []
    const tasks = [...remoteTasks, ...localTasks]
    return json(res, 200, {
      items: tasks.map((task) => ({
        queue: 'publishes',
        queue_label: '内容发布',
        id: task.id,
        platform: task.platform,
        status: task.status,
        title: task.title,
        blocked_reason: task.blockedReason || '',
        created_at: task.createdAt,
        scheduled_at: task.scheduledAt,
      })),
      stats: queueStats(tasks),
    })
  }

  if (req.method === 'GET' && path === '/api/overview/summary') {
    const platform = normalizePlatform(url.searchParams.get('platform') || 'douyin')
    const accountId = url.searchParams.get('accountId') || ''
    const accountName = url.searchParams.get('accountName') || ''
    const accounts = (await load(FILES.accounts, [])).filter((item) => normalizePlatform(item.platform) === platform)
    const account = pickAccount(accounts, { accountId, accountName })
    const tasks = (await load(FILES.tasks, [])).filter((item) => normalizePlatform(item.platform) === platform)
    const allWorks = await load(FILES.works, [])
    const allSnapshots = await load(FILES.snapshots, [])
    const works = allWorks.filter((item) => {
      if (normalizePlatform(item.platform) !== platform) return false
      if (!account) return true
      return item.accountId === account.id
    })
    const snapshots = allSnapshots.filter((item) => {
      if (normalizePlatform(item.platform) !== platform) return false
      if (!account) return true
      return item.accountId === account.id
    })
    const latest = snapshots.at(-1) || null
    if (platform === 'shipinhao') {
      const social = account ? (await load(FILES.social, {}))[account.id] || {} : {}
      const summary = channelsSummary(account, works, snapshots)
      return json(res, 200, { platform, accounts: accounts.length, ...summary,
        following: social.following?.length ?? summary.following,
        messages: social.messages?.length ?? summary.messages,
        fans: social.fans?.length ? social.fans.length : summary.fans })
    }
    if (platform === 'douyin') return json(res, 200, { platform, accounts: accounts.length, ...douyinSummary(account, works, snapshots) })
    if (platform === 'kuaishou') return json(res, 200, { platform, accounts: accounts.length, ...kuaishouSummary(account, works, snapshots) })
    if (platform === 'xiaohongshu') return json(res, 200, { platform, accounts: accounts.length, ...xiaohongshuSummary(account, works, snapshots) })
    const bars = Array.from({ length: 7 }, () => 0)
    const commentBars = Array.from({ length: 7 }, () => 0)
    const now = Date.now()
    const sortedWorks = [...works].sort((a, b) => Number(b.createTime || 0) - Number(a.createTime || 0))
    for (const work of works) {
      let ts = Number(work.createTime || 0)
      if (!ts) continue
      if (ts < 1e12) ts *= 1000
      const dayIndex = Math.floor((now - ts) / 86400000)
      if (dayIndex >= 0 && dayIndex < 7) {
        bars[6 - dayIndex] += 1
        commentBars[6 - dayIndex] += Number(work.commentCount || 0)
      }
    }
    return json(res, 200, {
      platform,
      accounts: accounts.length,
      accountId: account?.id || '',
      accountName: account?.name || '',
      works: Math.max(works.length, latest?.awemeCount ?? 0, account?.awemeCount ?? 0),
      fans: latest?.followerCount ?? account?.followerCount ?? 0,
      following: account?.followingCount ?? 0,
      messages: account?.messageCount ?? 0,
      snap: snapshots.length,
      pendingTasks: tasks.filter((item) => item.status === 'pending' || item.status === 'publishing').length,
      snapshots: snapshots.slice(-30),
      fanTrend: fanTrendFromSnapshots(snapshots, 15),
      bars,
      commentBars,
      rows: sortedWorks.slice(0, 20).map((work) => [
        work.title || '未命名作品',
        String(work.playCount ?? 0),
        String(work.diggCount ?? 0),
        String(work.commentCount ?? 0),
      ]),
      workItems: sortedWorks.slice(0, 20),
    })
  }

  if (req.method === 'GET' && path === '/api/dashboard/data') {
    const [accounts, works, snapshots, oldHistory, monitors, publishTasks] = await Promise.all([
      load(FILES.accounts, []), load(FILES.works, []), load(FILES.snapshots, []),
      load(FILES.workHistory, []), load(FILES.monitors, []), load(FILES.tasks, []),
    ])
    const history = captureWorkHistory(oldHistory, works)
    if (history.length !== oldHistory.length || history.some((row, i) => row !== oldHistory[i])) {
      await save(FILES.workHistory, history)
    }
    let taskRows = publishTasks
    if (accounts.some(account => account.engineAccountId)) {
      try {
        const remote = await creatorHubFetch('GET', '/api/publish', undefined, 30_000)
        const links = new Map(accounts.filter(account => account.engineAccountId)
          .map(account => [String(account.engineAccountId), account.id]))
        const mapped = (Array.isArray(remote) ? remote : []).map(task => ({
          id: task.id, platform: normalizePlatform(task.platform), accountId: links.get(String(task.account_id)) || null,
          title: task.title || '', status: task.status || '', resultUrl: task.result_url || '',
          createdAt: task.created_at || '', engineItemId: task.item_id || task.result_item_id || '',
        })).filter(task => task.accountId)
        taskRows = [...taskRows, ...mapped]
      } catch (_) { /* work and account analytics remain available while publish history is offline */ }
    }
    try {
      return json(res, 200, buildDashboard({ accounts, works, snapshots, history, monitors, comments: [], tasks: taskRows },
        Object.fromEntries(url.searchParams), Date.now()))
    } catch (error) {
      return json(res, 400, { error: error.message })
    }
  }

  if (req.method === 'GET' && path === '/api/account-works') {
    const works = await load(FILES.works, [])
    const accountId = url.searchParams.get('accountId')
    return json(res, 200, accountId ? works.filter((item) => item.accountId === accountId) : works)
  }

  if (req.method === 'POST' && path === '/api/account-works/sync') {
    const body = await readBody(req)
    const accounts = await load(FILES.accounts, [])
    const platformAccounts = accounts.filter((item) => normalizePlatform(item.platform) === normalizePlatform(body.platform || 'douyin'))
    const account = body.accountId
      ? accounts.find((item) => item.id === body.accountId)
      : pickAccount(
        platformAccounts.filter((item) => normalizePlatform(item.platform) !== 'douyin' || item.cookie),
        { accountName: body.accountName || body.name || '' },
      )
    if (!account) {
      return json(res, 400, { error: '没有可同步的已授权账号', code: 'NO_ACCOUNT' })
    }
    if (normalizePlatform(account.platform) === 'shipinhao') return json(res, 200, await syncChannelsAccount(account))
    if (normalizePlatform(account.platform) === 'kuaishou') return json(res, 200, await syncKuaishouAccount(account))
    if (normalizePlatform(account.platform) === 'xiaohongshu') return json(res, 200, await syncXiaohongshuAccount(account))
    if (normalizePlatform(account.platform) !== 'douyin') {
      return json(res, 200, {
        ok: true,
        synced: 0,
        code: 'SYNC_DEFERRED',
        message: `${account.platform} 真实同步尚未接入，当前仅抖音支持扫码后拉数。`,
      })
    }
    if (!account.cookie) {
      return json(res, 400, {
        error: '该抖音账号没有可用登录态，请重新扫码登录',
        code: 'NO_COOKIE',
      })
    }
    const remote = await douyinBridgeFetch('POST', '/api/sync', {
      cookie: account.cookie,
      accountId: account.id,
      name: account.name,
    })
    return json(res, 200, await persistDouyinSync(account, remote))
  }

  if (req.method === 'GET' && path === '/api/account-social') {
    const accountId = url.searchParams.get('accountId') || ''
    const kind = url.searchParams.get('kind') || ''
    const all = await load(FILES.social, {})
    const entry = accountId ? (all[accountId] || null) : null
    if (!entry) return json(res, 200, { accountId, fans: [], following: [], messages: [], syncedAt: '' })
    if (kind === 'fans') return json(res, 200, { accountId, items: entry.fans || [], syncedAt: entry.syncedAt || '' })
    if (kind === 'following') return json(res, 200, { accountId, items: entry.following || [], syncedAt: entry.syncedAt || '' })
    if (kind === 'messages') return json(res, 200, { accountId, items: entry.messages || [], syncedAt: entry.syncedAt || '' })
    return json(res, 200, { accountId, ...entry })
  }

  if (req.method === 'POST' && path === '/api/account-social/sync') {
    const body = await readBody(req)
    const accounts = await load(FILES.accounts, [])
    const account = body.accountId
      ? accounts.find((item) => item.id === body.accountId)
      : pickAccount(accounts.filter((item) => ['douyin', 'kuaishou', 'xiaohongshu', 'shipinhao'].includes(normalizePlatform(item.platform))), {
        accountName: body.accountName || '',
      })
    if (!account) return json(res, 400, { error: '没有可同步的已授权账号', code: 'NO_ACCOUNT' })
    const platform = normalizePlatform(account.platform)
    const kinds = Array.isArray(body.kinds) ? body.kinds : ['fans', 'following', 'messages']
    const socialPlan = creatorHubSocialPlan(platform, kinds)
    if (socialPlan) {
      if (!socialPlan.supported) {
        return json(res, 200, {
          ok: false, supported: false, accountId: account.id,
          code: socialPlan.code || 'UNSUPPORTED_SOCIAL_DATA',
          message: socialPlan.message,
        })
      }
      const engineAccountId = await resolveCreatorHubAccountId(account, platform)
      if (!engineAccountId) return json(res, 400, { error: `该${platform === 'kuaishou' ? '快手' : '小红书'}账号没有可用登录态，请重新授权登录`, code: 'NO_ENGINE_ACCOUNT' })
      const all = await load(FILES.social, {})
      const previous = all[account.id] || { fans: [], following: [], messages: [] }
      if (platform === 'kuaishou' && kinds.includes('messages')) {
        const sync = await creatorHubFetch('POST', `/api/accounts/${encodeURIComponent(engineAccountId)}/dm/sync`, undefined, 230_000)
        if (sync.ok !== true) throw new Error(sync.reason || sync.error || '快手私信同步失败')
        const conversations = await creatorHubFetch('GET', `/api/dm/conversations?account_id=${encodeURIComponent(engineAccountId)}&limit=200`, undefined, 30_000)
        const messages = (Array.isArray(conversations) ? conversations : []).map(item => ({
          id: item.id, conversationId: item.conv_id, nickname: item.peer_nickname || '会话',
          avatar: item.peer_avatar || '', lastText: item.last_text || '',
          unread: Number(item.unread_count || 0), updatedAt: item.last_time || 0,
        }))
        all[account.id] = { ...previous, messages, syncedAt: new Date().toISOString() }
        await save(FILES.social, all)
        return json(res, 200, { ok: true, accountId: account.id, ...all[account.id],
          counts: { fans: previous.fans.length, following: previous.following.length, messages: messages.length },
          message: `快手私信会话已同步 ${messages.length} 条` })
      }
      for (const { kind, direction } of socialPlan.directions) {
        const sync = await creatorHubFetch('POST', `/api/accounts/${encodeURIComponent(engineAccountId)}/follows/sync?direction=${direction}`, undefined, 230_000)
        if (sync.skipped || sync.ok !== true) throw new Error(sync.reason || '平台暂未完成关系同步，请稍后重试')
        const remote = await creatorHubFetch('GET', `/api/follows?account_id=${encodeURIComponent(engineAccountId)}&direction=${direction}&page=1&page_size=200`, undefined, 30_000)
        previous[kind] = Array.isArray(remote.items) ? remote.items : []
      }
      all[account.id] = { ...previous, syncedAt: new Date().toISOString() }
      await save(FILES.social, all)
      return json(res, 200, {
        ok: true, accountId: account.id, ...all[account.id],
        counts: { fans: all[account.id].fans.length, following: all[account.id].following.length, messages: 0 },
        message: `${platform === 'kuaishou' ? '快手' : '小红书'}关系数据已同步`,
      })
    }
    if (!account.cookie) return json(res, 400, { error: '该抖音账号没有可用登录态，请重新扫码登录', code: 'NO_COOKIE' })
    const remote = await douyinBridgeFetch('POST', '/api/social', {
      cookie: account.cookie,
      kinds,
    })
    const all = await load(FILES.social, {})
    const prev = all[account.id] || { fans: [], following: [], messages: [] }
    all[account.id] = {
      fans: kinds.includes('fans') ? (remote.fans || []) : (prev.fans || []),
      following: kinds.includes('following') ? (remote.following || []) : (prev.following || []),
      messages: kinds.includes('messages') ? (remote.messages || []) : (prev.messages || []),
      syncedAt: new Date().toISOString(),
      profile: remote.profile || prev.profile || {},
    }
    await save(FILES.social, all)
    const targetAccounts = await load(FILES.accounts, [])
    const target = targetAccounts.find((item) => item.id === account.id)
    if (target) {
      target.followerCount = remote.profile?.followerCount ?? target.followerCount
      target.followingCount = remote.profile?.followingCount ?? target.followingCount
      target.messageCount = (all[account.id].messages || []).length
      await save(FILES.accounts, targetAccounts)
    }
    return json(res, 200, {
      ok: true,
      accountId: account.id,
      ...all[account.id],
      counts: remote.counts || {
        fans: (all[account.id].fans || []).length,
        following: (all[account.id].following || []).length,
        messages: (all[account.id].messages || []).length,
      },
      message: remote.message || '关系数据已同步',
    })
  }

  if (req.method === 'GET' && path === '/api/monitors') {
    const platform = normalizePlatform(url.searchParams.get('platform') || '')
    const q = String(url.searchParams.get('q') || '').trim().toLowerCase()
    const status = String(url.searchParams.get('status') || '').trim()
    let items = await load(FILES.monitors, [])
    if (platform) items = items.filter((item) => normalizePlatform(item.platform) === platform)
    if (status && status !== '全部状态') items = items.filter((item) => item.status === status)
    if (q) {
      items = items.filter((item) => {
        const hay = `${item.target || ''} ${item.note || ''} ${item.displayName || ''} ${item.accountName || ''}`.toLowerCase()
        return hay.includes(q)
      })
    }
    return json(res, 200, items)
  }

  if (req.method === 'POST' && path === '/api/monitors') {
    const body = await readBody(req)
    const items = await load(FILES.monitors, [])
    const item = {
      id: randomUUID(),
      platform: normalizePlatform(body.platform || 'douyin'),
      type: body.type === 'comment' ? 'comment' : 'work',
      target: String(body.target || '').trim(),
      targetType: body.targetType || 'auto',
      accountName: body.accountName || '',
      interval: body.interval || '每 10 分钟',
      recentCount: body.recentCount || '最近 20 条',
      note: body.note || '',
      displayName: '',
      status: '监控中',
      createdAt: new Date().toISOString(),
      lastScanAt: '',
      lastAttemptAt: '',
      lastError: '',
      workCount: 0,
    }
    if (!item.target) return json(res, 400, { error: '请填写监控目标链接或文案', code: 'TARGET_REQUIRED' })
    items.unshift(item)
    await save(FILES.monitors, items.slice(0, 200))
    let scan = null
    if (normalizePlatform(item.platform) === 'douyin' && body.runNow !== false) {
      try {
        scan = await runMonitorNow(item.id, { force: true })
      } catch (error) {
        scan = { ok: false, message: error.message || String(error) }
      }
    }
    const saved = (await load(FILES.monitors, [])).find((row) => row.id === item.id) || item
    return json(res, 200, { ...saved, scan })
  }

  if (req.method === 'PATCH' && path.startsWith('/api/monitors/')) {
    const id = path.slice('/api/monitors/'.length).split('/')[0]
    const body = await readBody(req)
    const items = await load(FILES.monitors, [])
    const item = items.find((row) => row.id === id)
    if (!item) return json(res, 404, { error: '监控不存在', code: 'NOT_FOUND' })
    for (const key of ['target', 'note', 'interval', 'accountName', 'recentCount', 'targetType', 'status', 'displayName']) {
      if (body[key] != null) item[key] = body[key]
    }
    if (body.type === 'comment' || body.type === 'work') item.type = body.type
    await save(FILES.monitors, items)
    return json(res, 200, item)
  }

  if (req.method === 'POST' && /^\/api\/monitors\/[^/]+\/toggle$/.test(path)) {
    const id = path.split('/')[3]
    const items = await load(FILES.monitors, [])
    const item = items.find((row) => row.id === id)
    if (!item) return json(res, 404, { error: '监控不存在', code: 'NOT_FOUND' })
    item.status = item.status === '已暂停' ? '监控中' : '已暂停'
    await save(FILES.monitors, items)
    return json(res, 200, item)
  }

  if (req.method === 'POST' && /^\/api\/monitors\/[^/]+\/run-now$/.test(path)) {
    const id = path.split('/')[3]
    const result = await runMonitorNow(id, { force: true })
    return json(res, 200, result)
  }

  if (req.method === 'DELETE' && path.startsWith('/api/monitors/')) {
    const id = path.slice('/api/monitors/'.length).split('/')[0]
    const withRecords = url.searchParams.get('with_records') === 'true'
    const items = await load(FILES.monitors, [])
    const next = items.filter((row) => row.id !== id)
    if (next.length === items.length) return json(res, 404, { error: '监控不存在', code: 'NOT_FOUND' })
    await save(FILES.monitors, next)
    if (withRecords) {
      const contents = await load(FILES.monitorContents, [])
      const comments = await load(FILES.monitorComments, [])
      await save(FILES.monitorContents, contents.filter((row) => row.monitorId !== id))
      await save(FILES.monitorComments, comments.filter((row) => row.monitorId !== id))
    }
    return json(res, 200, { ok: true, id })
  }

  if (req.method === 'GET' && path === '/api/monitor-contents') {
    const platform = normalizePlatform(url.searchParams.get('platform') || '')
    const monitorId = url.searchParams.get('monitorId') || ''
    const q = String(url.searchParams.get('q') || '').trim().toLowerCase()
    const from = Date.parse(url.searchParams.get('from') || '')
    const to = Date.parse(url.searchParams.get('to') || '')
    let rows = await load(FILES.monitorContents, [])
    if (platform) rows = rows.filter((item) => normalizePlatform(item.platform) === platform)
    if (monitorId) rows = rows.filter((item) => item.monitorId === monitorId)
    if (Number.isFinite(from) && from) rows = rows.filter((item) => Date.parse(item.scannedAt || 0) >= from)
    if (Number.isFinite(to) && to) rows = rows.filter((item) => Date.parse(item.scannedAt || 0) <= to + 86400000)
    if (q) rows = rows.filter((item) => `${item.title || ''} ${item.id || ''}`.toLowerCase().includes(q))
    return json(res, 200, rows.slice(0, 500))
  }

  if (req.method === 'GET' && path === '/api/monitor-comments') {
    const platform = normalizePlatform(url.searchParams.get('platform') || '')
    const monitorId = url.searchParams.get('monitorId') || ''
    const q = String(url.searchParams.get('q') || '').trim().toLowerCase()
    const from = Date.parse(url.searchParams.get('from') || '')
    const to = Date.parse(url.searchParams.get('to') || '')
    let rows = await load(FILES.monitorComments, [])
    if (platform) rows = rows.filter((item) => normalizePlatform(item.platform) === platform)
    if (monitorId) rows = rows.filter((item) => item.monitorId === monitorId)
    if (Number.isFinite(from) && from) rows = rows.filter((item) => Date.parse(item.scannedAt || 0) >= from)
    if (Number.isFinite(to) && to) rows = rows.filter((item) => Date.parse(item.scannedAt || 0) <= to + 86400000)
    if (q) rows = rows.filter((item) => `${item.text || ''} ${item.nickname || ''}`.toLowerCase().includes(q))
    return json(res, 200, rows.slice(0, 800))
  }

  if (req.method === 'GET' && path === '/api/export/report') {
    const platform = normalizePlatform(url.searchParams.get('platform') || 'douyin')
    const accountId = url.searchParams.get('accountId') || ''
    const kind = url.searchParams.get('kind') || 'works'
    if (kind === 'monitors') {
      const monitors = (await load(FILES.monitors, [])).filter((item) => normalizePlatform(item.platform) === platform)
      const csv = toCsv([
        ['id', 'type', 'target', 'displayName', 'status', 'interval', 'workCount', 'lastScanAt', 'note'],
        ...monitors.map((item) => [item.id, item.type, item.target, item.displayName || '', item.status, item.interval, item.workCount, item.lastScanAt || '', item.note || '']),
      ])
      return json(res, 200, { ok: true, filename: `monitors-${platform}.csv`, csv })
    }
    if (kind === 'monitor-contents') {
      const rows = (await load(FILES.monitorContents, [])).filter((item) => normalizePlatform(item.platform || 'douyin') === platform)
      const csv = toCsv([
        ['id', 'monitorId', 'title', 'playCount', 'diggCount', 'commentCount', 'scannedAt'],
        ...rows.map((item) => [item.id, item.monitorId, item.title, item.playCount, item.diggCount, item.commentCount, item.scannedAt || '']),
      ])
      return json(res, 200, { ok: true, filename: `monitor-contents-${platform}.csv`, csv })
    }
    if (kind === 'monitor-comments') {
      const rows = (await load(FILES.monitorComments, [])).filter((item) => normalizePlatform(item.platform || 'douyin') === platform)
      const csv = toCsv([
        ['id', 'monitorId', 'awemeId', 'nickname', 'text', 'diggCount', 'scannedAt'],
        ...rows.map((item) => [item.id, item.monitorId, item.awemeId, item.nickname, item.text, item.diggCount, item.scannedAt || '']),
      ])
      return json(res, 200, { ok: true, filename: `monitor-comments-${platform}.csv`, csv })
    }
    const works = (await load(FILES.works, [])).filter((item) => {
      if (normalizePlatform(item.platform) !== platform) return false
      if (!accountId) return true
      return item.accountId === accountId
    })
    const csv = toCsv([
      ['id', 'title', 'playCount', 'diggCount', 'commentCount', 'shareCount', 'createTime'],
      ...works.map((item) => [item.id, item.title, item.playCount, item.diggCount, item.commentCount, item.shareCount, item.createTime]),
    ])
    return json(res, 200, { ok: true, filename: `account-works-${platform}.csv`, csv, count: works.length })
  }

  if (req.method === 'GET' && path.startsWith('/api/account-stats/')) {
    const accountId = path.slice('/api/account-stats/'.length)
    const snapshots = (await load(FILES.snapshots, [])).filter((item) => item.accountId === accountId)
    return json(res, 200, { accountId, snapshots, fanTrend: fanTrendFromSnapshots(snapshots, 15) })
  }

  if (req.method === 'GET' && path === '/api/work-health') {
    return json(res, 200, await load(FILES.health, []))
  }

  return json(res, 404, { error: 'Not Found' })
}

await mkdir(DATA_DIR, { recursive: true })
const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url || '/', `http://${HOST}:${PORT}`)
    await handle(req, res, url)
  } catch (error) {
    json(res, error.status || 500, { error: error.message || String(error), code: error.code || 'INTERNAL' })
  }
})

server.listen(PORT, HOST, () => {
  console.log(`[shortvideo-engine] http://${HOST}:${server.address().port} data=${DATA_DIR}`)
  setInterval(() => { tickMonitors().catch(() => {}) }, 60_000)
  setInterval(() => { tickAccountSync().catch(() => {}) }, 60_000)
  // Do not wait for the first interval after startup; recover connected
  // CreatorHub accounts as soon as the engine is accepting requests.
  tickAccountSync().catch(() => {})
})
