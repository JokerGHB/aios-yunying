'use strict';
/* 公众号数据复盘 · 前端逻辑 */
/* global echarts */

// ---------- 工具 ----------
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));

async function api(path, opts = {}) {
  const res = await fetch(path, {
    headers: { 'Content-Type': 'application/json' },
    ...opts,
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `请求失败 (${res.status})`);
  return data;
}

function fmt(n) {
  if (n === null || n === undefined) return '–';
  if (Math.abs(n) >= 10000) return (n / 10000).toFixed(1).replace(/\.0$/, '') + '万';
  return String(n);
}
function fmtRate(r) { return (r === null || r === undefined) ? '–' : (r * 100).toFixed(1) + '%'; }
function fmtTime(min) { return (min === null || min === undefined) ? '–' : min.toFixed(1) + ' 分'; }
function esc(s) { return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

function toast(msg, type = '') {
  const el = document.createElement('div');
  el.className = 'toast ' + type;
  el.textContent = msg;
  $('#toastWrap').appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity .3s'; }, 2600);
  setTimeout(() => el.remove(), 3000);
}

// ---------- 全局状态 ----------
const state = {
  days: 30,
  status: null,
  charts: [],
};

const PALETTE = ['#D97757', '#8FA8A0', '#C9A96B', '#9B8FB0', '#7E9CC0', '#B98D7B', '#A3B18A', '#D4A5A5'];
const NAV_TITLES = {
  overview: '总览大盘', users: '用户增长', articles: '内容表现',
  messages: '消息互动', matrix: '矩阵总览', report: '复盘周报', settings: '设置与同步',
};

function baseChartOpt() {
  return {
    color: PALETTE,
    grid: { left: 8, right: 14, top: 36, bottom: 8, containLabel: true },
    tooltip: {
      trigger: 'axis', backgroundColor: '#FFFFFF', borderColor: '#E7E2D6',
      textStyle: { color: '#3D3929', fontSize: 12 }, confine: true,
      axisPointer: { lineStyle: { color: '#D97757', opacity: .4 } },
    },
    legend: { top: 0, right: 0, textStyle: { color: '#837D6E', fontSize: 11 }, itemWidth: 14, itemHeight: 8, icon: 'roundRect' },
  };
}

function mkChart(el, opt) {
  const c = echarts.init(el, null, { renderer: 'canvas' });
  c.setOption(opt);
  state.charts.push(c);
  return c;
}

function disposeCharts() {
  state.charts.forEach(c => c.dispose());
  state.charts = [];
}

window.addEventListener('resize', () => state.charts.forEach(c => c.resize()));

// ---------- 路由 ----------
const pageEl = $('#page');

async function render() {
  const hash = location.hash.replace('#/', '') || 'overview';
  const route = hash.split('?')[0];
  disposeCharts();
  // 高亮导航
  $$('[data-route]').forEach(a => a.classList.toggle('active', a.dataset.route === route));
  $('#pageTitle').textContent = NAV_TITLES[route] || '总览大盘';
  const seg = $('#daysSeg');
  seg.style.display = ['overview', 'users', 'articles', 'messages', 'matrix'].includes(route) ? '' : 'none';

  try {
    await refreshStatus();
    renderSwitcher();
    if (route === 'overview') await pageOverview();
    else if (route === 'users') await pageUsers();
    else if (route === 'articles') await pageArticles();
    else if (route === 'messages') await pageMessages();
    else if (route === 'matrix') await pageMatrix();
    else if (route === 'report') await pageReport();
    else if (route === 'settings') await pageSettings();
    else await pageOverview();
  } catch (e) {
    pageEl.innerHTML = `<div class="card empty"><div class="empty-ico">⚠️</div><h3>加载失败</h3><p>${esc(e.message)}</p></div>`;
  }
  updateModeBadge();
  window.scrollTo(0, 0);
}

window.addEventListener('hashchange', render);

// 状态缓存（1.5s 内复用，force 强制刷新）
let _statusAt = 0;
async function refreshStatus(force = false) {
  if (!force && state.status && Date.now() - _statusAt < 1500) return state.status;
  state.status = await api('/api/status');
  _statusAt = Date.now();
  return state.status;
}

// ---------- 账号切换器 ----------
function renderSwitcher() {
  const s = state.status;
  const wrap = $('#acctSwitcherWrap');
  const top = $('#acctSwitcherTop');
  const need = s && !s.demoMode && s.accounts && s.accounts.length > 0;
  if (!need) { wrap.innerHTML = ''; top.innerHTML = ''; return; }
  if (s.accounts.length === 1) {
    wrap.innerHTML = `<div class="acct-single">${esc(s.accounts[0].name)}</div>`;
    top.innerHTML = '';
    return;
  }
  const opts = s.accounts.map(a =>
    `<option value="${a.id}" ${a.id === s.activeAccount ? 'selected' : ''}>${esc(a.name)}${a.configured ? '' : '（未配置）'}</option>`).join('');
  wrap.innerHTML = `<select class="acct-select" id="acctSel">${opts}</select>`;
  top.innerHTML = `<select id="acctSelTop">${opts}</select>`;
  const onChange = async e => {
    await api('/api/account/active', { method: 'POST', body: { id: e.target.value } });
    toast(`已切换到「${e.target.options[e.target.selectedIndex].text.replace('（未配置）', '')}」`, 'ok');
    refreshStatus(true).then(render);
  };
  $('#acctSel').addEventListener('change', onChange);
  $('#acctSelTop').addEventListener('change', onChange);
}

async function updateModeBadge() {
  try {
    const s = state.status || await refreshStatus();
    const b = $('#modeBadge');
    if (s.demoMode) { b.className = 'mode-badge demo'; b.innerHTML = '<span class="dot"></span>演示数据模式'; }
    else if (s.configured) { b.className = 'mode-badge'; b.innerHTML = `<span class="dot"></span>${esc(s.activeAccountName || '真实数据')} · 已连接`; }
    else { b.className = 'mode-badge'; b.innerHTML = '<span class="dot" style="background:#C25B4E"></span>未配置密钥'; }
  } catch (_) {}
}

function setPageRange(w) {
  $('#pageRange').textContent = w ? `统计区间 ${w.begin} ~ ${w.end}` : '';
}

function kpiCard(label, value, foot = '', accent = false) {
  return `<div class="card kpi">
    <div class="k-label">${label}</div>
    <div class="k-value${accent ? ' accent' : ''}">${value}</div>
    ${foot ? `<div class="k-foot">${foot}</div>` : ''}
  </div>`;
}

function trendTag(d) {
  if (d === null || d === undefined || isNaN(d)) return '';
  const cls = d >= 0 ? 'trend-up' : 'trend-down';
  const arrow = d >= 0 ? '▲' : '▼';
  return `<span class="${cls}">${arrow} ${Math.abs(d)}%</span>`;
}

// ---------- 空状态 ----------
function emptyGuide(s) {
  const demoBtn = s.hasDemoData ? '' : '<button class="btn" onclick="seedDemo()">生成演示数据看看效果</button>';
  if (!s.configured && !s.demoMode) {
    return `<div class="card empty">
      <div class="empty-ico">◈</div>
      <h3>欢迎使用公众号数据复盘工作台</h3>
      <p>先到 <a href="#/settings" style="color:var(--accent-deep)">设置页</a> 添加账号（AppID / AppSecret）并配置 IP 白名单，然后拉取数据。<br>数据接口仅对<b>认证公众号</b>开放，前一天数据需在次日上午 8 点后可查。</p>
      <div class="form-actions" style="justify-content:center">${demoBtn}</div>
    </div>`;
  }
  return null;
}

// ============ 总览页 ============
async function pageOverview() {
  const s = await refreshStatus();
  const guide = emptyGuide(s);
  if (guide) { pageEl.innerHTML = guide; setPageRange(null); return; }
  const d = await api(`/api/overview?days=${state.days}`);
  setPageRange(d.window);
  const k = d.kpi;
  const kpis = [
    kpiCard('累计粉丝', fmt(k.cumulate_user), k.cumulate_date ? `截至 ${k.cumulate_date}` : '', true),
    kpiCard(`净增粉丝（${state.days}天）`, (k.net_user >= 0 ? '+' : '') + fmt(k.net_user), `新增 ${fmt(k.new_user)} · 取关 ${fmt(k.cancel_user)}`),
    kpiCard('阅读人数', fmt(k.read_user), `发布 ${fmt(k.send_page_count)} 篇`),
    kpiCard('分享人数', fmt(k.share_user), k.read_user ? `分享率 ${(k.share_user / k.read_user * 100).toFixed(1)}%` : ''),
    kpiCard('互动量', fmt(k.like_user + k.comment_count), `点赞 ${fmt(k.like_user)} · 留言 ${fmt(k.comment_count)}`),
    kpiCard('消息互动', fmt(k.msg_user), `共 ${fmt(k.msg_count)} 条消息`),
  ];

  // Top 文章
  const arts = await api(`/api/articles?days=${state.days}`);
  const top5 = arts.articles.slice(0, 5);
  const topRows = top5.length ? top5.map((a, i) => `
    <tr class="clickable" onclick="openArticle('${esc(a.msgid)}')">
      <td><span class="rank r${i + 1}">${i + 1}</span></td>
      <td class="title-cell">${esc(a.title)}</td>
      <td class="num">${fmt(a.read_user)}</td>
      <td class="num">${fmt(a.share_user)}</td>
      <td class="num hide-m">${a.publish_date}</td>
    </tr>`).join('') : `<tr><td colspan="5" class="muted" style="text-align:center;padding:30px">窗口内暂无文章数据</td></tr>`;

  pageEl.innerHTML = `
    <div class="grid grid-kpi">${kpis.join('')}</div>
    <div class="grid grid-2" style="margin-top:16px">
      <div class="card">
        <div class="card-title"><h3>粉丝增长</h3><span class="sub">累计（线）与每日净增（柱）</span></div>
        <div class="chart" id="chFans"></div>
      </div>
      <div class="card">
        <div class="card-title"><h3>阅读与分享</h3><span class="sub">每日人数</span></div>
        <div class="chart" id="chRead"></div>
      </div>
    </div>
    <div class="card" style="margin-top:16px">
      <div class="card-title"><h3>窗口内文章表现 Top 5</h3><a class="sub" href="#/articles" style="color:var(--accent-deep);text-decoration:none">查看全部 →</a></div>
      <div class="table-wrap"><table class="tbl">
        <thead><tr><th></th><th>标题</th><th class="num">阅读</th><th class="num">分享</th><th class="num hide-m">发表日</th></tr></thead>
        <tbody>${topRows}</tbody>
      </table></div>
    </div>`;

  const shortDates = d.series.dates.map(x => x.slice(5));
  mkChart($('#chFans'), {
    ...baseChartOpt(),
    xAxis: { type: 'category', data: shortDates, axisLabel: { color: '#837D6E', fontSize: 10 }, axisLine: { lineStyle: { color: '#E7E2D6' } } },
    yAxis: [
      { type: 'value', splitLine: { lineStyle: { color: '#F0ECE2' } }, axisLabel: { color: '#837D6E', fontSize: 10, formatter: v => fmt(v) } },
      { type: 'value', splitLine: { show: false }, axisLabel: { color: '#837D6E', fontSize: 10, formatter: v => fmt(v) } },
    ],
    series: [
      { name: '累计粉丝', type: 'line', data: d.series.cumulate, smooth: true, symbol: 'none', lineStyle: { width: 2.5 }, areaStyle: { opacity: 0.06 }, itemStyle: { color: '#D97757' } },
      { name: '每日净增', type: 'bar', yAxisIndex: 1, data: d.series.net, barMaxWidth: 14, itemStyle: { color: '#C9A96B', borderRadius: [3, 3, 0, 0] } },
    ],
  });
  mkChart($('#chRead'), {
    ...baseChartOpt(),
    xAxis: { type: 'category', data: shortDates, axisLabel: { color: '#837D6E', fontSize: 10 }, axisLine: { lineStyle: { color: '#E7E2D6' } } },
    yAxis: { type: 'value', splitLine: { lineStyle: { color: '#F0ECE2' } }, axisLabel: { color: '#837D6E', fontSize: 10, formatter: v => fmt(v) } },
    series: [
      { name: '阅读人数', type: 'line', data: d.series.read_user, smooth: true, symbol: 'circle', symbolSize: 4, lineStyle: { width: 2.5 }, areaStyle: { opacity: 0.1 }, itemStyle: { color: '#D97757' } },
      { name: '分享人数', type: 'line', data: d.series.share_user, smooth: true, symbol: 'none', lineStyle: { width: 2 }, itemStyle: { color: '#8FA8A0' } },
    ],
  });
}

// ============ 用户页 ============
async function pageUsers() {
  const s = await refreshStatus();
  const guide = emptyGuide(s);
  if (guide) { pageEl.innerHTML = guide; setPageRange(null); return; }
  const d = await api(`/api/users?days=${state.days}`);
  setPageRange(d.window);
  const totalNew = d.series.new_user.reduce((a, b) => a + (b || 0), 0);
  const totalCancel = d.series.cancel_user.reduce((a, b) => a + (b || 0), 0);
  const lastCum = [...d.series.cumulate].reverse().find(x => x !== null);
  const kpis = [
    kpiCard('累计粉丝', fmt(lastCum), '最新统计日', true),
    kpiCard('新增关注', fmt(totalNew), `日均 ${Math.round(totalNew / state.days)}`),
    kpiCard('取消关注', fmt(totalCancel), `日均 ${Math.round(totalCancel / state.days)}`),
    kpiCard('净增长', (totalNew - totalCancel >= 0 ? '+' : '') + fmt(totalNew - totalCancel), `留存率 ${totalNew ? ((1 - totalCancel / totalNew) * 100).toFixed(1) : '–'}%`),
  ];
  const chRows = d.channels.map((c, i) => `
    <tr><td><span class="rank ${i < 3 ? 'r' + (i + 1) : ''}">${i + 1}</span></td>
    <td>${esc(c.name)}</td>
    <td class="num">${fmt(c.new_user)}</td>
    <td class="num">${fmt(c.cancel_user)}</td>
    <td class="num" style="color:${c.net >= 0 ? 'var(--green)' : 'var(--red)'}">${c.net >= 0 ? '+' : ''}${fmt(c.net)}</td>
    <td class="num hide-m">${totalNew ? (c.new_user / totalNew * 100).toFixed(1) + '%' : '–'}</td></tr>`).join('');

  pageEl.innerHTML = `
    <div class="grid grid-kpi">${kpis.join('')}</div>
    <div class="grid grid-3-2" style="margin-top:16px">
      <div class="card">
        <div class="card-title"><h3>每日新增与取关</h3><span class="sub">柱：新增 / 取关</span></div>
        <div class="chart" id="chDaily"></div>
      </div>
      <div class="card">
        <div class="card-title"><h3>涨粉渠道分布</h3><span class="sub">窗口内新增</span></div>
        <div class="chart" id="chCh"></div>
      </div>
    </div>
    <div class="card" style="margin-top:16px">
      <div class="card-title"><h3>渠道明细</h3></div>
      <div class="table-wrap"><table class="tbl">
        <thead><tr><th></th><th>渠道</th><th class="num">新增</th><th class="num">取关</th><th class="num">净增</th><th class="num hide-m">占比</th></tr></thead>
        <tbody>${chRows || '<tr><td colspan="6" class="muted" style="text-align:center;padding:30px">暂无数据</td></tr>'}</tbody>
      </table></div>
    </div>`;

  const shortDates = d.series.dates.map(x => x.slice(5));
  mkChart($('#chDaily'), {
    ...baseChartOpt(),
    xAxis: { type: 'category', data: shortDates, axisLabel: { color: '#837D6E', fontSize: 10 }, axisLine: { lineStyle: { color: '#E7E2D6' } } },
    yAxis: { type: 'value', splitLine: { lineStyle: { color: '#F0ECE2' } }, axisLabel: { color: '#837D6E', fontSize: 10 } },
    series: [
      { name: '新增', type: 'bar', stack: 'u', data: d.series.new_user, barMaxWidth: 16, itemStyle: { color: '#D97757', borderRadius: [3, 3, 0, 0] } },
      { name: '取关', type: 'bar', stack: 'u', data: d.series.cancel_user.map(v => -(v || 0)), barMaxWidth: 16, itemStyle: { color: '#B9B2A0', borderRadius: [0, 0, 3, 3] } },
    ],
  });
  mkChart($('#chCh'), {
    color: PALETTE,
    tooltip: { trigger: 'item', backgroundColor: '#FFFFFF', borderColor: '#E7E2D6', textStyle: { color: '#3D3929', fontSize: 12 } },
    legend: { orient: 'vertical', right: 0, top: 'middle', textStyle: { color: '#837D6E', fontSize: 11 }, itemWidth: 12, itemHeight: 8, icon: 'roundRect' },
    series: [{
      type: 'pie', radius: ['48%', '72%'], center: ['36%', '50%'],
      itemStyle: { borderColor: '#fff', borderWidth: 2, borderRadius: 6 },
      label: { show: false },
      data: d.channels.filter(c => c.new_user > 0).map(c => ({ name: c.name, value: c.new_user })),
    }],
  });
}

// ============ 内容页 ============
async function pageArticles() {
  const s = await refreshStatus();
  const guide = emptyGuide(s);
  if (guide) { pageEl.innerHTML = guide; setPageRange(null); return; }
  const d = await api(`/api/articles?days=${state.days}`);
  setPageRange(d.window);
  const rows = d.articles.map((a, i) => `
    <tr class="clickable" onclick="openArticle('${esc(a.msgid)}')">
      <td class="hide-m"><span class="rank ${i < 3 ? 'r' + (i + 1) : ''}">${i + 1}</span></td>
      <td class="title-cell">${a.url ? `<a href="${esc(a.url)}" target="_blank" onclick="event.stopPropagation()">${esc(a.title)}</a>` : esc(a.title)}</td>
      <td class="num">${fmt(a.read_user)}</td>
      <td class="num">${fmt(a.share_user)}</td>
      <td class="num hide-m">${fmt(a.like_user + a.zaikan_user)}</td>
      <td class="num hide-m">${fmt(a.comment_count)}</td>
      <td class="num hide-m">${fmt(a.collection_user)}</td>
      <td class="num hide-m">${fmtRate(a.read_finish_rate)}</td>
      <td class="num hide-m">${a.read_subscribe_user ? '<span class="pill orange">+' + a.read_subscribe_user + ' 关注</span>' : '–'}</td>
      <td class="hide-m">${a.publish_date}</td>
    </tr>`).join('');

  pageEl.innerHTML = `
    <div class="grid grid-3-2">
      <div class="card">
        <div class="card-title"><h3>每日阅读与分享</h3><span class="sub">全部内容合计</span></div>
        <div class="chart" id="chAR"></div>
      </div>
      <div class="card">
        <div class="card-title"><h3>阅读来源场景</h3><span class="sub">窗口内合计</span></div>
        <div class="chart" id="chScene"></div>
      </div>
    </div>
    <div class="card" style="margin-top:16px">
      <div class="card-title"><h3>文章表现排行</h3><span class="sub">按累计阅读排序 · 点击行查看单篇趋势</span></div>
      <div class="table-wrap"><table class="tbl">
        <thead><tr>
          <th class="hide-m"></th><th>标题</th><th class="num">阅读</th><th class="num">分享</th>
          <th class="num hide-m">点赞</th><th class="num hide-m">留言</th><th class="num hide-m">收藏</th>
          <th class="num hide-m">完读率</th><th class="num hide-m">阅读后关注</th><th class="hide-m">发表日</th>
        </tr></thead>
        <tbody>${rows || '<tr><td colspan="10" class="muted" style="text-align:center;padding:30px">暂无文章数据（新接口数据自 2025-11-01 起）</td></tr>'}</tbody>
      </table></div>
    </div>`;

  const shortDates = d.series.dates.map(x => x.slice(5));
  mkChart($('#chAR'), {
    ...baseChartOpt(),
    xAxis: { type: 'category', data: shortDates, axisLabel: { color: '#837D6E', fontSize: 10 }, axisLine: { lineStyle: { color: '#E7E2D6' } } },
    yAxis: { type: 'value', splitLine: { lineStyle: { color: '#F0ECE2' } }, axisLabel: { color: '#837D6E', fontSize: 10, formatter: v => fmt(v) } },
    series: [
      { name: '阅读人数', type: 'bar', data: d.series.read_user, barMaxWidth: 14, itemStyle: { color: '#D97757', borderRadius: [3, 3, 0, 0] } },
      { name: '分享人数', type: 'line', data: d.series.share_user, smooth: true, symbol: 'circle', symbolSize: 4, itemStyle: { color: '#8FA8A0' } },
    ],
  });
  mkChart($('#chScene'), {
    color: PALETTE,
    tooltip: { trigger: 'item', backgroundColor: '#FFFFFF', borderColor: '#E7E2D6', textStyle: { color: '#3D3929', fontSize: 12 } },
    legend: { orient: 'vertical', right: 0, top: 'middle', textStyle: { color: '#837D6E', fontSize: 11 }, itemWidth: 12, itemHeight: 8, icon: 'roundRect' },
    series: [{
      type: 'pie', radius: ['44%', '70%'], center: ['34%', '50%'],
      itemStyle: { borderColor: '#fff', borderWidth: 2, borderRadius: 6 },
      label: { show: false },
      data: d.scenes.map(x => ({ name: x.name, value: x.count })),
    }],
  });
}

// ---------- 文章详情弹层 ----------
window.openArticle = async function (msgid) {
  const mask = $('#modalMask'), modal = $('#modal');
  mask.classList.add('show');
  modal.innerHTML = '<div style="text-align:center;padding:40px;color:var(--text-3)">加载中…</div>';
  try {
    const a = await api('/api/article/' + encodeURIComponent(msgid));
    const jump = a.jump || [];
    const sceneRows = (a.scene || []).map(x => `<tr><td>${esc(x.scene_desc)}</td><td class="num">${fmt(x.user_count)}</td><td class="num">${(x.rate * 100 || 0).toFixed(1)}%</td></tr>`).join('');
    modal.innerHTML = `
      <button class="modal-close" onclick="closeModal()">✕</button>
      <h3>${a.url ? `<a href="${esc(a.url)}" target="_blank" style="color:inherit;text-decoration:none">${esc(a.title)} ↗</a>` : esc(a.title)}</h3>
      <div class="muted" style="margin-bottom:14px">发表于 ${a.publish_date} · ${a.publish_type === 0 ? '已通知群发' : '未开启通知'} · 统计至发表后 30 天</div>
      <div class="grid grid-kpi" style="gap:10px">
        ${kpiCard('累计阅读', fmt(a.summary.read_user), '', true)}
        ${kpiCard('累计分享', fmt(a.summary.share_user))}
        ${kpiCard('点赞', fmt((a.summary.like_user || 0) + (a.summary.zaikan_user || 0)))}
        ${kpiCard('留言', fmt(a.summary.comment_count))}
        ${kpiCard('收藏', fmt(a.summary.collection_user))}
        ${kpiCard('阅读后关注', fmt(a.summary.read_subscribe_user))}
        ${kpiCard('完读率', fmtRate(a.summary.read_finish_rate))}
        ${kpiCard('平均阅读时长', fmtTime(a.summary.read_avg_activetime))}
      </div>
      <div class="card" style="margin-top:14px">
        <div class="card-title"><h3>每日阅读趋势</h3><span class="sub">柱：当日阅读 · 线：累计阅读</span></div>
        <div class="chart chart-sm" id="chAD"></div>
      </div>
      <div class="grid grid-2" style="margin-top:14px">
        <div class="card">
          <div class="card-title"><h3>阅读来源</h3></div>
          <div class="table-wrap"><table class="tbl"><thead><tr><th>场景</th><th class="num">人数</th><th class="num">占比</th></tr></thead><tbody>${sceneRows || '<tr><td colspan="3" class="muted">暂无</td></tr>'}</tbody></table></div>
        </div>
        <div class="card">
          <div class="card-title"><h3>读者跳出位置</h3><span class="sub">读到哪个进度离开</span></div>
          <div class="chart chart-sm" id="chJump"></div>
        </div>
      </div>`;
    mkChart($('#chAD'), {
      ...baseChartOpt(),
      xAxis: { type: 'category', data: a.daily.map(x => x.date.slice(5)), axisLabel: { color: '#837D6E', fontSize: 10 }, axisLine: { lineStyle: { color: '#E7E2D6' } } },
      yAxis: [
        { type: 'value', splitLine: { lineStyle: { color: '#F0ECE2' } }, axisLabel: { color: '#837D6E', fontSize: 10, formatter: v => fmt(v) } },
        { type: 'value', splitLine: { show: false }, axisLabel: { color: '#837D6E', fontSize: 10, formatter: v => fmt(v) } },
      ],
      series: [
        { name: '当日阅读', type: 'bar', data: a.daily.map(x => x.read_user), barMaxWidth: 14, itemStyle: { color: '#D97757', borderRadius: [3, 3, 0, 0] } },
        { name: '累计阅读', type: 'line', yAxisIndex: 1, data: a.daily.map(x => x.read_user_total), smooth: true, symbol: 'none', itemStyle: { color: '#C9A96B' } },
      ],
    });
    if (jump.length) {
      mkChart($('#chJump'), {
        color: PALETTE,
        tooltip: { trigger: 'item', backgroundColor: '#FFFFFF', borderColor: '#E7E2D6', textStyle: { color: '#3D3929', fontSize: 12 }, formatter: p => `${p.name}：${(p.value * 100).toFixed(1)}%` },
        grid: { left: 8, right: 10, top: 10, bottom: 24, containLabel: true },
        xAxis: { type: 'category', data: jump.map(j => j.label), axisLabel: { color: '#837D6E', fontSize: 10 }, axisLine: { lineStyle: { color: '#E7E2D6' } } },
        yAxis: { type: 'value', axisLabel: { show: false }, splitLine: { show: false } },
        series: [{ type: 'bar', data: jump.map(j => j.rate), barMaxWidth: 26, itemStyle: { color: '#9B8FB0', borderRadius: [4, 4, 0, 0] } }],
      });
    } else { const el = $('#chJump'); if (el) el.outerHTML = '<div class="muted" style="padding:30px;text-align:center">暂无跳出位置数据</div>'; }
  } catch (e) {
    modal.innerHTML = `<div class="empty"><div class="empty-ico">⚠️</div><p>${esc(e.message)}</p></div>`;
  }
};
window.closeModal = function () { $('#modalMask').classList.remove('show'); };
$('#modalMask').addEventListener('click', e => { if (e.target === e.currentTarget) window.closeModal(); });

// ============ 消息页 ============
async function pageMessages() {
  const s = await refreshStatus();
  const guide = emptyGuide(s);
  if (guide) { pageEl.innerHTML = guide; setPageRange(null); return; }
  const d = await api(`/api/messages?days=${state.days}`);
  setPageRange(d.window);
  const totalUser = d.series.msg_user.reduce((a, b) => a + (b || 0), 0);
  const totalCount = d.series.msg_count.reduce((a, b) => a + (b || 0), 0);
  const kpis = [
    kpiCard('发消息人数', fmt(totalUser), `日均 ${Math.round(totalUser / state.days)}`, true),
    kpiCard('消息条数', fmt(totalCount), `日均 ${Math.round(totalCount / state.days)}`),
    kpiCard('人均条数', totalUser ? (totalCount / totalUser).toFixed(1) : '–'),
  ];
  const typeRows = d.types.map((t, i) => `
    <tr><td><span class="rank ${i < 3 ? 'r' + (i + 1) : ''}">${i + 1}</span></td>
    <td>${esc(t.name)}</td><td class="num">${fmt(t.msg_user)}</td><td class="num">${fmt(t.msg_count)}</td></tr>`).join('');

  pageEl.innerHTML = `
    <div class="grid grid-kpi">${kpis.join('')}</div>
    <div class="grid grid-3-2" style="margin-top:16px">
      <div class="card">
        <div class="card-title"><h3>每日消息人数</h3><span class="sub">粉丝活跃度</span></div>
        <div class="chart" id="chMsg"></div>
      </div>
      <div class="card">
        <div class="card-title"><h3>消息类型分布</h3></div>
        <div class="chart" id="chMt"></div>
      </div>
    </div>
    <div class="card" style="margin-top:16px">
      <div class="card-title"><h3>类型明细</h3></div>
      <div class="table-wrap"><table class="tbl">
        <thead><tr><th></th><th>类型</th><th class="num">人数</th><th class="num">条数</th></tr></thead>
        <tbody>${typeRows || '<tr><td colspan="4" class="muted" style="text-align:center;padding:30px">暂无消息数据</td></tr>'}</tbody>
      </table></div>
    </div>`;

  const shortDates = d.series.dates.map(x => x.slice(5));
  mkChart($('#chMsg'), {
    ...baseChartOpt(),
    xAxis: { type: 'category', data: shortDates, axisLabel: { color: '#837D6E', fontSize: 10 }, axisLine: { lineStyle: { color: '#E7E2D6' } } },
    yAxis: { type: 'value', splitLine: { lineStyle: { color: '#F0ECE2' } }, axisLabel: { color: '#837D6E', fontSize: 10 } },
    series: [
      { name: '消息人数', type: 'line', data: d.series.msg_user, smooth: true, symbol: 'circle', symbolSize: 4, areaStyle: { opacity: 0.1 }, itemStyle: { color: '#D97757' } },
      { name: '消息条数', type: 'line', data: d.series.msg_count, smooth: true, symbol: 'none', itemStyle: { color: '#C9A96B' } },
    ],
  });
  mkChart($('#chMt'), {
    color: PALETTE,
    tooltip: { trigger: 'item', backgroundColor: '#FFFFFF', borderColor: '#E7E2D6', textStyle: { color: '#3D3929', fontSize: 12 } },
    legend: { orient: 'vertical', right: 0, top: 'middle', textStyle: { color: '#837D6E', fontSize: 11 }, itemWidth: 12, itemHeight: 8, icon: 'roundRect' },
    series: [{
      type: 'pie', radius: ['44%', '70%'], center: ['34%', '50%'],
      itemStyle: { borderColor: '#fff', borderWidth: 2, borderRadius: 6 }, label: { show: false },
      data: d.types.map(t => ({ name: t.name, value: t.msg_count })),
    }],
  });
}

// ============ 矩阵总览页 ============
async function pageMatrix() {
  const s = await refreshStatus();
  if (!s.demoMode && (!s.accounts || !s.accounts.length)) {
    pageEl.innerHTML = `<div class="card empty">
      <div class="empty-ico">◆</div>
      <h3>矩阵总览</h3>
      <p>这里会横向对比你的所有公众号：粉丝、增长、阅读、分享率一目了然。<br>先到 <a href="#/settings" style="color:var(--accent-deep)">设置页</a> 添加账号。</p>
    </div>`;
    setPageRange(null);
    return;
  }
  const d = await api(`/api/matrix?days=${state.days}`);
  setPageRange(d.window);
  const accts = d.accounts.filter(a => a.has_data);
  if (!accts.length) {
    pageEl.innerHTML = `<div class="card empty"><div class="empty-ico">◆</div><h3>暂无数据</h3><p>各账号还没有可对比的数据，先去「设置与同步」为账号拉取数据。</p></div>`;
    return;
  }

  const trendChip = t => {
    if (t === null) return '<span class="pill">–</span>';
    return t >= 0
      ? `<span class="pill green">▲ ${t}%</span>`
      : `<span class="pill red">▼ ${Math.abs(t)}%</span>`;
  };
  const rows = accts.map((a, i) => `
    <tr>
      <td><span class="rank ${i < 3 ? 'r' + (i + 1) : ''}" style="margin-right:6px">${i + 1}</span><span style="display:inline-block;width:9px;height:9px;border-radius:3px;background:${PALETTE[i % PALETTE.length]};margin-right:6px"></span>${esc(a.name)}</td>
      <td class="num">${fmt(a.cumulate_user)}</td>
      <td class="num" style="color:${a.net_user >= 0 ? 'var(--green)' : 'var(--red)'}">${a.net_user >= 0 ? '+' : ''}${fmt(a.net_user)}</td>
      <td class="num">${fmt(a.read_user)}</td>
      <td class="num">${a.share_rate !== null ? (a.share_rate * 100).toFixed(1) + '%' : '–'}</td>
      <td class="num hide-m">${a.send_page_count}</td>
      <td class="num">${trendChip(a.trend)}</td>
    </tr>`).join('');

  pageEl.innerHTML = `
    <div class="card">
      <div class="card-title"><h3>账号对比（近 ${state.days} 天）</h3><span class="sub">趋势 = 本期净增 vs 前 ${state.days} 天净增</span></div>
      <div class="table-wrap"><table class="tbl">
        <thead><tr><th>账号</th><th class="num">累计粉</th><th class="num">净增</th><th class="num">阅读</th><th class="num">分享率</th><th class="num hide-m">发布</th><th class="num">趋势</th></tr></thead>
        <tbody>${rows}</tbody>
      </table></div>
    </div>
    <div class="grid grid-2" style="margin-top:16px">
      <div class="card">
        <div class="card-title"><h3>粉丝增长叠加</h3><span class="sub">多账号累计粉丝曲线</span></div>
        <div class="chart" id="chMx"></div>
      </div>
      <div class="card">
        <div class="card-title"><h3>净增粉丝对比</h3><span class="sub">近 ${state.days} 天合计</span></div>
        <div class="chart" id="chMxBar"></div>
      </div>
    </div>`;

  const shortDates = d.window.dates.map(x => x.slice(5));
  mkChart($('#chMx'), {
    ...baseChartOpt(),
    xAxis: { type: 'category', data: shortDates, axisLabel: { color: '#837D6E', fontSize: 10 }, axisLine: { lineStyle: { color: '#E7E2D6' } } },
    yAxis: { type: 'value', splitLine: { lineStyle: { color: '#F0ECE2' } }, axisLabel: { color: '#837D6E', fontSize: 10, formatter: v => fmt(v) } },
    series: accts.map((a, i) => ({
      name: a.name, type: 'line', data: a.cum_series, smooth: true, symbol: 'none',
      lineStyle: { width: 2.5 }, itemStyle: { color: PALETTE[i % PALETTE.length] }, connectNulls: true,
    })),
  });
  mkChart($('#chMxBar'), {
    ...baseChartOpt(),
    grid: { left: 8, right: 14, top: 24, bottom: 8, containLabel: true },
    xAxis: { type: 'category', data: accts.map(a => a.name), axisLabel: { color: '#837D6E', fontSize: 11 }, axisLine: { lineStyle: { color: '#E7E2D6' } } },
    yAxis: { type: 'value', splitLine: { lineStyle: { color: '#F0ECE2' } }, axisLabel: { color: '#837D6E', fontSize: 10, formatter: v => fmt(v) } },
    series: [{
      type: 'bar', barMaxWidth: 40,
      data: accts.map((a, i) => ({
        value: a.net_user,
        itemStyle: { color: PALETTE[i % PALETTE.length], borderRadius: [5, 5, 0, 0] },
      })),
    }],
  });
}

// ============ 周报页 ============
async function pageReport() {
  const s = await refreshStatus();
  const guide = emptyGuide(s);
  if (guide) { pageEl.innerHTML = guide; setPageRange(null); return; }
  const offset = state.reportOffset || 0;
  const d = await api(`/api/report?offset=${offset}`);
  setPageRange({ begin: d.week.begin, end: d.week.end });

  const sign = v => v === null ? '–' : `<span class="${v >= 0 ? 'trend-up' : 'trend-down'}">${v >= 0 ? '▲' : '▼'} ${Math.abs(v)}%</span>`;
  const rows = [
    ['累计粉丝（期末）', fmt(d.cur.cumulate_end), fmt(d.prev.cumulate_end), ''],
    ['净增粉丝', (d.cur.net_user >= 0 ? '+' : '') + d.cur.net_user, d.prev.net_user, sign(d.deltas.net_user)],
    ['新增 / 取关', `${d.cur.new_user} / ${d.cur.cancel_user}`, `${d.prev.new_user} / ${d.prev.cancel_user}`, ''],
    ['阅读人数', fmt(d.cur.read_user), fmt(d.prev.read_user), sign(d.deltas.read_user)],
    ['分享人数', fmt(d.cur.share_user), fmt(d.prev.share_user), sign(d.deltas.share_user)],
    ['发布篇数', d.cur.send_page_count, d.prev.send_page_count, ''],
    ['留言 / 收藏', `${d.cur.comment_count} / ${d.cur.collection_user}`, `${d.prev.comment_count} / ${d.prev.collection_user}`, ''],
    ['消息人数', fmt(d.cur.msg_user), fmt(d.prev.msg_user), sign(d.deltas.msg_user)],
  ].map(r => `<tr><td>${r[0]}</td><td class="num"><b>${r[1]}</b></td><td class="num muted">${r[2]}</td><td class="num">${r[3]}</td></tr>`).join('');

  const topRows = d.top.map((t, i) => `
    <tr class="clickable" onclick="openArticle('${esc(t.msgid)}')">
      <td><span class="rank r${i + 1}">${i + 1}</span></td>
      <td class="title-cell">${esc(t.title)}</td>
      <td class="num">${fmt(t.read_user)}</td><td class="num">${fmt(t.share_user)}</td><td class="num hide-m">${fmt(t.read_total)}</td>
    </tr>`).join('');
  const chRows = d.channels.map(c => `
    <tr><td>${esc(c.name)}</td><td class="num">${c.new_user}</td><td class="num">${c.cancel_user}</td>
    <td class="num" style="color:${c.net >= 0 ? 'var(--green)' : 'var(--red)'}">${c.net >= 0 ? '+' : ''}${c.net}</td></tr>`).join('');

  const weekOptions = [];
  for (let i = 0; i < 8; i++) {
    const w = d.offset; // 仅用于判断当前
    weekOptions.push(`<option value="${i}" ${i === offset ? 'selected' : ''}>最近第 ${i + 1} 周</option>`);
  }

  pageEl.innerHTML = `
    <div class="card">
      <div class="report-head">
        <div>
          <h3 style="font-family:var(--serif);font-size:18px">${esc(d.title)}</h3>
          <div class="muted" style="margin-top:2px">${d.week.begin} ~ ${d.week.end} · 对比 ${d.lastWeek.begin} ~ ${d.lastWeek.end}</div>
        </div>
        <div style="display:flex;gap:10px;align-items:center">
          <select id="weekSel" class="btn" style="padding:7px 10px">${weekOptions.join('')}</select>
          <a class="btn btn-primary" href="/api/report.md?offset=${offset}" download>导出 Markdown</a>
        </div>
      </div>
      <div class="divider"></div>
      <div class="insights">${d.insights.map(x => `<li>${x}</li>`).join('') || '<li>本周期暂无数据，先去「设置与同步」拉取数据吧</li>'}</div>
    </div>
    <div class="grid grid-2" style="margin-top:16px">
      <div class="card">
        <div class="card-title"><h3>核心指标环比</h3></div>
        <div class="table-wrap"><table class="tbl">
          <thead><tr><th>指标</th><th class="num">本周</th><th class="num">上周</th><th class="num">环比</th></tr></thead>
          <tbody>${rows}</tbody>
        </table></div>
      </div>
      <div class="card">
        <div class="card-title"><h3>每日净增粉丝</h3></div>
        <div class="chart chart-sm" id="chWeek"></div>
      </div>
    </div>
    <div class="grid grid-2" style="margin-top:16px">
      <div class="card">
        <div class="card-title"><h3>本周文章表现</h3><span class="sub">周内新增阅读</span></div>
        <div class="table-wrap"><table class="tbl">
          <thead><tr><th></th><th>标题</th><th class="num">周内阅读</th><th class="num">周内分享</th><th class="num hide-m">累计阅读</th></tr></thead>
          <tbody>${topRows || '<tr><td colspan="5" class="muted" style="text-align:center;padding:30px">本周无文章数据</td></tr>'}</tbody>
        </table></div>
      </div>
      <div class="card">
        <div class="card-title"><h3>本周涨粉渠道</h3></div>
        <div class="table-wrap"><table class="tbl">
          <thead><tr><th>渠道</th><th class="num">新增</th><th class="num">取关</th><th class="num">净增</th></tr></thead>
          <tbody>${chRows || '<tr><td colspan="4" class="muted" style="text-align:center;padding:30px">暂无数据</td></tr>'}</tbody>
        </table></div>
      </div>
    </div>`;

  $('#weekSel').addEventListener('change', e => { state.reportOffset = Number(e.target.value); render(); });
  mkChart($('#chWeek'), {
    ...baseChartOpt(),
    grid: { left: 8, right: 8, top: 24, bottom: 8, containLabel: true },
    xAxis: { type: 'category', data: d.daily.map(x => x.date.slice(5)), axisLabel: { color: '#837D6E', fontSize: 10 }, axisLine: { lineStyle: { color: '#E7E2D6' } } },
    yAxis: { type: 'value', splitLine: { lineStyle: { color: '#F0ECE2' } }, axisLabel: { color: '#837D6E', fontSize: 10 } },
    series: [{ type: 'bar', data: d.daily.map(x => x.net), barMaxWidth: 26, itemStyle: { color: '#D97757', borderRadius: [4, 4, 0, 0] } }],
  });
}

// ============ 设置页 ============
let editingAccount = null; // 编辑中的账号 id

async function pageSettings() {
  const s = await refreshStatus();
  setPageRange(null);
  const dsNames = {
    user_summary: '用户增减（渠道）', user_cumulate: '累计用户', biz_summary: '内容汇总（每日）',
    article_read: '单篇每日阅读', article_share: '单篇每日分享', article_total_detail: '单篇全周期明细',
    upstream_msg: '消息概况', interface_summary: '被动回复概况',
  };
  const statRows = Object.entries(s.storeStats).map(([k, v]) =>
    `<tr><td>${dsNames[k] || k}</td><td class="num">${v}</td></tr>`).join('');
  const lastSync = s.lastSync ? `${s.lastSync.time.slice(0, 19).replace('T', ' ')} · 新增 ${s.lastSync.result.added} / 更新 ${s.lastSync.result.updated}${s.lastSync.result.fail.length ? ` · <span style="color:var(--red)">失败 ${s.lastSync.result.fail.length}</span>` : ''}` : '从未同步';

  const acctRows = s.accounts.map(a => `
    <tr>
      <td>${esc(a.name)} ${a.id === s.activeAccount ? '<span class="pill orange">当前</span>' : ''}</td>
      <td class="muted">${esc((a.appid || '未配置').slice(0, 10))}${a.appid && a.appid.length > 10 ? '…' : ''}</td>
      <td>${a.configured ? '<span class="pill green">已配置</span>' : '<span class="pill red">未配置</span>'}</td>
      <td class="hide-m muted">${a.dataRange.min ? a.dataRange.min.slice(5) + ' ~ ' + a.dataRange.max.slice(5) : '无数据'}</td>
      <td>
        ${a.id !== s.activeAccount ? `<button class="btn btn-sm" onclick="switchAccount('${a.id}')">切换</button>` : ''}
        <button class="btn btn-sm" onclick="editAccount('${a.id}')">编辑</button>
        <button class="btn btn-sm btn-danger" onclick="deleteAccount('${a.id}','${esc(a.name)}')">删除</button>
      </td>
    </tr>`).join('');

  const editing = editingAccount ? s.accounts.find(a => a.id === editingAccount) : null;

  pageEl.innerHTML = `
    <div class="grid grid-2-1">
      <div class="card">
        <div class="card-title"><h3>账号管理</h3><span class="sub">支持多公众号 · 数据各自隔离</span></div>
        <div class="table-wrap"><table class="tbl">
          <thead><tr><th>名称</th><th>AppID</th><th>状态</th><th class="hide-m">数据范围</th><th>操作</th></tr></thead>
          <tbody>${acctRows || '<tr><td colspan="5" class="muted" style="text-align:center;padding:24px">还没有账号，在下方添加第一个</td></tr>'}</tbody>
        </table></div>
        <div class="divider"></div>
        <div class="card-title"><h3>${editing ? `编辑账号「${esc(editing.name)}」` : '添加账号'}</h3><span class="sub">认证公众号 · 密钥仅保存在本机</span></div>
        <div class="form">
          <div>
            <label>账号名称（自定义，用于区分）</label>
            <input type="text" id="cfgName" placeholder="如：主号 / 矩阵小号" value="${editing ? esc(editing.name) : ''}">
          </div>
          <div>
            <label>AppID（应用 ID）</label>
            <input type="text" id="cfgAppid" placeholder="wx 开头" value="${editing ? esc(editing.appid || '') : ''}">
          </div>
          <div>
            <label>AppSecret（应用密钥）</label>
            <input type="password" id="cfgSecret" placeholder="${editing ? '留空则不修改' : '仅保存在本机，不会上传'}">
          </div>
          <div class="form-actions">
            <button class="btn btn-primary" id="btnSaveCfg">${editing ? '保存并测试连接' : '添加并测试连接'}</button>
            ${editing ? '<button class="btn" id="btnCancelEdit">取消编辑</button>' : ''}
            <button class="btn" id="btnIp">查询本机公网 IP</button>
          </div>
          <div id="cfgResult" class="muted"></div>
        </div>
        <div class="divider"></div>
        <div class="callout">
          <b>IP 白名单配置（首次必读）</b><br>
          ① 本机公网 IP 对所有账号相同，<b>一次查询，每个公众号后台都要加一遍</b><br>
          ② 各公众号分别登录 <b>mp.weixin.qq.com</b> → 设置与开发 → 基本配置 → IP 白名单<br>
          ③ AppSecret 如未启用，在同页点「重置」获取（会发送到管理员微信）<br>
          ④ 数据接口权限：需<b>认证公众号</b>
        </div>
      </div>
      <div>
        <div class="card">
          <div class="card-title"><h3>数据状态</h3><span class="sub">${esc(s.activeAccountName || '未选择账号')}</span></div>
          <div class="muted" style="display:flex;flex-direction:column;gap:8px">
            <div>数据范围：<b style="color:var(--text)">${s.dataRange.min ? s.dataRange.min + ' ~ ' + s.dataRange.max : '暂无数据'}</b></div>
            <div>最近同步：${lastSync}</div>
            <div>当前模式：${s.demoMode ? '<span class="pill orange">演示数据</span>' : (s.configured ? '<span class="pill green">真实数据</span>' : '<span class="pill red">未配置</span>')}</div>
          </div>
          <div class="divider"></div>
          <div class="table-wrap"><table class="tbl">
            <thead><tr><th>数据集</th><th class="num">记录数</th></tr></thead>
            <tbody>${statRows}</tbody>
          </table></div>
        </div>
      </div>
    </div>
    <div class="grid grid-2" style="margin-top:16px">
      <div class="card">
        <div class="card-title"><h3>手动同步</h3><span class="sub">建议每日 8 点后拉取前一天</span></div>
        <div class="form">
          <div>
            <label>拉取最近天数</label>
            <select id="syncDays">
              <option value="7" selected>7 天（推荐日常使用）</option>
              <option value="14">14 天</option>
              <option value="30">30 天</option>
            </select>
            <div class="hint">默认同步当前账号；「同步全部账号」会逐个账号拉取。自动调度每天 8 点后轮流补拉所有账号。</div>
          </div>
          <div class="form-actions">
            <button class="btn btn-primary" id="btnSync">同步当前账号</button>
            ${s.accounts.filter(a => a.configured).length > 1 ? '<button class="btn" id="btnSyncAll">同步全部账号</button>' : ''}
          </div>
        </div>
        <div class="progress-wrap" id="syncProgress" style="display:none">
          <div class="progress"><div class="progress-bar" id="syncBar"></div></div>
          <div class="progress-text" id="syncText"></div>
        </div>
      </div>
      <div class="card">
        <div class="card-title"><h3>历史补拉</h3><span class="sub">新图文接口数据自 2025-11-01 起</span></div>
        <div class="form">
          <div class="grid grid-2" style="gap:10px">
            <div><label>开始日期</label><input type="date" id="bfBegin"></div>
            <div><label>结束日期</label><input type="date" id="bfEnd"></div>
          </div>
          <div class="form-actions">
            <button class="btn btn-primary" id="btnBackfill">开始补拉（当前账号）</button>
          </div>
          <div class="hint">补拉与手动同步共用进度条。每日约 11 次接口调用，90 天约 3~5 分钟。</div>
        </div>
        <div class="divider"></div>
        <div class="card-title"><h3>演示数据</h3><span class="sub">不影响真实数据</span></div>
        <div class="form-actions">
          ${s.demoMode ? '<button class="btn btn-danger" id="btnDemoClear">退出演示并清除</button>' : '<button class="btn" id="btnDemoSeed">生成 90 天演示数据</button>'}
        </div>
      </div>
    </div>`;

  // 保存账号（新增或编辑）+ 测试
  $('#btnSaveCfg').addEventListener('click', async () => {
    const name = $('#cfgName').value.trim();
    const appid = $('#cfgAppid').value.trim();
    const secret = $('#cfgSecret').value.trim();
    if (!name) return toast('请填写账号名称', 'err');
    if (!appid) return toast('请填写 AppID', 'err');
    if (!secret && !editing) return toast('请填写 AppSecret', 'err');
    const btn = $('#btnSaveCfg');
    btn.disabled = true; btn.textContent = '测试中…';
    try {
      let accountId;
      if (editing) {
        await api('/api/accounts/' + encodeURIComponent(editing.id), { method: 'PUT', body: { name, appid, secret: secret || undefined } });
        accountId = editing.id;
      } else {
        const r = await api('/api/accounts', { method: 'POST', body: { name, appid, secret } });
        accountId = r.account.id;
      }
      const t = await api('/api/test', { method: 'POST', body: { accountId } });
      const el = $('#cfgResult');
      if (t.ok) { el.innerHTML = `<span class="trend-up">✓ ${esc(t.msg)}</span>`; toast('连接成功', 'ok'); }
      else {
        el.innerHTML = `<span class="trend-down">✕ ${esc(t.msg)}</span>`;
        if (t.errcode === 40164) el.innerHTML += '<br><span class="muted">这是 IP 白名单问题：把上面查到的公网 IP 加入该公众号后台白名单即可</span>';
        toast('连接失败，查看详情', 'err');
      }
      editingAccount = null;
      refreshStatus(true).then(render);
    } catch (e) { toast(e.message, 'err'); }
    btn.disabled = false; btn.textContent = editing ? '保存并测试连接' : '添加并测试连接';
  });

  const cancelBtn = $('#btnCancelEdit');
  if (cancelBtn) cancelBtn.addEventListener('click', () => { editingAccount = null; render(); });

  $('#btnIp').addEventListener('click', async () => {
    const r = await api('/api/egress-ip');
    if (r.ok) { $('#cfgResult').innerHTML = `本机公网 IP：<b style="font-size:15px;color:var(--accent-deep)">${r.ip}</b> — 请将它加入<b>每个</b>公众号后台的 IP 白名单`; }
    else toast(r.msg, 'err');
  });

  $('#btnSync').addEventListener('click', () => startSyncJobUi(Number($('#syncDays').value), null, null, false));
  const allBtn = $('#btnSyncAll');
  if (allBtn) allBtn.addEventListener('click', () => startSyncJobUi(Number($('#syncDays').value), null, null, true));
  $('#btnBackfill').addEventListener('click', () => {
    const begin = $('#bfBegin').value, end = $('#bfEnd').value;
    if (!begin || !end) return toast('请选择起止日期', 'err');
    if (begin > end) return toast('开始日期不能晚于结束日期', 'err');
    startSyncJobUi(null, begin, end, false);
  });

  const seedBtn = $('#btnDemoSeed');
  if (seedBtn) seedBtn.addEventListener('click', seedDemo);
  const clearBtn = $('#btnDemoClear');
  if (clearBtn) clearBtn.addEventListener('click', async () => {
    clearBtn.disabled = true;
    await api('/api/demo', { method: 'POST', body: { action: 'clear' } });
    toast('已退出演示模式', 'ok');
    refreshStatus(true).then(render);
  });
}

// 账号操作
window.switchAccount = async function (id) {
  await api('/api/account/active', { method: 'POST', body: { id } });
  toast('已切换账号', 'ok');
  refreshStatus(true).then(render);
};
window.editAccount = function (id) {
  editingAccount = id;
  render();
  setTimeout(() => window.scrollTo(0, document.body.scrollHeight * 0.3), 50);
};
window.deleteAccount = async function (id, name) {
  if (!confirm(`确定删除账号「${name}」吗？\n（其历史数据文件会保留在 data/store/ 目录，不会丢失）`)) return;
  await api('/api/accounts/' + encodeURIComponent(id), { method: 'DELETE' });
  toast('账号已移除', 'ok');
  refreshStatus(true).then(render);
};

window.seedDemo = async function () {
  try {
    await api('/api/demo', { method: 'POST', body: { action: 'seed', days: 90 } });
    toast('演示数据已生成', 'ok');
    render();
  } catch (e) { toast(e.message, 'err'); }
};

async function startSyncJobUi(days, begin, end, all) {
  try {
    const body = days ? { days } : { begin, end };
    if (all) body.all = true;
    const { jobId } = await api('/api/sync', { method: 'POST', body });
    const wrap = $('#syncProgress'), bar = $('#syncBar'), text = $('#syncText');
    wrap.style.display = '';
    const poll = setInterval(async () => {
      try {
        const job = await api('/api/sync/' + jobId);
        const p = job.progress || {};
        const pctDone = p.total ? Math.round(p.done / p.total * 100) : 0;
        bar.style.width = Math.max(pctDone, 3) + '%';
        text.textContent = p.dataset ? `${p.account ? '【' + p.account + '】' : ''}${p.ok ? '✓' : '✕'} ${p.dataset}（${p.msg}）· ${p.done}/${p.total}` : '准备中…';
        if (job.status === 'done') {
          clearInterval(poll); bar.style.width = '100%';
          const r = job.result;
          text.innerHTML = `完成：新增 ${r.added} 条 / 更新 ${r.updated} 条${r.fail.length ? ` · <span style="color:var(--red)">失败 ${r.fail.length} 项（${esc(r.fail[0].error)}）</span>` : ''}${r.notReady.length ? ' · 部分日期数据未就绪（8 点后再试）' : ''}`;
          toast('同步完成', 'ok');
          refreshStatus().then(render);
        } else if (job.status === 'error') {
          clearInterval(poll);
          text.innerHTML = `<span style="color:var(--red)">同步失败：${esc(job.error)}</span>`;
          toast('同步失败', 'err');
        }
      } catch (e) { clearInterval(poll); }
    }, 1200);
  } catch (e) { toast(e.message, 'err'); }
}

// ---------- 顶部控件 ----------
$$('#daysSeg button').forEach(b => b.addEventListener('click', () => {
  $$('#daysSeg button').forEach(x => x.classList.remove('active'));
  b.classList.add('active');
  state.days = Number(b.dataset.days);
  render();
}));
$('#btnRefresh').addEventListener('click', () => { refreshStatus().then(render); toast('已刷新'); });

// ---------- 启动 ----------
render();
