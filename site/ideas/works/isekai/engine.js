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
    dexNew: 12, dexEv: 1.8, dexJob: 2,
    // 12-26 主人：稀有職業（第 2、3 層）要隨著玩的輩子數越來越容易遇到。從沒當過的稀有職業才有保底：
    //   保底程度 p＝(轉生次數 − pityFrom) ÷ pityFull，夾在 0～1；轉職事件權重 ×(1＋pityW×p)、數值門檻放寬 pitySlack×p 點、
    //   缺的前置職業（例如聖騎士缺治療師）的轉職事件 ×(1＋pityPath×p)；p≥0.5 時這個稀有職業可以多佔一次轉職額度。當過一次就不再有保底。
    pityFrom: 8, pityFull: 90, pityW: 4, pitySlack: 12, pityPath: 3, // 12-26 朋友嫌死法一直重複：圖鑑還沒收集的死法權重 ×5；會直接導向沒收集死法的事件 ×2.5（只改「選哪個」，不改死亡機率）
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
  function test(v, op, x, sl = 0) {
    if (op === '?' || op === '!') {
      const list = Array.isArray(x) ? x : [x];
      const hit = v instanceof Set ? list.some(i => v.has(i)) : list.includes(v);
      return op === '?' ? hit : !hit;
    }
    switch (op) {
      case '>': return v + sl > x; case '<': return v - sl < x; case '>=': return v + sl >= x; case '<=': return v - sl <= x;   // sl＝保底放寬（只有稀有職業的轉職條件會用到，見 RULES.pity*）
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
      return g => test(g(name), op, val, g.slack || 0);
    }
    const fn = expr();
    if (p !== tk.length) throw new Error('條件式後面多了東西：' + src);
    cache.set(src, fn);
    return fn;
  }

  // ---------- 引擎 ----------
  function create(data) {
    const ev = new Map(), deaths = new Map(), traits = new Map(), jobs = new Map();
    const jobDeaths = {};   // 職業 → 它的專屬死法（條件寫 JOB?[職業] 或 JOBS?[職業] 的）
    for (const d of data.deaths) { const m = /JOBS?\?\[(\w+)\]/.exec(d.if || ''); if (m) (jobDeaths[m[1]] = jobDeaths[m[1]] || []).push(d.id); }
    const pool = [], byKind = { nat: [], acc: [], br: [], force: [] }, traitPool = {};

    const worlds = new Map(); for (const w of data.world || []) worlds.set(w.id, w);
    for (const j of data.jobs) jobs.set(j.id, j);
    const rareOf = e => e.job && (jobs.get(e.job).tier || 1) >= 2;
    const rarePre = {};   // 稀有職業 → 它的轉職條件裡要求的前置職業組（JOBS?[a,b] 一組一組）
    for (const e of data.events) if (e.job && e.if && (jobs.get(e.job) || {}).tier >= 2) for (const m of String(e.if).matchAll(/JOBS\?\[([\w,]+)\]/g)) (rarePre[e.job] = rarePre[e.job] || []).push(m[1].split(','));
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

    // 12-27 開局心願：wish.boost＝{ stat, w（效果會讓那項變多的事件 ×w）, ids, idw（指定事件 ×idw）, rare（稀有職業轉職 ×）, acc（意外機率 ×）, dgr（稀有度 2 以上的死法 ×） }
    const wishes = new Map();
    for (const w of data.wishes || []) { w._ok = compile(w.ok); w._near = compile(w.near); w._ids = new Set((w.boost && w.boost.ids) || []); wishes.set(w.id, w); }
    for (const x of data.epitaphs || []) x._if = compile(x.if);
    const posOf = (e, d) => { const out = new Set(); if (!e || d > 8) return out; for (const k in e.eff || {}) if (e.eff[k] > 0) out.add(k);
      for (const b of (e.branch || []).concat(e.choose || [])) if (ev.has(b[1])) posOf(ev.get(b[1]), d + 1).forEach(k => out.add(k)); return out; };
    for (const e of pool) e._pos = posOf(e, 0);

    function blankState() {
      const v = {}, hi = {}, lo = {};
      for (const k of ALLOC.concat(INNER)) { v[k] = 0; hi[k] = 0; lo[k] = 0; }
      return { age: -1, v, hi, lo, job: 'none', jobs: new Set(), jobN: 0, jobAge: -99, evt: new Set(), grp: new Set(), trt: new Set(), tag: new Set(), wld: new Set(), wldEnd: {}, wldh: new Set(), cnt: {}, at: {}, last: null, place: 'village', choiceN: 0, blank: 0, ended: false, death: null, origin: null, pending: null };
    }
    // 多代傳承：存檔裡的 prev＝上一輩子的摘要（finish 寫的）；職業或死法編號已經不存在就當作沒有
    const prevOf = p => { const v = p && p.prev; return v && jobs.has(v.job) && deaths.has(v.death) ? v : null; };
    function getter(s, profile, rand) {
      const pv = prevOf(profile);
      return function (k) {
        if (k in s.v) return s.v[k];
        switch (k) {
          case 'AGE': return s.age; case 'JOB': return s.job; case 'JOBS': return s.jobs; case 'JOBN': return s.jobN;
          case 'EVT': return s.evt; case 'TRT': return s.trt; case 'TAG': return s.tag; case 'WLD': return s.wld; case 'WLDH': return s.wldh; case 'TMS': return (profile && profile.times) || 0;
          case 'ORG': return s.origin ? s.origin.id : '';
          // 上一輩子：PRV 有沒有、PJOB 最後的職業、PJOBS 當過的職業、PAGE 享年、PREP 聲望最高值、PKRM 善惡、PMNY 財富、PSCO 總評、PDK 死法種類、PDTH 死法編號
          case 'PRV': return pv ? 1 : 0; case 'PJOB': return pv ? pv.job : ''; case 'PJOBS': return new Set(pv ? pv.jobs : []);
          case 'PAGE': return pv ? pv.age : 0; case 'PREP': return pv ? pv.rep : 0; case 'PKRM': return pv ? pv.krm : 0; case 'PMNY': return pv ? pv.mny : 0; case 'PSCO': return pv ? pv.score : 0;
          case 'PDK': return pv ? deaths.get(pv.death).kind : ''; case 'PDTH': return pv ? pv.death : '';
          case 'PPAST': return pv ? s.age - pv.age : -999;                                      // 這輩子比上一輩子多活了幾年（還沒超過是負的）
          case 'PSAME': return pv && s.job !== 'none' && pv.jobs.includes(s.job) ? 1 : 0;      // 現在的職業上一輩子也當過
          case 'RND': return Math.floor((rand || Math.random)() * 100); // 每次讀都重新擲 0～99
          // 心願與結算：WSH 這輩子的心願、WOK 心願結果（2 達成／1 差一點／0 沒有／−1 沒選）、DGR 死法稀有度、DNEW 是不是圖鑑新死法、DK 死法種類
          case 'WSH': return s.wish ? s.wish.id : ''; case 'WOK': return s.wres === undefined ? -1 : s.wres;
          case 'DGR': return s.death ? s.death.grade : 0; case 'DK': return s.death ? s.death.kind : '';
          case 'DNEW': return s.death && !(profile && profile.deaths || []).includes(s.death.id) ? 1 : 0;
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
      if (o.wish && !wishes.has(o.wish)) throw new Error('沒有這個心願 ' + o.wish);
      s.wish = o.wish ? wishes.get(o.wish) : null;
      const wb = (s.wish && s.wish.boost) || {};
      const opening = [];
      s.origin = wpick(data.origins, x => x.w || 1, rand);
      opening.push({ t: 'origin', id: s.origin.id, name: s.origin.name, text: s.origin.text, grade: s.origin.grade || 0 });
      apply(s, s.origin.eff);
      for (const t of picked) { s.trt.add(t.id); apply(s, t.eff); opening.push({ t: 'trait', id: t.id, name: t.name, text: t.desc, grade: t.grade || 0 }); }
      if (s.wish) opening.push({ t: 'wish', id: s.wish.id, name: s.wish.name, text: s.wish.desc, grade: 1 });
      s.v.LSP += RULES.lspBase + s.v.HLT + Math.round((rand() * 2 - 1) * RULES.lspRand);
      for (const k in s.v) { s.hi[k] = s.v[k]; s.lo[k] = s.v[k]; }

      // 世界大事：開局就排好哪一年發生（跟玩家無關），發生後持續幾年；事件也可以用 wld:['編號', 幾年] 主動引發
      const sched = [];
      for (const w of data.world || []) if (w.start && rand() < (w.chance === undefined ? 1 : w.chance)) sched.push({ age: w.start[0] + Math.floor(rand() * (w.start[1] - w.start[0] + 1)), w });
      function worldStart(w, dur) {
        if (!w || s.wld.has(w.id)) return;
        const d = dur || (w.dur[0] + Math.floor(rand() * (w.dur[1] - w.dur[0] + 1)));
        s.wld.add(w.id); s.wldh.add(w.id); s.wldEnd[w.id] = s.age + d;
        const line = { t: 'world', id: w.id, name: w.name, text: w.text, grade: 2 }, b = Object.assign({}, s.v);
        out.lines.push(line);
        apply(s, w.eff);
        for (const k in s.v) if (s.v[k] !== b[k]) (line.d = line.d || {})[k] = s.v[k] - b[k];
      }
      function worldTick() {
        for (const id of Array.from(s.wld)) if (s.age >= s.wldEnd[id]) { s.wld.delete(id); const w = worlds.get(id); if (w.end) out.lines.push({ t: 'world', id, name: w.name, text: w.end, grade: 1, over: true }); }
        for (const x of sched) if (!x.done && x.age <= s.age) { x.done = true; worldStart(x.w); }
      }
      // 前幾輩子剛看過的事件，這輩子少出現（上一輩子 ×0.25、上上輩子 ×0.45、再前一輩子 ×0.7；轉職事件不受影響）
      const recent = new Map();
      (profile.recent || []).forEach((ids, i, all) => { const f = [0.25, 0.45, 0.7][all.length - 1 - i] || 1; ids.forEach(id => recent.set(id, Math.min(recent.get(id) || 1, f))); });
      const qOff = Math.floor(rand() * 97);
      // 圖鑑：已經收集過的死法（沒收集過的比較容易出現，見 RULES.dexNew／dexEv）
      const dexSeen = new Set(profile.deaths || []);
      const jobNewDeath = j => (jobDeaths[j] || []).some(id => !dexSeen.has(id));   // 轉職事件：那個職業還有沒收集的專屬死法 → ×dexJob
      const newDeathEv = e => (e.branch || []).some(b => deaths.has(b[1]) && !dexSeen.has(b[1])) || (e.choose || []).some(c => deaths.has(c[1]) && !dexSeen.has(c[1]));
      // 文字裡的 {home} {all} {chief} {town} 依出生地換說法（鄉下／城裡）
      // {pjob} {page} {pdeath}＝上一輩子的職業、享年、死法名稱（名稱從資料拿，所以會跟著語言走）
      const pv = prevOf(profile), dyn = pv ? { pjob: jobs.get(pv.job).name, page: pv.age, pdeath: deaths.get(pv.death).name } : {};
      const fmt = x => String(x).replace(/\{(\w+)\}/g, (m, k) => { if (k in dyn) return dyn[k]; const v = (data.vars || {})[k]; return v ? (v[s.place] || v.village) : m; });
      let out = null;
      const inAge = x => s.age >= (x.age ? x.age[0] : 0) && s.age <= (x.age ? x.age[1] : 999);
      const condOk = (x, sl) => (!x._if || x._if(sl ? Object.assign(k => get(k), { slack: sl }) : get)) && !(x._not && x._not(get));
      // 稀有職業保底（RULES.pity*）：這個存檔玩越多輩子、還沒當過的稀有職業越容易遇到
      const everJobs = new Set(profile.jobs || []);
      const pity = Math.max(0, Math.min(1, ((profile.times || 0) - RULES.pityFrom) / RULES.pityFull));
      const pityOf = e => (pity && rareOf(e) && !everJobs.has(e.job) ? pity : 0);
      const onPath = e => pity && e.job && Object.keys(rarePre).some(r => !everJobs.has(r) && !s.jobs.has(r) && rarePre[r].some(g => g.some(j => s.jobs.has(j))) && rarePre[r].some(g => !g.some(j => s.jobs.has(j)) && g.includes(e.job)));
      const maxJobs = () => 1 + Math.floor(s.v.POT / RULES.jobPot);
      const reqOk = (req, extra) => { if (!req) return true; const bonus = Math.floor(s.v.POT / 5) - (extra || 0); for (const k in req) if (s.v[k] + bonus < req[k]) return false; return true; };

      // 這一行讓數值變了多少（畫面在句子後面標「力量+2」，玩家不用上下對照）
      const snap = () => Object.assign({}, s.v);
      const diff = a => { const d = {}; let n = 0; for (const k in s.v) if (s.v[k] !== a[k]) { d[k] = s.v[k] - a[k]; n++; } return n ? d : undefined; };
      function die(d) {
        s.ended = true; s.pending = null; out.choice = null; out.ended = true;
        s.death = { id: d.id, name: d.name, text: fmt(d.text), kind: d.kind, age: s.age, grade: d.grade || 0 };
        out.lines.push({ t: 'death', id: d.id, name: d.name, text: s.death.text, grade: d.grade || 0 });
        // 心願判語＋墓誌銘稱號：死的那一刻算一次就固定（summary 會被叫好幾次）
        const one = a => a[Math.floor(rand() * a.length)];
        if (s.wish) { const w = s.wish; s.wres = w._ok(get) ? 2 : w._near && w._near(get) ? 1 : 0; s.death.wish = { id: w.id, name: w.name, res: s.wres, text: fmt(one(w.say[s.wres])) }; }
        const eps = (data.epitaphs || []).filter(x => !x._if || x._if(get));
        if (eps.length) { const top = Math.max.apply(null, eps.map(x => x.p || 0)); s.death.title = fmt(one(eps.filter(x => (x.p || 0) === top)).t.replace('{job}', jobs.get(s.job).name)); }
      }
      function pickDeath() {
        const ok = d => inAge(d) && condOk(d), w = d => (d.w || 1) * (dexSeen.has(d.id) ? 1 : RULES.dexNew) * (wb.dgr && (d.grade || 0) >= 2 ? wb.dgr : 1);
        let c = byKind.force.filter(ok);
        if (c.length) return wpick(c, w, rand);
        if (s.age >= s.v.LSP) return wpick(byKind.nat.filter(ok), w, rand);
        if (s.age >= RULES.accMinAge) {
          const luk = s.v.LUK;
          const mul = luk < 10 ? 1 + (10 - luk) * 0.05 : Math.max(0.5, 1 - (luk - 10) * 0.025);
          let wm = 1; s.wld.forEach(id => { wm *= worlds.get(id).danger || 1; });
          if (rand() < RULES.accBase * mul * wm * (wb.acc || 1) * (s.age >= RULES.accOldAge ? RULES.accOldMul : 1)) {
            c = byKind.acc.filter(ok);
            if (c.length) {
              const d = wpick(c, w, rand);
              // 12-29 詞條 dodge＝{p 機率, ev 隱藏事件}：意外找上門時有機率躲掉，改成發生那個事件（「已讀不回」）
              const dg = dodgeOf();
              if (dg && rand() < dg.p) { s.dodged = true; fire(ev.get(dg.ev), 1); return null; }
              return d;
            }
          }
        }
        return null;
      }
      function dodgeOf() { for (const id of s.trt) { const t = traits.get(id); if (t && t.dodge) return t.dodge; } return null; }
      function eligible(e) {
        if (!inAge(e)) return false;
        if (s.evt.has(e.id)) {
          if (!e.rep) return false;
          const max = e.max || (Array.isArray(e.text) ? e.text.length : RULES.repMax);
          if (s.cnt[e.id] >= max || s.age - s.at[e.id] < (e.cd || RULES.repCd)) return false;
        }
        if (e.grp && s.grp.has(e.grp)) return false;
        if (e.choose && !e.old && s.choiceN >= RULES.choiceMax) return false; // old＝晚年的重大選擇，不佔額度
        if (e.job) {
          if (s.job === e.job || s.jobs.has(e.job)) return false;
          if (!e.free && ((!e.fuse && s.jobN >= maxJobs() + (pityOf(e) >= 0.5 || (pity >= 0.5 && onPath(e)) ? 1 : 0)) || s.age - s.jobAge < RULES.jobGap)) return false; // fuse＝複合職業：把已經會的兩行合起來，不佔轉職次數（間隔照算）
        }
        const sl = Math.round(Math.max(pityOf(e), onPath(e) ? pity : 0) * RULES.pitySlack);   // 缺的前置職業也放寬（含同層互轉的 +8）
        return reqOk(e.req, (e.job && s.jobN > 0 && (e.side || (jobs.get(e.job).tier || 1) === 1) ? RULES.jobSide : 0) - sl) && condOk(e, sl);
      }
      function pickEvent() {
        let c = pool.filter(eligible);
        if (!c.length) return null;
        const top = Math.max.apply(null, c.map(e => e.prio || 0));
        c = c.filter(e => (e.prio || 0) === top);
        if (c.length > 1) c = c.filter(e => e.id !== s.last);
        return wpick(c, e => (e.w || 1) / (1 + (s.cnt[e.id] || 0) * 2) * (e.job ? 1 : (recent.get(e.id) || 1)) * (newDeathEv(e) ? RULES.dexEv : 1) * (e.job && jobNewDeath(e.job) ? RULES.dexJob : 1) * (1 + pityOf(e) * RULES.pityW) * (onPath(e) ? 1 + pity * RULES.pityPath : 1) * wishW(e), rand);
      }
      // 心願：相關事件比較容易出現（只改「選哪個」，不改死亡機率）
      function wishW(e) {
        if (!s.wish) return 1;
        let m = 1;
        if (wb.stat && e._pos && e._pos.has(wb.stat)) m *= wb.w || 1;
        if (s.wish._ids.has(e.id)) m *= wb.idw || 1;
        if (wb.rare && rareOf(e)) m *= wb.rare;
        return m;
      }
      function gain(t) { const b = snap(); s.trt.add(t.id); apply(s, t.eff); return { t: 'trait', id: t.id, name: t.name, text: t.desc, grade: t.grade || 0, d: diff(b) }; }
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
        const line = { t: 'event', id: e.id, text: fmt(Array.isArray(e.text) ? e.text[Math.min(s.cnt[e.id], e.text.length) - 1] : e.text), grade: e.grade || 0 }, b = snap();
        out.lines.push(line);
        if (e.place) s.place = e.place;
        apply(s, e.eff);
        if (e.mul) { const m = {}; for (const k in e.mul) m[k] = Math.round(s.v[k] * (e.mul[k] - 1)); apply(s, m); } // mul＝倍數（財富暴漲 100 倍這種）
        line.d = diff(b);
        if (e.skip) s.age += e.skip; // 閉關：一次跳過好幾年
        for (const t of e.tag || []) s.tag.add(t);
        for (const t of e.untag || []) s.tag.delete(t);
        if (e.wld) worldStart(worlds.get(e.wld[0]), e.wld[1]);
        if (e.job) changeJob(e.job);
        if (e.choose) { // 重大選擇：停下來等玩家選，選了才接著發生
          if (!e.old) s.choiceN++;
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
        s.dodged = false;
        const d = pickDeath();
        if (d) die(d);
        else if (!s.dodged) {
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
          wish: s.death ? s.death.wish || null : null, title: s.death ? s.death.title || '' : '',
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
        wishes: (() => { const o = Object.assign({}, p.wishes || {}); if (s.wish) { const r = o[s.wish.id] = Object.assign({ n: 0, ok: 0 }, o[s.wish.id]); r.n++; if (s.wres === 2) r.ok++; } return o; })(),
        prev: s.death ? { job: s.job, jobs: Array.from(s.jobs), age: s.age, death: s.death.id, score: life.summary().score, rep: s.hi.REP, krm: s.v.KRM, mny: s.v.MNY } : (p.prev || null),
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
      for (const t of traits.values()) if (t.dodge) { refd.add(t.dodge.ev); if (!ev.has(t.dodge.ev)) bad.push('詞條 ' + t.id + ' 的 dodge 事件不存在 ' + t.dodge.ev); }
      for (const e of ev.values()) if (e.hidden && !refd.has(e.id)) bad.push('事件 ' + e.id + ' 是隱藏事件但沒有分支會走到');
      // 用到上一輩子的事件（條件或文字）一定要先確認有上一輩子，不然舊存檔會看到沒換掉的 {pjob}
      for (const e of ev.values()) {
        const top = ev.get(e.id.split(/[#@]/)[0]) || e, uses = /\{(pjob|page|pdeath)\}/.test([].concat(e.text || []).join('')) || /\bP(JOBS?|AGE|REP|KRM|MNY|SCO|DK|DTH|PAST|SAME)\b/.test(e.if || '');
        if (uses && !/\bPRV=1\b/.test(top.if || '')) bad.push('事件 ' + e.id + ' 用到上一輩子的資料，條件要有 PRV=1');
      }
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
      for (const w of wishes.values()) {
        for (const f of [w._ok, w._near]) if (f) try { f(g); } catch (e) { bad.push('心願 ' + w.id + '：' + e.message); }
        if (!w.name || !w.desc || !w.say || [0, 1, 2].some(i => !(w.say[i] || []).length)) bad.push('心願 ' + w.id + ' 少了名字、說明或判語');
        for (const id of w._ids) if (!ev.has(id)) bad.push('心願 ' + w.id + ' 加權的事件不存在 ' + id);
      }
      for (const x of data.epitaphs || []) { if (x._if) try { x._if(g); } catch (e) { bad.push('墓誌銘 ' + x.t + '：' + e.message); } if (!x.t) bad.push('墓誌銘少了文字'); }
      if ((data.epitaphs || []).length && !data.epitaphs.some(x => !x.if)) bad.push('墓誌銘至少要有一個沒有條件的');
      return bad;
    }

    return { start, finish, drawTraits, validate, counts: { events: pool.length, hidden: ev.size - pool.length, deaths: deaths.size, origins: data.origins.length, traits: traits.size, jobs: jobs.size - 1, world: worlds.size }, data };
  }

  return { create, compile, rng32, ALLOC, INNER, RULES };
});
