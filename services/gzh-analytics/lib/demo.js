'use strict';
// 演示数据生成：模拟一个图书类公众号 90 天的真实感数据（与真实数据分开存储）
const { addDays, yesterdayStr, rangeDays } = require('./util');

// 涨粉渠道权重（贴合内容号常见分布）
const CHANNELS = [
  { source: 57,  w: 0.30 }, // 文章内账号名称
  { source: 1,   w: 0.24 }, // 公众号搜索
  { source: 200, w: 0.15 }, // 视频号
  { source: 17,  w: 0.10 }, // 名片分享
  { source: 30,  w: 0.08 }, // 扫描二维码
  { source: 0,   w: 0.13 }, // 其他合计
];

// 阅读来源场景权重
const SCENES = [
  { name: '公众号消息', w: 0.46 },
  { name: '推荐', w: 0.17 },
  { name: '朋友圈', w: 0.12 },
  { name: '聊天会话', w: 0.08 },
  { name: '搜一搜', w: 0.05 },
  { name: '公众号主页', w: 0.04 },
  { name: '其他', w: 0.08 },
];

const TITLES = [
  '韩信之死：一个人能狂到什么地步？',
  '《庄子》里最通透的三个字，读懂就不内耗了',
  '张良的清醒：功成身退，是顶级的智慧',
  '《早起的奇迹》：50岁后，把早晨还给自己',
  '王立群读史：历史从未走远，人性从未改变',
  '《暮色将至》：一个人怎样才算好好活过一生',
  '直不疑：被人冤枉时，最高明的处理方式',
  '程婴救孤：有些委屈，咽下去就是格局',
  '《人生三修》：修心、修口、修行的底层逻辑',
  '《中华文化常识1000问》里藏着的中国式浪漫',
  '范雎的教训：祸从口出的代价有多大',
  '50岁后最养人的三个习惯，都有一个共同点',
  '《中国人的规矩》：饭桌上的分寸，就是做人的分寸',
  '孙膑与庞涓：真正的聪明人，赢在忍',
  '《齐物论》第二讲：庄子说，是非只是立场不同',
  '《养生主》：庄子教我们如何安顿这条命',
  '栾布哭彭越：不敢说话的年代，他偏要喊出来',
  '读《史记》十年，我最佩服的是这个失败者',
  '《早起的奇迹》实践版：坚持30天后的变化',
  '历史人物的晚景：苏轼教会我们如何过下半场',
  '《庄子》最狠的一句话，治好了我的精神内耗',
  '一个人开始走运的三个征兆，古人早就说透了',
];

