'use strict';
// 数据聚合分析：为看板各页面提供加工后的数据
const { addDays, yesterdayStr, rangeDays, lastNWeek } = require('./util');

// 涨粉渠道名称映射
const USER_SOURCE_NAMES = {
  0: '其他合计', 1: '公众号搜索', 17: '名片分享', 30: '扫描二维码',
  57: '文章内账号名称', 100: '微信广告', 161: '他人转载', 149: '小程序',
  200: '视频号', 201: '直播',
};

const MSG_TYPE_NAMES = { 1: '文字', 2: '图片', 3: '语音', 4: '视频', 6: '链接消息' };

// 窗口：最近 N 天（以数据中最新日期为终点，若无数据则以昨日为终点）
function _window(store, days) {
  const range = store.dateRange();
  const max = range.max || yesterdayStr();
  const end = max > yesterdayStr() ? yesterdayStr() : max;
  const begin = addDays(end, -(days - 1));
  return { begin, end, dates: rangeDays(begin, end) };
}

function _in(date, w) { return date >= w.begin && date <= w.end; }

// ---------- 总览 ----------
function overview(store, days) {
  const w = _window(store, days);
  const cum = store.all('user_cumulate').sort((a, b) => a.ref_date < b.ref_date ? -1 : 1);
  const latest = cum.length ? cum[cum.length - 1] : null;

  const userDaily = {};
  for (const r of store.all('user_summary')) {
    if (!_in(r.ref_date, w)) continue;
    const d = userDaily[r.ref_date] = userDaily[r.ref_date] || { new_user: 0, cancel_user: 0 };
    d.new_user += r.new_user || 0;
    d.cancel_user += r.cancel_user || 0;
  }

  const bizDaily = {};
  for (const r of store.all('biz_summary')) {
    if (!_in(r.ref_date, w)) continue;
    const det = r.detail || {};
    bizDaily[r.ref_date] = {
      read_user: det.read_user || 0,
      share_user: det.share_user || 0,
      zaikan_user: det.zaikan_user || 0,
      like_user: det.like_user || 0,
      comment_count: det.comment_count || 0,
      collection_user: det.collection_user || 0,
      send_page_count: det.send_page_count || 0,
    };
  }

  const msgDaily = {};
  for (const r of store.all('upstream_msg')) {
    if (!_in(r.ref_date, w)) continue;
    const d = msgDaily[r.ref_date] = msgDaily[r.ref_date] || { msg_user: 0, msg_count: 0 };
    d.msg_user += r.msg_user || 0;
    d.msg_count += r.msg_count || 0;
  }

  const sum = (obj, k) => Object.values(obj).reduce((s, v) => s + (v[k] || 0), 0);

  return {
    window: w,
    kpi: {
      cumulate_user: latest ? latest.cumulate_user : null,
      cumulate_date: latest ? latest.ref_date : null,
      new_user: sum(userDaily, 'new_user'),
      cancel_user: sum(userDaily, 'cancel_user'),
      net_user: sum(userDaily, 'new_user') - sum(userDaily, 'cancel_user'),
      read_user: sum(bizDaily, 'read_user'),
      share_user: sum(bizDaily, 'share_user'),
      like_user: sum(bizDaily, 'like_user') + sum(bizDaily, 'zaikan_user'),
      comment_count: sum(bizDaily, 'comment_count'),
      send_page_count: sum(bizDaily, 'send_page_count'),
      msg_user: sum(msgDaily, 'msg_user'),
      msg_count: sum(msgDaily, 'msg_count'),
    },
    series: {
      dates: w.dates,
      cumulate: w.dates.map(d => { const c = cum.find(x => x.ref_date === d); return c ? c.cumulate_user : null; }),
      net: w.dates.map(d => { const u = userDaily[d]; return u ? u.new_user - u.cancel_user : null; }),
      new_user: w.dates.map(d => userDaily[d] ? userDaily[d].new_user : null),
      cancel_user: w.dates.map(d => userDaily[d] ? userDaily[d].cancel_user : null),
      read_user: w.dates.map(d => bizDaily[d] ? bizDaily[d].read_user : null),
      share_user: w.dates.map(d => bizDaily[d] ? bizDaily[d].share_user : null),
      msg_user: w.dates.map(d => msgDaily[d] ? msgDaily[d].msg_user : null),
    },
  };
}

