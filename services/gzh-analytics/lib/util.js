'use strict';
// 日期工具（全部基于本地时区）

function pad(n) { return String(n).padStart(2, '0'); }

function fmtDate(d) {
  const dt = (d instanceof Date) ? d : new Date(d + 'T00:00:00');
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`;
}

function addDays(dateStr, n) {
  const d = new Date(dateStr + 'T00:00:00');
  d.setDate(d.getDate() + n);
  return fmtDate(d);
}

function todayStr() { return fmtDate(new Date()); }

// 数据接口只能查到昨日
function yesterdayStr() { return addDays(fmtDate(new Date()), -1); }

// [begin, end] 闭区间内的日期数组
function rangeDays(begin, end) {
  const out = [];
  let cur = begin;
  let guard = 0;
  while (cur <= end && guard < 400) {
    out.push(cur);
    cur = addDays(cur, 1);
    guard++;
  }
  return out;
}

function daysBetween(begin, end) {
  const a = new Date(begin + 'T00:00:00');
  const b = new Date(end + 'T00:00:00');
  return Math.round((b - a) / 86400000);
}

// 第 offset 个完整自然周（周一~周日），offset=0 表示最近一个已完整的周
function lastNWeek(offset) {
  const y = yesterdayStr();
  const d = new Date(y + 'T00:00:00');
  const dow = d.getDay() === 0 ? 7 : d.getDay(); // 周一=1...周日=7
  const thisMonday = addDays(y, -(dow - 1));
  let begin, end;
  if (dow === 7) {
    // 昨天是周日，本周已完整
    begin = thisMonday; end = y;
  } else {
    // 本周尚未走完，取上一个完整周
    begin = addDays(thisMonday, -7); end = addDays(thisMonday, -1);
  }
  return { begin: addDays(begin, -7 * offset), end: addDays(end, -7 * offset) };
}

// 周报标题用的周一日期
function fmtCN(dateStr) {
  const d = new Date(dateStr + 'T00:00:00');
  return `${d.getMonth() + 1}月${d.getDate()}日`;
}

function fmtNum(n) {
  if (n === null || n === undefined || isNaN(n)) return '-';
  if (Math.abs(n) >= 10000) return (n / 10000).toFixed(1).replace(/\.0$/, '') + '万';
  return String(n);
}

function pct(a, b) {
  if (!b) return null;
  return Math.round(((a - b) / b) * 100);
}

module.exports = { fmtDate, addDays, todayStr, yesterdayStr, rangeDays, daysBetween, lastNWeek, fmtCN, fmtNum, pct };
