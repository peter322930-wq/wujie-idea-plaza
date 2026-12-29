/* 無界共用庫・畫布包（window.WJ.canvas）：畫布自適應（寬度＋高解析度螢幕）、螢幕座標轉遊戲座標、主迴圈（限 60 格、切分頁暫停）。
   可以單獨載入，不需要基礎包。
   用法與規則：wujie-site\ideas\lib\LIBRARY.md；測試：node wujie-site\shared_lib\test_lib.mjs */
(() => {
  'use strict';
  const WJ = window.WJ = window.WJ || {};

  /** 純計算（測試用得到）：容器大小 → 畫布顯示大小、實際像素、縮放。
      o：{ w,h（遊戲座標大小，不給＝跟顯示大小一樣）, boxW, boxH, dpr, maxDpr=2, maxW, minW=120, maxH, maxPixels=4e6 } */
  function layout(o) {
    const fixed = o.w > 0 && o.h > 0;
    let cssW, cssH;
    if (fixed) {
      cssW = o.boxW;
      if (o.maxW) cssW = Math.min(cssW, o.maxW);
      if (o.maxH) cssW = Math.min(cssW, o.maxH * o.w / o.h);
      cssW = Math.max(o.minW || 120, Math.floor(cssW));
      cssH = Math.round(cssW * o.h / o.w);
    } else {
      cssW = Math.max(1, Math.floor(o.boxW)); cssH = Math.max(1, Math.floor(o.boxH));
    }
    let dpr = Math.min(o.dpr || 1, o.maxDpr || 2);
    const maxPx = o.maxPixels || 4e6;   // 手機高解析度螢幕＋大畫布會很燙：總像素超過上限就降解析度
    if (cssW * cssH * dpr * dpr > maxPx) dpr = Math.sqrt(maxPx / (cssW * cssH));
    const pxW = Math.max(1, Math.round(cssW * dpr)), pxH = Math.max(1, Math.round(cssH * dpr));
    const w = fixed ? o.w : cssW, h = fixed ? o.h : cssH;
    return { fixed, w, h, cssW, cssH, pxW, pxH, dpr, scale: pxW / w };
  }

  /** 讓畫布跟著容器大小和螢幕解析度調整。
      opt：{ w,h：遊戲座標大小（固定比例；不給＝畫布填滿自己的 CSS 大小，座標＝CSS 像素）
             box：量寬度用的元素（預設畫布的上一層）, maxW, minW, maxH（數字或回傳數字的函式，例如 () => innerHeight - 150）
             maxDpr（預設 2）, maxPixels（預設 400 萬）, onFit(view)：每次大小變了呼叫（重畫背景快取放這裡）
             heightRefit：手機上高度變了也要重排（預設不要，見下面） }
      回傳 view：{ w,h,cssW,cssH,dpr,scale, apply(ctx), toWorld(事件), refit(), stop() }
      畫圖前呼叫 view.apply(ctx)，之後一律用遊戲座標畫。 */
  function fit(cv, opt = {}) {
    const box = opt.box || cv.parentElement || cv;
    const view = { w: 0, h: 0, cssW: 0, cssH: 0, dpr: 1, scale: 1 };
    const inner = (el) => {
      const cs = getComputedStyle(el);
      return el.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
    };
    function refit() {
      const fixed = opt.w > 0 && opt.h > 0;
      const L = layout({
        w: opt.w, h: opt.h,
        boxW: fixed ? inner(box) : cv.clientWidth, boxH: cv.clientHeight,
        dpr: window.devicePixelRatio || 1, maxDpr: opt.maxDpr, maxW: opt.maxW, minW: opt.minW,
        maxH: typeof opt.maxH === 'function' ? opt.maxH() : opt.maxH, maxPixels: opt.maxPixels,
      });
      if (L.pxW === cv.width && L.pxH === cv.height && L.cssW === view.cssW && L.cssH === view.cssH) return view;   // 沒變就不動（改 width 會清空畫布）
      if (L.fixed) { cv.style.width = L.cssW + 'px'; cv.style.height = L.cssH + 'px'; }
      cv.width = L.pxW; cv.height = L.pxH;
      Object.assign(view, { w: L.w, h: L.h, cssW: L.cssW, cssH: L.cssH, dpr: L.dpr, scale: L.scale });
      if (opt.onFit) opt.onFit(view);
      return view;
    }
    view.apply = (ctx) => { ctx.setTransform(view.scale, 0, 0, view.scale, 0, 0); return ctx; };
    /** 滑鼠／觸控事件（要有 clientX、clientY）→ 遊戲座標 */
    view.toWorld = (e) => {
      const r = cv.getBoundingClientRect();
      return { x: (e.clientX - r.left) / r.width * view.w, y: (e.clientY - r.top) / r.height * view.h };
    };
    view.refit = refit;
    // 手機：網址列收起／彈出、鍵盤跳出來只會改高度，這時重排會讓畫面忽大忽小、把下面的按鈕擠出去（夾湯圓 12-23 踩過）。
    // 所以觸控裝置＋固定比例時，只有寬度變了（轉向）才自動重排；要強制重排自己呼叫 view.refit()。heightRefit:true 可以關掉這個保護。
    const touchOnly = !!(window.matchMedia && window.matchMedia('(hover: none)').matches);
    let lastW = -1;
    const auto = () => {
      if (opt.w > 0 && touchOnly && !opt.heightRefit) { const bw = inner(box); if (bw === lastW) return; lastW = bw; }
      refit();
    };
    let ro = null;
    if (typeof ResizeObserver !== 'undefined') { ro = new ResizeObserver(auto); ro.observe(opt.w > 0 ? box : cv); }
    window.addEventListener('resize', auto);
    view.stop = () => { if (ro) ro.disconnect(); window.removeEventListener('resize', auto); };
    if (opt.w > 0) lastW = inner(box);
    refit();
    return view;
  }

  /** 純計算（測試用得到）：決定這一格要不要跑、跑多久。tick(毫秒時間) 回傳秒數，-1＝這格跳過。
      限格的算法跟引擎 wujie_engine\wj\power.js 同一套（120Hz 螢幕不會跑兩倍、144Hz 不會掉成 72）。 */
  function ticker(opt = {}) {
    const fps = opt.fps || 60, maxDt = opt.maxDt || 0.05, gap = 1000 / fps;
    let last = -1, mark = -Infinity;
    return {
      tick(t) {
        if (t - mark < gap - 3) return -1;
        mark = mark === -Infinity ? t : Math.max(mark + gap, t - gap);
        const dt = last < 0 ? 1 / fps : Math.min((t - last) / 1000, maxDt);   // maxDt：卡頓或剛回來時不會一步跳太遠
        last = t;
        return dt;
      },
      reset() { last = -1; mark = -Infinity; },
    };
  }

  /** 主迴圈：step(dt 秒, t 毫秒)。切到別的分頁會自動停，回來接著跑（不會補跑中間的時間）。
      opt：{ fps=60, maxDt=0.05, onPause(), onResume(), autostart=true }
      回傳 { start(), stop(), pause(是否暫停), running } */
  function loop(step, opt = {}) {
    const tk = ticker(opt);
    let id = 0, alive = false, held = false;
    const frame = (t) => {
      id = requestAnimationFrame(frame);
      const dt = tk.tick(t);
      if (dt >= 0) step(dt, t);
    };
    const run = () => { if (alive && !held && !document.hidden && !id) { tk.reset(); id = requestAnimationFrame(frame); } };
    const halt = () => { if (id) { cancelAnimationFrame(id); id = 0; } };
    const vis = () => {
      if (!alive || held) return;
      if (document.hidden) { halt(); if (opt.onPause) opt.onPause(); } else { if (opt.onResume) opt.onResume(); run(); }
    };
    const api = {
      start() { if (alive) return api; alive = true; document.addEventListener('visibilitychange', vis); run(); return api; },
      stop() { alive = false; halt(); document.removeEventListener('visibilitychange', vis); return api; },
      pause(on = true) { held = !!on; if (held) halt(); else run(); return api; },
      get running() { return !!id; },
    };
    if (opt.autostart !== false) api.start();
    return api;
  }

  WJ.canvas = { layout, fit, ticker, loop };
})();
