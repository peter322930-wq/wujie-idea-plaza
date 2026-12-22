// 造化生 模擬核心（12-20 第 1 段）
// 純 JS、不碰畫面（沒有 window／document），同一個種子跑出來的結果完全一樣。
// 網頁、Node 測試、之後的 Minecraft 伺服器腳本都用同一份。
// 大腦的編碼方式借鑑 biosim4（davidrmiller/biosim4，MIT）：一條基因＝一條神經連線（來源→目的地＋權重），
// 沒有分層、可以互連；這裡是用 JS 重寫，沒有複製它的程式碼。生態改成能量制（不分代，吃飽分裂、餓死淘汰）。

// ---------- 感測器（輸入）與動作（輸出） ----------
export const SENSORS = ['食物遠近', '食物方向', '同類遠近', '同類方向', '同類相似', '能量', '年齡', '前方牆壁', '振盪', '隨機', '速度', '常數1'];
export const ACTIONS = ['轉向', '加速'];
export const MAX_NEURONS = 6;            // 每隻最多幾個內部神經元

export const DEFAULTS = {
  W: 1600, H: 1000,
  startPop: 120, minPop: 20, maxPop: 450,
  foodMax: 900, foodPerStep: 2.2, foodEnergy: 14, foodPatches: 4, patchDrift: 0.15, patchRadius: 170,
  startEnergy: 60, maxEnergy: 220, splitEnergy: 120, maxAge: 2500,   // 12-20 調參：比 150／4000 世代快三成、三個種子都穩
  baseCost: 0.045, moveCost: 0.018, brainCost: 0.0012,
  maxSpeed: 2.6, maxTurn: 0.22, radius: 5, vision: 130,
  genesMin: 2, genesMax: 48, startGenes: 10,
  inherit: true,   // false＝對照組：小孩拿全新的隨機大腦（不遺傳），測試用來證明真的有演化
  mutWeight: 0.12, mutRewire: 0.03, mutAdd: 0.05, mutDel: 0.05, hueDrift: 7,
  mutScale: 1,     // 上帝模式「突變強度」：所有突變機率一起乘這個數
};

// ---------- 亂數（mulberry32，可存檔） ----------
export function rng(seed) {
  let s = seed >>> 0;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.state = () => s; f.set = (v) => { s = v >>> 0; };
  return f;
}
const gauss = (r) => { const u = 1 - r(), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const wrapAng = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };

// ---------- 基因與大腦 ----------
// 基因：{ s: 來源種類 0=感測器 1=神經元, si, k: 目的地 0=神經元 1=動作, ki, w: 權重 -4..4 }
export function randomGene(r) {
  return { s: r() < 0.5 ? 0 : 1, si: (r() * 128) | 0, k: r() < 0.5 ? 0 : 1, ki: (r() * 128) | 0, w: (r() * 2 - 1) * 4 };
}
export function buildBrain(genome) {
  // 1) 把編號對應到實際範圍；2) 反覆刪掉「沒有輸出給別人」的神經元（biosim4 的作法），連到它的線一起刪
  let conns = genome.map((g) => ({ s: g.s, si: g.s === 0 ? g.si % SENSORS.length : g.si % MAX_NEURONS, k: g.k, ki: g.k === 1 ? g.ki % ACTIONS.length : g.ki % MAX_NEURONS, w: g.w }));
  for (let changed = true; changed;) {
    changed = false;
    for (let n = 0; n < MAX_NEURONS; n++) {
      const feeds = conns.some((c) => c.s === 1 && c.si === n && !(c.k === 0 && c.ki === n));
      const used = conns.some((c) => (c.k === 0 && c.ki === n) || (c.s === 1 && c.si === n));
      if (used && !feeds) { conns = conns.filter((c) => !(c.k === 0 && c.ki === n) && !(c.s === 1 && c.si === n)); changed = true; }
    }
  }
  const toN = conns.filter((c) => c.k === 0), toA = conns.filter((c) => c.k === 1);
  const driven = [...new Set(toN.map((c) => c.ki))];
  return { toN, toA, driven, out: new Float32Array(MAX_NEURONS), acc: new Float32Array(MAX_NEURONS), act: new Float32Array(ACTIONS.length), size: conns.length };
}
export function think(brain, sens) {
  // 神經元：輸入加總後 tanh，輸出留到下一步（可以自己接自己＝短期記憶）
  const acc = brain.acc; acc.fill(0);
  for (const c of brain.toN) acc[c.ki] += (c.s === 0 ? sens[c.si] : brain.out[c.si]) * c.w;
  for (const n of brain.driven) brain.out[n] = Math.tanh(acc[n]);
  const act = brain.act; act.fill(0);
  for (const c of brain.toA) act[c.ki] += (c.s === 0 ? sens[c.si] : brain.out[c.si]) * c.w;
  return act;
}
function mutate(genome, r, P) {
  const g = genome.map((x) => ({ ...x }));
  for (const x of g) {
    const m = P.mutScale ?? 1;
    if (r() < P.mutWeight * m) x.w = clamp(x.w + gauss(r) * 0.6, -4, 4);
    if (r() < P.mutRewire * m) { if (r() < 0.5) x.si = (r() * 128) | 0; else x.ki = (r() * 128) | 0; }
  }
  const m2 = P.mutScale ?? 1;
  if (g.length < P.genesMax && r() < P.mutAdd * m2) g.push(randomGene(r));
  if (g.length > P.genesMin && r() < P.mutDel * m2) g.splice((r() * g.length) | 0, 1);
  return g;
}

