// 星願之泉 Wishwell：場景動態＋許願流程（原型）。共用庫：WJ.toast／copy／download／store／esc、WJ.canvas、WJ.sfx
(function () {
  'use strict';
  const D = window.WW_DATA, T = WJ.T, $ = WJ.$, esc = WJ.esc;
  // 五語：介面、語錄、祝福詞都用 T() 查字典（key＝繁中原文，資料和紀錄裡存的也一律是繁中）；LANG 只拿來決定小卡的字型和換行方式
  const LANG = window.WJ_LANG || 'zh-Hant';
  const SERIF = { 'zh-Hans': '"Noto Serif SC","Songti SC","Microsoft YaHei",serif', ja: '"Noto Serif JP","Hiragino Mincho ProN","Yu Gothic UI","Meiryo",serif', ko: '"Noto Serif KR","Nanum Myeongjo","Malgun Gothic","Apple SD Gothic Neo",serif', en: 'Georgia,"Times New Roman",serif' }[LANG] || '"Noto Serif TC","Microsoft JhengHei",serif';
  const store = WJ.store('wishwell');
  const cv = $('#fx'), ctx = cv.getContext('2d'), bg = $('#bg'), panel = $('#panel'), tip = $('#tip'), cta = $('#cta');
  const IW = 720, IH = 717, FX = 0.5, FY = 0.62;          // 場景圖原始大小、object-position
  const WATER = { u0: 0.08, u1: 0.92, v0: 0.69, v1: 0.9 }; // 水面在圖上的範圍
  const FOUNT = { u: 0.592, v: 0.33 };                    // 噴泉頂端的光
  let reduce = store.get('reduce', matchMedia('(prefers-reduced-motion: reduce)').matches);
  const view = WJ.canvas.fit(cv, { heightRefit: true });
  const S = { step: 'home', theme: null, mood: null, nick: '', wish: '', tier: 'glow', tossing: false };

  // 圖上的位置（0～1）→ 畫布座標（跟 object-fit: cover 同一套算法）
  function map(u, v) {
    const s = Math.max(view.w / IW, view.h / IH);
    return { x: (view.w - IW * s) * FX + u * IW * s, y: (view.h - IH * s) * FY + v * IH * s, s };
  }
  function unmap(x, y) {
    const s = Math.max(view.w / IW, view.h / IH);
    return { u: (x - (view.w - IW * s) * FX) / (IW * s), v: (y - (view.h - IH * s) * FY) / (IH * s) };
  }
  const R = (a, b) => a + Math.random() * (b - a);

  // ── 常駐的場景粒子 ──
  const stars = [], motes = [], petals = [], glints = [];
  for (let i = 0; i < 46; i++) stars.push(i < 30 ? { u: R(0.29, 0.6), v: R(0.15, 0.36), p: R(0, 6.28), sp: R(0.6, 2.2), r: R(0.6, 1.5) } : { u: R(0.14, 0.9), v: R(0.015, 0.1), p: R(0, 6.28), sp: R(0.6, 2.2), r: R(0.6, 1.5) });
  for (let i = 0; i < 26; i++) motes.push({ u: R(0.05, 0.95), v: R(0.25, 0.95), p: R(0, 6.28), sp: R(0.2, 0.6), r: R(0.8, 2.1), dv: R(0.004, 0.012) });
  for (let i = 0; i < 9; i++) petals.push({ u: R(0, 1), v: R(-0.2, 1), p: R(0, 6.28), dv: R(0.018, 0.04), du: R(-0.012, 0.012), r: R(3, 5.5) });
  for (let i = 0; i < 34; i++) glints.push({ u: R(WATER.u0, WATER.u1), v: R(WATER.v0, WATER.v1), p: R(0, 6.28), sp: R(0.8, 2.4), w: R(8, 26) });
  const ripples = [], drops = [], sparks = [], coins = [], trail = [], blooms = [], crowns = [], jets = [], sunk = [];
  let flash = 0, ring = 0, tsec = 0;

  // coin＝亮／中／暗三色、edge＝硬幣側邊、rgb＝光暈和水珠的顏色、crown＝皇冠水花的水珠數、jet＝中央水柱高度、trail＝尾跡多寡
  const TIERFX = {
    glow: { coin: ['#ffffff', '#c3cee0', '#74839f'], edge: '#55627c', rgb: '200,220,255', ripple: '190,215,255', n: 3, sparks: 0, crown: 20, jet: 44, trail: 0.35 },
    star: { coin: ['#fff8d8', '#ebc970', '#a07a28'], edge: '#7d5c17', rgb: '255,222,140', ripple: '240,205,120', n: 4, sparks: 46, crown: 26, jet: 58, trail: 0.8 },
    astral: { coin: ['#ffffff', '#c9a9ff', '#7fe3e6'], edge: '#6a54c8', rgb: '200,175,255', ripple: '190,170,255', n: 6, sparks: 90, crown: 32, jet: 74, trail: 1 }
  };

  // 音效：ww-ting＝彈出硬幣（WJ.sfx 現場合成）。
  WJ.sfx.define('ww-ting', () => { WJ.sfx.beep(2093, 2093, 0.16, 0.05, 'triangle'); WJ.sfx.beep(3136, 3136, 0.1, 0.025, 'sine', 0.01); });
  // 落水聲用真的錄音 plop.mp3（來源和授權見 plop.LICENSE.txt，CC0）。主人 12-24 聽過合成版說「完全不像落水聲」，所以落水不要再用合成的。
  // 音檔先抓回來，等使用者第一次點畫面才開音訊、解碼（瀏覽器規定點過才能出聲）；靜音開關跟 WJ.sfx 共用。
  // shortcut: 播音檔只寫在這一頁；第二個作品也要播音檔時，收進共用庫 wj-sfx.js
  let actx = null, plopBuf = null, plopRaw = null;
  fetch('plop.mp3?v=1').then((r) => (r.ok ? r.arrayBuffer() : null)).then((b) => { plopRaw = b; }).catch(() => {});
  function wake() {
    try {
      if (!actx) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; actx = new AC(); }
      if (actx.state === 'suspended') actx.resume();
      if (plopRaw && !plopBuf) { const raw = plopRaw; plopRaw = null; actx.decodeAudioData(raw, (buf) => { plopBuf = buf; }, () => {}); }
    } catch (e) {}
  }
  for (const ev of ['pointerdown', 'keydown']) window.addEventListener(ev, wake, { passive: true });
  function plop(vol) {
    if (WJ.sfx.muted || !actx || !plopBuf) return;
    try { const s = actx.createBufferSource(), g = actx.createGain(); s.buffer = plopBuf; g.gain.value = vol; s.connect(g); g.connect(actx.destination); s.start(); } catch (e) {}
  }

  function toss(u, v) {
    if (S.tossing) return;
    S.tossing = true; tip.hidden = true;
    const a = map(0.5, 1.06), b = map(u, v);
    coins.push({ t: 0, dur: 1.15, ax: a.x, ay: a.y, bx: b.x, by: b.y, u, v, tier: S.tier, spin: R(8.5, 10.5), tilt: R(-0.4, 0.4), tl: 0 });
    WJ.sfx.play('ww-ting');
  }
  function land(c) {
    const f = TIERFX[c.tier], p = map(c.u, c.v);
    const sc = p.s;
    for (let i = 0; i < f.n; i++) ripples.push({ x: p.x, y: p.y, t: -i * 0.32, life: 2.4, col: f.ripple, max: (60 + i * 26) * sc / 1.4, lw: 1.5 });
    sunk.push({ x: p.x, y: p.y, t: 0, col: f.rgb, r: 8 * sc });
    if (!reduce) {   // 減少動態：只留漣漪
      blooms.push({ x: p.x, y: p.y, t: 0, col: f.rgb });
      crowns.push({ x: p.x, y: p.y, t: 0, col: f.rgb });
      // 皇冠水花：一圈水珠往外往上噴。用「水面上的位置 gx,gy＋離水高度 h」算，掉回水面（h 回到 0）時留一圈小漣漪
      for (let i = 0; i < f.crown; i++) { const an = (i / f.crown) * 6.2832 + R(-0.12, 0.12), sp = R(38, 96) * sc; drops.push({ gx: p.x + Math.cos(an) * 7 * sc, gy: p.y + Math.sin(an) * 2.2 * sc, gvx: Math.cos(an) * sp, gvy: Math.sin(an) * sp * 0.3, h: 0, vh: R(170, 330) * sc, r: R(0.7, 1.6) * sc, col: i % 3 ? '225,240,255' : f.rgb, rip: i % 3 === 0 }); }
      // 細水霧
      for (let i = 0; i < 14; i++) { const an = R(0, 6.2832), sp = R(20, 130) * sc; drops.push({ gx: p.x, gy: p.y, gvx: Math.cos(an) * sp, gvy: Math.sin(an) * sp * 0.3, h: 0, vh: R(90, 400) * sc, r: R(0.5, 1) * sc, col: '255,255,255', rip: false }); }
      // 中央回彈的水柱，頂端會甩出一顆大水珠
      jets.push({ x: p.x, y: p.y, t: -0.1, H: f.jet * sc, w: 6.5 * sc, col: f.rgb, shed: false });
    }
    for (let i = 0; i < f.sparks; i++) { const an = R(0, 6.28), sp = R(30, 190); sparks.push({ x: p.x, y: p.y, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp * 0.55 - 60, t: 0, life: R(0.9, 2.2), col: c.tier === 'astral' ? (i % 2 ? '200,170,255' : '150,235,240') : '255,225,150' }); }
    if (c.tier !== 'glow') flash = 1;
    if (c.tier === 'astral') ring = 1;
    plop(0.9);
    // 付費等級多一聲輕輕的鈴音
    if (c.tier !== 'glow') { const hi = c.tier === 'astral' ? 2637 : 2093; WJ.sfx.beep(1568, 1568, 0.6, 0.03, 'sine', 0.12); WJ.sfx.beep(hi, hi, 0.7, 0.02, 'sine', 0.24); }
    setTimeout(showResult, c.tier === 'glow' ? 1500 : c.tier === 'star' ? 2300 : 3200);
  }

  // ── 硬幣 ──
  function starPath(r1, r2) { ctx.beginPath(); for (let j = 0; j < 8; j++) { const an = j * 0.7854 - 1.5708, rr = j % 2 ? r2 : r1; ctx.lineTo(Math.cos(an) * rr, Math.sin(an) * rr); } ctx.closePath(); }
  // 圓硬幣：繞水平軸翻面（a＝翻面角度）。有側邊厚度、凸起的外緣、正面四芒星／背面圓環浮雕、掃過去的高光
  function disc(r, a, f) {
    const cs = Math.cos(a), sy = Math.max(0.07, Math.abs(cs)), th = r * 0.2 * Math.abs(Math.sin(a));
    const eg = ctx.createLinearGradient(-r, 0, r, 0); eg.addColorStop(0, f.edge); eg.addColorStop(0.3, f.coin[1]); eg.addColorStop(0.48, f.coin[0]); eg.addColorStop(0.7, f.coin[1]); eg.addColorStop(1, f.edge);
    ctx.fillStyle = eg; ctx.beginPath(); ctx.ellipse(0, th / 2, r, r * sy, 0, 0, 6.2832); ctx.fill(); ctx.fillRect(-r, -th / 2, r * 2, th);
    ctx.translate(0, -th / 2); ctx.scale(1, sy);
    const g = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.05, 0, 0, r); g.addColorStop(0, f.coin[0]); g.addColorStop(0.55, f.coin[1]); g.addColorStop(1, f.coin[2]);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.2832); ctx.fill();
    ctx.lineWidth = Math.max(0.6, r * 0.07); ctx.strokeStyle = 'rgba(0,0,0,.26)'; ctx.beginPath(); ctx.arc(0, 0, r * 0.8, 0, 6.2832); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.arc(0, 0, r * 0.88, 3.5, 5.9); ctx.stroke();
    if (cs > 0) { ctx.save(); ctx.translate(r * 0.04, r * 0.05); starPath(r * 0.58, r * 0.17); ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.fill(); ctx.restore(); starPath(r * 0.58, r * 0.17); ctx.fillStyle = 'rgba(255,255,255,.72)'; ctx.fill(); }
    else { ctx.lineWidth = Math.max(0.6, r * 0.08); ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.arc(r * 0.03, r * 0.04, r * 0.46, 0, 6.2832); ctx.stroke(); ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.arc(0, 0, r * 0.46, 0, 6.2832); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.beginPath(); ctx.arc(0, 0, r * 0.15, 0, 6.2832); ctx.fill(); }
    ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.2832); ctx.clip();
    const hx = Math.sin(a * 0.5) * r * 1.6, hg = ctx.createLinearGradient(hx - r * 0.5, -r, hx + r * 0.5, r); hg.addColorStop(0, 'rgba(255,255,255,0)'); hg.addColorStop(0.5, 'rgba(255,255,255,.55)'); hg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = hg; ctx.fillRect(-r, -r, r * 2, r * 2);
  }
  // 星辰水晶：切面寶石（上下長、左右短的四芒），每個切面顏色不同，外加十字星芒
  const GEMCOL = ['rgba(255,255,255,.96)', 'rgba(201,169,255,.94)', 'rgba(127,227,230,.92)', 'rgba(160,140,255,.94)'];
  function gem(r, t) {
    ctx.rotate(Math.sin(t * 2.4) * 0.5 + t * 1.3);
    const pts = []; for (let j = 0; j < 8; j++) { const an = j * 0.7854 - 1.5708, rr = j % 2 ? r * 0.42 : (j % 4 ? r * 0.95 : r * 1.4); pts.push([Math.cos(an) * rr, Math.sin(an) * rr]); }
    for (let j = 0; j < 8; j++) { const p1 = pts[j], p2 = pts[(j + 1) % 8]; ctx.fillStyle = GEMCOL[(j + (j >> 1)) % 4]; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.closePath(); ctx.fill(); }
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = Math.max(0.6, r * 0.05); ctx.beginPath(); pts.forEach((q, j) => (j ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.closePath(); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineWidth = Math.max(0.4, r * 0.03); ctx.beginPath(); for (let j = 0; j < 8; j += 2) { ctx.moveTo(0, 0); ctx.lineTo(pts[j][0], pts[j][1]); } ctx.stroke();
    ctx.globalCompositeOperation = 'lighter';
    const core = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 0.9); core.addColorStop(0, 'rgba(255,255,255,.75)'); core.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = core; ctx.fillRect(-r, -r, r * 2, r * 2);
    const fl = r * (2.6 + 0.6 * Math.sin(t * 9)); ctx.strokeStyle = 'rgba(220,205,255,.55)'; ctx.lineWidth = Math.max(0.5, r * 0.06); ctx.beginPath(); ctx.moveTo(-fl, 0); ctx.lineTo(fl, 0); ctx.moveTo(0, -fl); ctx.lineTo(0, fl); ctx.stroke();
    ctx.globalCompositeOperation = 'source-over';
  }

  // 祈願卡周圍的光：卡片下方水面上一片柔光＋沿著卡片邊緣慢慢往上飄的金色光點。卡片會轉、會浮，所以位置每一格重新量；畫在卡片後面的畫布上，只露出卡片外面那一圈
  const aura = []; let auraT = 0;
  function drawAura(dt, sc) {
    if (panel.hidden && !fly) { aura.length = 0; return; }   // 獻願的卡片沉進水裡時，還在飄的光點讓它自己淡掉，不要一起瞬間消失
    const pr = panel.getBoundingClientRect(), sr = cv.getBoundingClientRect(), x0 = pr.left - sr.left, y0 = pr.top - sr.top, w = pr.width, h = pr.height;
    if (!panel.hidden) {
      ctx.save(); ctx.translate(x0 + w / 2, y0 + h + 26 * sc); ctx.scale(1, 0.26);
      const rr = w * 0.56, g = ctx.createRadialGradient(0, 0, 0, 0, 0, rr); g.addColorStop(0, 'rgba(255,226,150,' + (0.42 + 0.08 * Math.sin(tsec * 1.4)).toFixed(3) + ')'); g.addColorStop(1, 'rgba(255,226,150,0)');
      ctx.fillStyle = g; ctx.fillRect(-rr, -rr, rr * 2, rr * 2); ctx.restore();
    }
    if (!reduce && !panel.hidden) { const fl = fly && fly.on; auraT += dt * (fl ? 70 : 22); while (auraT >= 1 && aura.length < (fl ? 110 : 60)) { auraT -= 1; const k = Math.random(), x = k < 0.5 ? x0 + R(0.04, 0.96) * w : (k < 0.75 ? x0 : x0 + w), y = k < 0.5 ? y0 + h : y0 + R(0.15, 1) * h; aura.push({ x, y, vx: R(-7, 7) + (k < 0.5 ? 0 : (k < 0.75 ? -6 : 6)), vy: R(-34, -12), t: 0, life: R(1.2, 2.4), r: R(0.7, 1.8) * sc, p: R(0, 6.28) }); } if (auraT > 2) auraT = 0; }
    for (let i = aura.length - 1; i >= 0; i--) {
      const s = aura[i]; s.t += dt; if (s.t > s.life) { aura.splice(i, 1); continue; } s.x += s.vx * dt; s.y += s.vy * dt;
      const a = Math.sin(3.1416 * s.t / s.life) * (0.6 + 0.4 * Math.sin(s.t * 9 + s.p));
      ctx.fillStyle = 'rgba(255,226,150,' + Math.max(0, a * 0.9).toFixed(3) + ')'; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.2832); ctx.fill();
      if (s.r > 1.2 * sc) { const l = s.r * 3.2 * a; ctx.strokeStyle = 'rgba(255,255,255,' + Math.max(0, a * 0.6).toFixed(3) + ')'; ctx.lineWidth = 0.7 * sc; ctx.beginPath(); ctx.moveTo(s.x - l, s.y); ctx.lineTo(s.x + l, s.y); ctx.moveTo(s.x, s.y - l); ctx.lineTo(s.x, s.y + l); ctx.stroke(); }
    }
  }

  function draw(dt) {
    tsec += dt; stepFly(dt);
    const k = reduce ? 0 : 1;   // 減少動態：常駐粒子不動，只留投幣的漣漪
    view.apply(ctx); ctx.clearRect(0, 0, view.w, view.h);
    const sc = map(0, 0).s;
    ctx.globalCompositeOperation = 'lighter';
    // 星星閃爍
    for (const s of stars) { const p = map(s.u, s.v), a = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(s.p + tsec * s.sp * k)); ctx.fillStyle = 'rgba(255,255,255,' + (a * 0.8).toFixed(3) + ')'; ctx.beginPath(); ctx.arc(p.x, p.y, s.r * sc * 0.9, 0, 6.28); ctx.fill(); }
    // 噴泉的光：緩慢呼吸
    { const p = map(FOUNT.u, FOUNT.v), a = 0.2 + 0.1 * Math.sin(tsec * 1.3 * k), r = 120 * sc; const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r); g.addColorStop(0, 'rgba(255,236,170,' + a.toFixed(3) + ')'); g.addColorStop(1, 'rgba(255,236,170,0)'); ctx.fillStyle = g; ctx.fillRect(p.x - r, p.y - r, r * 2, r * 2); }
    // 噴泉水珠：沿著拋物線往兩側落
    if (k) for (let i = 0; i < 14; i++) { const ph = (tsec * 0.55 + i / 14) % 1, side = i % 2 ? 1 : -1, sp = 0.05 + (i % 5) * 0.022, u = FOUNT.u + side * sp * ph * 2.1, v = 0.4 - 0.11 * Math.sin(ph * 3.14) * (1.25 - sp * 4) + ph * 0.16, p = map(u, v); ctx.fillStyle = 'rgba(255,244,205,' + (0.65 * (1 - ph)).toFixed(3) + ')'; ctx.beginPath(); ctx.arc(p.x, p.y, 1.5 * sc, 0, 6.28); ctx.fill(); }
    // 水面反光
    for (const g of glints) { const p = map(g.u + 0.006 * Math.sin(tsec * 0.5 * k + g.p), g.v), a = Math.max(0, Math.sin(g.p + tsec * g.sp * k)) * 0.34, w = g.w * sc * (0.5 + (g.v - WATER.v0) * 2.2); ctx.strokeStyle = 'rgba(190,235,255,' + a.toFixed(3) + ')'; ctx.lineWidth = 1.1 * sc; ctx.beginPath(); ctx.moveTo(p.x - w / 2, p.y); ctx.lineTo(p.x + w / 2, p.y); ctx.stroke(); }
    // 空氣中的光點
    for (const m of motes) { if (k) { m.v -= m.dv * dt; if (m.v < 0.2) { m.v = 0.97; m.u = R(0.05, 0.95); } } const p = map(m.u + 0.012 * Math.sin(tsec * m.sp + m.p), m.v), a = 0.3 + 0.3 * Math.sin(tsec * 1.6 * k + m.p); ctx.fillStyle = 'rgba(255,228,160,' + a.toFixed(3) + ')'; ctx.beginPath(); ctx.arc(p.x, p.y, m.r * sc * 0.8, 0, 6.28); ctx.fill(); }
    drawAura(dt, sc);
    ctx.globalCompositeOperation = 'source-over';
    // 花瓣
    if (k) for (const f of petals) { f.v += f.dv * dt; f.u += (f.du + 0.02 * Math.sin(tsec * 0.8 + f.p)) * dt; if (f.v > 1.05) { f.v = -0.05; f.u = R(0, 1); } const p = map(f.u, f.v); ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(tsec * 0.9 + f.p); ctx.fillStyle = 'rgba(255,236,232,.82)'; ctx.beginPath(); ctx.ellipse(0, 0, f.r * sc, f.r * sc * 0.48, 0, 0, 6.28); ctx.fill(); ctx.restore(); }
    // 星辰祈願：水面星環
    if (ring > 0) { ring -= dt / 3.4; const p = map(0.5, 0.79), a = Math.max(0, Math.min(1, ring * 1.6)), rr = 150 * sc; ctx.save(); ctx.translate(p.x, p.y); ctx.scale(1, 0.3); ctx.rotate(tsec * 0.5); ctx.strokeStyle = 'rgba(200,175,255,' + (a * 0.85).toFixed(3) + ')'; ctx.lineWidth = 1.6 * sc; ctx.beginPath(); ctx.arc(0, 0, rr, 0, 6.28); ctx.stroke(); ctx.setLineDash([3 * sc, 9 * sc]); ctx.beginPath(); ctx.arc(0, 0, rr * 0.78, 0, 6.28); ctx.stroke(); ctx.setLineDash([]); ctx.strokeStyle = 'rgba(160,235,240,' + (a * 0.7).toFixed(3) + ')'; ctx.beginPath(); for (let i = 0; i < 7; i++) { const an = i * 2.57, x = Math.cos(an) * rr * 0.78, y = Math.sin(an) * rr * 0.78; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); ctx.restore(); }
    // 漣漪：外側一圈暗影（波谷）＋亮線（波峰）＋靠近觀眾那半圈的反光；擴散先快後慢
    for (let i = ripples.length - 1; i >= 0; i--) {
      const r = ripples[i]; r.t += dt; if (r.t < 0) continue; const q = r.t / r.life; if (q >= 1) { ripples.splice(i, 1); continue; }
      const rx = r.max * (1 - (1 - q) * (1 - q)) + 3, ry = rx * 0.3, a = 1 - q, lw = (r.lw * a + 0.4) * sc;
      ctx.lineWidth = lw; ctx.strokeStyle = 'rgba(4,10,38,' + (a * 0.16).toFixed(3) + ')'; ctx.beginPath(); ctx.ellipse(r.x, r.y + 1.2 * sc, rx + 1.8 * sc, ry + 0.6 * sc, 0, 0, 6.2832); ctx.stroke();
      ctx.strokeStyle = 'rgba(' + r.col + ',' + (a * 0.6).toFixed(3) + ')'; ctx.beginPath(); ctx.ellipse(r.x, r.y, rx, ry, 0, 0, 6.2832); ctx.stroke();
      ctx.lineWidth = lw * 0.5; ctx.strokeStyle = 'rgba(255,255,255,' + (a * 0.4).toFixed(3) + ')'; ctx.beginPath(); ctx.ellipse(r.x, r.y, rx, ry, 0, 0.35, 2.79); ctx.stroke();
    }
    ctx.globalCompositeOperation = 'lighter';
    // 沉下去的硬幣：水面下一點晃動的反光，慢慢變暗
    for (let i = sunk.length - 1; i >= 0; i--) { const s = sunk[i]; s.t += dt; const q = s.t / 1.5; if (q >= 1) { sunk.splice(i, 1); continue; } const rx = s.r * (1 - 0.45 * q); ctx.fillStyle = 'rgba(' + s.col + ',' + ((1 - q) * 0.5).toFixed(3) + ')'; ctx.beginPath(); ctx.ellipse(s.x + Math.sin(s.t * 5) * 2 * sc, s.y + q * 16 * sc, rx, rx * 0.32 * (0.35 + 0.65 * Math.abs(Math.cos(s.t * 6))), 0, 0, 6.2832); ctx.fill(); }
    // 入水那一下的亮光
    for (let i = blooms.length - 1; i >= 0; i--) { const b = blooms[i]; b.t += dt; const q = b.t / 0.38; if (q >= 1) { blooms.splice(i, 1); continue; } const r = (8 + 30 * q) * sc, g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, r); g.addColorStop(0, 'rgba(255,255,255,' + ((1 - q) * 0.6).toFixed(3) + ')'); g.addColorStop(0.4, 'rgba(' + b.col + ',' + ((1 - q) * 0.45).toFixed(3) + ')'); g.addColorStop(1, 'rgba(' + b.col + ',0)'); ctx.fillStyle = g; ctx.fillRect(b.x - r, b.y - r * 0.6, r * 2, r * 1.2); }
    // 皇冠水花的水牆：一圈往上翻又落下的邊，前半圈補一片薄薄的水膜
    for (let i = crowns.length - 1; i >= 0; i--) {
      const c = crowns[i]; c.t += dt; const q = c.t / 0.42; if (q >= 1) { crowns.splice(i, 1); continue; }
      const rx = (5 + 20 * Math.sin(q * 1.5708)) * sc, lift = Math.sin(q * 3.1416) * 13 * sc, a = 1 - q;
      ctx.fillStyle = 'rgba(' + c.col + ',' + (a * 0.16).toFixed(3) + ')'; ctx.beginPath(); ctx.ellipse(c.x, c.y - lift, rx, rx * 0.3, 0, 0, 3.1416); ctx.ellipse(c.x, c.y, rx * 0.82, rx * 0.246, 0, 3.1416, 0, true); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(' + c.col + ',' + (a * 0.6).toFixed(3) + ')'; ctx.lineWidth = 2.4 * sc * a + 0.6; ctx.beginPath(); ctx.ellipse(c.x, c.y - lift, rx, rx * 0.3, 0, 0, 6.2832); ctx.stroke();
    }
    // 中央水柱
    for (let i = jets.length - 1; i >= 0; i--) {
      const j = jets[i]; j.t += dt; if (j.t < 0) continue; const q = j.t / 0.62; if (q >= 1) { jets.splice(i, 1); continue; }
      const h = j.H * Math.sin(q * 3.1416), w = j.w * (1 - 0.5 * q), g = ctx.createLinearGradient(j.x, j.y, j.x, j.y - h - 1);
      g.addColorStop(0, 'rgba(' + j.col + ',.12)'); g.addColorStop(1, 'rgba(255,255,255,' + (0.85 - q * 0.35).toFixed(3) + ')');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(j.x - w, j.y); ctx.quadraticCurveTo(j.x - w * 0.35, j.y - h * 0.55, j.x, j.y - h); ctx.quadraticCurveTo(j.x + w * 0.35, j.y - h * 0.55, j.x + w, j.y); ctx.closePath(); ctx.fill();
      if (!j.shed) { ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.arc(j.x, j.y - h, w * 0.55, 0, 6.2832); ctx.fill(); }
      if (!j.shed && q >= 0.45) { j.shed = true; drops.push({ gx: j.x, gy: j.y, gvx: R(-8, 8) * sc, gvy: 0, h, vh: 150 * sc, r: 1.9 * sc, col: j.col, rip: true, big: true }); }
    }
    // 水珠：往上噴再掉回水面，畫成帶尾巴的小水滴
    ctx.lineCap = 'round';
    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i]; d.vh -= 900 * sc * dt; d.h += d.vh * dt; d.gx += d.gvx * dt; d.gy += d.gvy * dt;
      if (d.h <= 0 && d.vh < 0) {
        if (d.rip && ripples.length < 40) ripples.push({ x: d.gx, y: d.gy, t: 0, life: d.big ? 1.2 : 0.9, col: '225,240,255', max: (d.big ? 24 : R(9, 17)) * sc, lw: 0.6 });
        if (d.big) for (let k = 0; k < 6; k++) { const an = R(0, 6.2832), sp = R(15, 45) * sc; drops.push({ gx: d.gx, gy: d.gy, gvx: Math.cos(an) * sp, gvy: Math.sin(an) * sp * 0.3, h: 0, vh: R(60, 140) * sc, r: R(0.6, 1.2) * sc, col: d.col, rip: false }); }
        drops.splice(i, 1); continue;
      }
      const x = d.gx, y = d.gy - d.h;
      ctx.strokeStyle = 'rgba(' + d.col + ',.5)'; ctx.lineWidth = d.r; ctx.beginPath(); ctx.moveTo(x - d.gvx * 0.024, y - (d.gvy - d.vh) * 0.024); ctx.lineTo(x, y); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); ctx.arc(x, y, d.r * 0.6, 0, 6.2832); ctx.fill();
    }
    ctx.lineCap = 'butt';
    // 硬幣飛行時的尾跡
    for (let i = trail.length - 1; i >= 0; i--) {
      const s = trail[i]; s.t += dt; if (s.t > s.life) { trail.splice(i, 1); continue; } s.x += s.vx * dt; s.y += s.vy * dt; const a = 1 - s.t / s.life;
      ctx.fillStyle = 'rgba(' + s.col + ',' + (a * 0.9).toFixed(3) + ')'; ctx.beginPath(); ctx.arc(s.x, s.y, s.r * (0.5 + a * 0.5), 0, 6.2832); ctx.fill();
      if (s.r > 1.25 * sc) { const l = s.r * 3 * a; ctx.strokeStyle = 'rgba(255,255,255,' + (a * 0.7).toFixed(3) + ')'; ctx.lineWidth = 0.7 * sc; ctx.beginPath(); ctx.moveTo(s.x - l, s.y); ctx.lineTo(s.x + l, s.y); ctx.moveTo(s.x, s.y - l); ctx.lineTo(s.x, s.y + l); ctx.stroke(); }
    }
    // 星光粒子
    for (let i = sparks.length - 1; i >= 0; i--) { const s = sparks[i]; s.t += dt; s.vy -= 34 * dt; s.vx *= 0.985; s.x += s.vx * dt; s.y += s.vy * dt; if (s.t > s.life) { sparks.splice(i, 1); continue; } const a = (1 - s.t / s.life) * (0.6 + 0.4 * Math.sin(s.t * 14 + i)); ctx.fillStyle = 'rgba(' + s.col + ',' + Math.max(0, a).toFixed(3) + ')'; ctx.beginPath(); ctx.arc(s.x, s.y, 1.9 * sc, 0, 6.28); ctx.fill(); }
    // 付費儀式的一道光
    if (flash > 0) { flash -= dt / 1.6; const p = map(0.5, 0.79), r = 330 * sc, g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r); g.addColorStop(0, 'rgba(255,232,170,' + (Math.max(0, flash) * 0.5).toFixed(3) + ')'); g.addColorStop(1, 'rgba(255,232,170,0)'); ctx.fillStyle = g; ctx.fillRect(p.x - r, p.y - r, r * 2, r * 2); }
    drawBursts(dt, sc);
    ctx.globalCompositeOperation = 'source-over';
    // 硬幣：拋物線飛進水裡（近大遠小），邊飛邊翻面
    for (let i = coins.length - 1; i >= 0; i--) {
      const c = coins[i]; c.t += dt; const q = Math.min(1, c.t / c.dur), x = c.ax + (c.bx - c.ax) * q, y = c.ay + (c.by - c.ay) * q - Math.sin(q * 3.14) * view.h * 0.3, r = (24 - 15 * q) * sc, f = TIERFX[c.tier];
      if (!reduce) { c.tl += dt * 70 * f.trail; while (c.tl >= 1) { c.tl -= 1; trail.push({ x: x + R(-r, r) * 0.6, y: y + R(-r, r) * 0.6, vx: R(-14, 14), vy: R(8, 46), t: 0, life: R(0.35, 0.85), r: R(0.6, 1.7) * sc, col: f.rgb }); } }
      ctx.globalCompositeOperation = 'lighter';
      // 快落水時，水面上先出現它的倒影
      if (q > 0.5) { const rr = 10 * sc * (0.5 + q); ctx.fillStyle = 'rgba(' + f.rgb + ',' + ((q - 0.5) * 0.5).toFixed(3) + ')'; ctx.beginPath(); ctx.ellipse(c.bx, c.by, rr, rr * 0.3, 0, 0, 6.2832); ctx.fill(); }
      { const gr = r * (c.tier === 'glow' ? 2.2 : 3), g = ctx.createRadialGradient(x, y, r * 0.4, x, y, gr); g.addColorStop(0, 'rgba(' + f.rgb + ',' + (c.tier === 'glow' ? 0.22 : 0.42) + ')'); g.addColorStop(1, 'rgba(' + f.rgb + ',0)'); ctx.fillStyle = g; ctx.fillRect(x - gr, y - gr, gr * 2, gr * 2); }
      ctx.globalCompositeOperation = 'source-over';
      ctx.save(); ctx.translate(x, y); ctx.rotate(c.tilt + c.t * 0.5);
      if (c.tier === 'astral') gem(r * 0.95, c.t); else disc(r, c.t * c.spin, f);
      ctx.restore();
      if (q >= 1) { coins.splice(i, 1); land(c); }
    }
  }
  WJ.canvas.loop(draw);

  // ── 流程 ──
  // 面板＝祈願卡：外框裝飾（.orn）不跟著內容捲，內容放 .pbody。從隱藏變成顯示時播一次出場動畫；data-step 給樣式決定這一步要晃多大
  // 焦點只放在按鈕上，不自動點進輸入框（點進去卡片會停止晃動，手機還會跳鍵盤）
  let leaveT = 0;
  // 卡片淡出：先播淡出動畫，播完才真的隱藏；淡出途中又要顯示（show）就取消
  function hidePanel() { if (panel.hidden || panel.classList.contains('out')) return; panel.classList.remove('in'); panel.classList.add('out'); clearTimeout(leaveT); leaveT = setTimeout(() => { panel.hidden = true; panel.classList.remove('out'); }, reduce ? 300 : 550); }
  function show(html) { clearTimeout(leaveT); const was = panel.hidden || panel.classList.contains('out'); panel.classList.remove('out'); panel.dataset.step = S.step; panel.innerHTML = '<i class="orn"></i><div class="pbody">' + html + '</div>'; panel.hidden = false; cta.hidden = true; tip.hidden = true; if (was) { panel.classList.remove('in'); void panel.offsetWidth; panel.classList.add('in'); } const f = panel.querySelector('button'); if (f) f.focus({ preventScroll: true }); }
  function home() { S.step = 'home'; S.tossing = false; hidePanel(); tip.hidden = true; cta.hidden = false; }
  function chips(list, cur, key) { return '<div class="grid">' + list.map((x) => { const id = x.id || x, name = x.name || x; return '<button type="button" class="chip' + (cur === id ? ' on' : '') + '" data-' + key + '="' + esc(id) + '">' + esc(T(name)) + '</button>'; }).join('') + '</div>'; }
  function stepTheme() { S.step = 'theme'; show('<h2>' + T('想為什麼許願？') + '</h2><p class="sub">' + T('選一個方向') + '</p>' + chips(D.themes, S.theme, 'theme') + '<div class="row"><button type="button" class="btn sm ghost" data-act="home">' + T('返回') + '</button><span></span></div>'); }
  function stepMood() { S.step = 'mood'; show('<h2>' + T('現在的心情') + '</h2><p class="sub">' + T('照實選就好') + '</p>' + chips(D.moods, S.mood, 'mood') + '<div class="row"><button type="button" class="btn sm ghost" data-act="theme">' + T('上一步') + '</button><span></span></div>'); }
  function stepWish() { S.step = 'wish'; show('<h2>' + T('寫下願望') + '</h2><p class="sub">' + T('都可以不填') + '</p><label class="field">' + T('暱稱') + '<input id="iNick" maxlength="16" autocomplete="off" placeholder="' + esc(T('想怎麼稱呼你')) + '" value="' + esc(S.nick) + '"></label><label class="field">' + T('願望') + '<textarea id="iWish" maxlength="200" placeholder="' + esc(T('把願望寫在這裡')) + '">' + esc(S.wish) + '</textarea></label><p class="hint">' + T('願望只存在你的裝置裡，不會上傳，也不會出現在祝福小卡上。') + '</p><div class="row"><button type="button" class="btn sm ghost" data-act="mood">' + T('上一步') + '</button><button type="button" class="btn sm" data-act="tier">' + T('下一步') + '</button></div>'); }
  function stepTier() {
    S.step = 'tier';
    show('<h2>' + T('選擇祈願儀式') + '</h2><p class="sub">' + T('三種都是完整的祈願') + '</p>' + D.tiers.map((t) => '<button type="button" class="tier" data-tier="' + t.id + '"><i class="' + t.cls + '"></i><span><b>' + esc(T(t.name)) + '</b><small>' + esc(T(t.desc)) + '</small></span><em>' + (t.price ? 'NT$' + t.price : T('免費')) + '</em></button>').join('') +
      '<div class="row"><button type="button" class="btn sm ghost" data-act="wish">' + T('上一步') + '</button><span></span></div><p class="fine">' + T('付費內容是動畫、小卡與紀念品的差別，不影響願望本身。') + ' <a href="terms.html" target="_blank" rel="noopener">' + T('條款') + '</a></p>');
  }
  function stepPay(id) {
    const t = D.tiers.find((x) => x.id === id); S.step = 'pay';
    // 誠信制（主人 12-24 定）：不驗證付款，按「我已支持」就開始儀式
    show('<h2>' + esc(T(t.name)) + '　NT$' + t.price + '</h2><p class="sub">' + T('選一種方式支持，金額由你確認') + '</p>' + D.pay.filter((p) => p.value || p.rows || p.link).map((p) => '<div class="pay"><b>' + esc(T(p.title)) + '</b>' +
      (p.rows || (p.value ? [['', p.value]] : [])).map((r) => (r[0] ? '<span class="k">' + esc(T(r[0])) + '</span>' : '') + '<div class="kv"><code>' + esc(r[1]) + '</code><button type="button" class="btn sm" data-copy="' + esc(r[1]) + '">' + T('複製') + '</button></div>').join('') +
      (p.link ? '<a class="btn sm" style="display:inline-block;text-decoration:none;margin:6px 0" href="' + esc(p.link) + '" target="_blank" rel="noopener">' + T('前往') + '</a>' : '') + (p.note ? '<p>' + esc(T(p.note)) + '</p>' : '') + '</div>').join('') +
      '<p class="hint">' + esc(T(D.payWarn)) + '</p><p class="hint">' + T('完成支持後按「我已支持」，就會開始儀式。') + '</p><div class="row"><button type="button" class="btn sm ghost" data-act="tier">' + T('上一步') + '</button><button type="button" class="btn sm" data-paid="' + id + '">' + T('我已支持') + '</button></div><p class="fine">' + T('付費內容是動畫、小卡與紀念品的差別，不影響願望本身。') + ' <a href="terms.html" target="_blank" rel="noopener">' + T('條款') + '</a></p>');
  }
  function ritual(id) { S.tier = id; S.step = 'ritual'; S.tossing = false; hidePanel(); cta.hidden = true; tip.hidden = false; }

  // ── 付費等級的獻願動畫（主人 12-24 要的）──
  // 按「我已支持」後：卡片換成只有等級徽記的封面 → 慢慢升起 → 繞直軸旋轉，越轉越快、越轉越小 → 飛進池心化開 → 池面爆出金光，然後才輪到投幣。
  // 卡片是網頁元素，飛行時每一格由 stepFly() 直接寫 transform（蓋掉平常晃動的 CSS 動畫）。「動態：關」整段跳過。
  // 節奏（主人 12-24 第二次調）：角速度從每秒 0.2 圈「等比」加快到每秒 4.5 圈，每一圈都比上一圈短一點（約 2.3 → 1.0 → 0.6 → 0.45 → 0.36 → 0.3 → 0.25 秒），
  // 不是一下子就很快；最後不直接消失：卡片慢慢淡掉、同一個位置的光越來越亮（卡片化成光），光再壓扁沉進水面，才爆出金光。
  WJ.sfx.define('ww-rise', () => { WJ.sfx.beep(330, 1568, 5.3, 0.018, 'sine'); WJ.sfx.beep(660, 3136, 5.3, 0.008, 'triangle', 0.15); });
  let fly = null; const bursts = [], FLY_DUR = 5.4, SINK = 0.5, W0 = 0.2, WK = Math.log(4.5 / W0) / FLY_DUR;
  const ease3 = (u) => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); }, ease5 = (u) => { u = Math.max(0, Math.min(1, u)); return u * u * u * (u * (u * 6 - 15) + 10); };
  function offer(id) {
    if (reduce) return ritual(id);
    const t = D.tiers.find((x) => x.id === id); S.tier = id; S.step = 'offer';
    show('<div class="seal"><i class="' + t.cls + '"></i><h2>' + esc(T(t.name)) + '</h2><p class="sub">' + esc(T(D.themes.find((x) => x.id === (S.theme || 'custom')).name)) + '</p></div>');
    fly = { id, t: -0.9, on: false, p: 0, sink: 0, em: 0, cx: 0, cy: 0 };   // 先停 0.9 秒，讓人看清楚封面
  }
  function endFly() { fly = null; panel.classList.remove('fly'); for (const k of ['transform', 'animation', 'opacity', 'filter']) panel.style[k] = ''; }
  function stepFly(dt) {
    if (!fly) return;
    if (S.step !== 'offer') { endFly(); return; }   // 中途按 Esc 回主頁、或開了「我的祈願」
    fly.t += dt; if (fly.t < 0) return;
    if (!fly.on) { fly.on = true; panel.classList.remove('in'); panel.classList.add('fly'); panel.style.animation = 'none'; WJ.sfx.play('ww-rise'); }
    const tg = map(0.5, 0.79), sc = tg.s, t = fly.t;
    if (t >= FLY_DUR) {   // 卡片已經整張化成光：光沉進水面（SINK 秒），然後才是金光
      if (!panel.hidden) panel.hidden = true;
      fly.p = 1; fly.cx = tg.x; fly.cy = tg.y; fly.sink = Math.min(1, (t - FLY_DUR) / SINK);
      if (fly.sink >= 1) { const id = fly.id; endFly(); burst(id, tg); setTimeout(() => { if (S.step === 'offer') ritual(id); }, 2000); }
      return;
    }
    const p = t / FLY_DUR, w = W0 * Math.exp(WK * t);                                        // w＝現在每秒幾圈
    const rise = 1 - Math.pow(1 - Math.min(1, p / 0.3), 2), go = ease5((p - 0.26) / 0.74);   // 先升起，再平順地滑向池心（起步和到站都是慢的）
    const x = (tg.x - view.w / 2) * go, y = -64 * sc * rise * (1 - go) + (tg.y - view.h * 0.53) * go;
    const ang = 360 * W0 / WK * (Math.exp(WK * t) - 1), s = 1 - 0.94 * Math.pow(Math.max(0, (p - 0.1) / 0.9), 1.6);   // 縮小放慢一點：轉到很快的那幾圈卡片還看得清楚
    panel.style.transform = 'translate(-50%, -50%) translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) perspective(1100px) rotateY(' + ang.toFixed(1) + 'deg) scale(' + s.toFixed(4) + ')';
    panel.style.filter = 'brightness(' + (1 + 1.6 * p * p).toFixed(2) + ')';
    panel.style.opacity = (1 - ease3((p - 0.82) / 0.18)).toFixed(3);
    fly.p = p; fly.cx = view.w / 2 + x; fly.cy = view.h * 0.53 + y; fly.sink = 0;
    // 轉得越快，甩出去的光點越多
    fly.em += dt * w * 8;
    while (fly.em >= 1) { fly.em -= 1; const d = Math.random() < 0.5 ? -1 : 1, hw = panel.offsetWidth * 0.5 * s, hh = panel.offsetHeight * 0.5 * s; sparks.push({ x: fly.cx + d * hw * R(0.5, 1), y: fly.cy + R(-1, 1) * hh, vx: d * R(18, 50) * (0.6 + w * 0.3), vy: -R(8, 55), t: 0, life: R(0.6, 1.3), col: Math.random() < 0.3 ? '255,255,255' : (fly.id === 'astral' ? '226,208,255' : '255,226,150') }); }
  }
  // 卡片化成的那團光：飛到一半開始亮，卡片淡掉時最亮；沉入階段壓扁、往外攤開貼到水面上
  function drawFlyGlow(sc) {
    if (!fly || !fly.on || fly.p <= 0.3) return;
    const g0 = ease3((fly.p - 0.3) / 0.6), k = fly.sink, r = (250 - 130 * fly.p) * sc * (1 + 0.9 * k), col = fly.id === 'astral' ? '226,208,255' : '255,226,150';
    ctx.save(); ctx.translate(fly.cx, fly.cy); ctx.scale(1, 1 - 0.62 * k);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    g.addColorStop(0, 'rgba(255,255,255,' + (g0 * g0).toFixed(3) + ')'); g.addColorStop(0.16, 'rgba(255,248,225,' + (g0 * g0 * 0.9).toFixed(3) + ')'); g.addColorStop(0.4, 'rgba(' + col + ',' + (g0 * 0.6).toFixed(3) + ')'); g.addColorStop(1, 'rgba(' + col + ',0)');
    ctx.fillStyle = g; ctx.fillRect(-r, -r, r * 2, r * 2); ctx.restore();
  }
  // 卡片化進池裡的那一刻：金光、光柱、放射光芒、往上飄的光點、一圈圈金色漣漪
  function burst(id, p) {
    const sc = p.s, col = id === 'astral' ? '226,208,255' : '255,226,150';
    bursts.push({ x: p.x, y: p.y, t: 0, col });
    for (let i = 0; i < 4; i++) ripples.push({ x: p.x, y: p.y, t: -i * 0.24, life: 2.8, col: '255,226,150', max: (95 + i * 46) * sc / 1.4, lw: 1.9 });
    for (let i = 0; i < 76; i++) { const an = R(0, 6.28), sp = R(15, 150); sparks.push({ x: p.x + Math.cos(an) * R(0, 30) * sc, y: p.y + Math.sin(an) * R(0, 9) * sc, vx: Math.cos(an) * sp, vy: -R(30, 240), t: 0, life: R(1.2, 2.9), col: i % 4 ? col : '255,255,255' }); }
    flash = 1; plop(0.5);
    WJ.sfx.beep(1047, 1047, 0.9, 0.028, 'sine'); WJ.sfx.beep(1568, 1568, 1.0, 0.022, 'sine', 0.09); WJ.sfx.beep(2093, 2093, 1.2, 0.018, 'sine', 0.18);
  }
  function drawBursts(dt, sc) {
    drawFlyGlow(sc);
    for (let i = bursts.length - 1; i >= 0; i--) {
      const b = bursts[i]; b.t += dt; const q = b.t / 2.8; if (q >= 1) { bursts.splice(i, 1); continue; }
      const e = 1 - (1 - q) * (1 - q), a = Math.pow(1 - q, 1.4) * (0.45 + 0.55 * Math.min(1, b.t / 0.3)), C = (al) => 'rgba(' + b.col + ',' + Math.max(0, al).toFixed(3) + ')';
      // 水面上的一片光
      ctx.save(); ctx.translate(b.x, b.y); ctx.scale(1, 0.4);
      { const r = (90 + 290 * e) * sc, g = ctx.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, 'rgba(255,255,255,' + (a * 0.8).toFixed(3) + ')'); g.addColorStop(0.25, C(a * 0.7)); g.addColorStop(1, C(0)); ctx.fillStyle = g; ctx.fillRect(-r, -r, r * 2, r * 2); }
      // 放射的光芒（貼著水面慢慢轉）
      { const L = (130 + 230 * e) * sc; ctx.rotate(tsec * 0.35); ctx.fillStyle = C(a * 0.27); for (let j = 0; j < 12; j++) { const an = j * 0.5236, w = j % 2 ? 0.05 : 0.085; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(an - w) * L, Math.sin(an - w) * L); ctx.lineTo(Math.cos(an + w) * L, Math.sin(an + w) * L); ctx.closePath(); ctx.fill(); } }
      ctx.restore();
      // 往上的光柱：底部最亮，越往上越淡
      { const H = 430 * sc * Math.min(1, q * 5), w = (74 - 38 * q) * sc; ctx.save(); ctx.translate(b.x, b.y); ctx.scale(w / H, 1); const g = ctx.createRadialGradient(0, 0, 0, 0, 0, H); g.addColorStop(0, 'rgba(255,255,255,' + (a * 0.85).toFixed(3) + ')'); g.addColorStop(0.3, C(a * 0.55)); g.addColorStop(1, C(0)); ctx.fillStyle = g; ctx.fillRect(-H, -H, H * 2, H); ctx.restore(); }
      // 一圈亮環往外推
      { const rx = (20 + 270 * e) * sc; ctx.strokeStyle = C(a * 0.85); ctx.lineWidth = (2.6 * a + 0.5) * sc; ctx.beginPath(); ctx.ellipse(b.x, b.y, rx, rx * 0.3, 0, 0, 6.2832); ctx.stroke(); }
    }
  }

  let last = null;
  function showResult() {
    const th = S.theme || 'custom', qs = D.quotes[th], seen = store.get('seen', {}), pool = qs.filter((q) => !(seen[th] || []).includes(q));
    const quote = (pool.length ? pool : qs)[Math.floor(Math.random() * (pool.length ? pool.length : qs.length))];
    seen[th] = pool.length ? (seen[th] || []).concat(quote) : [quote]; store.set('seen', seen);   // 同一主題看完一輪才會重複
    const bl = D.bless[th].slice().sort(() => Math.random() - 0.5).slice(0, S.tier === 'glow' ? 2 : 3);
    const extra = S.tier === 'glow' ? '' : D.moodLine[S.mood || '其他'];
    const no = S.tier === 'glow' ? '' : 'WW-' + Date.now().toString(36).toUpperCase().slice(-6);
    last = { at: new Date().toISOString(), theme: th, mood: S.mood, nick: S.nick, wish: S.wish, tier: S.tier, quote, extra, bless: bl, no };
    const hist = store.get('hist', []); hist.unshift(last); store.set('hist', hist.slice(0, 200));
    S.step = 'result';
    show('<h2>' + esc(T(D.tiers.find((x) => x.id === S.tier).name)) + '</h2><p class="sub">' + esc(T(D.themes.find((x) => x.id === th).name)) + (no ? '　' + no : '') + '</p><p class="quote">' + esc(T(quote)) + (extra ? '<br><span style="font-size:15px;color:rgba(244,239,226,.75)">' + esc(T(extra)) + '</span>' : '') + '</p><div class="bless">' + bl.map((b) => '<span>' + esc(T(b)) + '</span>').join('') + '</div>' +
      '<div class="row" style="justify-content:center;flex-wrap:wrap"><button type="button" class="btn sm" data-act="card">' + T('下載祝福小卡') + '</button><button type="button" class="btn sm ghost" data-act="copyq">' + T('複製語錄') + '</button><button type="button" class="btn sm ghost" data-act="home">' + T('完成') + '</button></div>');
    if (window.wjUsed) window.wjUsed();
  }

  // 小卡上的文字換行。英、韓照空白分詞；中日文用瀏覽器內建斷詞（Intl.Segmenter，沒有就一字一段），先一句一行，一句太長就在靠中間的逗號斷，再不行才平均分行
  function wrap(x, txt, maxW) {
    const W = (s) => x.measureText(s).width, out = [], PUNC = '，。、！？；：」』）,.!?';
    const spaced = /\s/.test(txt.trim()) && !/[\u3040-\u30ff\u3400-\u9fff]/.test(txt);
    const toks = (s) => { if (spaced) return s.split(/(\s+)/); try { return Array.from(new Intl.Segmenter(LANG, { granularity: 'word' }).segment(s), (g) => g.segment); } catch (e) { return Array.from(s); } };
    // 平均分行：先算要幾行，每行寬度抓「總寬÷行數」再多一點，最後一行才不會只剩兩個字
    const flow = (s) => { const n = Math.ceil(W(s) / maxW), lim = n > 1 ? Math.min(maxW, W(s) / n * 1.15) : maxW; let cur = ''; for (const k of toks(s)) { if (cur.trim() && k.trim() && !PUNC.includes(k.trim()) && W((cur + k).trim()) > lim) { out.push(cur.trim()); cur = k; } else cur += k; } if (cur.trim()) out.push(cur.trim()); };
    if (spaced) { flow(txt); return out; }
    for (const sen of txt.match(/[^。！？]+[。！？]*/g) || [txt]) {
      if (W(sen) <= maxW) { out.push(sen); continue; }
      const cs = Array.from(sen), mid = cs.length / 2; let best = -1;
      cs.forEach((c, i) => { if ('，、；：'.includes(c) && i >= 5 && i < cs.length - 6 && (best < 0 || Math.abs(i - mid) < Math.abs(best - mid))) best = i; });
      (best >= 0 ? [cs.slice(0, best + 1).join(''), cs.slice(best + 1).join('')] : [sen]).forEach(flow);
    }
    return out;
  }
  // 祝福小卡（1080×1350）。私人願望不畫上去
  function card(w) {
    const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 0, 1350); g.addColorStop(0, '#0a1030'); g.addColorStop(0.55, '#231d58'); g.addColorStop(1, '#0c2a45'); x.fillStyle = g; x.fillRect(0, 0, 1080, 1350);
    try { x.globalAlpha = 0.34; x.drawImage(bg, 0, 0, IW, IH, -135, 0, 1350, 1350); x.globalAlpha = 1; } catch (e) { x.globalAlpha = 1; }
    x.fillStyle = 'rgba(8,12,36,.5)'; x.fillRect(0, 0, 1080, 1350);
    const gold = w.tier === 'glow' ? 'rgba(220,228,245,.75)' : w.tier === 'star' ? '#e8c873' : '#c9a9ff';
    x.strokeStyle = gold; x.lineWidth = w.tier === 'glow' ? 2 : 5; x.strokeRect(46, 46, 988, 1258); if (w.tier !== 'glow') { x.lineWidth = 1.5; x.strokeRect(62, 62, 956, 1226); }
    const F = (px, wt) => (wt ? wt + ' ' : '') + px + 'px ' + SERIF, en = LANG === 'en';
    x.textAlign = 'center'; x.fillStyle = '#f4efe2'; x.font = F(56, 500); x.fillText(T('星願之泉'), 540, 190);
    if (!en) { x.fillStyle = gold; x.font = '26px Georgia,serif'; x.fillText('W I S H W E L L', 540, 240); }   // 英文版標題本身就是 Wishwell，不重複
    x.fillStyle = 'rgba(244,239,226,.75)'; x.font = F(30); x.fillText(T(D.themes.find((t) => t.id === w.theme).name) + '　' + w.at.slice(0, 10), 540, 340);
    x.fillStyle = '#f4efe2'; x.font = F(en || LANG === 'ja' ? 46 : 50);
    const lines = wrap(x, T(w.quote), 860);
    let y = 640 - lines.length * 42; for (const l of lines) { x.fillText(l, 540, y); y += 86; }
    if (w.extra) { x.fillStyle = 'rgba(244,239,226,.78)'; x.font = F(34); for (const l of wrap(x, T(w.extra), 860)) { x.fillText(l, 540, y + 16); y += 50; } }
    // 祝福詞：照字寬排，一排放不下就換到第二排（英文比較長）
    x.font = F(en ? 32 : 36); const pills = w.bless.map((b) => { const s = T(b); return { s, w: Math.max(222, x.measureText(s).width + 64) }; }), rows = [[]];
    for (const p of pills) { const r = rows[rows.length - 1]; if (r.length && r.reduce((a, q) => a + q.w + 28, 0) + p.w > 940) rows.push([p]); else r.push(p); }
    let by = rows.length > 1 ? 916 : 960;
    for (const r of rows) { let bx = 540 - (r.reduce((a, q) => a + q.w, 0) + 28 * (r.length - 1)) / 2; for (const p of r) { x.strokeStyle = gold; x.lineWidth = 2; x.beginPath(); x.roundRect(bx, by, p.w, 76, 38); x.stroke(); x.fillStyle = gold; x.fillText(p.s, bx + p.w / 2, by + 51); bx += p.w + 28; } by += 94; }
    x.fillStyle = 'rgba(244,239,226,.7)'; x.font = F(28); if (w.nick) x.fillText(w.nick, 540, rows.length > 1 ? 1150 : 1130);
    x.fillStyle = 'rgba(244,239,226,.5)'; x.font = '24px Georgia,serif'; x.fillText((w.no ? w.no + '　·　' : '') + 'wujiegames.com', 540, 1250);
    return c;
  }

  function history() {
    S.step = 'hist';
    const h = store.get('hist', []);
    show('<h2>' + T('我的祈願') + '</h2><p class="sub">' + T('只存在這台裝置') + '</p>' + (h.length ? h.slice(0, 30).map((w) => '<div class="pay"><b>' + esc(w.at.slice(0, 10)) + '　' + esc(T(D.themes.find((t) => t.id === w.theme).name)) + '</b><p>' + esc(T(w.quote)) + '</p>' + (w.wish ? '<p translate="no" style="color:var(--ivory)">' + esc(w.wish) + '</p>' : '') + '</div>').join('') : '<p class="sub">' + T('還沒有紀錄') + '</p>') + '<div class="row"><button type="button" class="btn sm ghost" data-act="home">' + T('返回') + '</button><span></span></div>');
  }

  panel.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.theme) { S.theme = d.theme; stepMood(); }
    else if (d.mood) { S.mood = d.mood; stepWish(); }
    else if (d.tier) { if (d.tier === 'glow') ritual('glow'); else stepPay(d.tier); }
    else if (d.paid) offer(d.paid);
    else if (d.copy) WJ.copy(d.copy);
    else if (d.act === 'home') home();
    else if (d.act === 'theme') stepTheme();
    else if (d.act === 'mood') stepMood();
    else if (d.act === 'wish') stepWish();
    else if (d.act === 'tier') { const n = $('#iNick'), w = $('#iWish'); if (n) { S.nick = n.value.trim(); S.wish = w.value.trim(); } stepTier(); }
    else if (d.act === 'copyq' && last) WJ.copy(T(last.quote));
    else if (d.act === 'card' && last) card(last).toBlob((bl) => { WJ.download(bl, 'wishwell-' + last.at.slice(0, 10) + '.png', 'image/png'); WJ.toast(T('小卡已下載')); });
  });
  $('#bStart').addEventListener('click', stepTheme);
  $('#bHist').addEventListener('click', history);
  const bM = $('#bMotion'); const setM = () => { bM.textContent = T(reduce ? '動態：關' : '動態：開'); $('#stage').classList.toggle('calm', reduce); }; setM();
  bM.addEventListener('click', () => { reduce = !reduce; store.set('reduce', reduce); setM(); });
  const bS = $('#bSound'); const setS = () => { bS.textContent = T(WJ.sfx.muted ? '聲音：關' : '聲音：開'); }; setS();
  bS.addEventListener('click', () => { WJ.sfx.setMuted(!WJ.sfx.muted); setS(); if (!WJ.sfx.muted) WJ.sfx.play('ww-ting'); });
  cv.addEventListener('pointerdown', (e) => {
    if (S.step !== 'ritual' || S.tossing) return;
    const p = view.toWorld(e), q = unmap(p.x, p.y), inW = q.u > WATER.u0 && q.u < WATER.u1 && q.v > WATER.v0 && q.v < WATER.v1;
    toss(inW ? q.u : 0.5, inW ? q.v : 0.79);
  });
  document.addEventListener('keydown', (e) => { if (S.step === 'ritual' && !S.tossing && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); toss(0.5, 0.79); } else if (e.key === 'Escape' && S.step !== 'ritual') home(); });
  window.__ww = { S, toss, home, offer };   // 本機測試用
})();
