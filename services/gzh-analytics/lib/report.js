'use strict';
// 周报生成：周环比、Top 文章、渠道变化、自动亮点摘要、Markdown 导出
const { lastNWeek, addDays, fmtCN, pct, rangeDays } = require('./util');
const { _articleIndex } = require('./analytics');

function _weekStats(store, w) {
  const inW = d => d >= w.begin && d <= w.end;
  const s = {
    new_user: 0, cancel_user: 0, net_user: 0,
    read_user: 0, share_user: 0, zaikan_user: 0, like_user: 0,
    comment_count: 0, collection_user: 0, send_page_count: 0,
    msg_user: 0, msg_count: 0,
    cumulate_end: null,
  };
  for (const r of store.all('user_summary')) {
    if (!inW(r.ref_date)) continue;
    s.new_user += r.new_user || 0;
    s.cancel_user += r.cancel_user || 0;
  }
  s.net_user = s.new_user - s.cancel_user;
  for (const r of store.all('biz_summary')) {
    if (!inW(r.ref_date)) continue;
    const d = r.detail || {};
    s.read_user += d.read_user || 0;
    s.share_user += d.share_user || 0;
    s.zaikan_user += d.zaikan_user || 0;
    s.like_user += d.like_user || 0;
    s.comment_count += d.comment_count || 0;
    s.collection_user += d.collection_user || 0;
    s.send_page_count += d.send_page_count || 0;
  }
  for (const r of store.all('upstream_msg')) {
    if (!inW(r.ref_date)) continue;
    s.msg_user += r.msg_user || 0;
    s.msg_count += r.msg_count || 0;
  }
  let maxC = null;
  for (const r of store.all('user_cumulate')) {
    if (!inW(r.ref_date)) continue;
    if (!maxC || r.ref_date > maxC.ref_date) maxC = r;
  }
  s.cumulate_end = maxC ? maxC.cumulate_user : null;
  return s;
}

// 周内 Top 文章：优先用 detail_list 累计差值，无则用 article_read 每日求和
function _weekTopArticles(store, w, limit = 10) {
  const idx = _articleIndex(store);
  const out = [];
  for (const a of idx.values()) {
    // 找 <= 周末的最新 stat_date 与 < 周初的最新 stat_date
    let vEnd = null, dEnd = null, vStart = null;
    for (const d of a.detail_list) {
      if (d.stat_date <= w.end && (!dEnd || d.stat_date > dEnd)) { dEnd = d.stat_date; vEnd = d; }
      if (d.stat_date < w.begin && (!vStart || d.stat_date >= vStart.stat_date)) vStart = d;
    }
    let readWeek = null, shareWeek = null;
    if (vEnd) {
      readWeek = Math.max(0, (vEnd.read_user || 0) - (vStart ? vStart.read_user || 0 : 0));
      shareWeek = Math.max(0, (vEnd.share_user || 0) - (vStart ? vStart.share_user || 0 : 0));
    }
    // fallback：article_read 每日数据求和
    if (readWeek === null) {
      readWeek = 0; shareWeek = 0;
      for (const r of store.where('article_read', x => x.msgid === a.msgid && x.ref_date >= w.begin && x.ref_date <= w.end)) {
        readWeek += (r.detail && r.detail.read_user) || 0;
      }
      for (const r of store.where('article_share', x => x.msgid === a.msgid && x.ref_date >= w.begin && x.ref_date <= w.end)) {
        shareWeek += (r.detail && r.detail.share_user) || 0;
      }
    }
    if (readWeek > 0 || shareWeek > 0) {
      out.push({
        msgid: a.msgid, title: a.title, url: a.url,
        publish_date: a.publish_date,
        read_user: readWeek, share_user: shareWeek,
        read_total: (a.latest && a.latest.read_user) || 0,
      });
    }
  }
  return out.sort((a, b) => b.read_user - a.read_user).slice(0, limit);
}

