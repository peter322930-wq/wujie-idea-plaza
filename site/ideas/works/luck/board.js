/* 《運氣守恆》運氣盤：100 點運氣＝100 顆看得到的金色小點。首屏排成一圈慢慢轉，分配時落進六根柱子，少掉的真的會掉出去。
   只管畫，不管規則。分享卡用同一個 drawColumns()。 */
(() => {
  'use strict';
  const KEYS = LuckCore.KEYS, PER = 4, ROWS = 13;             // 每列 4 顆，最高 50 點＝13 列
  const GOLD = '#c69743', STAR = '#f8e6c5', RED = '#b5493a';
  const dot = (g, x, y, r, c, a) => { g.globalAlpha = a; g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill(); };

  /** 靜態版（分享卡）：在 x,y,w,h 裡畫六根柱子 */
  function drawColumns(g, scores, x, y, w, h, top) {
    const cw = w / 6, gap = Math.min(cw / (PER + 0.9), h / ROWS), r = gap * 0.36;
    KEYS.forEach((k, c) => {
      const cx = x + cw * (c + 0.5);
      for (let i = 0; i < ROWS * PER - 2; i++) {
        const px = cx + (i % PER - (PER - 1) / 2) * gap, py = y + h - gap * (Math.floor(i / PER) + 0.5);
        if (i < scores[k]) dot(g, px, py, r, k === top ? STAR : GOLD, 1); else dot(g, px, py, r * 0.4, GOLD, 0.16);
      }
    });
    g.globalAlpha = 1;
  }

  function create(cv, onLand) {
    const g = cv.getContext('2d'), J = WJ.juice.create({ shakePx: 9, max: 160 }), calm = J.calm;
    const cols = {}; KEYS.forEach((k) => { cols[k] = []; });
    let pool = [], dead = [], mode = 'ring', t = 0, hot = null, struck = null, strike = 0;
    const rnd = Math.random;
    const mk = (x, y) => ({ x, y, vx: 0, vy: 0, wait: 0, red: false, land: false });
    for (let i = 0; i < 100; i++) pool.push(mk(0, 0));
    let first = true;
    const view = WJ.canvas.fit(cv, { onFit: () => { first = true; } });
    const geo = () => { const cw = view.w / 6, gap = Math.min(cw / (PER + 0.9), (view.h - 6) / ROWS); return { cw, gap, r: gap * 0.36 }; };

    /** 每顆該去哪裡 */
    function home(d, k, i, G) {
      if (k) { const c = KEYS.indexOf(k); return [G.cw * (c + 0.5) + (i % PER - (PER - 1) / 2) * G.gap, view.h - 3 - G.gap * (Math.floor(i / PER) + 0.5)]; }
      if (mode === 'ring') {                                   // 首屏：向日葵排列，慢慢轉
        const R = Math.min(view.w, view.h) * 0.47, a = i * 2.39996 + t * 0.12, q = R * Math.sqrt((i + 0.6) / 100) * (1 + 0.02 * Math.sin(t * 0.9 + i * 0.35));
        return [view.w / 2 + Math.cos(a) * q, view.h / 2 + Math.sin(a) * q];
      }
      const per = Math.min(34, Math.floor(view.w / G.gap) - 1), n = pool.length, row = Math.floor(i / per), inRow = Math.min(per, n - row * per);   // 還沒分配的：漂在最上面
      return [view.w / 2 + (i % per - (inRow - 1) / 2) * G.gap, G.gap * (row + 0.7) + (calm ? 0 : Math.sin(t * 1.6 + i * 0.7) * 1.6)];
    }

    /** 設定六項各幾顆。o：{ pool: 沒分配的留在上面（分配階段）, over: 多出 100 的顆數（畫成紅色）, strike: 大反轉 } */
    function set(scores, o = {}) {
      const free = [];
      for (const k of KEYS) while (cols[k].length > scores[k]) { const d = cols[k].pop(); d.from = k; free.push(d); }
      const need = KEYS.reduce((n, k) => n + Math.max(0, scores[k] - cols[k].length), 0);
      let n = 0;
      for (const k of KEYS) while (cols[k].length < scores[k]) {
        const G = geo();
        let d = o.pool ? pool.pop() || free.pop() : null;      // 分配階段：先拿上面沒分配的
        if (!d) { d = mk(G.cw * (KEYS.indexOf(k) + 0.5) + (rnd() - 0.5) * G.cw * 0.5, -8 - rnd() * 14); }
        d.wait = calm ? 0 : Math.min(0.5, n * (need > 12 ? 0.006 : 0.06)); d.land = need <= 12; d.red = false; cols[k].push(d); n++;
      }
      if (o.pool) { const want = Math.max(0, 100 - KEYS.reduce((a, k) => a + scores[k], 0)); while (pool.length < want && free.length) pool.push(free.pop()); while (pool.length < want) pool.push(mk(view.w / 2, -8)); while (pool.length > want) pool.pop(); }
      let over = o.over || 0;
      for (const k of KEYS) cols[k].forEach((d) => { d.red = false; });
      if (over && o.last) for (let i = cols[o.last].length - 1; i >= 0 && over > 0; i--, over--) cols[o.last][i].red = true;
      for (const d of free) {                                  // 少掉的：真的掉出去
        d.life = 0; d.red = true;
        d.vx = (rnd() - 0.5) * (o.strike ? 420 : 70); d.vy = o.strike ? -120 - rnd() * 260 : -40 - rnd() * 40; dead.push(d);
      }
      if (o.strike) { const G = geo(), c = KEYS.indexOf(o.strike); strike = 1; struck = o.strike; J.stop(0.09); J.shake(0.8); J.kick(0.5); J.buzz([40, 30, 70]); J.ring(G.cw * (c + 0.5), view.h - 3 - G.gap * Math.ceil(cols[o.strike].length / PER), { r: 90, w: 5, color: RED, life: 0.5 }); }
    }

    WJ.canvas.loop((real) => {
      const dt = J.step(real), G = geo(); t += real;
      const move = (d, k, i) => {
        const [x, y] = home(d, k, i, G);
        if (first || calm) { d.x = x; d.y = y; d.vx = d.vy = 0; d.wait = 0; return; }
        if (d.wait > 0) { d.wait -= dt; return; }
        for (let left = dt; left > 1e-5; left -= 1 / 120) { const h = Math.min(left, 1 / 120), s = mode === 'ring' && !k ? 40 : 150, c = mode === 'ring' && !k ? 11 : 20; d.vx += ((x - d.x) * s - d.vx * c) * h; d.vy += ((y - d.y) * s - d.vy * c) * h; d.x += d.vx * h; d.y += d.vy * h; }
        if (d.land && Math.abs(d.y - y) < 3) { d.land = false; J.ring(d.x, d.y, { r: 12, w: 1.6, color: STAR, life: 0.25 }); if (onLand) onLand(k, i); }
      };
      pool.forEach((d, i) => move(d, null, i)); for (const k of KEYS) cols[k].forEach((d, i) => move(d, k, i));
      first = false;
      for (const d of dead) { d.life += dt; d.vy += 760 * dt; d.x += d.vx * dt; d.y += d.vy * dt; }
      dead = dead.filter((d) => d.life < (calm ? 0 : 0.9)); strike = Math.max(0, strike - real * 0.9);
      view.apply(g); g.clearRect(0, 0, view.w, view.h); J.begin(g, view.w / 2, view.h);
      if (mode !== 'ring') KEYS.forEach((k, c) => {            // 底座的淡淡刻度，看得出還能放多少
        const max = mode === 'pick' ? 40 : 50;
        for (let i = cols[k].length; i < max; i++) dot(g, G.cw * (c + 0.5) + (i % PER - (PER - 1) / 2) * G.gap, view.h - 3 - G.gap * (Math.floor(i / PER) + 0.5), G.r * 0.34, GOLD, 0.17);
      });
      pool.forEach((d, i) => dot(g, d.x, d.y, mode === 'ring' ? G.r * 1.02 : G.r * 0.86, i % 9 === 4 ? STAR : GOLD, mode === 'ring' ? 0.55 + 0.45 * Math.sin(t * 0.8 + i * 1.7) ** 2 : 0.75));
      for (const k of KEYS) {
        const warn = k === hot && mode === 'year', hit = k === struck && strike > 0.35;
        cols[k].forEach((d) => { const j = warn && !calm ? Math.sin(t * 34 + d.y) * 0.7 : 0; dot(g, d.x + j, d.y, G.r, d.red ? RED : hit || warn ? '#d9674f' : GOLD, d.wait > 0 && d.y < 0 ? 0 : 1); });
      }
      dead.forEach((d) => dot(g, d.x, d.y, G.r, RED, Math.max(0, 1 - d.life / 0.9)));
      g.globalAlpha = 1; J.draw(g); J.end(g);
    });
    return { set, setMode(m) { mode = m; }, setHot(k) { hot = k; }, refit: () => view.refit(), J };
  }
  window.LuckBoard = { create, drawColumns };
})();
