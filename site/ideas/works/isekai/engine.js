/* 異世界人生重開模擬器｜引擎
 * 架構參考 VickScarlet/remake（MIT，Copyright (c) 2021-2026 神戸小鳥、神户小德）：年齡迴圈、條件式、事件分支、詞條。
 * 程式全部重寫；資料（事件、死法、詞條、職業）在 data.js，全部原創。
 * 瀏覽器：window.IsekaiEngine；Node：require('./engine.js')。
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.IsekaiEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  // 開場可分配的 11 項；只在遊戲內變動的 4 項（信仰、善惡、精神狀態、壽命）
  const ALLOC = ['MAG', 'STR', 'INT', 'LUK', 'MNY', 'CHR', 'HLT', 'AGI', 'CRE', 'POT', 'WIL'];
  const INNER = ['FTH', 'KRM', 'SAN', 'LSP', 'REP']; // REP＝聲望
  const CLAMP = { KRM: [-100, 100], SAN: [0, 100], FTH: [0, 100] };
  const RULES = {
    points: 100,      // 開場總點數
    cap: 30,          // 每項開場上限
    pull: 10, pick: 3, // 開局抽幾個通用詞條、選幾個
    jobPull: 3,       // 轉職時給幾個職業詞條選 1
    jobGap: 6,        // 兩次轉職至少隔幾年（事件寫 free:true 的傳說職業不受次數和間隔限制）
    jobPot: 6,        // 潛能每幾點可以多轉職一次
    jobSide: 8,       // 已經有職業的人再轉去別的「第一層」職業（同層互轉），能力門檻多幾點；潛能的放寬照算。進階、複合、傳說職業不受影響；事件寫 side:true 的（半路跑去修仙）也算互轉
    choiceMax: 4,     // 一輩子最多幾次重大選擇
    repMax: 2, repCd: 4, // 可重複事件：預設最多幾次、隔幾年才能再出現（text 寫成陣列時，次數上限＝變體數）
    san0: 50,         // 精神狀態開局
    lspBase: 55,      // 壽命 = lspBase + 健康 ± lspRand
    lspRand: 5,
    accMinAge: 12,    // 幾歲以後才會意外死亡
    accBase: 0.007,   // 每年意外死亡的基本機率
    accOldAge: 40, accOldMul: 1.7, // 幾歲以後意外機率變高、變幾倍
    gradeW: [60, 28, 10, 2], // 詞條稀有度的抽取權重
  };

  function rng32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  // ---------- 條件式：AGE>10、JOB?[mage,thief]、(STR>=14)&(EVT![x])、A|B ----------
  const OPS = new Set(['>', '<', '>=', '<=', '=', '!=', '?', '!']);
  const cache = new Map();
  function parseVal(raw) {
    const one = x => (/^-?\d+(\.\d+)?$/.test(x) ? Number(x) : x);
    if (raw[0] === '[') return raw.slice(1, -1).split(',').map(x => x.trim()).filter(Boolean).map(one);
    return one(raw);
  }
  function test(v, op, x) {
    if (op === '?' || op === '!') {
      const list = Array.isArray(x) ? x : [x];
      const hit = v instanceof Set ? list.some(i => v.has(i)) : list.includes(v);
      return op === '?' ? hit : !hit;
    }
    switch (op) {
      case '>': return v > x; case '<': return v < x; case '>=': return v >= x; case '<=': return v <= x;
      case '=': return v === x; default: return v !== x;
    }
  }
  function compile(src) {
    if (!src) return null;
    if (cache.has(src)) return cache.get(src);
    const s = String(src).trim(), tk = [], re = /\s*(>=|<=|!=|[()&|><=?!]|\[[^\]]*\]|-?\d+(?:\.\d+)?|[A-Za-z_][\w#]*)\s*/y;
    for (let i = 0; i < s.length;) { re.lastIndex = i; const m = re.exec(s); if (!m) throw new Error('條件式看不懂：' + src); tk.push(m[1]); i = re.lastIndex; }
    let p = 0;
    const peek = () => tk[p], eat = () => tk[p++];
    function expr() { let l = term(); while (peek() === '|') { eat(); const a = l, r = term(); l = g => a(g) || r(g); } return l; }
    function term() { let l = fac(); while (peek() === '&') { eat(); const a = l, r = fac(); l = g => a(g) && r(g); } return l; }
    function fac() {
      if (peek() === '(') { eat(); const e = expr(); if (eat() !== ')') throw new Error('條件式少了 )：' + src); return e; }
      const name = eat(), op = eat(), raw = eat();
      if (!/^[A-Z]+$/.test(name || '') || !OPS.has(op) || raw === undefined) throw new Error('條件式寫錯：' + src);
      const val = parseVal(raw);
      return g => test(g(name), op, val);
    }
    const fn = expr();
    if (p !== tk.length) throw new Error('條件式後面多了東西：' + src);
    cache.set(src, fn);
    return fn;
  }

  // ---------- 引擎 ----------
  function create(data) {
    const ev = new Map(), deaths = new Map(), traits = new Map(), jobs = new Map();
    const pool = [], byKind = { nat: [], acc: [], br: [], force: [] }, traitPool = {};

    const worlds = new Map(); for (const w of data.world || []) worlds.set(w.id, w);
    for (const j of data.jobs) jobs.set(j.id, j);
    for (const t of data.traits) { if (traits.has(t.id)) throw new Error('詞條編號重複 ' + t.id); traits.set(t.id, t); (traitPool[t.pool] = traitPool[t.pool] || []).push(t); }
    for (const d of data.deaths) {
      if (deaths.has(d.id)) throw new Error('死法編號重複 ' + d.id);
      if (!byKind[d.kind]) throw new Error('死法種類不對 ' + d.id);
      d._if = compile(d.if); d._not = compile(d.not);
      deaths.set(d.id, d); byKind[d.kind].push(d);
    }
    function addEvent(e, hidden) {
      if (ev.has(e.id) || deaths.has(e.id)) throw new Error('事件編號重複 ' + e.id);
      e.hidden = !!(hidden || e.hidden);
      e._if = compile(e.if); e._not = compile(e.not);
      ev.set(e.id, e);
      if (!e.hidden) { if (!Array.isArray(e.age)) throw new Error('事件沒寫年齡 ' + e.id); pool.push(e); }
      (e.choose || []).forEach((c, i) => {
        if (c[1] && typeof c[1] === 'object') { const sub = c[1]; sub.id = sub.id || e.id + '@' + i; addEvent(sub, true); c[1] = sub.id; }
      });
      (e.branch || []).forEach((b, i) => {
        b._c = compile(b[0]);
        if (b[1] && typeof b[1] === 'object') { const sub = b[1]; sub.id = sub.id || e.id + '#' + i; addEvent(sub, true); b[1] = sub.id; }
      });
    }
    for (const e of data.events) addEvent(e, false);

    function blankState() {
      const v = {}, hi = {}, lo = {};
      for (const k of ALLOC.concat(INNER)) { v[k] = 0; hi[k] = 0; lo[k] = 0; }
      return { age: -1, v, hi, lo, job: 'none', jobs: new Set(), jobN: 0, jobAge: -99, evt: new Set(), grp: new Set(), trt: new Set(), tag: new Set(), wld: new Set(), wldEnd: {}, wldh: new Set(), cnt: {}, at: {}, last: null, place: 'village', choiceN: 0, blank: 0, ended: false, death: null, origin: null, pending: null };
    }
    function getter(s, profile, rand) {
      return function (k) {
        if (k in s.v) return s.v[k];
        switch (k) {
          case 'AGE': return s.age; case 'JOB': return s.job; case 'JOBS': return s.jobs; case 'JOBN': return s.jobN;
          case 'EVT': return s.evt; case 'TRT': return s.trt; case 'TAG': return s.tag; case 'WLD': return s.wld; case 'WLDH': return s.wldh; case 'TMS': return (profile && profile.times) || 0;
          case 'ORG': return s.origin ? s.origin.id : '';
          case 'RND': return Math.floor((rand || Math.random)() * 100); // 每次讀都重新擲 0～99
        }
        if (k.length === 4 && (k[0] === 'H' || k[0] === 'L') && k.slice(1) in s.v) return (k[0] === 'H' ? s.hi : s.lo)[k.slice(1)];
        throw new Error('條件式用了不認得的變數 ' + k);
      };
    }
    function apply(s, eff) {
      if (!eff) return;
      for (const k in eff) {
        for (const key of (k === 'ALL' ? ALLOC : [k])) {
          if (!(key in s.v)) throw new Error('效果用了不認得的數值 ' + key);
          let n = s.v[key] + eff[k];
          const c = CLAMP[key];
          if (c) n = Math.max(c[0], Math.min(c[1], n)); else if (key !== 'LSP') n = Math.max(0, n);
          s.v[key] = n;
          if (n > s.hi[key]) s.hi[key] = n;
          if (n < s.lo[key]) s.lo[key] = n;
        }
      }
    }
    function wpick(list, weight, rand) {
      let total = 0; const ws = list.map(x => { const w = weight(x); total += w; return w; });
      let r = rand() * total;
      for (let i = 0; i < list.length; i++) { r -= ws[i]; if (r < 0) return list[i]; }
      return list[list.length - 1];
    }
    function drawFrom(list, n, rand, owned) {
      const left = list.filter(t => !owned || !owned.has(t.id)), out = [];
      while (out.length < n && left.length) {
        const t = wpick(left, x => RULES.gradeW[x.grade || 0], rand);
        out.push(t); left.splice(left.indexOf(t), 1);
      }
      return out;
    }
    // 開局：抽通用詞條給玩家挑
    function drawTraits(rand) { return drawFrom(traitPool.common || [], RULES.pull, rand || Math.random); }

    function start(o) {
      const rand = o.rand || (o.seed !== undefined ? rng32(o.seed) : Math.random);
      const profile = o.profile || {};
      const s = blankState(), get = getter(s, profile, rand);
      let sum = 0;
      for (const k of ALLOC) {
        const n = (o.alloc && o.alloc[k]) | 0;
        if (n < 0 || n > RULES.cap) throw new Error('點數分配超出範圍 ' + k);
        sum += n; s.v[k] = n;
      }
      if (sum !== RULES.points) throw new Error('點數要剛好分完，目前 ' + sum);
      const picked = (o.traits || []).map(id => traits.get(id));
      if (picked.length > RULES.pick || picked.some(t => !t || t.pool !== 'common')) throw new Error('開局詞條不對');
      s.v.SAN = RULES.san0;
      const opening = [];
      s.origin = wpick(data.origins, x => x.w || 1, rand);
      opening.push({ t: 'origin', id: s.origin.id, name: s.origin.name, text: s.origin.text, grade: s.origin.grade || 0 });
      apply(s, s.origin.eff);
      for (const t of picked) { s.trt.add(t.id); apply(s, t.eff); opening.push({ t: 'trait', id: t.id, name: t.name, text: t.desc, grade: t.grade || 0 }); }
      s.v.LSP += RULES.lspBase + s.v.HLT + Math.round((rand() * 2 - 1) * RULES.lspRand);
      for (const k in s.v) { s.hi[k] = s.v[k]; s.lo[k] = s.v[k]; }

      // 世界大事：開局就排好哪一年發生（跟玩家無關），發生後持續幾年；事件也可以用 wld:['編號', 幾年] 主動引發
      const sched = [];
      for (const w of data.world || []) if (w.start && rand() < (w.chance === undefined ? 1 : w.chance)) sched.push({ age: w.start[0] + Math.floor(rand() * (w.start[1] - w.start[0] + 1)), w });
      function worldStart(w, dur) {
        if (!w || s.wld.has(w.id)) return;
        const d = dur || (w.dur[0] + Math.floor(rand() * (w.dur[1] - w.dur[0] + 1)));
        s.wld.add(w.id); s.wldh.add(w.id); s.wldEnd[w.id] = s.age + d;
        out.lines.push({ t: 'world', id: w.id, name: w.name, text: w.text, grade: 2 });
        apply(s, w.eff);
      }
      function worldTick() {
        for (const id of Array.from(s.wld)) if (s.age >= s.wldEnd[id]) { s.wld.delete(id); const w = worlds.get(id); if (w.end) out.lines.push({ t: 'world', id, name: w.name, text: w.end, grade: 1, over: true }); }
        for (const x of sched) if (!x.done && x.age <= s.age) { x.done = true; worldStart(x.w); }
      }
      // 前幾輩子剛看過的事件，這輩子少出現（上一輩子 ×0.25、上上輩子 ×0.45、再前一輩子 ×0.7；轉職事件不受影響）
      const recent = new Map();
      (profile.recent || []).forEach((ids, i, all) => { const f = [0.25, 0.45, 0.7][all.length - 1 - i] || 1; ids.forEach(id => recent.set(id, Math.min(recent.get(id) || 1, f))); });
      const qOff = Math.floor(rand() * 97);
      // 文字裡的 {home} {all} {chief} {town} 依出生地換說法（鄉下／城裡）
      const fmt = x => String(x).replace(/\{(\w+)\}/g, (m, k) => { const v = (data.vars || {})[k]; return v ? (v[s.place] || v.village) : m; });
      let out = null;
      const inAge = x => s.age >= (x.age ? x.age[0] : 0) && s.age <= (x.age ? x.age[1] : 999);
      const condOk = x => (!x._if || x._if(get)) && !(x._not && x._not(get));
      const maxJobs = () => 1 + Math.floor(s.v.POT / RULES.jobPot);
      const reqOk = (req, extra) => { if (!req) return true; const bonus = Math.floor(s.v.POT / 5) - (extra || 0); for (const k in req) if (s.v[k] + bonus < req[k]) return false; return true; };

      function die(d) {
        s.ended = true; s.pending = null; out.choice = null; out.ended = true;
        s.death = { id: d.id, name: d.name, text: fmt(d.text), kind: d.kind, age: s.age, grade: d.grade || 0 };
        out.lines.push({ t: 'death', id: d.id, name: d.name, text: s.death.text, grade: d.grade || 0 });
      }
      function pickDeath() {
        const ok = d => inAge(d) && condOk(d), w = d => d.w || 1;
        let c = byKind.force.filter(ok);
        if (c.length) return wpick(c, w, rand);
        if (s.age >= s.v.LSP) return wpick(byKind.nat.filter(ok), w, rand);
        if (s.age >= RULES.accMinAge) {
          const luk = s.v.LUK;
          const mul = luk < 10 ? 1 + (10 - luk) * 0.05 : Math.max(0.5, 1 - (luk - 10) * 0.025);
          let wm = 1; s.wld.forEach(id => { wm *= worlds.get(id).danger || 1; });
          if (rand() < RULES.accBase * mul * wm * (s.age >= RULES.accOldAge ? RULES.accOldMul : 1)) { c = byKind.acc.filter(ok); if (c.length) return wpick(c, w, rand); }
        }
        return null;
      }
      function eligible(e) {
        if (!inAge(e)) return false;
        if (s.evt.has(e.id)) {
          if (!e.rep) return false;
          const max = e.max || (Array.isArray(e.text) ? e.text.length : RULES.repMax);
          if (s.cnt[e.id] >= max || s.age - s.at[e.id] < (e.cd || RULES.repCd)) return false;
        }
        if (e.grp && s.grp.has(e.grp)) return false;
        if (e.choose && s.choiceN >= RULES.choiceMax) return false;
        if (e.job) {
          if (s.job === e.job || s.jobs.has(e.job)) return false;
          if (!e.free && ((!e.fuse && s.jobN >= maxJobs()) || s.age - s.jobAge < RULES.jobGap)) return false; // fuse＝複合職業：把已經會的兩行合起來，不佔轉職次數（間隔照算）
        }
        return reqOk(e.req, e.job && s.jobN > 0 && (e.side || (jobs.get(e.job).tier || 1) === 1) ? RULES.jobSide : 0) && condOk(e);
      }
      function pickEvent() {
        let c = pool.filter(eligible);
        if (!c.length) return null;
        const top = Math.max.apply(null, c.map(e => e.prio || 0));
        c = c.filter(e => (e.prio || 0) === top);
        if (c.length > 1) c = c.filter(e => e.id !== s.last);
        return wpick(c, e => (e.w || 1) / (1 + (s.cnt[e.id] || 0) * 2) * (e.job ? 1 : (recent.get(e.id) || 1)), rand);
      }
      function gain(t) { s.trt.add(t.id); apply(s, t.eff); return { t: 'trait', id: t.id, name: t.name, text: t.desc, grade: t.grade || 0 }; }
      function changeJob(id) {
        const j = jobs.get(id);
        s.job = id; s.jobs.add(id); s.jobN++; s.jobAge = s.age;
        out.lines.push({ t: 'job', id, name: j.name, grade: 1 });
        const options = drawFrom(traitPool[id] || [], RULES.jobPull, rand, s.trt);
        if (options.length) { s.pending = { kind: 'trait', job: id, options: options.map(t => ({ id: t.id, name: t.name, text: t.desc, grade: t.grade || 0 })) }; out.choice = s.pending; }
      }
      function fire(e, depth) {
        s.evt.add(e.id); if (e.grp) s.grp.add(e.grp);
        s.cnt[e.id] = (s.cnt[e.id] || 0) + 1; s.at[e.id] = s.age;
        out.lines.push({ t: 'event', id: e.id, text: fmt(Array.isArray(e.text) ? e.text[Math.min(s.cnt[e.id], e.text.length) - 1] : e.text), grade: e.grade || 0 });
        if (e.place) s.place = e.place;
        apply(s, e.eff);
        if (e.skip) s.age += e.skip; // 閉關：一次跳過好幾年
        for (const t of e.tag || []) s.tag.add(t);
        for (const t of e.untag || []) s.tag.delete(t);
        if (e.wld) worldStart(worlds.get(e.wld[0]), e.wld[1]);
        if (e.job) changeJob(e.job);
        if (e.choose) { // 重大選擇：停下來等玩家選，選了才接著發生
          s.choiceN++;
          s.pending = { kind: 'event', id: e.id, options: e.choose.map(c => ({ id: c[1], name: c[0] })) }; out.choice = s.pending;
          return;
        }
        for (const b of e.branch || []) {
          if (b._c && !b._c(get)) continue;
          if (deaths.has(b[1])) die(deaths.get(b[1])); else if (depth < 8) fire(ev.get(b[1]), depth + 1);
          break;
        }
      }
      function next() {
        if (s.ended) return null;
        if (s.pending) throw new Error('還有詞條沒選');
        s.age++;
        out = { age: s.age, lines: [], choice: null, ended: false };
        worldTick();
        const d = pickDeath();
        if (d) die(d);
        else {
          const e = pickEvent();
          if (e) { s.last = e.id; fire(e, 0); } else { const q = data.quiet || ['']; out.lines.push({ t: 'blank', text: q[(qOff + s.blank) % q.length], grade: 0 }); s.blank++; s.last = null; }
        }
        return out;
      }
      function choose(id) {
        if (!s.pending) throw new Error('現在沒有要選的詞條');
        if (!s.pending.options.some(x => x.id === id)) throw new Error('這個詞條不在選項裡');
        const p = s.pending; s.pending = null;
        out = { age: s.age, lines: [], choice: null, ended: false };
        if (p.kind === 'trait') out.lines.push(gain(traits.get(id))); else fire(ev.get(id), 1);
        return out;
      }
      function summary() {
        const seenD = new Set(profile.deaths || []), seenO = new Set(profile.origins || []);
        let sum = 0; for (const k of ALLOC) sum += s.hi[k];
        return {
          age: s.age, death: s.death, origin: s.origin, job: s.job, jobs: Array.from(s.jobs), traits: Array.from(s.trt), tags: Array.from(s.tag), world: Array.from(s.wldh),
          hi: Object.assign({}, s.hi), lo: Object.assign({}, s.lo), now: Object.assign({}, s.v),
          score: sum + Math.floor(s.age / 2) + s.hi.REP, scoreParts: { stats: sum, age: Math.floor(s.age / 2), rep: s.hi.REP },
          newDeath: !!s.death && !seenD.has(s.death.id), newOrigin: !seenO.has(s.origin.id),
          codex: { deaths: [new Set([...seenD, s.death ? s.death.id : null].filter(Boolean)).size, data.deaths.length], origins: [new Set([...seenO, s.origin.id]).size, data.origins.length] },
        };
      }
      return { state: s, opening, next, choose, summary, get };
    }

    // 一輩子結束：把這次看到的東西併進存檔（存檔由畫面那邊放 localStorage）
    function finish(profile, life) {
      const p = profile || {}, s = life.state, u = (a, b) => Array.from(new Set([...(a || []), ...b]));
      return {
        times: (p.times || 0) + 1,
        deaths: u(p.deaths, s.death ? [s.death.id] : []), origins: u(p.origins, [s.origin.id]),
        traits: u(p.traits, s.trt), jobs: u(p.jobs, s.jobs), events: u(p.events, Array.from(s.evt).filter(id => !/[#@]/.test(id))),
        best: Math.max(p.best || 0, life.summary().score),
        recent: (p.recent || []).concat([Array.from(s.evt).filter(id => !/[#@]/.test(id))]).slice(-3),
      };
    }

    // 資料自我檢查：回傳問題清單（空的＝沒問題）
    function validate() {
      const bad = [], s = blankState(); s.origin = data.origins[0]; const g = getter(s, {});
      const tryCond = (x, where) => { for (const f of [x._if, x._not]) if (f) try { f(g); } catch (e) { bad.push(where + '：' + e.message); } };
      const effOk = (eff, where) => { for (const k in eff || {}) if (k !== 'ALL' && !(k in s.v)) bad.push(where + '：效果用了不認得的數值 ' + k); };
      const refd = new Set();
      for (const e of ev.values()) {
        tryCond(e, '事件 ' + e.id); effOk(e.eff, '事件 ' + e.id);
        if (!e.text) bad.push('事件 ' + e.id + ' 沒有文字');
        if (e.job && !jobs.has(e.job)) bad.push('事件 ' + e.id + ' 的職業不存在 ' + e.job);
        if (e.wld && !worlds.has(e.wld[0])) bad.push('事件 ' + e.id + ' 引發的世界大事不存在 ' + e.wld[0]);
        for (const k in e.req || {}) if (!ALLOC.includes(k)) bad.push('事件 ' + e.id + ' 的門檻用了不能分配的數值 ' + k);
        (e.choose || []).forEach(c => { refd.add(c[1]); if (!ev.has(c[1])) bad.push('事件 ' + e.id + ' 的選項指到不存在的 ' + c[1]); });
        (e.branch || []).forEach(b => {
          refd.add(b[1]);
          if (!ev.has(b[1]) && !deaths.has(b[1])) bad.push('事件 ' + e.id + ' 的分支指到不存在的 ' + b[1]);
          if (b._c) try { b._c(g); } catch (err) { bad.push('事件 ' + e.id + ' 的分支：' + err.message); }
        });
      }
      for (const e of ev.values()) if (e.hidden && !refd.has(e.id)) bad.push('事件 ' + e.id + ' 是隱藏事件但沒有分支會走到');
      for (const d of deaths.values()) {
        tryCond(d, '死法 ' + d.id);
        if (!d.name || !d.text) bad.push('死法 ' + d.id + ' 少了名字或文字');
        if (d.kind === 'br' && !refd.has(d.id)) bad.push('死法 ' + d.id + ' 是分支死法但沒有事件會走到');
      }
      if (!byKind.nat.some(d => !d.if && !d.not && !d.age)) bad.push('至少要有一個沒有條件的壽終死法');
      for (const o of data.origins) { effOk(o.eff, '開場死因 ' + o.id); if (!o.name || !o.text) bad.push('開場死因 ' + o.id + ' 少了名字或文字'); }
      for (const t of traits.values()) { effOk(t.eff, '詞條 ' + t.id); if (t.pool !== 'common' && !jobs.has(t.pool)) bad.push('詞條 ' + t.id + ' 的職業不存在 ' + t.pool); }
      for (const j of jobs.values()) {
        if (j.id === 'none') continue;
        if ((traitPool[j.id] || []).length < RULES.jobPull) bad.push('職業 ' + j.id + ' 的詞條不到 ' + RULES.jobPull + ' 個');
        if (!pool.some(e => e.job === j.id)) bad.push('職業 ' + j.id + ' 沒有轉職事件');
      }
      if ((traitPool.common || []).length < RULES.pull) bad.push('通用詞條不到 ' + RULES.pull + ' 個');
      return bad;
    }

    return { start, finish, drawTraits, validate, counts: { events: pool.length, hidden: ev.size - pool.length, deaths: deaths.size, origins: data.origins.length, traits: traits.size, jobs: jobs.size - 1, world: worlds.size }, data };
  }

  return { create, compile, rng32, ALLOC, INNER, RULES };
});