// ---------- 空間格子（找附近的食物／生物用） ----------
class Grid {
  // 平的格子（計數排序）：每步重建一次，不會一直配置新陣列
  constructor(W, H, cell) { this.c = cell; this.cols = Math.ceil(W / cell); this.rows = Math.ceil(H / cell); const n = this.cols * this.rows; this.start = new Int32Array(n + 1); this.cnt = new Int32Array(n); this.items = []; this.ord = []; this.keys = new Int32Array(0); }
  key(x, y) { return clamp((y / this.c) | 0, 0, this.rows - 1) * this.cols + clamp((x / this.c) | 0, 0, this.cols - 1); }
  build(list) {
    const n = list.length, cnt = this.cnt, start = this.start; cnt.fill(0);
    if (this.keys.length < n) this.keys = new Int32Array(n * 2);
    const keys = this.keys;
    for (let i = 0; i < n; i++) { const k = this.key(list[i].x, list[i].y); keys[i] = k; cnt[k]++; }
    let acc = 0; for (let k = 0; k < cnt.length; k++) { start[k] = acc; acc += cnt[k]; } start[cnt.length] = acc;
    const ord = this.ord; ord.length = n; cnt.fill(0);
    for (let i = 0; i < n; i++) { const k = keys[i]; ord[start[k] + cnt[k]++] = list[i]; }
  }
  // 找最近的一個（不含 self、跳過已被吃掉的），out[0]=物件 out[1]=距離平方
  nearest(x, y, rad, self, out) {
    const c0 = clamp(((x - rad) / this.c) | 0, 0, this.cols - 1), c1 = clamp(((x + rad) / this.c) | 0, 0, this.cols - 1);
    const r0 = clamp(((y - rad) / this.c) | 0, 0, this.rows - 1), r1 = clamp(((y + rad) / this.c) | 0, 0, this.rows - 1);
    const start = this.start, ord = this.ord;
    let best = null, bd = rad * rad;
    for (let rr = r0; rr <= r1; rr++) {
      const a = start[rr * this.cols + c0], b = start[rr * this.cols + c1 + 1];   // 同一列連續的格子在 ord 裡是連續的
      for (let i = a; i < b; i++) { const o = ord[i]; if (o === self || o.gone) continue; const dx = o.x - x, dy = o.y - y, d = dx * dx + dy * dy; if (d < bd) { bd = d; best = o; } }
    }
    out[0] = best; out[1] = bd; return best;
  }
}

