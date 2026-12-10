'use strict';
// JSON 文件存储层：每个数据集一个文件，内存 Map + upsert
const fs = require('fs');
const path = require('path');

// 各数据集的唯一键定义
const STORE_DEFS = {
  user_summary:        { key: r => `${r.ref_date}|${r.user_source}` },      // 用户增减（按渠道）
  user_cumulate:       { key: r => r.ref_date },                            // 累计用户
  biz_summary:         { key: r => r.ref_date },                            // 发表内容概况（每日汇总）
  article_read:        { key: r => `${r.ref_date}|${r.msgid}` },            // 发表内容每日阅读
  article_share:       { key: r => `${r.ref_date}|${r.msgid}` },            // 发表内容每日分享
  article_total_detail:{ key: r => `${r.ref_date}|${r.msgid}` },            // 发表内容全周期明细
  upstream_msg:        { key: r => `${r.ref_date}|${r.msg_type}` },         // 消息发送概况
  interface_summary:   { key: r => r.ref_date },                            // 被动回复概况
};

class Store {
  constructor(dir) {
    this.dir = dir;
    fs.mkdirSync(dir, { recursive: true });
    this.maps = {};
    for (const name of Object.keys(STORE_DEFS)) {
      this.maps[name] = new Map();
      this._load(name);
    }
  }

  _file(name) { return path.join(this.dir, name + '.json'); }

  _load(name) {
    const f = this._file(name);
    if (!fs.existsSync(f)) return;
    try {
      const arr = JSON.parse(fs.readFileSync(f, 'utf8'));
      const def = STORE_DEFS[name];
      for (const rec of arr) {
        try { this.maps[name].set(def.key(rec), rec); } catch (_) { /* skip bad */ }
      }
    } catch (e) {
      console.error(`[store] 加载 ${name} 失败:`, e.message);
    }
  }

  _save(name) {
    const arr = Array.from(this.maps[name].values());
    const f = this._file(name);
    const tmp = f + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(arr));
    fs.renameSync(tmp, f);
  }

  // upsert 记录，返回 {added, updated}
  upsert(name, records) {
    const def = STORE_DEFS[name];
    if (!def) throw new Error(`未知数据集: ${name}`);
    let added = 0, updated = 0;
    for (const rec of (records || [])) {
      const k = def.key(rec);
      if (this.maps[name].has(k)) updated++;
      else added++;
      this.maps[name].set(k, rec);
    }
    if ((records || []).length) this._save(name);
    return { added, updated };
  }

  all(name) { return Array.from(this.maps[name].values()); }

  where(name, pred) { return this.all(name).filter(pred); }

  // 数据覆盖的日期范围（跨所有数据集）
  dateRange() {
    let min = null, max = null;
    for (const name of Object.keys(STORE_DEFS)) {
      for (const rec of this.maps[name].values()) {
        const d = rec.ref_date;
        if (!d) continue;
        if (!min || d < min) min = d;
        if (!max || d > max) max = d;
      }
    }
    return { min, max };
  }

  // 某数据集已有哪些日期
  datesOf(name) {
    const s = new Set();
    for (const rec of this.maps[name].values()) s.add(rec.ref_date);
    return s;
  }

  stats() {
    const out = {};
    for (const name of Object.keys(STORE_DEFS)) out[name] = this.maps[name].size;
    return out;
  }
}

module.exports = { Store, STORE_DEFS };
