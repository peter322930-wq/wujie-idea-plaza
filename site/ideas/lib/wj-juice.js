/* 無界共用庫・打擊感包（window.WJ.juice）：停格、慢動作、鏡頭震動與衝擊、壓扁拉長、碎片粒子、衝擊波、數字跳出、閃光、手機震動、越連越高的音階。
   可以單獨載入，不需要基礎包。只管「畫面看起來怎樣」和「遊戲時間走多快」，不碰遊戲規則。
   用法與規則：wujie-site\ideas\lib\LIBRARY.md；測試：node wujie-site\shared_lib\test_lib.mjs */
(() => {
  'use strict';
  const WJ = window.WJ = window.WJ || {};
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const SCALE = [0, 2, 4, 7, 9];   // 五聲音階：任兩個音疊在一起都不難聽，所以可以一路往上疊

  /** 第 n 個音的頻率（Hz）：連擊數直接丟進來，越高音越高，到 top 個音就停在最高 */
  function note(n, root = 293.66, top = 14) {
    const i = clamp(Math.floor(n) || 0, 0, top);
    return root * Math.pow(2, (Math.floor(i / 5) * 12 + SCALE[i % 5]) / 12);
  }

  /** opt：{ power：整體強度（0＝全關、1＝正常、1.5＝誇張），max：粒子上限（預設 240），shakePx：震動 1.0 時晃多遠（遊戲座標，預設 14），
             calm：不要晃動閃光（不給＝跟系統的「減少動態效果」設定），rnd：亂數（測試用） } */
  function create(opt = {}) {
    const rnd = opt.rnd || Math.random, max = opt.max || 240, shakePx = opt.shakePx || 14;
    const calm = opt.calm === undefined ? !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) : !!opt.calm;
    let power = opt.power === undefined ? 1 : opt.power;
    const cam = () => (calm ? 0 : power);
    let stopT = 0, stopK = 0.06, slowT = 0, slowD = 1, slowK = 1;
    let shakeV = 0, kickV = 0, flashV = 0, flashC = '#fff', t = 0;
    let parts = [], rings = [], pops = [];
    const springs = {};

    /** 每一格呼叫一次：給真實經過的秒數，回傳「遊戲該前進幾秒」（停格、慢動作時會變少）。效果自己的衰減也在這裡走。 */
    function step(dt) {
      if (!(dt > 0)) return 0;
      let g = dt;
      if (stopT > 0) { const s = Math.min(stopT, dt); g = s * stopK + (dt - s); stopT -= s; }
      if (slowT > 0) {   // 慢動作：最後 40% 慢慢回到正常速度，不會突然彈回來
        const u = clamp(slowT / slowD / 0.4, 0, 1), e = u * u * (3 - 2 * u);
        g *= 1 + (slowK - 1) * e; slowT = Math.max(0, slowT - dt);
      }
      t += dt;
      shakeV = shakeV < 0.004 ? 0 : shakeV * Math.exp(-5.5 * dt);
      kickV = Math.max(0, kickV - dt * 2.4);
      flashV = Math.max(0, flashV - dt * 3);
      for (const k in springs) {   // 壓扁拉長是彈簧：壓下去會彈過頭一次再停
        const s = springs[k];
        for (let left = dt; left > 1e-6; left -= 1 / 120) { const h = Math.min(left, 1 / 120); s.v += (-620 * s.x - 24 * s.v) * h; s.x += s.v * h; }
        if (Math.abs(s.x) < 0.002 && Math.abs(s.v) < 0.05) delete springs[k];
      }
      // 粒子、數字跟著遊戲時間走：停格時一起凍住，才有「卡一下」的感覺
      for (const p of parts) { p.t += g; p.vy += p.g * g; const d = Math.exp(-p.drag * g); p.vx *= d; p.vy *= d; p.x += p.vx * g; p.y += p.vy * g; p.a += p.va * g; }
      for (const r of rings) r.t += g;
      for (const p of pops) { p.t += g; p.x += p.vx * g; }
      if (parts.length) parts = parts.filter((p) => p.t < p.life);
      if (rings.length) rings = rings.filter((r) => r.t < r.life);
      if (pops.length) pops = pops.filter((p) => p.t < p.life);
      return g;
    }

    /** 停格：撞到的瞬間時間幾乎停住（輕 0.02、重 0.06～0.1 秒）。重複呼叫取比較長的，不會累加 */
    function stop(sec, k = 0.06) { if (power > 0 && sec * Math.min(1, power) > stopT) { stopT = sec * Math.min(1, power); stopK = k; } }
    /** 慢動作：k＝時間變幾倍（0.3＝三成速度），sec＝真實秒數 */
    function slow(k, sec) { if (power > 0) { slowK = k; slowT = slowD = sec; } }
    /** 鏡頭震動 0～1（輕 0.15、撞到 0.6、死掉 1） */
    function shake(v) { shakeV = Math.min(1.2, Math.max(shakeV, v * cam())); }
    /** 鏡頭衝擊 0～1：整個畫面往焦點推近一下再退回來 */
    function kick(v) { kickV = Math.min(1.2, Math.max(kickV, v * cam())); }
    function flash(color, v = 0.4) { flashC = color; flashV = v * (calm ? 0.3 : 1) * Math.min(1, power); }
    /** 壓扁（正）／拉長（負），0.1～0.35。name 分開記不同角色 */
    function squash(name, v) { if (power > 0) springs[name] = { x: v * Math.min(1.3, power), v: 0 }; }
    /** 角色現在的寬、高倍率：畫之前以「腳底」為原點 ctx.scale(x, y) */
    function scaleOf(name) { const s = springs[name], n = s ? clamp(s.x, -0.5, 0.5) : 0; return { x: 1 + n * 0.6, y: 1 - n }; }

    /** 噴碎片。o：{ n=10, color（字串或陣列）, speed=160, dir=0（弧度）, spread=2π, size=4, life=0.5, g=0（往下的重力）, drag=2, w,h（從多大的方塊範圍噴出來）, vx,vy（整體帶的速度） } */
    function burst(x, y, o = {}) {
      const n = Math.round((o.n || 10) * power), cs = [].concat(o.color || '#fff'), sp = o.speed || 160, spread = o.spread === undefined ? Math.PI * 2 : o.spread;
      for (let i = 0; i < n; i++) {
        const a = (o.dir || 0) + (rnd() - 0.5) * spread, v = sp * (0.35 + 0.65 * rnd());
        parts.push({ x: x + (rnd() - 0.5) * (o.w || 0), y: y + (rnd() - 0.5) * (o.h || 0), vx: Math.cos(a) * v + (o.vx || 0), vy: Math.sin(a) * v + (o.vy || 0),
          g: o.g || 0, drag: o.drag === undefined ? 2 : o.drag, a: rnd() * 6.28, va: (rnd() - 0.5) * 16, s: (o.size || 4) * (0.6 + 0.8 * rnd()), c: cs[Math.floor(rnd() * cs.length) % cs.length], t: 0, life: (o.life || 0.5) * (0.6 + 0.4 * rnd()) });
      }
      if (parts.length > max) parts.splice(0, parts.length - max);   // 超過上限丟最舊的，手機不會被粒子拖垮
    }
    /** 衝擊波圓圈 */
    function ring(x, y, o = {}) { if (power > 0) { rings.push({ x, y, r0: o.r0 || 4, r: o.r || 46, w: o.w || 4, c: o.color || '#fff', t: 0, life: o.life || 0.32 }); if (rings.length > 12) rings.shift(); } }
    /** 跳出來的字：先放大彈出、再往上飄走。o：{ color, size=22, rise=34（負的＝往下飄）, life=0.7, vx=0（捲動遊戲給跑速，字才會跟著角色走） } */
    function pop(text, x, y, o = {}) { if (power > 0) { pops.push({ text: String(text), x, y, c: o.color || '#fff', s: o.size || 22, rise: o.rise === undefined ? 34 : o.rise, vx: o.vx || 0, t: 0, life: o.life || 0.7 }); if (pops.length > 12) pops.shift(); } }
    /** 手機震動（Android；iPhone 網頁不支援，會直接略過） */
    function buzz(ms) { try { if (power > 0 && !calm && navigator.vibrate) navigator.vibrate(ms); } catch (e) {} }

    /** 開始畫「會跟著鏡頭晃」的東西；fx,fy＝衝擊時往哪裡推近（通常是角色）。畫完一定要 end(ctx) */
    function begin(ctx, fx = 0, fy = 0) {
      ctx.save();
      if (shakeV > 0) {   // 幾個不同頻率的波疊起來：比每格亂跳順，高更新率螢幕也不會糊成一團
        const a = shakeV * shakePx;
        ctx.translate(a * (Math.sin(t * 71) + 0.5 * Math.sin(t * 113 + 1)) / 1.5, a * (Math.sin(t * 83 + 2) + 0.5 * Math.sin(t * 131)) / 1.5);
      }
      if (kickV > 0) { const z = 1 + 0.1 * kickV * kickV; ctx.translate(fx, fy); ctx.scale(z, z); ctx.translate(-fx, -fy); }
    }
    function end(ctx) { ctx.restore(); }
    /** 畫碎片、衝擊波、跳字（座標＝呼叫時給的座標；捲動遊戲先 ctx.translate(-鏡頭x, 0) 再呼叫） */
    function draw(ctx, font = 'system-ui, sans-serif') {
      ctx.save();
      for (const p of parts) {
        const k = 1 - p.t / p.life, s = p.s * (0.3 + 0.7 * k), c = Math.cos(p.a) * s / 2, d = Math.sin(p.a) * s / 2;
        ctx.globalAlpha = Math.min(1, k * 2); ctx.fillStyle = p.c;
        ctx.beginPath(); ctx.moveTo(p.x + c, p.y + d); ctx.lineTo(p.x - d, p.y + c); ctx.lineTo(p.x - c, p.y - d); ctx.lineTo(p.x + d, p.y - c); ctx.fill();
      }
      for (const r of rings) {
        const k = r.t / r.life, e = 1 - (1 - k) * (1 - k);
        ctx.globalAlpha = 1 - k; ctx.strokeStyle = r.c; ctx.lineWidth = Math.max(0.5, r.w * (1 - k));
        ctx.beginPath(); ctx.arc(r.x, r.y, r.r0 + (r.r - r.r0) * e, 0, 6.2832); ctx.stroke();
      }
      ctx.textAlign = 'center';
      for (const p of pops) {
        const k = p.t / p.life, z = p.t < 0.12 ? 0.5 + 0.9 * (p.t / 0.12) : 1 + 0.4 * Math.exp(-(p.t - 0.12) * 16);
        ctx.globalAlpha = k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4; ctx.fillStyle = p.c;
        ctx.font = '900 ' + (p.s * z).toFixed(1) + 'px ' + font;
        ctx.fillText(p.text, p.x, p.y - p.rise * (1 - (1 - k) * (1 - k)));
      }
      ctx.restore();
    }
    /** 蓋在最上面的閃光（放在 end 之後畫） */
    function drawFlash(ctx, w, h) { if (flashV > 0) { ctx.save(); ctx.globalAlpha = Math.min(1, flashV); ctx.fillStyle = flashC; ctx.fillRect(0, 0, w, h); ctx.restore(); } }

    /** 全部清掉（重新開局時） */
    function reset() { stopT = slowT = shakeV = kickV = flashV = 0; parts = []; rings = []; pops = []; for (const k in springs) delete springs[k]; }

    return {
      step, stop, slow, shake, kick, flash, squash, scaleOf, burst, ring, pop, buzz, begin, end, draw, drawFlash, reset, calm,
      get power() { return power; }, set power(v) { power = Math.max(0, Number(v) || 0); if (!power) reset(); },
      get state() { return { stop: stopT, slow: slowT, shake: shakeV, kick: kickV, flash: flashV, parts: parts.length, rings: rings.length, pops: pops.length }; },
    };
  }

  WJ.juice = { create, note };
})();