// ---------- 世界 ----------
export class World {
  constructor(seed = 1, opts = {}) {
    this.P = { ...DEFAULTS, ...opts };
    this.seed = seed; this.r = rng(seed);
    this.step = 0; this.nextId = 1;
    this.creatures = []; this.food = [];
    this.stats = { births: 0, deaths: 0, eaten: 0, respawns: 0, maxGen: 0, life: 0 };
    this.hist = []; this.histEvery = 100; this.hmark = [0, 0];   // 族群紀錄：每 histEvery 步記一筆，太多就減半
    this.window = { eaten: 0, life: 0 };   // 給測試用：這段期間每 1000 生物步吃到幾顆
    const P = this.P, r = this.r;
    this.patches = Array.from({ length: P.foodPatches }, () => ({ x: r() * P.W, y: r() * P.H, a: r() * Math.PI * 2 }));
    this.fg = new Grid(P.W, P.H, 40); this.cg = new Grid(P.W, P.H, 40);
    for (let i = 0; i < P.foodMax * 0.5; i++) this.addFood();
    for (let i = 0; i < P.startPop; i++) this.spawnRandom();
  }
  addFood() {
    const P = this.P, r = this.r;
    let x, y;
    if (r() < 0.8) { const p = this.patches[(r() * this.patches.length) | 0]; x = p.x + gauss(r) * P.patchRadius * 0.5; y = p.y + gauss(r) * P.patchRadius * 0.5; }
    else { x = r() * P.W; y = r() * P.H; }
    if (x < 4 || y < 4 || x > P.W - 4 || y > P.H - 4) return;
    this.food.push({ x, y, e: P.foodEnergy, gone: false });
  }
  spawnRandom() {
    const P = this.P, r = this.r;
    const genome = Array.from({ length: P.startGenes }, () => randomGene(r));
    this.creatures.push(this.make(r() * P.W, r() * P.H, genome, r() * 360, 0, 0, P.startEnergy));
    this.stats.respawns++;
  }
  make(x, y, genome, hue, gen, parent, e) {
    return { id: this.nextId++, x, y, a: this.r() * Math.PI * 2, v: 0, e, age: 0, gen, parent, hue: (hue + 360) % 360, genome, brain: buildBrain(genome), eaten: 0, kids: 0, born: this.step, sens: new Float32Array(SENSORS.length), px: x, py: y };   // px/py＝上一步的位置（畫面慢速時用來補中間畫格）
  }
  sense(c) {
    const P = this.P, s = c.sens; s.fill(0);
    const o = this._o || (this._o = [null, 0]);
    const bf = this.fg.nearest(c.x, c.y, P.vision, null, o), bd = o[1];
    if (bf) { s[0] = 1 - Math.sqrt(bd) / P.vision; s[1] = wrapAng(Math.atan2(bf.y - c.y, bf.x - c.x) - c.a) / Math.PI; }
    const bk = this.cg.nearest(c.x, c.y, P.vision, c, o), bkd = o[1];
    if (bk) {
      s[2] = 1 - Math.sqrt(bkd) / P.vision; s[3] = wrapAng(Math.atan2(bk.y - c.y, bk.x - c.x) - c.a) / Math.PI;
      const dh = Math.abs(((bk.hue - c.hue + 540) % 360) - 180); s[4] = 1 - dh / 180;
    }
    s[5] = c.e / P.maxEnergy; s[6] = c.age / P.maxAge;
    const dx = Math.cos(c.a), dy = Math.sin(c.a);
    const tx = dx > 0 ? (P.W - c.x) / dx : dx < 0 ? -c.x / dx : 1e9, ty = dy > 0 ? (P.H - c.y) / dy : dy < 0 ? -c.y / dy : 1e9;
    s[7] = 1 - clamp(Math.min(tx, ty) / P.vision, 0, 1);
    s[8] = Math.sin(c.age * 0.05); s[9] = this.r() * 2 - 1; s[10] = c.v / P.maxSpeed; s[11] = 1;
    return s;
  }
  tick() {
    const P = this.P, r = this.r;
    this.step++;
    // 食物：熱點慢慢漂移（季節感），每步長一些
    for (const p of this.patches) {
      p.a += (r() - 0.5) * 0.2; p.x = clamp(p.x + Math.cos(p.a) * P.patchDrift, 50, P.W - 50); p.y = clamp(p.y + Math.sin(p.a) * P.patchDrift, 50, P.H - 50);
      if (p.x <= 50 || p.x >= P.W - 50 || p.y <= 50 || p.y >= P.H - 50) p.a += Math.PI;
    }
    let grow = P.foodPerStep; while (grow > 0 && this.food.length < P.foodMax) { if (grow >= 1 || r() < grow) this.addFood(); grow -= 1; }
    this.fg.build(this.food);
    this.cg.build(this.creatures);
    const o = this._o || (this._o = [null, 0]);

    const born = [], er = P.radius + 3; let anyEaten = false;
    for (const c of this.creatures) {
      c.px = c.x; c.py = c.y;
      const act = think(c.brain, this.sense(c));
      c.a = wrapAng(c.a + Math.tanh(act[0]) * P.maxTurn);
      c.v = (Math.tanh(act[1]) + 1) / 2 * P.maxSpeed;
      c.x += Math.cos(c.a) * c.v; c.y += Math.sin(c.a) * c.v;
      if (c.x < P.radius || c.x > P.W - P.radius) { c.x = clamp(c.x, P.radius, P.W - P.radius); c.a = wrapAng(Math.PI - c.a); }
      if (c.y < P.radius || c.y > P.H - P.radius) { c.y = clamp(c.y, P.radius, P.H - P.radius); c.a = wrapAng(-c.a); }
      c.e -= P.baseCost + P.moveCost * c.v * c.v + P.brainCost * c.brain.size;
      c.age++;
      if (c.e < P.maxEnergy) {
        const f = this.fg.nearest(c.x, c.y, er, null, o);   // 一步最多吃一顆
        if (f) { f.gone = true; anyEaten = true; c.e = Math.min(P.maxEnergy, c.e + f.e); c.eaten++; this.stats.eaten++; this.window.eaten++; }
      }
      if (c.e >= P.splitEnergy && this.creatures.length + born.length < P.maxPop) {
        const half = c.e / 2; c.e = half; c.kids++;
        const kid = this.make(c.x + (r() - 0.5) * 8, c.y + (r() - 0.5) * 8, (P.inherit === false ? Array.from({ length: P.startGenes }, () => randomGene(r)) : mutate(c.genome, r, P)), c.hue + gauss(r) * P.hueDrift, c.gen + 1, c.id, half);
        born.push(kid); this.stats.births++; if (kid.gen > this.stats.maxGen) this.stats.maxGen = kid.gen;
      }
      this.window.life++; this.stats.life++;
    }
    if (anyEaten) this.food = this.food.filter((f) => !f.gone);
    // 死亡：能量用完或太老 → 屍體變成一顆食物
    const alive = [];
    for (const c of this.creatures) {
      if (c.e <= 0 || c.age >= P.maxAge) { this.stats.deaths++; if (this.food.length < P.foodMax) this.food.push({ x: c.x, y: c.y, e: P.foodEnergy * 0.6, gone: false }); }
      else alive.push(c);
    }
    this.creatures = alive.concat(born);
    while (this.creatures.length < P.minPop) this.spawnRandom();
    if (this.step % this.histEvery === 0) this.record();
  }
  record() {
    const st = this.stats, dl = st.life - this.hmark[1], eff = dl ? ((st.eaten - this.hmark[0]) * 1000) / dl : 0;
    this.hmark = [st.eaten, st.life];
    let g = 0; for (const c of this.creatures) g += c.genome.length;
    this.hist.push([this.step, this.creatures.length, this.food.length, st.maxGen, +eff.toFixed(2), +(g / (this.creatures.length || 1)).toFixed(2)]);
    if (this.hist.length > 400) { this.hist = this.hist.filter((_, i) => i % 2 === 1); this.histEvery *= 2; }
  }
  // ---------- 存檔／讀檔：存成純 JSON，讀回來繼續跑的結果跟沒存過一模一樣 ----------
  toJSON() {
    return { v: 1, seed: this.seed, P: this.P, step: this.step, nextId: this.nextId, rs: this.r.state(), stats: this.stats, window: this.window,
      hist: this.hist, histEvery: this.histEvery, hmark: this.hmark, patches: this.patches,
      food: this.food.map((f) => [f.x, f.y, f.e]),
      creatures: this.creatures.map((c) => ({ id: c.id, x: c.x, y: c.y, a: c.a, v: c.v, e: c.e, age: c.age, gen: c.gen, parent: c.parent, hue: c.hue, eaten: c.eaten, kids: c.kids, born: c.born,
        g: c.genome.map((x) => [x.s, x.si, x.k, x.ki, x.w]), out: Array.from(c.brain.out) })) };
  }
  static fromJSON(o) {
    if (!o || o.v !== 1) throw new Error('存檔格式不對');
    const w = Object.create(World.prototype);
    w.P = { ...DEFAULTS, ...o.P }; w.seed = o.seed; w.r = rng(0); w.r.set(o.rs);
    w.step = o.step; w.nextId = o.nextId; w.stats = { ...o.stats }; w.window = { ...o.window };
    w.hist = o.hist || []; w.histEvery = o.histEvery || 100; w.hmark = o.hmark || [w.stats.eaten, w.stats.life];
    w.patches = o.patches.map((p) => ({ ...p }));
    w.fg = new Grid(w.P.W, w.P.H, 40); w.cg = new Grid(w.P.W, w.P.H, 40);
    w.food = o.food.map(([x, y, e]) => ({ x, y, e, gone: false }));
    w.creatures = o.creatures.map((d) => {
      const genome = d.g.map(([s, si, k, ki, wt]) => ({ s, si, k, ki, w: wt })), brain = buildBrain(genome);
      brain.out.set(d.out);
      return { id: d.id, x: d.x, y: d.y, a: d.a, v: d.v, e: d.e, age: d.age, gen: d.gen, parent: d.parent, hue: d.hue, genome, brain, eaten: d.eaten, kids: d.kids, born: d.born, sens: new Float32Array(SENSORS.length), px: d.x, py: d.y };
    });
    return w;
  }
  find(id) { return this.creatures.find((c) => c.id === id) || null; }
  // ---------- 上帝模式（玩家介入；都用世界自己的亂數，存檔照樣一致） ----------
  dropFood(x, y, n = 12, rad = 26) {
    const P = this.P, r = this.r; let k = 0;
    for (let i = 0; i < n && this.food.length < P.foodMax * 1.5; i++) {
      const fx = clamp(x + gauss(r) * rad, 4, P.W - 4), fy = clamp(y + gauss(r) * rad, 4, P.H - 4);
      this.food.push({ x: fx, y: fy, e: P.foodEnergy, gone: false }); k++;
    }
    return k;
  }
  smite(x, y, rad = 110) {   // 隕石：範圍內的生物全部死掉、變成食物
    const P = this.P; let k = 0; const keep = [];
    for (const c of this.creatures) {
      if ((c.x - x) ** 2 + (c.y - y) ** 2 <= rad * rad) { k++; this.stats.deaths++; if (this.food.length < P.foodMax * 1.5) this.food.push({ x: c.x, y: c.y, e: P.foodEnergy * 0.6, gone: false }); }
      else keep.push(c);
    }
    this.creatures = keep;
    while (this.creatures.length < P.minPop) this.spawnRandom();
    return k;
  }
  clone(c, n = 8) {          // 複製：同一份基因（不突變）放在旁邊，能量給一般新生兒的量
    const P = this.P, r = this.r; let k = 0;
    for (let i = 0; i < n && this.creatures.length < P.maxPop; i++) {
      const kid = this.make(clamp(c.x + gauss(r) * 18, P.radius, P.W - P.radius), clamp(c.y + gauss(r) * 18, P.radius, P.H - P.radius), c.genome.map((x) => ({ ...x })), c.hue, c.gen, c.id, P.startEnergy);
      this.creatures.push(kid); k++;
    }
    return k;
  }
  // 點畫面：找滑鼠附近最近的一隻
  pick(x, y, rad = 14) { let best = null, bd = rad * rad; for (const c of this.creatures) { const d = (c.x - x) ** 2 + (c.y - y) ** 2; if (d < bd) { bd = d; best = c; } } return best; }
  run(n) { for (let i = 0; i < n; i++) this.tick(); }
  // 這段期間的覓食效率（每 1000 生物步吃到幾顆），讀完歸零
  takeWindow() { const w = this.window, v = w.life ? (w.eaten * 1000) / w.life : 0; this.window = { eaten: 0, life: 0 }; return v; }
  summary() {
    const n = this.creatures.length || 1;
    const avg = (f) => this.creatures.reduce((s, c) => s + f(c), 0) / n;
    return { step: this.step, pop: this.creatures.length, food: this.food.length, maxGen: this.stats.maxGen, births: this.stats.births, deaths: this.stats.deaths,
      respawns: this.stats.respawns, avgGenes: avg((c) => c.genome.length), avgSpeed: avg((c) => c.v), avgEnergy: avg((c) => c.e) };
  }
  // 雜湊：同種子要一模一樣（測試用）
  hash() { let h = 2166136261; const mix = (v) => { h ^= Math.round(v * 1000) | 0; h = Math.imul(h, 16777619); }; for (const c of this.creatures) { mix(c.x); mix(c.y); mix(c.e); mix(c.genome.length); } mix(this.food.length); return (h >>> 0).toString(16); }
}