// ---------- 用户 ----------
function users(store, days) {
  const w = _window(store, days);
  const daily = {};
  const channels = {};
  for (const r of store.all('user_summary')) {
    if (!_in(r.ref_date, w)) continue;
    const d = daily[r.ref_date] = daily[r.ref_date] || { new_user: 0, cancel_user: 0 };
    d.new_user += r.new_user || 0;
    d.cancel_user += r.cancel_user || 0;
    const c = channels[r.user_source] = channels[r.user_source] || { new_user: 0, cancel_user: 0 };
    c.new_user += r.new_user || 0;
    c.cancel_user += r.cancel_user || 0;
  }
  const cum = store.all('user_cumulate')
    .filter(r => _in(r.ref_date, w))
    .sort((a, b) => a.ref_date < b.ref_date ? -1 : 1);

  return {
    window: w,
    series: {
      dates: w.dates,
      new_user: w.dates.map(d => daily[d] ? daily[d].new_user : null),
      cancel_user: w.dates.map(d => daily[d] ? daily[d].cancel_user : null),
      cumulate: w.dates.map(d => { const c = cum.find(x => x.ref_date === d); return c ? c.cumulate_user : null; }),
    },
    channels: Object.entries(channels)
      .map(([k, v]) => ({ source: Number(k), name: USER_SOURCE_NAMES[k] || `渠道${k}`, ...v, net: v.new_user - v.cancel_user }))
      .sort((a, b) => b.new_user - a.new_user),
  };
}

// ---------- 内容 ----------
// 文章主表：以 article_total_detail 为骨架，latest 为最新 stat_date 的累计值
function _articleIndex(store) {
  const idx = new Map();
  for (const r of store.all('article_total_detail')) {
    const list = (r.detail_list || []).slice().sort((a, b) => a.stat_date < b.stat_date ? -1 : 1);
    const latest = list.length ? list[list.length - 1] : null;
    const prev = list.length > 1 ? list[list.length - 2] : null;
    idx.set(r.msgid, {
      msgid: r.msgid,
      title: r.title || `未命名(${r.msgid})`,
      url: r.content_url || '',
      publish_date: r.ref_date,
      publish_type: r.publish_type,
      detail_list: list,
      latest, prev,
    });
  }
  return idx;
}

function articles(store, days) {
  const w = _window(store, days);
  const idx = _articleIndex(store);

  // biz 每日序列 + 阅读来源场景分布
  const bizDaily = {};
  const scenes = {};
  for (const r of store.all('biz_summary')) {
    if (!_in(r.ref_date, w)) continue;
    const det = r.detail || {};
    bizDaily[r.ref_date] = {
      read_user: det.read_user || 0,
      share_user: det.share_user || 0,
      like_user: (det.like_user || 0) + (det.zaikan_user || 0),
      comment_count: det.comment_count || 0,
      send_page_count: det.send_page_count || 0,
    };
    for (const s of (det.read_user_source || [])) {
      if (s.scene_desc === '全部') continue;
      scenes[s.scene_desc] = (scenes[s.scene_desc] || 0) + (s.user_count || 0);
    }
  }

  const list = Array.from(idx.values()).map(a => {
    const L = a.latest || {};
    return {
      msgid: a.msgid,
      title: a.title,
      url: a.url,
      publish_date: a.publish_date,
      publish_type: a.publish_type,
      in_window: _in(a.publish_date, w),
      read_user: L.read_user || 0,
      share_user: L.share_user || 0,
      zaikan_user: L.zaikan_user || 0,
      like_user: L.like_user || 0,
      comment_count: L.comment_count || 0,
      collection_user: L.collection_user || 0,
      praise_money: L.praise_money || 0,
      read_subscribe_user: L.read_subscribe_user || 0,
      read_finish_rate: L.read_finish_rate || null,
      read_avg_activetime: L.read_avg_activetime || null,
    };
  }).sort((a, b) => b.read_user - a.read_user);

  return {
    window: w,
    series: {
      dates: w.dates,
      read_user: w.dates.map(d => bizDaily[d] ? bizDaily[d].read_user : null),
      share_user: w.dates.map(d => bizDaily[d] ? bizDaily[d].share_user : null),
      send_page_count: w.dates.map(d => bizDaily[d] ? bizDaily[d].send_page_count : null),
    },
    scenes: Object.entries(scenes).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count),
    articles: list,
  };
}

// 单篇文章的每日趋势（detail_list 为累计值，转成每日增量）
function articleDetail(store, msgid) {
  const idx = _articleIndex(store);
  const a = idx.get(msgid);
  if (!a) return null;
  const daily = [];
  let prevRead = 0, prevShare = 0;
  for (const d of a.detail_list) {
    daily.push({
      date: d.stat_date,
      read_user: Math.max(0, (d.read_user || 0) - prevRead),
      read_user_total: d.read_user || 0,
      share_user: Math.max(0, (d.share_user || 0) - prevShare),
      share_user_total: d.share_user || 0,
    });
    prevRead = d.read_user || 0;
    prevShare = d.share_user || 0;
  }
  const L = a.latest || {};
  const jump = (L.read_jump_position || []).map(j => ({
    position: j.position,
    label: ['0~20%', '20%~40%', '40%~60%', '60%~80%', '80%~100%'][j.position - 1] || `位置${j.position}`,
    rate: j.rate,
  }));
  return {
    msgid: a.msgid, title: a.title, url: a.url,
    publish_date: a.publish_date, publish_type: a.publish_type,
    summary: L, daily, jump,
    scene: (L.read_user_source || []).filter(s => s.scene_desc !== '全部'),
  };
}

