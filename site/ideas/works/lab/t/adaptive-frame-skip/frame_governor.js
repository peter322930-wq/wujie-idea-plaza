// 自適應降幀（重寫版）：觀察 stripe.com 首頁動畫的渲染排程後自己寫的，沒有沿用原始碼。
// 用法：
//   const gov = new FrameGovernor();
//   gov.add((elapsedMs) => draw(elapsedMs));   // 可以加好幾個動畫，共用同一個 requestAnimationFrame
//   gov.onLevel = (lv) => console.log('降幀等級', lv);
// 原理：
//   1. 先量 12 幀估出螢幕更新率（60／120／144Hz…）。
//   2. 之後每 24 幀算一次實際 FPS（去掉最慢的 2 幀，避免一次 GC 卡頓就降級）。
//   3. 實際 FPS 比更新率低超過 10% → 等級 +1（最多 3）；追上了 → 等級 -1。
//   4. 等級 n 的意思是「每 n+1 幀才真的畫一次」，CPU/GPU 負擔直接砍半、砍到 1/4。
//   5. 分頁切走（document.hidden）就整個停掉，回來時時間從暫停處接著走，動畫不會跳一大段。
export class FrameGovernor {
  constructor({ maxLevel = 3, tolerance = 0.1 } = {}) {
    this.maxLevel = maxLevel; this.tolerance = tolerance;
    this.loops = new Set(); this.level = 0; this.onLevel = null;
    this.samples = []; this.refresh = 0; this.last = 0; this.elapsed = 0; this.raf = 0; this.count = 0; this.good = 0;
    this._tick = this._tick.bind(this);
    document.addEventListener('visibilitychange', () => document.hidden ? this.stop() : this.start());
    this.start();
  }
  add(fn) { this.loops.add(fn); return () => this.loops.delete(fn); }
  start() { if (!this.raf && !document.hidden) { this.last = performance.now(); this.raf = requestAnimationFrame(this._tick); } }
  stop() { cancelAnimationFrame(this.raf); this.raf = 0; this.samples = []; }
  _tick(now) {
    this.raf = requestAnimationFrame(this._tick);
    const dt = now - this.last; this.last = now;
    this.elapsed += Math.min(dt, 100);            // 單幀最多算 100ms，暫停／卡頓後不會暴衝
    this.samples.push(dt);
    if (!this.refresh) {                            // 階段 1：估更新率
      if (this.samples.length >= 12) { this.refresh = 1000 / median(this.samples); this.samples = []; }
      return;
    }
    if (++this.count % (this.level + 1) === 0) for (const fn of this.loops) fn(this.elapsed, this.level);
    if (this.samples.length >= 24) {                // 階段 2：每 24 幀檢查一次
      const s = this.samples.slice().sort((a, b) => a - b); s.splice(-2);
      const fps = 1000 / (s.reduce((a, b) => a + b, 0) / s.length);
      const gap = this.refresh - fps;
      let lv = this.level;
      // 原站只在 fps 超過估計值才恢復（幾乎不會發生，降了就很難升回來）。
      // 這裡改成：連續 3 次檢查都接近滿速才升回一級，避免上下抖動。
      if (gap > this.tolerance * this.refresh) { lv = Math.min(lv + 1, this.maxLevel); this.good = 0; }
      else if (gap < 0.02 * this.refresh && lv > 0 && ++this.good >= 3) { lv -= 1; this.good = 0; }
      if (lv !== this.level) { this.level = lv; this.onLevel && this.onLevel(lv, fps, this.refresh); }
      this.samples = [];
    }
  }
}
function median(a) { const s = a.slice().sort((x, y) => x - y); return s[s.length >> 1]; }
