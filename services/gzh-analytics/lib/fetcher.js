'use strict';
// 数据拉取调度：按接口日期跨度限制分桶拉取 + 限速 + 结果统计
const { rangeDays, yesterdayStr } = require('./util');

// 桶式接口（可一次拉多天）
const BUCKET_APIS = [
  { store: 'user_summary',         api: 'getusersummary',        span: 7 },
  { store: 'user_cumulate',        api: 'getusercumulate',       span: 7 },
  { store: 'upstream_msg',         api: 'getupstreammsg',        span: 7 },   // 差值需 <7 天，即最多 7 个日期
  { store: 'interface_summary',    api: 'getinterfacesummary',   span: 30 },
  { store: 'biz_summary',          api: 'getbizsummary',         span: 30 },
];

// 逐日接口（一次只能查 1 天）
const DAILY_APIS = [
  { store: 'article_read',         api: 'getarticleread' },
  { store: 'article_share',        api: 'getarticleshare' },
  { store: 'article_total_detail', api: 'getarticletotaldetail' },
];

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

class Fetcher {
  constructor(api, store) {
    this.api = api;
    this.store = store;
    this.running = false;
  }

  // 拉取 [begin, end]（自动 clamp 到昨日）。onProgress({done, total, dataset, ok, msg})
  async syncRange(begin, end, onProgress) {
    if (this.running) throw new Error('已有同步任务进行中');
    this.running = true;
    const y = yesterdayStr();
    if (end > y) end = y;
    const dates = rangeDays(begin, end);
    const result = { ok: [], fail: [], notReady: [], added: 0, updated: 0, begin, end };

    const report = (dataset, ok, msg) => onProgress && onProgress({
      dataset, ok, msg,
      done: (result.ok.length + result.fail.length + result.notReady.length),
      total: result._total,
    });

    try {
      // 计划总步数
      let steps = 0;
      for (const b of BUCKET_APIS) steps += Math.ceil(dates.length / b.span);
      for (const d of DAILY_APIS) steps += dates.length;
      result._total = steps;

      // 1) 桶式接口
      for (const b of BUCKET_APIS) {
        for (let i = 0; i < dates.length; i += b.span) {
          const chunk = dates.slice(i, i + b.span);
          try {
            const { list } = await this.api.datacube(b.api, chunk[0], chunk[chunk.length - 1]);
            const r = this.store.upsert(b.store, list);
            result.added += r.added; result.updated += r.updated;
            result.ok.push({ dataset: b.store, range: `${chunk[0]}~${chunk[chunk.length - 1]}`, rows: list.length });
            report(b.store, true, `${list.length} 条`);
          } catch (e) {
            if (e.errcode === 61503) {
              result.notReady.push({ dataset: b.store, range: `${chunk[0]}~${chunk[chunk.length - 1]}` });
              report(b.store, true, '数据未就绪（8点后再试）');
            } else {
              result.fail.push({ dataset: b.store, error: e.message });
              report(b.store, false, e.message);
            }
          }
          await sleep(250);
        }
      }

      // 2) 逐日接口（新图文接口，只支持查 1 天）
      for (const d of DAILY_APIS) {
        for (const date of dates) {
          try {
            const { list } = await this.api.datacube(d.api, date, date);
            const r = this.store.upsert(d.store, list);
            result.added += r.added; result.updated += r.updated;
            result.ok.push({ dataset: d.store, range: date, rows: list.length });
            report(d.store, true, `${list.length} 条`);
          } catch (e) {
            if (e.errcode === 61503) {
              result.notReady.push({ dataset: d.store, range: date });
              report(d.store, true, '数据未就绪');
            } else {
              result.fail.push({ dataset: d.store, error: e.message });
              report(d.store, false, e.message);
            }
          }
          await sleep(250);
        }
      }
      delete result._total;
      return result;
    } finally {
      this.running = false;
    }
  }

  // 昨日数据是否已同步（以 user_cumulate 为准）
  yesterdaySynced() {
    return this.store.datesOf('user_cumulate').has(yesterdayStr());
  }
}

module.exports = { Fetcher, BUCKET_APIS, DAILY_APIS };
