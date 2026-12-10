'use strict';
// 公众号数据复盘助手 · 本地服务（多账号版）
const http = require('http');
const fs = require('fs');
const path = require('path');
const { Store } = require('./lib/store');
const { WechatApi } = require('./lib/wechat');
const { Fetcher, BUCKET_APIS, DAILY_APIS } = require('./lib/fetcher');
const analytics = require('./lib/analytics');
const { reportData, toMarkdown } = require('./lib/report');
const { seedDemo } = require('./lib/demo');
const { yesterdayStr, addDays } = require('./lib/util');

const ROOT = __dirname;
const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.join(ROOT, 'data');
const REAL_DIR = path.join(DATA_DIR, 'store');        // 多账号：data/store/{accountId}/
const DEMO_DIR = path.join(DATA_DIR, 'demo-store');
const CONFIG_FILE = path.join(DATA_DIR, 'config.json');
const PORT = Number(process.env.PORT || 3456);
const HOST = process.env.HOST || '127.0.0.1';

// ---------- 应用状态 ----------
const state = {
  config: { accounts: [], activeAccount: null, demoMode: false },
  ctxs: new Map(),       // accountId -> { store, api, fetcher }
  demoCtx: null,         // 演示模式专用上下文
  lastSync: {},          // accountId -> { time, result }
  jobs: new Map(),
  jobSeq: 0,
};

// ---------- 配置加载与迁移 ----------
function migrateLegacyConfig(cfg) {
  // 旧格式：{appid, secret, demoMode} → 新格式：{accounts:[...], activeAccount, demoMode}
  if (cfg.appid !== undefined || cfg.secret !== undefined) {
    const id = 'default';
    cfg.accounts = [{ id, name: '默认账号', appid: cfg.appid || '', secret: cfg.secret || '' }];
    cfg.activeAccount = id;
    delete cfg.appid;
    delete cfg.secret;
    // 旧数据目录 data/store/*.json → data/store/default/
    if (fs.existsSync(REAL_DIR)) {
      const files = fs.readdirSync(REAL_DIR).filter(f => f.endsWith('.json'));
      if (files.length) {
        const newDir = path.join(REAL_DIR, id);
        fs.mkdirSync(newDir, { recursive: true });
        for (const f of files) fs.renameSync(path.join(REAL_DIR, f), path.join(newDir, f));
      }
    }
  }
  if (!Array.isArray(cfg.accounts)) cfg.accounts = [];
  if (cfg.activeAccount === undefined) cfg.activeAccount = cfg.accounts[0] ? cfg.accounts[0].id : null;
  cfg.demoMode = !!cfg.demoMode;
  return cfg;
}