// 可复现的伪随机
function mulberry32(seed) {
  return function () {
    let t = (seed += 0x6D2B79F5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seedDemo(store, days = 90, seed = 20261104, fanBase = 3180) {
  const rnd = mulberry32(seed);
  const end = yesterdayStr();
  const begin = addDays(end, -(days - 1));
  const dates = rangeDays(begin, end);

  let cumulate = fanBase + Math.floor(rnd() * 200);
  const articles = []; // {msgid, title, publish_date, baseRead}
  let msgSeq = 2247400000;

  // 一三五日发文
  for (const date of dates) {
    const dow = new Date(date + 'T00:00:00').getDay(); // 0=周日
    const publish = (dow === 1 || dow === 3 || dow === 0 || dow === 5) && rnd() > 0.25;
    if (publish) {
      msgSeq += 1 + Math.floor(rnd() * 3);
      const title = TITLES[Math.floor(rnd() * TITLES.length)];
      const baseRead = Math.round((280 + rnd() * 900) * (dow === 0 ? 1.15 : 1));
      articles.push({ msgid: `${msgSeq}_1`, title, publish_date: date, baseRead });
    }
  }

  for (const date of dates) {
    // ---- 用户增减 ----
    const dow = new Date(date + 'T00:00:00').getDay();
    const weekendBoost = (dow === 0 || dow === 6) ? 1.25 : 1;
    const totalNew = Math.round((18 + rnd() * 55) * weekendBoost);
    const cancels = 3 + Math.floor(rnd() * 9);
    const userSummary = CHANNELS.map(c => ({
      ref_date: date, user_source: c.source,
      new_user: Math.round(totalNew * c.w * (0.8 + rnd() * 0.4)),
      cancel_user: Math.round(cancels * c.w * (0.8 + rnd() * 0.4)),
    }));
    store.upsert('user_summary', userSummary);
    cumulate += userSummary.reduce((s, r) => s + r.new_user - r.cancel_user, 0);
    store.upsert('user_cumulate', [{ ref_date: date, cumulate_user: cumulate }]);

    // ---- 当日内容表现 ----
    let dayRead = 0, dayShare = 0, dayZaikan = 0, dayLike = 0, dayComment = 0, dayCollection = 0;
    const readSources = {};
    for (const s of SCENES) readSources[s.name] = 0;

    for (const art of articles) {
      const age = (new Date(date + 'T00:00:00') - new Date(art.publish_date + 'T00:00:00')) / 86400000;
      if (age < 0 || age > 29) continue;
      // 阅读衰减：发表当天最高，之后指数衰减
      const decay = age === 0 ? 1 : Math.pow(0.45, Math.min(age, 10)) + (age > 3 ? 0.04 : 0);
      const read = Math.max(0, Math.round(art.baseRead * decay * (0.85 + rnd() * 0.3)));
      if (read < 3) continue;
      const share = Math.round(read * (0.035 + rnd() * 0.04));
      const sceneCounts = SCENES.map(s => Math.round(read * s.w * (0.85 + rnd() * 0.3)));
      const sceneArr = [{ user_count: read, scene_desc: '全部' },
        ...SCENES.map((s, i) => ({ user_count: sceneCounts[i], scene_desc: s.name }))];

      // article_read（每日每篇）
      store.upsert('article_read', [{
        ref_date: date, msgid: art.msgid,
        detail: { read_user: read, read_user_source: sceneArr },
      }]);
      // article_share（每日每篇）
      if (share > 0) {
        store.upsert('article_share', [{ ref_date: date, msgid: art.msgid, detail: { share_user: share } }]);
      }
      dayRead += read; dayShare += share;
      dayZaikan += Math.round(read * (0.012 + rnd() * 0.01));
      dayLike += Math.round(read * (0.02 + rnd() * 0.015));
      dayComment += Math.round(read * (0.004 + rnd() * 0.004));
      dayCollection += Math.round(read * (0.02 + rnd() * 0.02));
    }

    for (const name of Object.keys(readSources)) {
      readSources[name] = Math.round(dayRead * (SCENES.find(s => s.name === name).w));
    }

    // ---- biz_summary（每日汇总） ----
    const publishedToday = articles.filter(a => a.publish_date === date).length;
    store.upsert('biz_summary', [{
      ref_date: date,
      detail: {
        read_user: dayRead,
        read_user_source: [{ user_count: dayRead, scene_desc: '全部' },
          ...Object.entries(readSources).map(([n, c]) => ({ user_count: c, scene_desc: n }))],
        share_user: dayShare,
        zaikan_user: dayZaikan,
        like_user: dayLike,
        comment_count: dayComment,
        collection_user: dayCollection,
        redirect_ori_page_user: Math.round(dayRead * 0.06),
        send_page_count: publishedToday,
      },
    }]);

    // ---- article_total_detail（仅当日发表的文章建立骨架，累计明细逐日补） ----
    for (const art of articles.filter(a => a.publish_date === date)) {
      store.upsert('article_total_detail', [{
        ref_date: date, msgid: art.msgid, publish_type: 0,
        title: art.title, content_url: 'https://mp.weixin.qq.com/s/demo' + art.msgid,
        detail_list: [], // 下方逐日回填
      }]);
    }

    // ---- 消息 ----
    const msgUser = Math.round((4 + rnd() * 26) * weekendBoost);
    const msgCount = msgUser + Math.floor(rnd() * 30);
    store.upsert('upstream_msg', [{ ref_date: date, msg_type: 1, msg_user: msgUser, msg_count: msgCount }]);
    if (rnd() > 0.6) store.upsert('upstream_msg', [{ ref_date: date, msg_type: 2, msg_user: Math.max(1, Math.round(msgUser * 0.2)), msg_count: Math.max(1, Math.round(msgCount * 0.18)) }]);
    if (rnd() > 0.85) store.upsert('upstream_msg', [{ ref_date: date, msg_type: 6, msg_user: 1 + Math.floor(rnd() * 3), msg_count: 1 + Math.floor(rnd() * 4) }]);

    // ---- 接口概况 ----
    store.upsert('interface_summary', [{
      ref_date: date,
      callback_count: msgCount, fail_count: Math.floor(rnd() * 3),
      total_time_cost: msgCount * 45, max_time_cost: 300 + Math.floor(rnd() * 500),
    }]);
  }

  // ---- 回填 article_total_detail 的累计明细 ----
  for (const art of articles) {
    const rec = { ref_date: art.publish_date, msgid: art.msgid, publish_type: 0, title: art.title, content_url: 'https://mp.weixin.qq.com/s/demo' + art.msgid, detail_list: [] };
    const startDate = new Date(art.publish_date + 'T00:00:00');
    let accRead = 0, accShare = 0, accZaikan = 0, accLike = 0, accComment = 0, accCollection = 0, accSubscribe = 0;
    for (let age = 0; age <= 29; age++) {
      const statDate = new Date(startDate); statDate.setDate(startDate.getDate() + age);
      const sd = `${statDate.getFullYear()}-${String(statDate.getMonth() + 1).padStart(2, '0')}-${String(statDate.getDate()).padStart(2, '0')}`;
      if (sd > end) break;
      // 与 daily 生成保持同分布（用每日数据求和太复杂，这里独立生成一致的量级）
      const decay = age === 0 ? 1 : Math.pow(0.45, Math.min(age, 10)) + (age > 3 ? 0.04 : 0);
      const read = Math.max(0, Math.round(art.baseRead * decay * (0.85 + rnd() * 0.3)));
      accRead += read;
      accShare += Math.round(read * 0.05);
      accZaikan += Math.round(read * 0.016);
      accLike += Math.round(read * 0.025);
      accComment += Math.round(read * 0.006);
      accCollection += Math.round(read * 0.03);
      accSubscribe += Math.round(read * 0.012);
      const positions = [1, 2, 3, 4, 5].map(p => {
        const base = [0.46, 0.14, 0.11, 0.10, 0.19][p - 1];
        return { position: p, rate: base * (0.9 + rnd() * 0.2) };
      });
      const sum = positions.reduce((s, p) => s + p.rate, 0);
      rec.detail_list.push({
        stat_date: sd,
        read_user: accRead,
        read_user_source: [{ user_count: accRead, scene_desc: '全部' },
          ...SCENES.map(s => ({ user_count: Math.round(accRead * s.w * (0.9 + rnd() * 0.2)), scene_desc: s.name }))],
        share_user: accShare, zaikan_user: accZaikan, like_user: accLike,
        comment_count: accComment, collection_user: accCollection, praise_money: 0,
        read_subscribe_user: accSubscribe,
        read_delivery_rate: 0.03, read_finish_rate: 0.5 + rnd() * 0.25,
        read_avg_activetime: 0.9 + rnd() * 2.2,
        read_jump_position: positions.map(p => ({ position: p.position, rate: p.rate / sum })),
      });
    }
    store.upsert('article_total_detail', [rec]);
  }

  return { days, articles: articles.length, fans: cumulate, begin, end };
}

module.exports = { seedDemo };