function _weekChannels(store, w) {
  const inW = d => d >= w.begin && d <= w.end;
  const m = {};
  for (const r of store.all('user_summary')) {
    if (!inW(r.ref_date)) continue;
    const c = m[r.user_source] = m[r.user_source] || { new_user: 0, cancel_user: 0 };
    c.new_user += r.new_user || 0;
    c.cancel_user += r.cancel_user || 0;
  }
  const names = { 0: '其他合计', 1: '公众号搜索', 17: '名片分享', 30: '扫描二维码', 57: '文章内账号名称', 100: '微信广告', 161: '他人转载', 149: '小程序', 200: '视频号', 201: '直播' };
  return Object.entries(m).map(([k, v]) => ({ source: Number(k), name: names[k] || `渠道${k}`, ...v, net: v.new_user - v.cancel_user }))
    .sort((a, b) => b.new_user - a.new_user);
}

// 每日净增序列（找最佳日）
function _weekDaily(store, w) {
  const inW = d => d >= w.begin && d <= w.end;
  const daily = {};
  for (const r of store.all('user_summary')) {
    if (!inW(r.ref_date)) continue;
    const d = daily[r.ref_date] = daily[r.ref_date] || { new_user: 0, cancel_user: 0 };
    d.new_user += r.new_user || 0; d.cancel_user += r.cancel_user || 0;
  }
  return rangeDays(w.begin, w.end).map(d => ({
    date: d,
    net: daily[d] ? daily[d].new_user - daily[d].cancel_user : 0,
    new_user: daily[d] ? daily[d].new_user : 0,
  }));
}

function reportData(store, weekOffset = 0) {
  const thisWeek = lastNWeek(weekOffset);
  const lastWeek = lastNWeek(weekOffset + 1);
  const cur = _weekStats(store, thisWeek);
  const prev = _weekStats(store, lastWeek);
  const top = _weekTopArticles(store, thisWeek);
  const channels = _weekChannels(store, thisWeek);
  const daily = _weekDaily(store, thisWeek);
  const bestDay = daily.reduce((b, x) => (b === null || x.net > b.net ? x : b), null);

  // 自动亮点摘要
  const insights = [];
  if (cur.cumulate_end !== null) insights.push(`期末累计粉丝 ${cur.cumulate_end} 人。`);
  if (cur.net_user !== 0 || cur.new_user > 0) {
    const dir = cur.net_user >= 0 ? '净增' : '净减';
    insights.push(`本周${dir} ${Math.abs(cur.net_user)} 人（新增 ${cur.new_user}，取消 ${cur.cancel_user}）${pct(cur.net_user, prev.net_user) !== null ? `，环比 ${pct(cur.net_user, prev.net_user) > 0 ? '+' : ''}${pct(cur.net_user, prev.net_user)}%` : ''}。`);
  }
  if (cur.send_page_count > 0 && cur.read_user > 0) {
    insights.push(`发布 ${cur.send_page_count} 篇，阅读 ${cur.read_user} 人次，篇均阅读 ${Math.round(cur.read_user / cur.send_page_count)}。`);
  }
  if (cur.share_user > 0 && cur.read_user > 0) {
    insights.push(`分享 ${cur.share_user} 人（分享率 ${(cur.share_user / cur.read_user * 100).toFixed(1)}%），留言 ${cur.comment_count} 条，收藏 ${cur.collection_user} 人。`);
  }
  if (top.length) {
    insights.push(`表现最佳：《${top[0].title}》周内阅读 ${top[0].read_user}。`);
  }
  if (channels.length && channels[0].new_user > 0) {
    insights.push(`涨粉主力渠道：${channels[0].name}（${channels[0].new_user} 人）。`);
  }
  if (bestDay && bestDay.new_user > 0) {
    const wd = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][new Date(bestDay.date + 'T00:00:00').getDay()];
    insights.push(`涨粉最好的一天：${bestDay.date}（${wd}），净增 ${bestDay.net}。`);
  }
  if (cur.msg_user > 0) insights.push(`粉丝互动：${cur.msg_user} 人发来 ${cur.msg_count} 条消息。`);

  return {
    offset: weekOffset,
    week: thisWeek, lastWeek,
    title: `${fmtCN(thisWeek.begin)} - ${fmtCN(thisWeek.end)} 复盘周报`,
    cur, prev,
    deltas: {
      net_user: pct(cur.net_user, prev.net_user),
      read_user: pct(cur.read_user, prev.read_user),
      share_user: pct(cur.share_user, prev.share_user),
      msg_user: pct(cur.msg_user, prev.msg_user),
    },
    top, channels, daily, insights,
  };
}