// ---------- 消息 ----------
function messages(store, days) {
  const w = _window(store, days);
  const daily = {};
  const types = {};
  for (const r of store.all('upstream_msg')) {
    if (!_in(r.ref_date, w)) continue;
    const d = daily[r.ref_date] = daily[r.ref_date] || { msg_user: 0, msg_count: 0 };
    d.msg_user += r.msg_user || 0;
    d.msg_count += r.msg_count || 0;
    const t = types[r.msg_type] = types[r.msg_type] || { msg_user: 0, msg_count: 0 };
    t.msg_user += r.msg_user || 0;
    t.msg_count += r.msg_count || 0;
  }
  return {
    window: w,
    series: {
      dates: w.dates,
      msg_user: w.dates.map(d => daily[d] ? daily[d].msg_user : null),
      msg_count: w.dates.map(d => daily[d] ? daily[d].msg_count : null),
    },
    types: Object.entries(types).map(([k, v]) => ({ type: Number(k), name: MSG_TYPE_NAMES[k] || `类型${k}`, ...v }))
      .sort((a, b) => b.msg_count - a.msg_count),
  };
}

// ---------- 矩阵对比 ----------
// accounts: [{id, name, store}]，统一以昨日为窗口终点
function matrix(accounts, days) {
  const end = yesterdayStr();
  const begin = addDays(end, -(days - 1));
  const prevEnd = addDays(begin, -1);
  const prevBegin = addDays(prevEnd, -(days - 1));
  const dates = rangeDays(begin, end);

  const rows = accounts.map(a => {
    const s = a.store;
    // 累计粉丝序列（窗口内前向填充，对齐到全局日期）
    const cumMap = new Map(s.all('user_cumulate').map(r => [r.ref_date, r.cumulate_user]));
    let last = null;
    const cumSeries = dates.map(d => { const v = cumMap.get(d); if (v !== undefined) last = v; return last; });
    // 找窗口前的最后一条累计（用于窗口首日为空时前向填充）
    if (cumSeries[0] === null || cumSeries[0] === undefined) {
      let prior = null;
      for (const [d, v] of cumMap) if (d < begin && (!prior || d > prior.d)) prior = { d, v };
      if (prior) {
        for (let i = 0; i < cumSeries.length; i++) {
          if (cumSeries[i] === null || cumSeries[i] === undefined) cumSeries[i] = prior.v;
          else break;
        }
      }
    }
    let latestCum = null;
    for (const [d, v] of cumMap) if (!latestCum || d > latestCum.d) latestCum = { d, v };

    const inW = (d, b, e) => d >= b && d <= e;
    let newU = 0, cancelU = 0, readU = 0, shareU = 0, pages = 0, prevNet = 0;
    for (const r of s.all('user_summary')) {
      if (inW(r.ref_date, begin, end)) { newU += r.new_user || 0; cancelU += r.cancel_user || 0; }
      if (inW(r.ref_date, prevBegin, prevEnd)) prevNet += (r.new_user || 0) - (r.cancel_user || 0);
    }
    for (const r of s.all('biz_summary')) {
      if (!inW(r.ref_date, begin, end)) continue;
      const d = r.detail || {};
      readU += d.read_user || 0;
      shareU += d.share_user || 0;
      pages += d.send_page_count || 0;
    }
    const net = newU - cancelU;
    let trend = null;
    if (prevNet) trend = Math.round(((net - prevNet) / Math.abs(prevNet)) * 100);
    return {
      id: a.id, name: a.name,
      has_data: latestCum !== null || newU > 0 || readU > 0,
      cumulate_user: latestCum ? latestCum.v : null,
      new_user: newU, cancel_user: cancelU, net_user: net, prev_net: prevNet, trend,
      read_user: readU, share_user: shareU,
      share_rate: readU ? shareU / readU : null,
      send_page_count: pages,
      cum_series: cumSeries,
    };
  });
  return { window: { begin, end, dates }, accounts: rows };
}

module.exports = { overview, users, articles, articleDetail, messages, matrix, USER_SOURCE_NAMES, _articleIndex, _window };