function loadConfig() {
  try {
    state.config = migrateLegacyConfig(JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8')));
  } catch (_) {}
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

function saveConfig() {
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(state.config, null, 2));
}

function findAccount(id) { return state.config.accounts.find(a => a.id === id); }

// ---------- 账号上下文（store + api + fetcher） ----------
function getCtx(accountId) {
  if (!state.ctxs.has(accountId)) {
    const acc = findAccount(accountId);
    if (!acc) throw new Error(`账号不存在: ${accountId}`);
    const store = new Store(path.join(REAL_DIR, accountId));
    const api = new WechatApi(DATA_DIR, `token_${accountId}.json`);
    api.setCredentials(acc.appid, acc.secret);
    state.ctxs.set(accountId, { id: accountId, name: acc.name, store, api, fetcher: new Fetcher(api, store) });
  }
  return state.ctxs.get(accountId);
}

function dropCtx(accountId) {
  state.ctxs.delete(accountId);
  try { fs.unlinkSync(path.join(DATA_DIR, `token_${accountId}.json`)); } catch (_) {}
}

function getDemoCtx() {
  if (!state.demoCtx) {
    const store = new Store(DEMO_DIR);
    const api = new WechatApi(DATA_DIR, 'token_demo.json');
    state.demoCtx = { id: 'demo', name: '演示账号', store, api, fetcher: new Fetcher(api, store) };
  }
  return state.demoCtx;
}

function activeCtx() {
  if (state.config.demoMode) return getDemoCtx();
  const id = state.config.activeAccount;
  return id ? getCtx(id) : null;
}

// ---------- 同步任务 ----------
function expectedSteps(targets, begin, end) {
  const y = yesterdayStr();
  const n = Math.max(0, Math.min(400, Math.round((new Date(Math.min(end, y) + 'T00:00:00') - new Date(begin + 'T00:00:00')) / 86400000) + 1));
  if (n <= 0) return targets.length;
  const bucket = BUCKET_APIS.reduce((s, b) => s + Math.ceil(n / b.span), 0);
  const daily = DAILY_APIS.length * n;
  return (bucket + daily) * targets.length;
}

function startSyncJob(targets, begin, end) {
  const id = `job_${++state.jobSeq}_${Date.now()}`;
  const job = {
    id, status: 'running', begin, end,
    progress: { done: 0, total: expectedSteps(targets, begin, end), dataset: '', account: '', ok: true, msg: '准备中' },
    result: null, error: null, startedAt: Date.now(),
  };
  state.jobs.set(id, job);
  for (const [k, v] of state.jobs) {
    if (Date.now() - v.startedAt > 30 * 60000 && v.status !== 'running') state.jobs.delete(k);
  }
  (async () => {
    let doneBase = 0;
    const perTotal = job.progress.total / targets.length;
    const results = {};
    try {
      for (const t of targets) {
        const r = await t.ctx.fetcher.syncRange(begin, end, p => {
          job.progress = { ...p, account: t.name, done: doneBase + p.done, total: job.progress.total };
        });
        results[t.id] = r;
        state.lastSync[t.id] = { time: new Date().toISOString(), result: r };
        doneBase += perTotal;
      }
      job.status = 'done';
      // 汇总结果（单账号时保持旧格式）
      if (targets.length === 1) {
        job.result = results[targets[0].id];
      } else {
        const merged = { ok: [], fail: [], notReady: [], added: 0, updated: 0, begin, end, accounts: [] };
        for (const t of targets) {
          const r = results[t.id];
          merged.added += r.added; merged.updated += r.updated;
          merged.fail.push(...r.fail.map(f => ({ ...f, account: t.name })));
          merged.notReady.push(...r.notReady);
          merged.accounts.push({ id: t.id, name: t.name, added: r.added, updated: r.updated, fail: r.fail.length });
        }
        job.result = merged;
      }
    } catch (e) {
      job.status = 'error';
      job.error = e.message;
    }
    job.progress.done = job.progress.total || job.progress.done;
  })();
  return job;
}

// ---------- 定时调度：每天 8 点后轮流补拉所有账号 ----------
async function autoSyncOnce(trigger) {
  if (state.config.demoMode) return;
  if (new Date().getHours() < 8) return;
  const y = yesterdayStr();
  for (const acc of state.config.accounts) {
    if (!acc.appid || !acc.secret) continue;
    const ctx = getCtx(acc.id);
    if (ctx.fetcher.running) continue;
    if (ctx.fetcher.yesterdaySynced()) continue;
    try {
      console.log(`[${trigger}] 账号「${acc.name}」补拉昨日数据...`);
      const r = await ctx.fetcher.syncRange(addDays(y, -6), y, null);
      state.lastSync[acc.id] = { time: new Date().toISOString(), result: r };
      console.log(`[${trigger}] 「${acc.name}」完成:`, JSON.stringify({ added: r.added, updated: r.updated, fail: r.fail.length }));
    } catch (e) {
      console.error(`[${trigger}] 「${acc.name}」同步失败:`, e.message);
    }
  }
}

function scheduleTick() {
  setInterval(() => autoSyncOnce('scheduler').catch(() => {}), 30 * 60000).unref();
  setTimeout(() => autoSyncOnce('startup').catch(() => {}), 15000).unref();
}

// ---------- HTTP 工具 ----------
function json(res, code, data) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
}

async function readBody(req) {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const raw = Buffer.concat(chunks).toString('utf8');
  if (!raw) return {};
  return JSON.parse(raw);
}

const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon',
};

function serveStatic(req, res, pathname) {
  let p = pathname === '/' ? '/index.html' : pathname;
  p = path.normalize(p).replace(/^(\.\.[/\\])+/, '');
  const file = path.join(ROOT, 'public', p);
  if (!file.startsWith(path.join(ROOT, 'public'))) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, buf) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Not Found'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
    res.end(buf);
  });
}