function toMarkdown(rep) {
  const L = [];
  const sign = v => v === null ? '-' : (v > 0 ? `+${v}%` : `${v}%`);
  L.push(`# ${rep.title}`);
  L.push('');
  L.push(`> 统计周期：${rep.week.begin} ~ ${rep.week.end}（对比上期：${rep.lastWeek.begin} ~ ${rep.lastWeek.end}）`);
  L.push('');
  L.push('## 核心指标');
  L.push('');
  L.push('| 指标 | 本周 | 上周 | 环比 |');
  L.push('| --- | ---: | ---: | ---: |');
  const rows = [
    ['累计粉丝（期末）', rep.cur.cumulate_end, rep.prev.cumulate_end, null],
    ['净增粉丝', rep.cur.net_user, rep.prev.net_user, rep.deltas.net_user],
    ['新增 / 取消', `${rep.cur.new_user} / ${rep.cur.cancel_user}`, `${rep.prev.new_user} / ${rep.prev.cancel_user}`, null],
    ['阅读人数', rep.cur.read_user, rep.prev.read_user, rep.deltas.read_user],
    ['分享人数', rep.cur.share_user, rep.prev.share_user, rep.deltas.share_user],
    ['发布篇数', rep.cur.send_page_count, rep.prev.send_page_count, null],
    ['留言 / 收藏', `${rep.cur.comment_count} / ${rep.cur.collection_user}`, `${rep.prev.comment_count} / ${rep.prev.collection_user}`, null],
    ['消息人数 / 条数', `${rep.cur.msg_user} / ${rep.cur.msg_count}`, `${rep.prev.msg_user} / ${rep.prev.msg_count}`, rep.deltas.msg_user],
  ];
  for (const [name, a, b, d] of rows) L.push(`| ${name} | ${a ?? '-'} | ${b ?? '-'} | ${d === null ? '-' : sign(d)} |`);
  L.push('');
  if (rep.top.length) {
    L.push('## 本周文章表现 Top');
    L.push('');
    L.push('| # | 标题 | 发表日 | 周内阅读 | 周内分享 | 累计阅读 |');
    L.push('| --- | --- | --- | ---: | ---: | ---: |');
    rep.top.forEach((t, i) => L.push(`| ${i + 1} | ${t.title} | ${t.publish_date} | ${t.read_user} | ${t.share_user} | ${t.read_total} |`));
    L.push('');
  }
  if (rep.channels.length) {
    L.push('## 涨粉渠道');
    L.push('');
    L.push('| 渠道 | 新增 | 取消 | 净增 |');
    L.push('| --- | ---: | ---: | ---: |');
    for (const c of rep.channels) L.push(`| ${c.name} | ${c.new_user} | ${c.cancel_user} | ${c.net} |`);
    L.push('');
  }
  if (rep.insights.length) {
    L.push('## 亮点摘要');
    L.push('');
    for (const s of rep.insights) L.push(`- ${s}`);
    L.push('');
  }
  L.push('---');
  L.push(`*生成时间：${new Date().toLocaleString('zh-CN')} · 公众号数据复盘助手*`);
  return L.join('\n');
}

module.exports = { reportData, toMarkdown };
