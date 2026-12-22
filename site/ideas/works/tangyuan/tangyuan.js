/* 夾湯圓（2026-12-22 冬至）：碗裡三顆湯圓會浮浮沉沉，用筷子夾起來送到嘴邊咬一口，另一半會掉回湯裡；三顆都吃完過關。
   全部在瀏覽器裡算，不上傳任何東西。畫面是 360x560 的座標，依螢幕寬度縮放。
   美術全部用 canvas 畫（暖色柔光：米色窗光、木桌、透白瓷碗、清澈的薑湯），沒有用任何圖檔。 */
(() => {
  'use strict';
  const T = (k, ...a) => (window.wjT ? window.wjT(k, ...a) : k.replace(/\{(\d+)\}/g, (_, i) => (a[i] === undefined ? '' : String(a[i]))));
  const $ = s => document.querySelector(s);
  const cv = $('#game'); const ctx = cv.getContext('2d');
  const W = 360; const H = 560; const TABLE = 318; // 桌面和牆的交界
  const MOUTH = { x: 180, y: 124, r: 38 };
  const BOWL = { cx: 180, rim: 292, rx: 158, ry: 168 }; const SURF = 326; // 湯面
  const R = 30; const G = 700; const TIP = 5; const GAP_OPEN = 2 * R + 30;
  const KAI = "'Kaiti TC','BiauKai','DFKai-SB','Noto Serif TC','Songti TC',serif";
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rnd = (a, b) => a + Math.random() * (b - a);

  // 湯底（2026-12-23 主人：可以換湯底、湯底會改變浮力）。真實密度：油約 0.92、茶約 1.0、海水約 1.03、水銀 13.5（水＝1），遊戲裡誇大成手感。
  //   k＝浮力倍率（越大越浮）、visc＝黏度（越大動得越慢）、osc＝自己浮浮沉沉的幅度、slip＝離開湯之後有多滑、wave＝湯面波浪高度、slosh＝把湯圓左右推的力、
  //   veil＝蓋在湯圓上的湯有多不透明、top／bot／far／drop＝湯的顏色、steam＝熱氣濃度、bub＝有沒有小氣泡
  const SOUPS = {
    ginger: { name: '薑湯', tip: '原本的甜湯，湯圓浮浮沉沉。', k: 1, visc: 1, osc: 0.2, slip: 1, wave: 1.4, slosh: 0, veil: 0.3, top: '243,214,150', bot: '219,164,82', far: '#f6e6bb', drop: '238,196,112', steam: 1, bub: 1 },
    oil: { name: '油', tip: '油比水輕，湯圓會沉到碗底；又黏又滑，夾起來更容易掉。', k: 0.8, visc: 2.2, osc: 0.2, slip: 1.8, wave: 0.7, slosh: 0, veil: 0.36, top: '250,216,96', bot: '226,170,44', far: '#fbe9a4', drop: '246,206,88', steam: 0.35, bub: 1 },
    mercury: { name: '水銀', tip: '水銀非常重，湯圓整顆浮在上面彈來彈去。真的水銀有毒，只能在遊戲裡玩。', k: 5, visc: 1.5, osc: 0.2, slip: 0.3, wave: 0.8, slosh: 0, veil: 0.97, top: '216,220,226', bot: '126,132,146', far: '#eef0f3', drop: '198,202,210', steam: 0, bub: 0 },
    blacktea: { name: '紅茶', tip: '浮力跟水差不多，但顏色深，湯圓沉下去就看不清楚。', k: 1, visc: 1, osc: 0.2, slip: 1, wave: 1.4, slosh: 0, veil: 0.74, top: '178,76,42', bot: '112,38,20', far: '#c9825a', drop: '160,66,34', steam: 1, bub: 1 },
    sea: { name: '海水', tip: '海水有鹽，湯圓比較浮；浪大，會被推著左右晃。', k: 1.1, visc: 1, osc: 0.3, slip: 1, wave: 4, slosh: 200, veil: 0.42, top: '124,198,216', bot: '36,114,152', far: '#c4e6ec', drop: '124,198,216', steam: 0, bub: 1 },
    greentea: { name: '綠茶', tip: '浮力跟水差不多，又清又平靜，最好夾。', k: 1, visc: 1, osc: 0.1, slip: 1, wave: 0.9, slosh: 0, veil: 0.22, top: '208,224,142', bot: '152,182,86', far: '#e6efc0', drop: '180,202,112', steam: 1, bub: 1 }
  };
  let S = SOUPS.ginger; let soupId = 'ginger';

  let balls, st, parts, pops, ripples, last = 0, scale = 1, bgCv = null;
  const stick = { tx: 180, ty: 230, x: 180, y: 230, vx: 0, vy: 0, gap: GAP_OPEN, pinch: false, held: null, q: 1, slip: 0, jab: 0, jabHit: false, cool: 0, skew: false, drip: 0 };

  function reset () {
    const mk = (x, pink, i) => ({ x, y: SURF + 14, vx: 0, vy: 0, rot: rnd(0, 6), vr: 0, half: false, eaten: false, color: pink ? '#f8ccd3' : '#fbf3e6', edge: pink ? '#e3a0ad' : '#e2cfb5', fill: pink ? '#b5773c' : '#2a211c', dot: pink ? '#d9a468' : '#55443a', ph: i * 2.1 + rnd(0, 1), w: rnd(0.55, 0.9), base: rnd(1.04, 1.1), wet: 1, bite: 0 });
    balls = [mk(104, false, 0), mk(180, true, 1), mk(256, false, 2)];
    st = { t: 0, started: false, done: false, slips: 0, bites: 0, time: 0 };
    parts = []; pops = []; ripples = [];
    Object.assign(stick, { held: null, slip: 0, pinch: false, jab: 0, cool: 0, skew: false, gap: GAP_OPEN });
    $('#win').hidden = true;
  }

  // ---------- 聲音（第一次碰畫面才建立）
  let ac = null;
  function beep (f0, f1, dur, vol, type) {
    try {
      if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
      const o = ac.createOscillator(); const g = ac.createGain(); const t = ac.currentTime;
      o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + dur + 0.02);
    } catch (_) {}
  }
  const sPlop = () => beep(420, 110, 0.16, 0.12);
  const sBite = () => { beep(180, 90, 0.09, 0.16, 'square'); setTimeout(() => beep(150, 70, 0.1, 0.14, 'square'), 90); };
  const sSlip = () => beep(700, 260, 0.12, 0.06, 'triangle');
  const sWin = () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => beep(f, f, 0.22, 0.12, 'triangle'), i * 130));

  const pop = (text, x, y) => { pops.push({ text, x: clamp(x, 70, W - 70), y, t: 0 }); if (pops.length > 3) pops.shift(); };
  const ripple = x => { ripples.push({ x, t: 0 }); if (ripples.length > 8) ripples.shift(); };
  function splash (x, n, power) {
    for (let i = 0; i < n; i++) parts.push({ x: x + rnd(-10, 10), y: SURF, vx: rnd(-90, 90) * power, vy: rnd(-260, -90) * power, t: 0, r: rnd(1.5, 3.2), c: `rgba(${S.drop},.95)` });
    ripple(x);
  }
  const pr = b => (b.half ? R * 0.8 : R);
  const sub = b => clamp((b.y + pr(b) - SURF) / (2 * pr(b)), 0, 1);

  // ---------- 物理
  function stepBall (b, dt) {
    const s = sub(b); const wasAir = b._s === 0;
    const buoy = ((b.half ? b.base - 0.06 : b.base) + S.osc * Math.sin(st.t * b.w + b.ph)) * S.k; // 浮力慢慢變 → 一下浮起來、一下沉下去；湯底越重越浮
    b.vy += G * (1 - buoy * s) * dt;
    if (S.slosh) b.vx += S.slosh * Math.sin(st.t * 1.3) * s * dt; // 海浪把泡在湯裡的湯圓左右推
    const drag = 1 - Math.min(0.9, (0.25 + 3.4 * s * S.visc) * dt);
    b.vx *= drag; b.vy *= drag;
    b.x += b.vx * dt; b.y += b.vy * dt;
    b.vr += (b.vx * 0.02 - b.vr) * Math.min(1, 4 * dt); b.rot += b.vr * dt * 3;
    if (wasAir && s > 0 && b.vy > 120) { splash(b.x, 9, clamp(b.vy / 420, 0.5, 1.3)); sPlop(); }
    b._s = s; b.wet = s > 0.3 ? 1 : Math.max(0, b.wet - 0.7 * dt);
    wall(b);
  }
  function wall (b) {
    const p = pr(b); const a = BOWL.rx - p - 3; const c = BOWL.ry - p - 3;
    if (b.y > BOWL.rim) {
      const nx = (b.x - BOWL.cx) / a; const ny = (b.y - BOWL.rim) / c; const d = nx * nx + ny * ny;
      if (d > 1) {
        const k = 1 / Math.sqrt(d); b.x = BOWL.cx + (b.x - BOWL.cx) * k; b.y = BOWL.rim + (b.y - BOWL.rim) * k;
        let gx = nx / a; let gy = ny / c; const gl = Math.hypot(gx, gy) || 1; gx /= gl; gy /= gl;
        const vn = b.vx * gx + b.vy * gy; if (vn > 0) { b.vx -= 1.25 * vn * gx; b.vy -= 1.25 * vn * gy; }
      }
    } else if (Math.abs(b.x - BOWL.cx) > a) { b.x = BOWL.cx + Math.sign(b.x - BOWL.cx) * a; b.vx *= -0.3; }
    if (b.y < -60) { b.y = -60; b.vy = 0; }
  }
  function collide () {
    const live = balls.filter(b => !b.eaten && b !== stick.held);
    for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) {
      const p = live[i]; const q = live[j]; const dx = q.x - p.x; const dy = q.y - p.y; const d = Math.hypot(dx, dy) || 0.01; const m = pr(p) + pr(q);
      if (d >= m) continue;
      const nx = dx / d; const ny = dy / d; const o = (m - d) / 2;
      p.x -= nx * o; p.y -= ny * o; q.x += nx * o; q.y += ny * o;
      const rv = (q.vx - p.vx) * nx + (q.vy - p.vy) * ny;
      if (rv < 0) { const k = -rv * 0.6; p.vx -= nx * k; p.vy -= ny * k; q.vx += nx * k; q.vy += ny * k; }
    }
  }
  const tips = () => { const j = stick.jab > 0 ? 30 * Math.sin(Math.PI * (1 - stick.jab / 0.16)) : 0; return [{ x: stick.x - stick.gap / 2, y: stick.y + j }, { x: stick.x + stick.gap / 2, y: stick.y + j }]; };

  function drop (why) {
    const b = stick.held; if (!b) return;
    b.vx = stick.vx * 0.5; b.vy = stick.vy * 0.5; b._s = sub(b) > 0 ? 1 : 0;
    stick.held = null; stick.skew = false; stick.cool = 0.35;
    if (why) { st.slips++; pop(why, b.x, b.y - 40); sSlip(); }
  }
  function grab (b, q, skew) {
    stick.held = b; stick.q = q; stick.slip = 0; stick.skew = !!skew; b.bite = 0;
    if (!st.started) st.started = true;
  }

  function stepStick (dt) {
    const ox = stick.x; const oy = stick.y;
    const tremor = stick.held ? 1.1 : 0.5; // 手會微微抖
    stick.x += (stick.tx + Math.sin(st.t * 11) * tremor - stick.x) * Math.min(1, 16 * dt);
    stick.y += (stick.ty + Math.cos(st.t * 13) * tremor - stick.y) * Math.min(1, 16 * dt);
    stick.vx = (stick.x - ox) / dt; stick.vy = (stick.y - oy) / dt;
    stick.cool = Math.max(0, stick.cool - dt);
    if (stick.jab > 0) {
      stick.jab = Math.max(0, stick.jab - dt);
      if (!stick.jabHit && stick.jab < 0.08) { stick.jabHit = true; jabHit(); }
    }
    const b = stick.held;
    if (b) {
      // 夾著：速度越快、夾得越偏、剛出湯越濕，就越容易滑掉
      const spd = Math.hypot(stick.vx, stick.vy);
      let rate = 0.05 + (1 - stick.q) * 0.34 + (spd / 470) ** 2 + 0.22 * S.slip * b.wet * (sub(b) > 0.4 ? 0 : 1);
      if (sub(b) > 0.5) rate *= 0.5; if (stick.skew) rate *= 1.5;
      stick.slip += rate * dt;
      const p = pr(b);
      b.x = stick.x; b.y = stick.y + (stick.skew ? p * 0.35 : 0) + stick.slip * p * 0.95; b.vx = b.vy = 0;
      if (b.half) { const d = ((Math.PI - 0.5 - b.rot) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI; b.rot += d * Math.min(1, 7 * dt); } else b.rot += stick.vx * dt * 0.01; // 半顆夾起來時，咬過的那面慢慢轉成朝左下（看得到餡）
      b.wet = sub(b) > 0.3 ? 1 : Math.max(0, b.wet - 0.7 * dt);
      stick.drip -= dt; // 剛出湯會滴湯
      if (b.wet > 0.12 && b.y + p < SURF - 6 && stick.drip <= 0) { stick.drip = rnd(0.16, 0.4); parts.push({ x: b.x + rnd(-5, 5), y: b.y + p - 2, vx: 0, vy: 30, t: 0, r: 2.3, c: `rgba(${S.drop},.95)`, drop: true }); }
      if (!stick.skew && !stick.pinch) return drop(null);
      if (stick.skew && stick.pinch) return drop(null); // 插著的時候按「夾」＝甩掉
      if (stick.slip >= 1) return drop(T('啊，滑掉了！'));
      // 送到嘴邊停一下就咬
      if (Math.hypot(b.x - MOUTH.x, b.y - MOUTH.y) < MOUTH.r + 6) { b.bite += dt; if (b.bite > 0.32) bite(b); } else b.bite = 0;
      return;
    }
    // 沒夾著：筷子尖會把湯圓推開；兩根夾在「中間」才夾得住，夾偏了會被擠出去
    const goal = stick.jab > 0 ? 8 : stick.pinch ? 6 : GAP_OPEN;
    const [L, Rt] = tips();
    let blocked = false;
    for (const q of balls) {
      if (q.eaten) continue;
      const p = pr(q);
      if (stick.jab <= 0) for (const t of [L, Rt]) { // 戳的那一瞬間不推（不然合起來的筷尖會把湯圓推正，變成怎麼戳都中）
        const dx = q.x - t.x; const dy = q.y - t.y; const d = Math.hypot(dx, dy) || 0.01;
        if (d < p + TIP) { const o = p + TIP - d; q.x += dx / d * o * 0.6; q.y += dy / d * o * 0.6; q.vx += dx / d * o * 9 + stick.vx * 0.04; q.vy += dy / d * o * 9 + stick.vy * 0.04; }
      }
      if (!stick.pinch || stick.cool > 0 || stick.jab > 0) continue;
      const dl = Math.hypot(q.x - L.x, q.y - L.y); const dr = Math.hypot(q.x - Rt.x, q.y - Rt.y);
      if (dl <= p + TIP + 3 && dr <= p + TIP + 3 && L.x < q.x && q.x < Rt.x) {
        const off = (stick.y - q.y) / p; // 筷子尖在湯圓中線的上面(-)或下面(+)
        if (Math.abs(off) < 0.42) { grab(q, clamp(1 - Math.abs(off) / 0.42 * 0.6 - Math.abs(q.x - stick.x) / p * 0.5, 0.15, 1), false); blocked = true; break; }
        q.vy += -Math.sign(off || 1) * 300; q.vx += rnd(-140, 140); stick.cool = 0.45; st.slips++; if (!st.started) st.started = true;
        pop(T('夾偏了，滑走了！'), q.x, q.y - 44); sSlip();
      }
    }
    if (!blocked) stick.gap += clamp(goal - stick.gap, -430 * dt, 520 * dt);
  }
  function jabHit () {
    if (stick.held) return;
    const J = { x: stick.x, y: stick.y + 30 };
    for (const q of balls) {
      if (q.eaten) continue;
      const p = pr(q); const d = Math.hypot(q.x - J.x, q.y - J.y);
      if (d > p + 6) continue;
      const hx = (J.x - q.x) / p;
      if (!st.started) st.started = true;
      if (Math.abs(hx) < 0.26 && J.y < q.y + p * 0.3) { grab(q, 0.5, true); pop(T('戳中了！'), q.x, q.y - 44); return; }
      q.vy += 330; q.vx += -Math.sign(hx || 1) * (120 + 200 * Math.abs(hx)); q.vr += -hx * 6; // 戳歪了：湯圓滾開、沉下去
      if (q.y - p < SURF + 10) splash(q.x, 5, 0.7);
      return;
    }
  }
  function bite (b) {
    sBite(); st.bites++;
    for (let i = 0; i < 8; i++) parts.push({ x: MOUTH.x + rnd(-14, 14), y: MOUTH.y + rnd(-6, 10), vx: rnd(-80, 80), vy: rnd(-60, 120), t: 0, r: rnd(1.5, 3), c: b.color });
    if (window.wjUsed) { try { window.wjUsed(); } catch (_) {} }
    if (!b.half) {
      b.half = true; b.rot = Math.PI; stick.held = null; stick.skew = false; stick.cool = 0.5;
      b.vx = rnd(-50, 50); b.vy = 40; b._s = 0; b.bite = 0;
      pop(T('咬了一口，另一半掉回去了'), MOUTH.x, MOUTH.y + 70);
    } else {
      b.eaten = true; stick.held = null; stick.skew = false;
      const left = balls.filter(x => !x.eaten).length;
      pop(left ? T('吃掉一顆！還有 {0} 顆', left) : T('全部吃完了！'), MOUTH.x, MOUTH.y + 70);
      if (!left) win();
    }
  }
  function win () {
    st.done = true; sWin();
    $('#w-stat').textContent = T('花了 {0} 秒，滑掉 {1} 次', Math.floor(st.time), st.slips);
    $('#w-soup').textContent = T('湯底：{0}', T(S.name));
    $('#w-rank').textContent = st.slips <= 3 ? T('筷子大師：湯圓看到你都自己排隊') : st.slips <= 10 ? T('及格：至少沒有用手抓') : st.slips <= 25 ? T('有點辛苦：湯都快涼了') : T('湯圓獲勝：建議下次直接拿湯匙');
    setTimeout(() => { $('#win').hidden = false; }, 700);
  }

  // ---------- 畫面
  const bowlPath = (c, rx, ry) => { c.beginPath(); c.moveTo(BOWL.cx - rx, BOWL.rim); c.ellipse(BOWL.cx, BOWL.rim, rx, ry, 0, Math.PI, 0, true); c.closePath(); };
  const rr = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
  const glow = (c, x, y, r, rgb, a) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); };
  const dot = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); };

  // 不會動的背景只畫一次：窗光、木桌、梅枝、紅果、毛線墊、茶杯、碗的外殼
  function makeBg () {
    const o = document.createElement('canvas'); o.width = cv.width; o.height = cv.height; const c = o.getContext('2d'); c.setTransform(scale, 0, 0, scale, 0, 0);
    const wg = c.createLinearGradient(0, 0, 0, TABLE); wg.addColorStop(0, '#f0d6b6'); wg.addColorStop(1, '#e4bf97'); c.fillStyle = wg; c.fillRect(0, 0, W, TABLE);
    glow(c, 96, 150, 150, '255,248,234', 0.85); glow(c, 236, 120, 140, '255,246,228', 0.7); glow(c, 330, 210, 110, '255,240,214', 0.45); glow(c, 20, 40, 90, '255,250,240', 0.5);
    c.fillStyle = 'rgba(176,124,86,.14)'; c.fillRect(160, 0, 9, TABLE); c.fillRect(0, 232, W, 7); // 窗框（很淡）
    // 茶杯（在碗後面，故意畫得淡）
    c.fillStyle = 'rgba(250,246,240,.9)'; rr(c, -16, 252, 60, 80, 9); c.fill(); c.fillStyle = 'rgba(232,224,214,.9)'; rr(c, -18, 246, 64, 10, 5); c.fill();
    glow(c, 16, 292, 15, '86,114,172', 0.45); glow(c, 30, 306, 9, '86,114,172', 0.35); glow(c, 6, 310, 8, '86,114,172', 0.3);
    // 木桌
    const tg = c.createLinearGradient(0, TABLE, 0, H); tg.addColorStop(0, '#c99062'); tg.addColorStop(0.5, '#b97c4d'); tg.addColorStop(1, '#a2663b'); c.fillStyle = tg; c.fillRect(0, TABLE, W, H - TABLE);
    c.save(); c.beginPath(); c.rect(0, TABLE, W, H - TABLE); c.clip();
    glow(c, 220, 430, 240, '255,216,164', 0.42);
    c.strokeStyle = 'rgba(108,60,28,.13)'; c.lineWidth = 1;
    for (let i = 0; i < 17; i++) { const y = TABLE + 9 + i * 14.5 + Math.sin(i * 5) * 4; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(90, y + Math.sin(i * 2.1) * 5, 240, y - Math.sin(i * 1.3) * 5, W, y + Math.sin(i) * 3); c.stroke(); }
    c.restore();
    c.fillStyle = 'rgba(255,232,196,.4)'; c.fillRect(0, TABLE, W, 1.5);
    // 梅枝、紅果、小白花（左上）
    const berry = (x, y, r) => { c.fillStyle = '#cf3a30'; dot(c, x, y, r); c.fill(); c.fillStyle = 'rgba(255,255,255,.55)'; dot(c, x - r * 0.3, y - r * 0.35, r * 0.28); c.fill(); };
    const bloom = (x, y, r) => { c.fillStyle = '#fff8f1'; for (let i = 0; i < 5; i++) { const a = i * 1.2566 - 1.57; dot(c, x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6, r * 0.5); c.fill(); } c.fillStyle = '#e9b44c'; dot(c, x, y, r * 0.26); c.fill(); };
    c.strokeStyle = '#6e4334'; c.lineCap = 'round'; c.lineWidth = 3; c.beginPath(); c.moveTo(-6, 124); c.quadraticCurveTo(40, 100, 60, 62); c.quadraticCurveTo(72, 36, 104, 20); c.stroke();
    c.lineWidth = 1.7; c.beginPath(); c.moveTo(34, 100); c.quadraticCurveTo(58, 106, 78, 94); c.moveTo(58, 64); c.quadraticCurveTo(40, 46, 36, 22); c.moveTo(-6, 90); c.quadraticCurveTo(14, 74, 18, 52); c.stroke();
    [[78, 94, 4.5], [66, 102, 4], [36, 22, 4.5], [44, 36, 4], [18, 52, 4.5], [26, 66, 3.5], [50, 110, 3.5], [8, 100, 4]].forEach(a => berry(a[0], a[1], a[2]));
    [[12, 10, 7], [52, 8, 6], [86, 70, 5]].forEach(a => bloom(a[0], a[1], a[2]));
    // 毛線墊（左下）
    c.save(); c.beginPath(); c.moveTo(-10, 462); c.bezierCurveTo(36, 450, 86, 478, 98, 522); c.bezierCurveTo(104, 546, 96, 570, 96, 570); c.lineTo(-10, 570); c.closePath(); c.fillStyle = '#f2e5d1'; c.fill(); c.clip();
    c.strokeStyle = 'rgba(190,156,116,.4)'; c.lineWidth = 1.4; for (let j = 0; j < 7; j++) for (let i = 0; i < 7; i++) { c.beginPath(); c.arc(i * 17 - 6 + (j % 2) * 8.5, 470 + j * 15, 7, 0.3, 2.85); c.stroke(); }
    c.restore();
    // 紅果（右下）
    c.strokeStyle = '#7a4a38'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(366, 478); c.quadraticCurveTo(346, 500, 338, 524); c.moveTo(352, 494); c.lineTo(330, 506); c.moveTo(344, 510); c.lineTo(352, 540); c.stroke();
    [[338, 526, 6.5], [328, 506, 5.5], [352, 542, 6], [322, 540, 5], [356, 518, 4.5]].forEach(a => berry(a[0], a[1], a[2]));
    // 碗的影子、碗腳、碗的外殼
    const bot = BOWL.rim + BOWL.ry;
    c.save(); c.translate(BOWL.cx + 12, bot + 18); c.scale(1, 0.15); glow(c, 0, 0, 178, '84,44,16', 0.55); c.restore();
    c.fillStyle = '#efe6d9'; rr(c, BOWL.cx - 56, bot + 4, 112, 18, 8); c.fill(); c.fillStyle = 'rgba(255,255,255,.75)'; rr(c, BOWL.cx - 50, bot + 7, 100, 4, 2); c.fill();
    bowlPath(c, BOWL.rx + 11, BOWL.ry + 11); const og = c.createLinearGradient(0, BOWL.rim, 0, bot + 11); og.addColorStop(0, '#fffdf9'); og.addColorStop(1, '#e8ddce'); c.fillStyle = og; c.fill(); c.strokeStyle = 'rgba(176,140,108,.45)'; c.lineWidth = 1; c.stroke();
    return o;
  }

  function drawBall (b) {
    const p = pr(b); const s = sub(b);
    ctx.save(); ctx.translate(b.x, b.y);
    if (s > 0.55 && b !== stick.held) { // 泡在湯裡的會黏幾顆小氣泡
      ctx.strokeStyle = 'rgba(255,255,255,.65)'; ctx.lineWidth = 1;
      [[2.25, 2.4], [2.62, 1.6], [0.75, 2.1], [1.15, 1.4], [1.9, 1.2]].forEach(a => { dot(ctx, Math.cos(a[0] + b.ph) * (p + 2), Math.abs(Math.sin(a[0] + b.ph)) * (p + 2), a[1]); ctx.stroke(); });
    }
    ctx.rotate(b.half ? b.rot : 0);
    const g = ctx.createRadialGradient(-R * 0.3, b.half ? R * 0.3 : -R * 0.35, R * 0.08, 0, 0, R * 1.04); g.addColorStop(0, '#ffffff'); g.addColorStop(0.55, b.color); g.addColorStop(1, b.edge);
    ctx.fillStyle = g; ctx.beginPath();
    if (b.half) { ctx.arc(0, 0, R, 0, Math.PI); ctx.closePath(); } else ctx.arc(0, 0, R, 0, Math.PI * 2);
    ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(168,118,88,.3)'; ctx.stroke();
    if (b.half) { // 咬過的那一面：一圈皮、中間是餡
      ctx.fillStyle = '#fffaf1'; ctx.beginPath(); ctx.ellipse(0, 0, R, R * 0.24, 0, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = 'rgba(168,118,88,.28)'; ctx.stroke();
      ctx.fillStyle = b.fill; ctx.beginPath(); ctx.ellipse(0, 0.5, R * 0.68, R * 0.15, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = b.dot; [[-12, 0, 1.6], [-4, 1.5, 1.3], [5, -0.8, 1.7], [12, 1, 1.2], [0, -1.6, 1.1]].forEach(a => { dot(ctx, a[0], a[1], a[2]); ctx.fill(); });
      ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.ellipse(-R * 0.4, R * 0.5, R * 0.16, R * 0.09, 0.5, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.ellipse(-R * 0.36, -R * 0.44, R * 0.22, R * 0.12, -0.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.4)'; dot(ctx, R * 0.3, R * 0.52, R * 0.07); ctx.fill();
    }
    ctx.restore();
  }

  function draw () {
    ctx.setTransform(1, 0, 0, 1, 0, 0); if (bgCv) ctx.drawImage(bgCv, 0, 0);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    // 標題牌和進度：吃完一顆亮一顆
    const pg = ctx.createLinearGradient(0, 10, 0, 54); pg.addColorStop(0, '#fff6e2'); pg.addColorStop(1, '#f5dcb2');
    ctx.shadowColor = 'rgba(120,70,30,.25)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 3; rr(ctx, 64, 10, 232, 44, 22); ctx.fillStyle = pg; ctx.fill();
    ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0; ctx.strokeStyle = '#e0b677'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = '#7a3b22'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = 'bold 26px ' + KAI; ctx.fillText(T('冬至吃湯圓'), 180, 33, 204); ctx.textBaseline = 'alphabetic';
    balls.forEach((b, i) => {
      const x = 154 + i * 26; const y = 72;
      ctx.fillStyle = 'rgba(255,248,232,.85)'; dot(ctx, x, y, 7.5); ctx.fill();
      if (b.eaten || b.half) { ctx.fillStyle = '#f0c36e'; ctx.beginPath(); if (b.eaten) ctx.arc(x, y, 7.5, 0, Math.PI * 2); else { ctx.arc(x, y, 7.5, 0, Math.PI); ctx.closePath(); } ctx.fill(); }
      ctx.strokeStyle = '#d7a657'; ctx.lineWidth = 1.8; dot(ctx, x, y, 7.5); ctx.stroke();
    });
    // 嘴巴
    const near = stick.held ? clamp(1 - (Math.hypot(stick.held.x - MOUTH.x, stick.held.y - MOUTH.y) - 30) / 110, 0, 1) : 0;
    ctx.save(); ctx.translate(MOUTH.x, MOUTH.y);
    ctx.strokeStyle = 'rgba(150,92,56,.45)'; ctx.setLineDash([5, 6]); ctx.lineWidth = 1.5; dot(ctx, 0, 0, MOUTH.r + 8); ctx.stroke(); ctx.setLineDash([]);
    const open = 8 + near * 21;
    ctx.fillStyle = '#e58d83'; ctx.beginPath(); ctx.ellipse(0, 0, 32, open + 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7c2f2c'; ctx.beginPath(); ctx.ellipse(0, 0, 25, open, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fffaf2'; rr(ctx, -15, -open + 1, 30, Math.min(7, open * 0.5), 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.beginPath(); ctx.ellipse(-12, -open - 3, 8, 2, -0.2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    if (!st.done) { ctx.fillStyle = 'rgba(122,59,34,.8)'; ctx.font = '14px ' + KAI; ctx.textAlign = 'center'; ctx.fillText(T('夾到這裡吃'), MOUTH.x, MOUTH.y + MOUTH.r + 27, 200); }
    // 碗的裡面、碗口
    const bot = BOWL.rim + BOWL.ry;
    bowlPath(ctx, BOWL.rx, BOWL.ry); const ig = ctx.createLinearGradient(0, BOWL.rim, 0, bot); ig.addColorStop(0, '#f6eee2'); ig.addColorStop(1, '#e6d7c2'); ctx.fillStyle = ig; ctx.fill();
    ctx.fillStyle = '#fffdf8'; ctx.beginPath(); ctx.ellipse(BOWL.cx, BOWL.rim, BOWL.rx + 11, 14, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ecdfcc'; ctx.beginPath(); ctx.ellipse(BOWL.cx, BOWL.rim, BOWL.rx, 10, 0, 0, Math.PI * 2); ctx.fill();
    // 湯：先畫湯面和湯底，再畫湯圓，最後蓋一層很淡的湯 → 沉下去的部分看起來泡在清湯裡
    const wave = x => SURF + Math.sin(st.t * 2 + x * 0.05) * S.wave;
    const soup = a => { ctx.beginPath(); ctx.moveTo(0, wave(0)); for (let x = 0; x <= W; x += 12) ctx.lineTo(x, wave(x)); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); const sg = ctx.createLinearGradient(0, SURF, 0, bot); sg.addColorStop(0, `rgba(${S.top},${a})`); sg.addColorStop(1, `rgba(${S.bot},${a})`); ctx.fillStyle = sg; ctx.fill(); };
    ctx.save(); bowlPath(ctx, BOWL.rx, BOWL.ry); ctx.clip();
    ctx.fillStyle = S.far; ctx.beginPath(); ctx.ellipse(BOWL.cx, SURF + 1, 156, 10, 0, Math.PI, Math.PI * 2); ctx.fill(); // 遠處的湯面
    ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.ellipse(BOWL.cx - 50, SURF - 4, 44, 2, 0, 0, Math.PI * 2); ctx.fill();
    for (const r of ripples) { ctx.strokeStyle = `rgba(255,255,255,${0.7 * (1 - r.t / 1.2)})`; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(r.x, SURF - 3, 5 + r.t * 34, 1 + r.t * 4.5, 0, 0, Math.PI * 2); ctx.stroke(); }
    soup(1);
    ctx.restore();
    for (const b of balls) if (!b.eaten && b !== stick.held) drawBall(b);
    ctx.save(); bowlPath(ctx, BOWL.rx, BOWL.ry); ctx.clip();
    soup(S.veil);
    ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 1; // 慢慢往上冒的小氣泡
    if (S.bub) for (let i = 0; i < 9; i++) { const x = BOWL.cx + Math.sin(i * 7.3) * 118 + Math.sin(st.t * 1.5 + i) * 2; const y = bot - 8 - ((st.t * (10 + i % 4 * 3) + i * 41) % 120); const nx = (x - BOWL.cx) / (BOWL.rx - 8); const ny = (y - BOWL.rim) / (BOWL.ry - 8); if (y > SURF + 6 && nx * nx + ny * ny < 1) { dot(ctx, x, y, 1.2 + i % 3 * 0.7); ctx.stroke(); } }
    ctx.strokeStyle = 'rgba(255,252,240,.85)'; ctx.lineWidth = 1.6; ctx.beginPath(); for (let x = 0; x <= W; x += 12) ctx.lineTo(x, wave(x)); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.ellipse(BOWL.cx, BOWL.rim, BOWL.rx - 9, BOWL.ry - 9, 0, Math.PI * 0.66, Math.PI * 0.9); ctx.stroke(); // 碗壁的反光
    ctx.restore();
    // 碗口前緣
    ctx.strokeStyle = 'rgba(176,140,108,.4)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(BOWL.cx, BOWL.rim, BOWL.rx + 11, 15.5, 0, 0, Math.PI); ctx.stroke();
    ctx.strokeStyle = '#fffdf8'; ctx.lineWidth = 5; ctx.lineCap = 'butt'; ctx.beginPath(); ctx.ellipse(BOWL.cx, BOWL.rim, BOWL.rx + 8.5, 12, 0, 0, Math.PI); ctx.stroke();
    // 熱氣：一小段一小段畫，越往上越淡越細
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) for (let k = 0; k < 16; k++) {
      const x0 = 112 + i * 68; const y = SURF - 22 - k * 8; const sx = a => x0 + Math.sin(st.t * 1.1 + a * 0.33 + i * 2.1) * (4 + a * 0.6);
      ctx.strokeStyle = `rgba(255,255,255,${0.3 * S.steam * (1 - k / 16)})`; ctx.lineWidth = 9 - k * 0.35; ctx.beginPath(); ctx.moveTo(sx(k), y); ctx.lineTo(sx(k + 1), y - 8); ctx.stroke();
    }
    // 夾著的湯圓和筷子（竹筷：尖端細、後面粗）
    const [L, Rt] = tips();
    if (stick.held) drawBall(stick.held);
    for (const [t, dx] of [[L, -7], [Rt, 7]]) {
      const ex = stick.x + 160 + dx; const ey = stick.y - 360; const len = Math.hypot(ex - t.x, ey - t.y); const nx = -(ey - t.y) / len; const ny = (ex - t.x) / len; const a = 2.3; const z = 5.4;
      ctx.beginPath(); ctx.moveTo(t.x + nx * a, t.y + ny * a); ctx.lineTo(ex + nx * z, ey + ny * z); ctx.lineTo(ex - nx * z, ey - ny * z); ctx.lineTo(t.x - nx * a, t.y - ny * a); ctx.closePath();
      ctx.shadowColor = 'rgba(96,52,20,.28)'; ctx.shadowBlur = 6; ctx.shadowOffsetX = 2; ctx.shadowOffsetY = 3; ctx.fillStyle = '#e6b672'; ctx.fill();
      ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetX = 0; ctx.shadowOffsetY = 0; ctx.strokeStyle = 'rgba(150,96,44,.6)'; ctx.lineWidth = 1; ctx.stroke();
      ctx.strokeStyle = 'rgba(255,236,196,.75)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(t.x - nx * 0.8, t.y - ny * 0.8); ctx.lineTo(ex - nx * 2.4, ey - ny * 2.4); ctx.stroke();
      ctx.fillStyle = 'rgba(150,96,44,.35)'; dot(ctx, t.x, t.y, a); ctx.fill();
    }
    if (stick.held && !st.done) { // 快滑掉的提示條
      const w = 46; const x = stick.x - w / 2; const y = stick.y - 52;
      ctx.fillStyle = 'rgba(110,62,30,.35)'; rr(ctx, x - 1, y - 1, w + 2, 7, 3.5); ctx.fill(); ctx.fillStyle = stick.slip > 0.7 ? '#e2574b' : '#f0b04a'; rr(ctx, x, y, Math.max(5, w * clamp(1 - stick.slip, 0, 1)), 5, 2.5); ctx.fill();
    }
    for (const p of parts) { ctx.fillStyle = p.c; ctx.globalAlpha = p.drop ? 1 : clamp(1 - p.t / 0.7, 0, 1); ctx.beginPath(); if (p.drop) ctx.ellipse(p.x, p.y, p.r * 0.8, p.r * 1.3, 0, 0, Math.PI * 2); else ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill(); } ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(255,240,214,.92)'; ctx.font = '14px ' + KAI; ctx.textAlign = 'center';
    ctx.fillText(T('{0} 秒', Math.floor(st.time)) + '　' + T('滑掉 {0} 次', st.slips), W / 2, H - 14);
    ctx.font = 'bold 15px ' + KAI;
    for (const p of pops) {
      ctx.globalAlpha = clamp(1.6 - p.t, 0, 1); const w = Math.min(W - 16, ctx.measureText(p.text).width + 22); const y = p.y - p.t * 18;
      rr(ctx, p.x - w / 2, y - 17, w, 26, 13); ctx.fillStyle = 'rgba(255,246,228,.96)'; ctx.fill(); ctx.strokeStyle = '#e0b677'; ctx.lineWidth = 1; ctx.stroke(); ctx.fillStyle = '#7a3b22'; ctx.fillText(p.text, p.x, y + 1, w - 14);
    } ctx.globalAlpha = 1;
  }

  function frame (now) {
    const dtAll = Math.min(0.05, (now - last) / 1000 || 0); last = now;
    const n = 3; const dt = dtAll / n;
    for (let i = 0; i < n && dt > 0; i++) {
      st.t += dt; if (st.started && !st.done) st.time += dt;
      stepStick(dt);
      for (const b of balls) if (!b.eaten && b !== stick.held) stepBall(b, dt);
      collide();
    }
    for (const p of parts) { p.t += dtAll; p.vy += 600 * dtAll; p.x += p.vx * dtAll; p.y += p.vy * dtAll; if (p.drop && p.y >= SURF - 2) { ripple(p.x); p.t = 9; } }
    parts = parts.filter(p => p.t < (p.drop ? 1.5 : 0.7)); for (const p of pops) p.t += dtAll; pops = pops.filter(p => p.t < 1.6);
    for (const r of ripples) r.t += dtAll; ripples = ripples.filter(r => r.t < 1.2);
    draw(); requestAnimationFrame(frame);
  }

  // ---------- 操作
  // 畫面加下面兩顆按鈕要能一起塞進一個螢幕，所以寬度也受視窗高度限制
  function fit () {
    const m = cv.closest('main'); const cs = getComputedStyle(m);
    const w = Math.max(240, Math.min(m.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), 440, (window.innerHeight - 150) * W / H));
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    cv.style.width = w + 'px'; cv.style.height = Math.round(w * H / W) + 'px'; cv.width = Math.round(w * dpr); cv.height = Math.round(w * H / W * dpr); scale = cv.width / W;
    bgCv = makeBg();
  }
  const toWorld = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; };
  const aim = (x, y) => { stick.tx = clamp(x, 34, W - 34); stick.ty = clamp(y, 36, BOWL.rim + BOWL.ry - 24); };
  const poke = () => { if (stick.jab > 0 || st.done) return; if (stick.held) return; stick.jab = 0.16; stick.jabHit = false; };
  let drag = null; let downAt = 0;
  cv.addEventListener('pointerdown', e => {
    e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (_) {}
    const p = toWorld(e);
    if (e.pointerType === 'mouse') { aim(p.x, p.y); stick.pinch = true; downAt = performance.now(); } else drag = { id: e.pointerId, x: p.x, y: p.y };
  });
  cv.addEventListener('pointermove', e => {
    const p = toWorld(e);
    if (e.pointerType === 'mouse') aim(p.x, p.y);
    else if (drag && drag.id === e.pointerId) { aim(stick.tx + (p.x - drag.x) * 1.15, stick.ty + (p.y - drag.y) * 1.15); drag.x = p.x; drag.y = p.y; }
  });
  const up = e => {
    if (e.pointerType === 'mouse') { const quick = performance.now() - downAt < 170 && !stick.held; stick.pinch = false; if (quick) poke(); } else if (drag && drag.id === e.pointerId) drag = null;
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('contextmenu', e => e.preventDefault());
  const pb = $('#pinch');
  const hold = on => e => { e.preventDefault(); stick.pinch = on; pb.classList.toggle('on', on); if (on) { try { pb.setPointerCapture(e.pointerId); } catch (_) {} } };
  pb.addEventListener('pointerdown', hold(true)); pb.addEventListener('pointerup', hold(false)); pb.addEventListener('pointercancel', hold(false)); pb.addEventListener('contextmenu', e => e.preventDefault());
  $('#poke').addEventListener('pointerdown', e => { e.preventDefault(); poke(); });
  window.addEventListener('keydown', e => { if (e.code === 'Space' && !e.repeat && e.target === document.body) { e.preventDefault(); stick.pinch = true; } if (e.code === 'KeyF') poke(); });
  window.addEventListener('keyup', e => { if (e.code === 'Space') stick.pinch = false; });
  $('#again').addEventListener('click', reset);
  // 換湯底：換了就重新來一碗（成績是照湯底算的），選的湯底記在這台裝置上
  function setSoup (id, quiet) {
    if (!SOUPS[id]) id = 'ginger';
    soupId = id; S = SOUPS[id];
    for (const b of document.querySelectorAll('[data-soup]')) b.setAttribute('aria-pressed', String(b.dataset.soup === id));
    $('#soup-tip').textContent = T(S.tip);
    try { localStorage.setItem('ty_soup', id); } catch (_) {}
    if (!quiet) reset();
  }
  for (const b of document.querySelectorAll('[data-soup]')) b.addEventListener('click', () => setSoup(b.dataset.soup));
  let saved = 'ginger'; try { saved = localStorage.getItem('ty_soup') || 'ginger'; } catch (_) {}
  setSoup(saved, true);
  // 手機：網址列收起／彈出只會改高度，這時重排畫布會讓畫面忽大忽小、把按鈕擠出去，所以觸控裝置只在寬度變了（轉向）才重排
  let fitW = window.innerWidth; const touchOnly = window.matchMedia && window.matchMedia('(hover: none)').matches;
  window.addEventListener('resize', () => { if (touchOnly && window.innerWidth === fitW) return; fitW = window.innerWidth; fit(); });
  // 手機：擋掉兩指縮放（iOS Safari 的 gesture 事件、其他瀏覽器的多指 touchmove）；玩的時候（手指在拖筷子或按著夾）整頁也不捲動
  const noZoom = e => e.preventDefault();
  for (const ev of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(ev, noZoom, { passive: false });
  document.addEventListener('touchmove', e => { if (e.touches.length > 1 || drag || stick.pinch) e.preventDefault(); }, { passive: false });
  document.addEventListener('dblclick', e => { if (e.target.closest && e.target.closest('#play')) e.preventDefault(); });
  window.__tangyuan = { get state () { return { st, stick, balls, soupId }; }, aim, poke, setPinch: v => { stick.pinch = v; }, setSoup, win }; // 自動測試用
  reset(); fit(); requestAnimationFrame(t => { last = t; requestAnimationFrame(frame); });
})();
