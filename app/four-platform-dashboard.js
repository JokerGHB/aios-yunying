(() => {
  'use strict'
  const PLATFORMS = {
    all: { name: '全部平台', icon: '✦', color: '#5b6ef5' },
    douyin: { name: '抖音', icon: '♪', color: '#fe2c55' },
    shipinhao: { name: '视频号', icon: '▶', color: '#07c160' },
    xiaohongshu: { name: '小红书', icon: '书', color: '#ff2442' },
    kuaishou: { name: '快手', icon: '快', color: '#ff6a00' },
  }
  const PAGE_NAMES = { overview: '总览大盘', growth: '用户增长', content: '内容表现', messages: '消息互动' }
  const PAGE_SUBS = {
    overview: '统一查看四个平台的账号、内容和互动概况',
    growth: '展示已采集到的粉丝快照与净变化',
    content: '按发布时间查看账号作品的最新累计表现',
    messages: '根据账号作品统计可取得的评论与互动指标',
  }
  const state = {
    page: ['overview', 'growth', 'content', 'messages'].includes(new URLSearchParams(location.search).get('page')) ? new URLSearchParams(location.search).get('page') : 'overview',
    platform: 'all', days: 7, accountId: '', mode: 'real', data: null,
    loading: false, busy: false, error: '', accountsByPlatform: {},
  }
  const root = document.getElementById('main')
  const topRight = document.querySelector('.topbar-right')
  const number = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 1 })
  const CARD_ICONS = {
    '♡': '<svg viewBox="0 0 24 24"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/></svg>',
    '↑': '<svg viewBox="0 0 24 24"><path d="M4 17 10 11l4 4 6-7"/><path d="M15 8h5v5"/></svg>',
    '▣': '<svg viewBox="0 0 24 24"><rect x="3.5" y="3.5" width="17" height="17" rx="1.5"/><rect class="solid" x="8" y="8" width="8" height="8" rx=".5"/></svg>',
    '✦': '<svg viewBox="0 0 24 24"><path class="solid" d="M12 2.5 14.2 9.8 21.5 12l-7.3 2.2L12 21.5l-2.2-7.3L2.5 12l7.3-2.2L12 2.5Z"/></svg>',
    '◎': '<svg viewBox="0 0 24 24"><path d="M2.5 12s3.4-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.4 6.5-9.5 6.5S2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.7"/></svg>',
    '↗': '<svg viewBox="0 0 24 24"><path d="M7 17 17 7M8 7h9v9"/></svg>',
    '♙': '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20v-1a6.5 6.5 0 0 1 13 0v1M16 5a3.5 3.5 0 0 1 0 6.8M18 14a5 5 0 0 1 3.5 4.8V20"/></svg>',
    '◷': '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/></svg>',
    '⌁': '<svg viewBox="0 0 24 24"><path d="M4 6h16M4 12h10M4 18h6"/><circle cx="18" cy="12" r="2"/><circle cx="14" cy="18" r="2"/></svg>',
    '◌': '<svg viewBox="0 0 24 24"><path d="M20 11.5a8 8 0 0 1-8 8H7l-4 2 1.2-4.2A8 8 0 1 1 20 11.5Z"/><path d="M8 11.5h.01M12 11.5h.01M16 11.5h.01"/></svg>',
    '☆': '<svg viewBox="0 0 24 24"><path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z"/></svg>',
  }
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
  const fmt = value => value == null || !Number.isFinite(Number(value)) ? '暂无数据' : number.format(Number(value))
  const compact = value => {
    if (value == null || !Number.isFinite(Number(value))) return '暂无数据'
    const n = Number(value)
    if (Math.abs(n) >= 100000000) return `${(n / 100000000).toFixed(1)} 亿`
    if (Math.abs(n) >= 10000) return `${(n / 10000).toFixed(1)} 万`
    return fmt(n)
  }
  const percent = value => value == null || !Number.isFinite(Number(value)) ? '暂无数据' : `${(Number(value) * 100).toFixed(1)}%`
  const modeRead = () => {
    if (new URLSearchParams(location.search).get('demo') === '1') { state.mode = 'demo'; return }
    try { state.mode = sessionStorage.getItem('four-platform-dashboard-mode') === 'demo' ? 'demo' : 'real' } catch { state.mode = 'real' }
  }
  const modeWrite = () => { try { sessionStorage.setItem('four-platform-dashboard-mode', state.mode) } catch { /* private mode */ } }

  function pill() {
    if (!topRight) return
    topRight.innerHTML = `<span class="pill" style="${state.mode === 'demo' ? 'background:#fff3df;color:#a15c08' : ''}"><i style="${state.mode === 'demo' ? 'background:#f59e0b;box-shadow:0 0 0 3px #f59e0b24' : ''}"></i>${state.mode === 'demo' ? '演示数据' : '真实账号数据'}</span><button class="btn btn-ghost" id="modeToggle">${state.mode === 'demo' ? '切换真实数据' : '查看演示数据'}</button>`
    document.getElementById('modeToggle')?.addEventListener('click', () => {
      state.mode = state.mode === 'demo' ? 'real' : 'demo'; modeWrite(); state.accountId = ''; refresh()
    })
  }
  function pageNav() {
    document.querySelectorAll('#nav [data-page]').forEach(button => {
      button.classList.toggle('active', button.dataset.page === state.page)
      button.setAttribute('aria-current', button.dataset.page === state.page ? 'page' : 'false')
      button.onclick = () => { state.page = button.dataset.page; render() }
    })
  }
  function platformBar() {
    return `<div class="platform-bar"><span class="bar-label">数据平台</span>${Object.entries(PLATFORMS).map(([id, p]) => `<button class="platform ${id === state.platform ? 'active' : ''}" style="--pc:${p.color}" data-platform="${id}" aria-pressed="${id === state.platform}"><span class="p-dot">${p.icon}</span>${p.name}</button>`).join('')}</div>`
  }
  function chart(series, dates, labels) {
    const W = 760, H = 226, padX = 12, padY = 20
    const values = series.flatMap(s => s.values.filter(v => Number.isFinite(v)))
    if (!values.length) return `<div class="empty-chart">暂无足够的历史快照。账号完成不同日期的同步后，这里会显示真实趋势。</div>`
    const max = Math.max(...values), min = Math.min(...values), range = max - min || Math.max(1, Math.abs(max) * .08)
    const ys = [max, max - range * .33, max - range * .66, min].map(v => v)
    const grid = ys.map((v, i) => `<line class="cg" x1="${padX}" y1="${padY + i * (H - padY * 2) / 3}" x2="${W - padX}" y2="${padY + i * (H - padY * 2) / 3}"/><text class="ct" x="0" y="${padY + i * (H - padY * 2) / 3 + 3}">${esc(compact(v))}</text>`).join('')
    const paths = series.map((s, si) => {
      const points = s.values.map((v, i) => v == null || !Number.isFinite(v) ? null : [
        padX + (dates.length <= 1 ? 0 : i * (W - padX * 2) / (dates.length - 1)),
        padY + (max - v) / range * (H - padY * 2),
      ])
      const parts = []; let current = []
      for (const p of points) { if (p) current.push(p); else if (current.length) { parts.push(current); current = [] } }
      if (current.length) parts.push(current)
      return parts.map(segment => `<polyline class="cl" stroke="${s.color}" points="${segment.map(p => p.map(n => n.toFixed(1)).join(',')).join(' ')}"/>`).join('')
    }).join('')
    const x = [dates[0], dates[Math.floor((dates.length - 1) / 2)], dates.at(-1)].filter(Boolean).map(date => `<span>${esc(date.slice(5).replace('-', '月') + '日')}</span>`).join('')
    return `<div class="chart"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="${esc(labels)}趋势">${grid}${paths}</svg></div><div class="axis">${x}</div>`
  }
  function legend(series) { return `<div class="legend">${series.map(s => `<span style="--c:${s.color}">${esc(s.label)}</span>`).join('')}</div>` }
  function card(label, value, note, icon) {
    return `<div class="card"><span class="card-mark" aria-hidden="true">${CARD_ICONS[icon] || CARD_ICONS['✦']}</span><div class="card-label">${esc(label)}</div><div class="card-value">${esc(value)}</div><div class="delta" style="color:#637082">${esc(note)}</div></div>`
  }
  async function fetchRealData() {
    const query = new URLSearchParams({ platform: state.platform, days: String(state.days) })
    if (state.accountId) query.set('accountId', state.accountId)
    const [dataResponse, accountsResponse] = await Promise.all([
      fetch(`/api/dsh-yunying-workbench/dashboard/four-platform-data?${query}`, { credentials: 'same-origin', cache: 'no-store' }),
      fetch('/api/dsh-yunying-workbench/publish/accounts', { credentials: 'same-origin', cache: 'no-store' }),
    ])
    const [data, accounts] = await Promise.all([dataResponse.json().catch(() => ({})), accountsResponse.json().catch(() => [])])
    if (!dataResponse.ok) throw new Error(data.error || `读取真实数据失败 (${dataResponse.status})`)
    if (!accountsResponse.ok) throw new Error(accounts.error || `读取发布管理账号失败 (${accountsResponse.status})`)
    const aliases = { xhs: 'xiaohongshu' }
    const accountIds = new Set((data.accountOptions || data.accounts || []).map(a => a.id))
    data.accountOptions = (Array.isArray(accounts) ? accounts : []).filter(a => accountIds.has(a.id))
      .map(a => ({ ...a, platform: aliases[a.platform] || a.platform, name: a.name || a.nickname || '未命名账号' }))
    data.accounts = (data.accounts || []).map(a => {
      const live = data.accountOptions.find(item => item.id === a.id)
      return live ? { ...a, ...live, followerCount: a.followerCount } : a
    })
    state.data = data
  }
  function demoData() {
    const selectedPlatforms = state.platform === 'all' ? Object.keys(PLATFORMS).filter(k => k !== 'all') : [state.platform]
    const accounts = selectedPlatforms.map((p, i) => ({ id: `demo-${p}`, platform: p, name: `${PLATFORMS[p].name} 演示号`, ready: true, followerCount: 21000 * (i + 1), lastSyncedAt: new Date().toISOString() }))
    const selectedAccounts = state.accountId ? accounts.filter(a => a.id === state.accountId) : accounts
    const dates = Array.from({ length: state.days }, (_, i) => {
      const d = new Date(Date.now() - (state.days - 1 - i) * 86400000)
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    })
    const works = selectedAccounts.flatMap((account, ai) => Array.from({ length: 7 }, (_, i) => {
      const day = dates[Math.max(0, dates.length - 1 - ((i * 3 + ai) % Math.min(dates.length, 18)))]
      const seed = (ai + 1) * 16000 + (i + 1) * 4250
      return { id: `demo-work-${account.platform}-${i}`, accountId: account.id, platform: account.platform,
        title: ['一周内容复盘：增长来自哪里？', '把运营流程拆成每天 3 个动作', '这类内容收藏率提升了 28%', '创作者如何建立稳定更新节奏？', '团队协作的 5 个实用方法', '一次发布后的数据复盘', '从用户反馈重新设计选题'][i],
        createTime: Date.parse(`${day}T12:00:00+08:00`), playCount: seed * 8, diggCount: seed, commentCount: Math.round(seed * .08),
        collectCount: Math.round(seed * .11), shareCount: Math.round(seed * .035), interactionRate: .19, status: '演示记录' }
    }))
    const daily = dates.map((date, i) => ({ date, published: selectedAccounts.length && i % 2 === 0 ? 2 * selectedAccounts.length : 0,
      playCount: selectedAccounts.length ? Math.round((26000 + i * 1800 + Math.sin(i * .7) * 5500) * selectedAccounts.length) : null,
      diggCount: selectedAccounts.length ? Math.round((3400 + i * 180 + Math.sin(i * .7) * 500) * selectedAccounts.length) : null,
      commentCount: selectedAccounts.length ? Math.round((310 + i * 22) * selectedAccounts.length) : null,
      collectCount: selectedAccounts.length ? Math.round((470 + i * 30) * selectedAccounts.length) : null,
      shareCount: selectedAccounts.length ? Math.round((180 + i * 12) * selectedAccounts.length) : null,
      interactions: selectedAccounts.length ? Math.round((4360 + i * 244 + Math.sin(i * .7) * 500) * selectedAccounts.length) : null }))
    const fanBase = selectedAccounts.reduce((s, a) => s + Number(a.followerCount || 0), 0) || null
    const fans = dates.map((date, i) => ({ date, value: fanBase == null ? null : fanBase - (dates.length - 1 - i) * Math.max(8, Math.round(fanBase * .001)) }))
    const summary = {
      fans: fanBase,
      netFans: selectedAccounts.length ? 1640 * selectedAccounts.length : null,
      published: works.filter(w => w.createTime >= Date.parse(`${dates[0]}T00:00:00+08:00`)).length,
      collectedWorks: works.length,
      playCount: works.reduce((s, w) => s + w.playCount, 0), diggCount: works.reduce((s, w) => s + w.diggCount, 0),
      commentCount: works.reduce((s, w) => s + w.commentCount, 0), collectCount: works.reduce((s, w) => s + w.collectCount, 0),
      shareCount: works.reduce((s, w) => s + w.shareCount, 0), interactions: works.reduce((s, w) => s + w.diggCount + w.commentCount + w.collectCount + w.shareCount, 0),
    }
    const demoCommentTexts = [
      '这个方法很实用，已经收藏，期待后续分享！', '讲得很清楚，想看一下实际操作的完整流程。',
      '我们团队也遇到类似问题，这个思路可以试试。', '可以出一期进阶版吗？特别想了解数据复盘。',
      '封面和标题的对比太直观了，马上拿去做测试。', '最近正好在整理流程，这份清单来得很及时。',
      '想问下这个模板适合小团队日常协作吗？', '案例拆解得很细，终于知道下一步怎么优化了。',
    ]
    const comments = selectedAccounts.flatMap((account, ai) => [
      { id: `${account.id}-c1`, accountId: account.id, platform: account.platform, name: ['小满', '林间来信', '阿哲', '山茶'][ai % 4], text: demoCommentTexts[ai % demoCommentTexts.length], likes: 286 - ai * 31, createTime: dates.at(-1) },
      { id: `${account.id}-c2`, accountId: account.id, platform: account.platform, name: ['一颗橙子', 'Mia', '小周同学', '晚风'][ai % 4], text: demoCommentTexts[(ai + 1) % demoCommentTexts.length], likes: 164 - ai * 17, createTime: dates.at(-2) || dates.at(-1) },
      { id: `${account.id}-c3`, accountId: account.id, platform: account.platform, name: ['小岛日记', '陈同学', '木木', '阿南'][ai % 4], text: demoCommentTexts[(ai + 2) % demoCommentTexts.length], likes: 93 - ai * 9, createTime: dates.at(-3) || dates.at(-1) },
      { id: `${account.id}-c4`, accountId: account.id, platform: account.platform, name: ['周周', '清风', '白露', '小满'][ai % 4], text: demoCommentTexts[(ai + 3) % demoCommentTexts.length], likes: 57 - ai * 5, createTime: dates.at(-4) || dates.at(-1) },
    ])
    state.data = { mode: 'demo', platform: state.platform, days: state.days, dates, accounts: selectedAccounts, accountOptions: accounts,
      summary, fans, daily, works, allWorks: works, comments,
      replyMetrics: { replyRate: .86, avgResponseMinutes: 42, pending: 18, sampleConversations: 126 },
      unavailable: ['每日播放增量', '流量来源', '新增/取关人数', '完播率', '评论明细', '私信与回复率'],
      coverage: { accounts: selectedAccounts.length, syncedAccounts: selectedAccounts.length, lastSyncedAt: new Date().toISOString(), partial: false },
      notices: ['此处为虚拟演示数据，仅用于预览界面，不来自任何平台账号。'] }
  }
  function activeAccounts() { return (state.data?.accountOptions || state.data?.accounts || []) }
  function accountOptions() {
    const accounts = activeAccounts()
    return `<option value="">全部账号</option>${accounts.map(a => `<option value="${esc(a.id)}" ${a.id === state.accountId ? 'selected' : ''}>${esc(a.name)}${a.ready ? '' : ' · 未授权'}</option>`).join('')}`
  }
  function controls() {
    const data = state.data, last = data?.coverage?.lastSyncedAt ? new Date(data.coverage.lastSyncedAt).toLocaleString('zh-CN', { hour12: false }) : '尚未同步'
    return `<div class="page-head"><div><div class="crumb">${esc(PLATFORMS[state.platform].name)} · ${state.mode === 'demo' ? '演示数据' : '真实账号'}</div><h1 class="title">${esc(PAGE_NAMES[state.page])}</h1><div class="subtitle">${esc(PAGE_SUBS[state.page])}</div></div><div class="toolbar"><select class="select" id="daysSelect" aria-label="统计周期"><option value="7" ${state.days === 7 ? 'selected' : ''}>近 7 天</option><option value="30" ${state.days === 30 ? 'selected' : ''}>近 30 天</option><option value="90" ${state.days === 90 ? 'selected' : ''}>近 90 天</option></select><select class="select" id="accountSelect" aria-label="运营账号">${accountOptions()}</select><button class="btn btn-ghost" id="manageAccountsButton">管理账号</button><button class="btn btn-primary" id="syncButton">${state.busy ? '同步中…' : '同步数据'}</button><span class="update-tip">最近同步 ${esc(last)}</span></div></div>${platformBar()}`
  }
  function chartPanel(title, sub, series, dates, labels) {
    return `<section class="panel"><div class="panel-head"><div><div class="panel-title">${esc(title)}</div><div class="panel-sub">${esc(sub)}</div></div>${legend(series)}</div>${chart(series, dates, labels)}</section>`
  }
  function statusPanel() {
    const data = state.data || {}, cov = data.coverage || {}, empty = !data.accounts?.length
    if (state.mode === 'demo') {
      return `<section class="panel demo-status-panel"><div class="panel-head"><div><div class="panel-title">演示数据概览</div><div class="panel-sub">虚拟样例 · 不连接平台账号</div></div><span class="demo-mark">DEMO</span></div><div class="demo-metrics"><div class="demo-metric"><b>${fmt(data.accounts?.length || 0)}</b><span>模拟账号</span></div><div class="demo-metric"><b>${fmt(data.works?.length || 0)}</b><span>样例作品</span></div><div class="demo-metric"><b>${fmt(data.comments?.length || 0)}</b><span>互动样本</span></div></div><div class="demo-status-foot"><span class="demo-status-dot"></span>演示数据已就绪<span class="demo-status-date">近 ${esc(state.days)} 天</span></div></section>`
    }
    const msgs = empty ? ['真实模式没有找到已授权的短视频平台账号。请先在发布管理中接入抖音、视频号、小红书或快手账号。'] : (data.notices || [])
    const errors = (data.accounts || []).filter(a => a.syncError).map(a => `${a.name}：${a.syncError}`)
    const pieces = [cov.partial ? '当前至少一个账号的数据采集不完整。' : '', cov.syncedAccounts < cov.accounts ? '部分账号尚未成功同步。' : '', ...msgs, ...errors].filter(Boolean)
    return `<section class="panel"><div class="panel-head"><div><div class="panel-title">数据口径与采集状态</div><div class="panel-sub">${state.mode === 'demo' ? '虚拟数据用于界面预览' : `${cov.syncedAccounts || 0}/${cov.accounts || 0} 个账号已同步`}</div></div><button class="ghost-link" id="exportButton">导出明细 ↓</button></div><div class="insight">${pieces.map((text, i) => `<div class="insight-item" style="--ic:${i ? '#8994aa' : '#5b6ef5'};--ic-soft:#eef1ff"><div class="insight-icon">${i ? 'i' : '✓'}</div><div><b>${i ? '数据说明' : '状态'}</b><p>${esc(text)}</p></div></div>`).join('') || '<div class="panel-sub">数据同步正常。</div>'}<div class="panel-sub">真实指标缺失时显示“暂无数据”；粉丝合计不跨平台去重，互动合计不代表去重用户数。</div></div></section>`
  }
  function overview(data) {
    const s = data.summary || {}, works = data.works || []
    const series = [{ label: '播放/阅读增量', color: '#5b6ef5', values: data.daily.map(r => r.playCount) }, { label: '互动增量', color: '#ec4899', values: data.daily.map(r => r.interactions) }]
    const ranking = works.slice().sort((a, b) => (b.playCount || -1) - (a.playCount || -1)).slice(0, 5)
    return `<div class="cards">${card('粉丝总量', compact(s.fans), '所选账号粉丝数合计', '♡')}${card('净增粉丝', s.netFans == null ? '暂无数据' : `${s.netFans >= 0 ? '+' : ''}${fmt(s.netFans)}`, '需要两个不同日期的粉丝快照', '↑')}${card('期间发布作品', fmt(s.published), `${fmt(s.collectedWorks)} 条作品已采集`, '▣')}${card('作品互动合计', compact(s.interactions), '点赞、评论、收藏与分享累计', '✦')}</div><div class="grid">${chartPanel('每日表现趋势', `近 ${state.days} 天 · 相邻采集快照差值；未采集日期留空`, series, data.dates, '播放/阅读和互动')}<section class="panel"><div class="panel-head"><div><div class="panel-title">平台内容贡献</div><div class="panel-sub">按所选期间已采集作品的累计播放/阅读</div></div></div><div class="rank">${platformRanking(data)}</div></section></div><div class="grid"><section class="panel"><div class="panel-head"><div><div class="panel-title">内容表现 Top 5</div><div class="panel-sub">按作品累计播放/阅读排序</div></div><button class="ghost-link" data-page-jump="content">查看内容表现 →</button></div>${worksTable(ranking, false)}</section>${statusPanel()}</div>`
  }
  function platformRanking(data) {
    const grouped = Object.keys(PLATFORMS).filter(k => k !== 'all').map(platform => {
      const rows = (data.allWorks || []).filter(w => w.platform === platform)
      const sum = rows.length ? rows.reduce((n, w) => n + (Number(w.playCount) || 0), 0) : null
      return { platform, sum }
    }).filter(x => x.sum != null).sort((a, b) => b.sum - a.sum)
    if (!grouped.length) return '<div class="panel-sub">暂无可比较的播放/阅读数据。</div>'
    const max = Math.max(...grouped.map(x => x.sum), 1)
    return grouped.map((x, i) => `<div class="rank-row"><span class="rank-num">${i + 1}</span><div><div class="rank-title"><span class="rank-dot" style="background:${PLATFORMS[x.platform].color}"></span>${esc(PLATFORMS[x.platform].name)}</div><div class="bar"><i style="width:${Math.max(4, x.sum / max * 100)}%;background:${PLATFORMS[x.platform].color}"></i></div></div><span class="rank-value">${esc(compact(x.sum))}</span></div>`).join('')
  }
  function growth(data) {
    const values = data.fans || []
    const series = [{ label: '粉丝数快照', color: '#5b6ef5', values: values.map(x => x.value) }]
    const snapCount = values.filter(x => x.value != null).length
    return `<div class="cards">${card('当前粉丝数', compact(data.summary?.fans), '所选账号合计，不跨平台去重', '♙')}${card('期间净变化', data.summary?.netFans == null ? '暂无数据' : `${data.summary.netFans >= 0 ? '+' : ''}${fmt(data.summary.netFans)}`, '按期初与当前快照差值计算', '↑')}${card('有效快照天数', `${snapCount} 天`, '仅统计实际采集到的日期', '◷')}${card('增长来源', '暂无数据', '平台暂无可用的来源明细', '⌁')}</div><div class="grid">${chartPanel('粉丝变化趋势', `近 ${state.days} 天 · ${snapCount} 天有实测快照`, series, data.dates, '粉丝趋势')}<section class="panel"><div class="panel-head"><div><div class="panel-title">账号粉丝快照</div><div class="panel-sub">当前账号选择下的实测粉丝量</div></div></div>${(data.accounts || []).length ? `<div class="rank">${data.accounts.map((a, i) => `<div class="rank-row"><span class="rank-num">${i + 1}</span><div class="rank-title">${esc(a.name)} <span class="tag">${esc(PLATFORMS[a.platform].name)}</span></div><span class="rank-value">${esc(compact(a.followerCount))}</span></div>`).join('')}</div>` : '<div class="panel-sub">没有符合条件的账号</div>'}</section></div><div class="grid">${statusPanel()}<section class="panel"><div class="panel-head"><div><div class="panel-title">暂未支持的增长指标</div><div class="panel-sub">避免用推测值填充真实数据报表</div></div></div><div class="chips">${(data.unavailable || []).filter(x => /粉丝|取关|来源/.test(x)).map(x => `<span class="chip">${esc(x)}</span>`).join('') || '<span class="chip">暂无</span>'}</div></section></div>`
  }
  function worksTable(rows, showPlatform) {
    if (!rows.length) return '<div class="empty-chart">所选账号和时间范围内暂无同步作品。</div>'
    return `<div class="table-wrap"><table class="table"><thead><tr><th>作品</th>${showPlatform ? '<th>平台 / 账号</th>' : ''}<th>播放 / 阅读</th><th>点赞</th><th>评论</th><th>收藏</th><th>分享</th><th>互动率</th></tr></thead><tbody>${rows.map(w => `<tr><td class="content-title" title="${esc(w.title)}">${esc(w.title)}</td>${showPlatform ? `<td><span class="tag">${esc(PLATFORMS[w.platform]?.name || w.platform)}</span></td>` : ''}<td>${esc(fmt(w.playCount))}</td><td>${esc(fmt(w.diggCount))}</td><td>${esc(fmt(w.commentCount))}</td><td>${esc(fmt(w.collectCount))}</td><td>${esc(fmt(w.shareCount))}</td><td>${esc(percent(w.interactionRate))}</td></tr>`).join('')}</tbody></table></div>`
  }
  function content(data) {
    const s = data.summary || {}, works = data.works || []
    const series = [{ label: '作品数', color: '#5b6ef5', values: data.daily.map(r => r.published) }, { label: '互动增量', color: '#06b6d4', values: data.daily.map(r => r.interactions) }]
    const sorted = works.slice().sort((a, b) => (b.playCount || -1) - (a.playCount || -1))
    const measured = works.filter(w => w.playCount != null).length
    return `<div class="cards">${card('期间发布作品', fmt(s.published), '按作品发布时间筛选', '▣')}${card('作品播放/阅读', compact(s.playCount), `${measured}/${works.length} 条作品有该指标`, '◎')}${card('作品互动量', compact(s.interactions), '基于已获取的累计互动字段', '✦')}${card('平均互动率', s.playCount > 0 && s.interactions != null ? percent(s.interactions / s.playCount) : '暂无数据', '互动量 ÷ 播放/阅读量', '↗')}</div><div class="grid">${chartPanel('每日内容与互动变化', '作品数按发布时间；互动为实测快照差值', series, data.dates, '内容和互动趋势')}<section class="panel"><div class="panel-head"><div><div class="panel-title">数据覆盖情况</div><div class="panel-sub">当前筛选的真实作品数据</div></div></div><div class="stat-grid"><div class="stat"><div class="v">${measured}/${works.length}</div><div class="l">有播放/阅读值</div></div><div class="stat"><div class="v">${works.filter(w => w.collectCount != null).length}/${works.length}</div><div class="l">有收藏值</div></div><div class="stat"><div class="v">${data.coverage?.partial ? '部分' : '完成'}</div><div class="l">采集状态</div></div></div><p class="panel-sub">作品表现显示平台最近同步的累计值，不代表该作品在筛选日期内新增的播放或互动。</p></section></div><section class="panel full-panel"><div class="panel-head"><div><div class="panel-title">作品明细</div><div class="panel-sub">${works.length} 条 · 已知的发布任务关联会标记在作品名旁</div></div></div>${worksTable(sorted, state.platform === 'all')}</section>`
  }
  function messages(data) {
    const s = data.summary || {}, daily = data.daily || []
    const series = [{ label: '评论增量', color: '#5b6ef5', values: daily.map(r => r.commentCount) }, { label: '分享增量', color: '#ec4899', values: daily.map(r => r.shareCount) }]
    const channelRows = [['评论', s.commentCount], ['点赞', s.diggCount], ['收藏', s.collectCount], ['分享', s.shareCount]].filter(x => x[1] != null)
    if (state.mode === 'demo') {
      const reply = data.replyMetrics || {}
      return `<div class="cards">${card('评论累计量', compact(s.commentCount), '所选期间发布作品的最新累计评论数', '◌')}${card('点赞累计量', compact(s.diggCount), '以平台返回值为准', '♡')}${card('收藏累计量', compact(s.collectCount), '平台不提供时显示暂无数据', '☆')}${card('分享累计量', compact(s.shareCount), '平台不提供时显示暂无数据', '↗')}</div><div class="grid">${chartPanel('每日评论与分享变化', '虚拟互动样例 · 仅用于预览', series, data.dates, '评论与分享趋势')}<section class="panel"><div class="panel-head"><div><div class="panel-title">互动指标构成</div><div class="panel-sub">样例账号最新累计值</div></div><span class="demo-mark">DEMO</span></div><div class="rank">${channelRows.map((x, i) => `<div class="rank-row"><span class="rank-num">${i + 1}</span><div class="rank-title">${esc(x[0])}<div class="bar"><i style="width:${Math.max(6, Number(x[1]) / Math.max(1, ...channelRows.map(row => Number(row[1]))) * 100)}%"></i></div></div><span class="rank-value">${esc(compact(x[1]))}</span></div>`).join('')}</div></section></div><div class="grid"><section class="panel"><div class="panel-head"><div><div class="panel-title">回复效率样例</div><div class="panel-sub">虚拟互动数据 · 用于预览运营分析</div></div><span class="demo-mark">DEMO</span></div><div class="demo-reply-grid"><div class="demo-reply-card primary"><span>模拟回复率</span><b>${percent(reply.replyRate)}</b><div class="demo-progress"><i style="width:${Math.round((reply.replyRate || 0) * 100)}%"></i></div></div><div class="demo-reply-card"><span>平均响应</span><b>${fmt(reply.avgResponseMinutes)} 分钟</b><small>较上期缩短 18 分钟</small></div><div class="demo-reply-card"><span>待跟进互动</span><b>${fmt(reply.pending)}</b><small>评论与私信样例</small></div></div><div class="demo-panel-note"><span>✦</span>优先回复高赞评论，持续收集用户关注的问题。</div></section>${statusPanel()}</div><section class="panel full-panel"><div class="panel-head"><div><div class="panel-title">精选评论样例</div><div class="panel-sub">来自演示账号的虚拟互动内容</div></div><span class="demo-mark">${fmt(data.comments?.length || 0)} 条样例</span></div><div class="demo-comment-list">${(data.comments || []).slice().sort((a, b) => b.likes - a.likes).slice(0, 6).map((c, i) => `<article class="demo-comment"><span class="demo-comment-avatar tone-${i % 4}">${esc(c.name.slice(0, 1))}</span><div class="demo-comment-body"><div class="demo-comment-meta"><b>${esc(c.name)}</b><span class="tag" style="color:${PLATFORMS[c.platform]?.color};background:${PLATFORMS[c.platform]?.color}14">${esc(PLATFORMS[c.platform]?.name)}</span><time>${esc(c.createTime?.slice(5) || '')}</time></div><p>${esc(c.text)}</p></div><span class="demo-comment-likes">♡ ${fmt(c.likes)}</span></article>`).join('') || '<div class="empty-chart">暂时没有评论样例</div>'}</div></section><section class="panel full-panel"><div class="panel-head"><div><div class="panel-title">互动作品明细</div><div class="panel-sub">样例作品的累计评论、点赞、收藏和分享</div></div></div>${worksTable((data.works || []).slice().sort((a, b) => (b.commentCount || -1) - (a.commentCount || -1)), state.platform === 'all')}</section>`
    }
    return `<div class="cards">${card('评论累计量', compact(s.commentCount), '所选期间发布作品的最新累计评论数', '◌')}${card('点赞累计量', compact(s.diggCount), '以平台返回值为准', '♡')}${card('收藏累计量', compact(s.collectCount), '平台不提供时显示暂无数据', '☆')}${card('分享累计量', compact(s.shareCount), '平台不提供时显示暂无数据', '↗')}</div><div class="grid">${chartPanel('每日评论与分享变化', '相邻日期作品快照的累计值差；新增作品首日不做估算', series, data.dates, '评论与分享趋势')}<section class="panel"><div class="panel-head"><div><div class="panel-title">互动指标构成</div><div class="panel-sub">当前窗口内作品最新累计值</div></div></div>${channelRows.length ? `<div class="rank">${channelRows.map((x, i) => `<div class="rank-row"><span class="rank-num">${i + 1}</span><div class="rank-title">${esc(x[0])}</div><span class="rank-value">${esc(compact(x[1]))}</span></div>`).join('')}</div>` : '<div class="panel-sub">所选账号暂未采集到互动字段。</div>'}</section></div><div class="grid"><section class="panel"><div class="panel-head"><div><div class="panel-title">消息与回复指标</div><div class="panel-sub">按平台实际开放能力显示</div></div></div><div class="insight">${(data.unavailable || []).filter(x => /私信|回复/.test(x)).map(x => `<div class="insight-item" style="--ic:#8994aa;--ic-soft:#eef1ff"><div class="insight-icon">i</div><div><b>${esc(x)}</b><p>当前同步接口没有可验证的完整数据，暂不计算回复率或响应时长。</p></div></div>`).join('') || '<div class="panel-sub">没有可展示的私信指标。</div>'}</div></section>${statusPanel()}</div><section class="panel full-panel"><div class="panel-head"><div><div class="panel-title">互动作品明细</div><div class="panel-sub">按作品累计评论、点赞、收藏和分享</div></div></div>${worksTable((data.works || []).slice().sort((a, b) => (b.commentCount || -1) - (a.commentCount || -1)), state.platform === 'all')}</section>`
  }
  function render() {
    pageNav(); pill()
    const data = state.data
    const body = state.error ? `<section class="panel"><div class="panel-title">数据暂不可用</div><p class="panel-sub">${esc(state.error)}</p><button class="btn btn-primary" id="retryButton">重试</button></section>`
      : state.loading && !data ? '<section class="panel"><div class="panel-title">正在读取账号数据…</div><div class="panel-sub">真实数据仅从当前工作台已授权账号读取。</div></section>'
      : !data ? '' : `${controls()}${state.mode === 'real' && !data.accounts?.length ? `<section class="panel"><div class="panel-title">还没有已授权账号</div><p class="panel-sub">先在工作台的发布管理中添加并登录四个平台账号；数据看板会自动复用这些账号。</p></section>` : state.page === 'overview' ? overview(data) : state.page === 'growth' ? growth(data) : state.page === 'content' ? content(data) : messages(data)}`
    root.innerHTML = body
    document.querySelectorAll('[data-platform]').forEach(button => button.onclick = () => { state.platform = button.dataset.platform; state.accountId = ''; refresh() })
    document.querySelectorAll('[data-page-jump]').forEach(button => button.onclick = () => { state.page = button.dataset.pageJump; render() })
    document.getElementById('daysSelect')?.addEventListener('change', event => { state.days = Number(event.target.value); refresh() })
    document.getElementById('accountSelect')?.addEventListener('change', event => { state.accountId = event.target.value; refresh() })
    document.getElementById('manageAccountsButton')?.addEventListener('click', () => {
      window.parent.postMessage({ channel: 'dsh-yunying-workbench', type: 'open-publish' }, location.origin)
    })
    document.getElementById('syncButton')?.addEventListener('click', syncData)
    document.getElementById('exportButton')?.addEventListener('click', exportData)
    document.getElementById('retryButton')?.addEventListener('click', refresh)
  }
  async function refresh() {
    state.error = ''; state.loading = true
    if (state.mode === 'demo') demoData()
    render()
    try { if (state.mode === 'real') await fetchRealData() }
    catch (error) { state.error = error.message }
    finally { state.loading = false; render() }
  }
  async function syncData() {
    if (state.mode === 'demo') { state.error = '演示模式不会连接平台账号。切换到真实数据后可同步已授权账号。'; render(); return }
    const data = state.data
    if (!data?.accounts?.length) { state.error = '发布管理中没有已授权的四平台账号。'; render(); return }
    const targets = state.accountId ? data.accounts.filter(a => a.id === state.accountId) : data.accounts
    const eligible = targets.filter(a => a.ready)
    if (!eligible.length) { state.error = '当前筛选账号尚未授权或登录状态已失效，请到发布管理重新授权。'; render(); return }
    state.busy = true; render()
    const failures = []
    for (const account of eligible) {
      try {
        const response = await fetch('/api/dsh-yunying-workbench/dashboard/shortvideo-sync', {
          method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ accountId: account.id, accountName: account.name, platform: account.platform }),
        })
        const result = await response.json().catch(() => ({}))
        if (!response.ok) throw new Error(result.error || `同步失败 (${response.status})`)
      } catch (error) { failures.push(`${account.name}：${error.message}`) }
    }
    state.busy = false
    await refresh()
    if (failures.length) { state.error = `部分账号同步失败：${failures.join('；')}`; render() }
  }
  function exportData() {
    const rows = state.data?.works || []
    if (!rows.length) return
    const columns = ['平台', '作品标题', '发布时间', '播放或阅读', '点赞', '评论', '收藏', '分享', '互动率']
    const lines = [columns, ...rows.map(w => [PLATFORMS[w.platform]?.name || w.platform, w.title,
      w.createTime ? new Date(w.createTime).toISOString() : '', w.playCount ?? '', w.diggCount ?? '', w.commentCount ?? '', w.collectCount ?? '', w.shareCount ?? '', w.interactionRate == null ? '' : `${(w.interactionRate * 100).toFixed(1)}%`])]
    const csv = '\uFEFF' + lines.map(row => row.map(value => `"${String(value ?? '').replaceAll('"', '""')}"`).join(',')).join('\r\n')
    const link = document.createElement('a'), url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    link.href = url; link.download = `四平台看板-${new Date().toISOString().slice(0, 10)}.csv`; link.click(); URL.revokeObjectURL(url)
  }
  window.addEventListener('message', event => {
    if (event.origin !== location.origin || event.source !== window.parent || event.data?.channel !== 'dsh-yunying-workbench') return
    if (event.data.type === 'theme') document.documentElement.dataset.theme = event.data.dark ? 'dark' : 'light'
  })
  modeRead()
  refresh()
})()