// ---------- API 路由 ----------
async function handleApi(req, res, url) {
  const route = url.pathname;
  const q = url.searchParams;

  // 状态
  if (req.method === 'GET' && route === '/api/status') {
    const ctx = activeCtx();
    const accounts = state.config.accounts.map(a => {
      let range = { min: null, max: null };
      try { range = getCtx(a.id).store.dateRange(); } catch (_) {}
      return { id: a.id, name: a.name, appid: a.appid || '', configured: !!(a.appid && a.secret), dataRange: range };
    });
    const active = ctx ? ctx.id : null;
    return json(res, 200, {
      configured: state.config.demoMode ? true : !!(ctx && ctx.api.configured()),
      demoMode: state.config.demoMode,
      hasDemoData: fs.existsSync(path.join(DEMO_DIR, 'user_cumulate.json')),
      accounts,
      activeAccount: active,
      activeAccountName: ctx ? ctx.name : null,
      dataRange: ctx ? ctx.store.dateRange() : { min: null, max: null },
      storeStats: ctx ? ctx.store.stats() : {},
      lastSync: active ? (state.lastSync[active] || null) : null,
      syncing: ctx ? ctx.fetcher.running : false,
      serverTime: new Date().toISOString(),
    });
  }

  // 演示模式开关（保留 /api/config 仅用于 demoMode）
  if (req.method === 'POST' && route === '/api/config') {
    const body = await readBody(req);
    if (typeof body.demoMode === 'boolean') state.config.demoMode = body.demoMode;
    saveConfig();
    return json(res, 200, { ok: true, demoMode: state.config.demoMode });
  }

  // ---------- 账号管理 ----------
  if (route === '/api/accounts' && req.method === 'POST') {
    const body = await readBody(req);
    const name = (body.name || '').trim();
    const appid = (body.appid || '').trim();
    const secret = (body.secret || '').trim();
    if (!name) return json(res, 400, { error: '请填写账号名称' });
    if (!appid) return json(res, 400, { error: '请填写 AppID' });
    if (!secret) return json(res, 400, { error: '请填写 AppSecret' });
    const id = 'acc' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    state.config.accounts.push({ id, name, appid, secret });
    if (!state.config.activeAccount) state.config.activeAccount = id;
    saveConfig();
    getCtx(id);
    return json(res, 200, { ok: true, account: { id, name } });
  }
  if (route.startsWith('/api/accounts/')) {
    const accountId = decodeURIComponent(route.slice('/api/accounts/'.length));
    const acc = findAccount(accountId);
    if (!acc) return json(res, 404, { error: '账号不存在' });
    if (req.method === 'PUT') {
      const body = await readBody(req);
      if (typeof body.name === 'string' && body.name.trim()) acc.name = body.name.trim();
      if (typeof body.appid === 'string' && body.appid.trim()) acc.appid = body.appid.trim();
      if (typeof body.secret === 'string' && body.secret.trim()) acc.secret = body.secret.trim();
      saveConfig();
      dropCtx(accountId); // 重建 token 缓存
      getCtx(accountId);
      return json(res, 200, { ok: true });
    }
    if (req.method === 'DELETE') {
      state.config.accounts = state.config.accounts.filter(a => a.id !== accountId);
      if (state.config.activeAccount === accountId) {
        state.config.activeAccount = state.config.accounts[0] ? state.config.accounts[0].id : null;
      }
      saveConfig();
      dropCtx(accountId);
      return json(res, 200, { ok: true, note: '账号已移除，其历史数据文件保留在 data/store/ 下' });
    }
  }
  if (req.method === 'POST' && route === '/api/account/active') {
    const body = await readBody(req);
    if (!findAccount(body.id)) return json(res, 404, { error: '账号不存在' });
    state.config.activeAccount = body.id;
    saveConfig();
    return json(res, 200, { ok: true, activeAccount: body.id });
  }

  // 测试连接
  if (req.method === 'POST' && route === '/api/test') {
    const body = await readBody(req);
    const id = body.accountId || state.config.activeAccount;
    const ctx = id ? getCtx(id) : null;
    if (!ctx) return json(res, 400, { error: '没有可用账号' });
    try {
      await ctx.api.getToken(true);
      return json(res, 200, { ok: true, msg: `账号「${ctx.name}」连接成功，access_token 获取正常` });
    } catch (e) {
      return json(res, 200, { ok: false, msg: e.message, errcode: e.errcode });
    }
  }

  // 查询本机公网 IP（用于配置白名单）
  if (req.method === 'GET' && route === '/api/egress-ip') {
    try {
      const r = await fetch('https://api.ipify.org?format=json', { signal: AbortSignal.timeout(8000) });
      const d = await r.json();
      return json(res, 200, { ok: true, ip: d.ip });
    } catch (e) {
      return json(res, 200, { ok: false, msg: '获取公网 IP 失败：' + e.message });
    }
  }

  // 手动同步 / 补拉（支持 accountId 或 all）
  if (req.method === 'POST' && route === '/api/sync') {
    if (state.config.demoMode) return json(res, 400, { error: '演示模式下不可拉取真实数据，请先在设置中关闭演示模式' });
    const body = await readBody(req);
    let targets;
    if (body.all) {
      targets = state.config.accounts.filter(a => a.appid && a.secret).map(a => ({ id: a.id, name: a.name, ctx: getCtx(a.id) }));
      if (!targets.length) return json(res, 400, { error: '没有已配置密钥的账号' });
    } else {
      const id = body.accountId || state.config.activeAccount;
      if (!id) return json(res, 400, { error: '请先在设置中添加账号' });
      const ctx = getCtx(id);
      if (!ctx.api.configured()) return json(res, 400, { error: '当前账号未配置 AppID / AppSecret' });
      targets = [{ id, name: ctx.name, ctx }];
    }
    if (targets.some(t => t.ctx.fetcher.running)) return json(res, 409, { error: '已有同步任务进行中' });
    let begin = body.begin, end = body.end;
    if (!begin) { const d = Number(body.days || 7); end = yesterdayStr(); begin = addDays(end, -(d - 1)); }
    if (!end) end = yesterdayStr();
    if (begin > yesterdayStr() || end > yesterdayStr()) return json(res, 400, { error: '只能查询昨日及之前的数据' });
    const job = startSyncJob(targets, begin, end);
    return json(res, 200, { jobId: job.id });
  }
  if (req.method === 'GET' && route.startsWith('/api/sync/')) {
    const job = state.jobs.get(route.split('/')[3]);
    if (!job) return json(res, 404, { error: '任务不存在' });
    return json(res, 200, job);
  }

  // 演示数据
  if (req.method === 'POST' && route === '/api/demo') {
    const body = await readBody(req);
    if (body.action === 'seed') {
      fs.rmSync(DEMO_DIR, { recursive: true, force: true });
      const demoStore = new Store(DEMO_DIR);
      const info = seedDemo(demoStore, Number(body.days || 90));
      state.demoCtx = null; // 重建
      if (!state.config.demoMode) { state.config.demoMode = true; saveConfig(); }
      return json(res, 200, { ok: true, info });
    }
    if (body.action === 'clear') {
      fs.rmSync(DEMO_DIR, { recursive: true, force: true });
      state.demoCtx = null;
      if (state.config.demoMode) { state.config.demoMode = false; saveConfig(); }
      return json(res, 200, { ok: true });
    }
    return json(res, 400, { error: '未知操作' });
  }

  // ---- 数据查询（跟随当前激活账号；演示模式读演示库） ----
  if (req.method === 'GET') {
    // 矩阵对比：全账号
    if (route === '/api/matrix') {
      const days = Math.min(Math.max(Number(q.get('days') || 30), 1), 365);
      let rows;
      if (state.config.demoMode) {
        rows = [{ id: 'demo', name: '演示账号', store: getDemoCtx().store }];
      } else {
        rows = state.config.accounts.map(a => { const c = getCtx(a.id); return { id: a.id, name: c.name, store: c.store }; });
      }
      return json(res, 200, analytics.matrix(rows, days));
    }
    const ctx = activeCtx();
    if (!ctx) return json(res, 200, { empty: true });
    const store = ctx.store;
    const days = Math.min(Math.max(Number(q.get('days') || 30), 1), 365);
    if (route === '/api/overview') return json(res, 200, analytics.overview(store, days));
    if (route === '/api/users') return json(res, 200, analytics.users(store, days));
    if (route === '/api/articles') return json(res, 200, analytics.articles(store, days));
    if (route === '/api/messages') return json(res, 200, analytics.messages(store, days));
    if (route.startsWith('/api/article/')) {
      const msgid = decodeURIComponent(route.slice('/api/article/'.length));
      const d = analytics.articleDetail(store, msgid);
      if (!d) return json(res, 404, { error: '文章不存在' });
      return json(res, 200, d);
    }
    if (route === '/api/report') {
      const offset = Math.min(Math.max(Number(q.get('offset') || 0), 0), 25);
      return json(res, 200, reportData(store, offset));
    }
    if (route === '/api/report.md') {
      const offset = Math.min(Math.max(Number(q.get('offset') || 0), 0), 25);
      const md = toMarkdown(reportData(store, offset));
      res.writeHead(200, {
        'Content-Type': 'text/markdown; charset=utf-8',
        'Content-Disposition': `attachment; filename="weekly-report-${offset}.md"`,
      });
      return res.end(md);
    }
  }

  json(res, 404, { error: 'Not Found' });
}

// ---------- 启动 ----------
loadConfig();
scheduleTick();

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  try {
    if (url.pathname.startsWith('/api/')) return await handleApi(req, res, url);
    return serveStatic(req, res, url.pathname);
  } catch (e) {
    console.error('[http]', req.method, url.pathname, e.message);
    try { json(res, 500, { error: e.message }); } catch (_) {}
  }
});

server.listen(PORT, HOST, () => {
  const n = state.config.accounts.length;
  console.log('');
  console.log('  📊 公众号数据复盘助手已启动（多账号版）');
  console.log(`  ➜ 地址: http://${HOST}:${PORT}`);
  console.log(`  ➜ 数据目录: ${DATA_DIR}`);
  console.log(`  ➜ 模式: ${state.config.demoMode ? '演示数据' : (n ? `${n} 个账号` : '未配置账号（请打开设置页添加）')}`);
  console.log('');
});
