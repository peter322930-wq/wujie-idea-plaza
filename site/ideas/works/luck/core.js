/* 《運氣守恆》核心規則（純函式，瀏覽器和 Node 測試共用同一份；不碰畫面）。
   規格：C:\AI\luck\SPEC_v1.0.md；測試：node C:\AI\luck\tests\test_core.js */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.LuckCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const KEYS = ['career', 'wealth', 'love', 'family', 'health', 'freedom'];
  const TOTAL = 100, MAX_PICK = 40, MAX = 50, MONTHS = 12;
  const PRESETS = {
    even: { career: 17, wealth: 17, love: 17, family: 17, health: 16, freedom: 16 },
    work: { career: 34, wealth: 30, love: 10, family: 10, health: 8, freedom: 8 },
    rest: { career: 6, wealth: 6, love: 14, family: 22, health: 26, freedom: 26 },
  };
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const sum = (s) => KEYS.reduce((n, k) => n + s[k], 0);
  /** 由高到低；同分照固定順序，結果才不會亂跳 */
  const ranked = (s) => KEYS.slice().sort((a, b) => s[b] - s[a] || KEYS.indexOf(a) - KEYS.indexOf(b));
  const validPick = (p) => KEYS.every((k) => Number.isInteger(p[k]) && p[k] >= 0 && p[k] <= MAX_PICK) && sum(p) === TOTAL;

  /** 隨機分配：總和一定 100、每項 0～40。先抽六個比重（平方讓它有高有低），再把零頭一點一點補齊 */
  function randomPick(rnd) {
    const w = KEYS.map(() => 0.05 + rnd() * rnd()), t = w.reduce((a, b) => a + b, 0), p = {};
    KEYS.forEach((k, i) => { p[k] = Math.min(MAX_PICK, Math.floor(w[i] / t * TOTAL)); });
    while (sum(p) < TOTAL) { const open = KEYS.filter((k) => p[k] < MAX_PICK); p[open[Math.floor(rnd() * open.length)]]++; }
    return p;
  }

  function create(pick, events, rnd) {
    if (!validPick(pick)) throw new Error('分配不合法');
    return { pick: { ...pick }, s: { ...pick }, r: 0, maxR: 0, bad: 0, rev: 0, month: 0, used: new Set(), log: [], events, rnd };
  }

  /** 加分遞減：35 以上減半、44 以上只加 1（強的不會一直更強） */
  const gain = (score, d) => (score >= 44 ? 1 : score >= 35 ? Math.ceil(d / 2) : d);
  /** 大反轉機率（%）：反轉值 70 才開始有，70→20%、80→40%、90 以上 60% */
  const reversalChance = (r) => (r < 70 ? 0 : Math.min(60, (r - 60) * 2));
  /** 有一項太高，光是維持它就會累積壓力：30 分 +3、34 分 +5、40 分以上 +8 */
  const pressure = (s) => { const top = Math.max(...KEYS.map((k) => s[k])); return top < 30 ? 0 : Math.min(8, 3 + Math.floor((top - 30) / 2)); };

  function pickOne(rnd, list, weight) {
    const w = list.map(weight); let x = rnd() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < list.length; i++) { x -= w[i]; if (x < 0) return list[i]; }
    return list[list.length - 1];
  }

  /** 每種事件出現的比重：越偏科、越拚錢和事業 → 順風和取捨多；越顧健康、自由、家庭 → 平靜多 */
  function typeWeights(st) {
    const s = st.s, t = sum(s) || 1, top = Math.max(...KEYS.map((k) => s[k]));
    const hot = clamp((top - 18) / 18, 0, 1), chase = (s.career + s.wealth) / t, ease = (s.health + s.freedom + s.family) / t;
    return { good: 2.6 + 4.2 * hot * (0.4 + chase), bad_small: 3.4 - 1.6 * hot, tradeoff: 1.6 + 1.6 * chase, calm: 1.2 + 5 * Math.max(0, ease - 0.5) };
  }

  /** 走一個月，回傳這個月發生的事；st 會被更新 */
  function next(st) {
    if (st.month >= MONTHS) return null;
    const { rnd, s } = st, before = { ...s }, r0 = st.r;
    st.month++;
    let ev, eff = {}, r;
    const fresh = (e) => !st.used.has(e.id);
    if (st.rev < 2 && rnd() * 100 < reversalChance(st.r)) {                    // 一局最多兩次，不然像被針對
      const k = ranked(s)[0];
      ev = pickOne(rnd, st.events.filter((e) => e.type === 'reversal' && e.category === k && fresh(e)), () => 1);
      eff[k] = -(6 + Math.floor(rnd() * 5));
      r = 20 + Math.floor(rnd() * 16);
      st.rev++;
    } else {
      const zero = KEYS.filter((k) => s[k] === 0);
      const back = st.events.filter((e) => e.type === 'rebound' && fresh(e) && zero.includes(e.category));
      if (back.length && rnd() < 0.3) ev = pickOne(rnd, back, () => 1);        // 歸零的那一項：觸底反彈
      else {
        const ok = (e) => fresh(e) && Object.entries(e.effects).every(([k, d]) => (d < 0 ? s[k] > 0 : s[k] < MAX));   // 不會扣到負的，也不會加到滿出來
        const last2 = st.log.slice(-2).map((x) => x.ev.type), w = typeWeights(st), pool = {};
        for (const e of st.events) if (w[e.type] && ok(e)) (pool[e.type] = pool[e.type] || []).push(e);
        const types = Object.keys(pool).filter((t) => t === 'good' || !(last2.length === 2 && last2[0] === t && last2[1] === t));   // 除了順風，同一種不連三次
        const type = pickOne(rnd, types, (t) => w[t]);
        // 順風、取捨偏向你放最多運氣的地方；小倒霉平均分給還有分數的面向
        ev = pickOne(rnd, pool[type], (e) => {
          if (type === 'bad_small' || type === 'calm') return 1;
          const up = Object.entries(e.effects).filter(([, d]) => d > 0).map(([k]) => s[k]);
          return 2 + Math.max(0, ...up);
        });
      }
      for (const [k, d] of Object.entries(ev.effects)) eff[k] = d > 0 ? gain(s[k], d) : d;
      r = st.r + ev.reversalDelta + pressure(s);
      if (ev.type === 'bad_small') st.bad++;
    }
    st.used.add(ev.id);
    for (const k in eff) { s[k] = clamp(s[k] + eff[k], 0, MAX); eff[k] = s[k] - before[k]; if (!eff[k]) delete eff[k]; }
    st.r = clamp(r, 0, 100); st.maxR = Math.max(st.maxR, st.r);
    const x = { month: st.month, ev, eff, dr: st.r - r0, r: st.r, s: { ...s } };
    st.log.push(x);
    return x;
  }

  /** 結局：由上往下第一個符合的就是（順序＝越稀有、越能代表這一年的越前面） */
  function ending(st) {
    const s = st.s, order = ranked(s), top = order[0], v = KEYS.map((k) => s[k]), hi = Math.max(...v), lo = Math.min(...v);
    if (st.rev >= 2) return 'slam';
    if (s.health >= 20 && s.freedom >= 20 && s.career <= 12 && s.wealth <= 12) return 'rest';
    if (top === 'career' && s.health <= 8) return 'career';
    if (top === 'wealth' && s.freedom <= 8) return 'rich';
    if (top === 'love' && s.love - s[order[1]] >= 8) return 'love';
    if (top === 'family' && st.rev >= 1) return 'family';
    if (st.maxR >= 90) return 'watched';
    if (hi - lo <= 8 && st.rev === 0) return 'even';
    if (lo >= 12 && hi <= 27 && st.bad <= 2) return 'want';
    if (st.bad >= 4 && st.rev === 0) return 'small';
    if (sum(s) <= 108 && st.rev === 0) return 'low';
    return 'default';
  }
  /** 結算頁用的數字：最順＝這一年加最多的；最慘＝扣最多的（同分照固定順序；都沒加或都沒扣回 null） */
  function summary(st) {
    const d = {}; for (const k of KEYS) d[k] = st.s[k] - st.pick[k];
    const best = ranked(d)[0], worst = KEYS.slice().sort((a, b) => d[a] - d[b])[0];
    return { ending: ending(st), scores: { ...st.s }, pick: { ...st.pick }, diff: d, best: d[best] > 0 ? best : null, worst: d[worst] < 0 ? worst : null, bad: st.bad, rev: st.rev, maxR: st.maxR };
  }

  return { KEYS, TOTAL, MAX_PICK, MAX, MONTHS, PRESETS, sum, ranked, validPick, randomPick, create, next, ending, summary, reversalChance, pressure };
});
