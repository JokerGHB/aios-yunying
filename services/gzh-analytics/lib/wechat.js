'use strict';
// 微信 API 封装：access_token 管理 + 数据统计接口调用
const fs = require('fs');
const path = require('path');
const { yesterdayStr } = require('./util');

const API_BASE = 'https://api.weixin.qq.com';

class WechatApi {
  constructor(configDir, tokenName = 'token.json') {
    this.configDir = configDir;
    this.tokenFile = path.join(configDir, tokenName);
    this.token = null;       // { access_token, expires_at }
    this.appid = '';
    this.secret = '';
  }

  setCredentials(appid, secret) {
    this.appid = (appid || '').trim();
    this.secret = (secret || '').trim();
    this.token = null; // 换号后清缓存
    try { fs.unlinkSync(this.tokenFile); } catch (_) {}
  }

  configured() { return !!(this.appid && this.secret); }

  _loadCachedToken() {
    if (this.token) return this.token;
    try {
      const t = JSON.parse(fs.readFileSync(this.tokenFile, 'utf8'));
      if (t && t.access_token && t.expires_at > Date.now() + 300000) {
        this.token = t;
        return t;
      }
    } catch (_) {}
    return null;
  }

  // 获取 access_token（带缓存与文件持久化）
  async getToken(force = false) {
    if (!this.configured()) throw new Error('未配置 AppID / AppSecret');
    if (!force) {
      const cached = this._loadCachedToken();
      if (cached) return cached.access_token;
    }
    const url = `${API_BASE}/cgi-bin/token?grant_type=client_credential&appid=${encodeURIComponent(this.appid)}&secret=${encodeURIComponent(this.secret)}`;
    const res = await fetch(url);
    const data = await res.json();
    if (data.errcode) {
      const err = new Error(`[${data.errcode}] ${data.errmsg || '获取 access_token 失败'}`);
      err.errcode = data.errcode;
      err.raw = data;
      throw err;
    }
    this.token = { access_token: data.access_token, expires_at: Date.now() + (data.expires_in - 300) * 1000 };
    try { fs.writeFileSync(this.tokenFile, JSON.stringify(this.token)); } catch (_) {}
    return this.token.access_token;
  }

  // 调用数据统计接口。返回 { list, is_delay }
  async datacube(apiName, beginDate, endDate) {
    // end_date 最大为昨日
    const y = yesterdayStr();
    const end = endDate > y ? y : endDate;
    if (beginDate > end) return { list: [], is_delay: false }; // 没有可查日期
    let token = await this.getToken();
    const doCall = async (tk) => {
      const res = await fetch(`${API_BASE}/datacube/${apiName}?access_token=${tk}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ begin_date: beginDate, end_date: end }),
      });
      return res.json();
    };
    let data = await doCall(token);
    // token 失效则强刷一次重试
    if (data.errcode === 40001 || data.errcode === 42001) {
      token = await this.getToken(true);
      data = await doCall(token);
    }
    if (data.errcode) {
      const err = new Error(`[${data.errcode}] ${data.errmsg || '接口调用失败'}（${apiName} ${beginDate}~${end}）`);
      err.errcode = data.errcode;
      err.raw = data;
      throw err;
    }
    return { list: data.list || [], is_delay: !!data.is_delay };
  }
}

module.exports = { WechatApi };
