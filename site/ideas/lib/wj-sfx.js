/* 無界共用庫・音效包（window.WJ.sfx）：不用音檔，用 WebAudio 現場合成的短音效。
   可以單獨載入，不需要基礎包。瀏覽器規定「使用者點過畫面才能出聲」，第一次點擊前呼叫不會有聲音也不會出錯。
   用法與規則：wujie-site\ideas\lib\LIBRARY.md；測試：node wujie-site\shared_lib\test_lib.mjs */
(() => {
  'use strict';
  const WJ = window.WJ = window.WJ || {};
  const MUTE_KEY = 'wj:sfx:muted';   // 全站共用：在一個作品關了聲音，其他作品也是關的
  let ac = null, master = null, vol = 1;
  let muted = false;
  try { muted = localStorage.getItem(MUTE_KEY) === '1'; } catch (e) {}

  function ctx() {
    if (ac) return ac;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ac = new AC(); master = ac.createGain(); master.gain.value = vol; master.connect(ac.destination);
    return ac;
  }
  /** 第一次點擊／按鍵時把音訊打開（這個檔一載入就自動掛好，通常不用自己叫） */
  function unlock() { try { const a = ctx(); if (a && a.state === 'suspended') a.resume(); } catch (e) {} }

  /** 一個音：頻率從 f0 滑到 f1（Hz），dur 秒，音量 0～1，波形 sine／square／triangle／sawtooth；delay＝幾秒後才響 */
  function beep(f0, f1, dur = 0.12, v = 0.12, type = 'sine', delay = 0) {
    if (muted) return;
    try {
      const a = ctx(); if (!a) return;
      const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + delay;
      o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, f1 || f0), t + dur);
      g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
    } catch (e) {}
  }
  /** 一段雜訊（碰撞、爆裂、沙沙聲） */
  function noise(dur = 0.15, v = 0.12, delay = 0) {
    if (muted) return;
    try {
      const a = ctx(); if (!a) return;
      const n = Math.max(1, Math.floor(a.sampleRate * dur)), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
      const s = a.createBufferSource(), g = a.createGain(), t = a.currentTime + delay;
      s.buffer = buf; g.gain.setValueAtTime(v, t); s.connect(g); g.connect(master); s.start(t);
    } catch (e) {}
  }

  /** 現成的幾個音；define() 可以加自己的或蓋掉 */
  const presets = {
    click: () => beep(660, 520, 0.05, 0.08, 'triangle'),
    pop: () => beep(420, 110, 0.16, 0.12),
    ok: () => { beep(523, 523, 0.09, 0.1, 'triangle'); beep(784, 784, 0.14, 0.1, 'triangle', 0.09); },
    bad: () => beep(220, 110, 0.25, 0.12, 'sawtooth'),
    coin: () => { beep(988, 988, 0.06, 0.09, 'square'); beep(1319, 1319, 0.18, 0.09, 'square', 0.06); },
    hit: () => { noise(0.12, 0.14); beep(160, 60, 0.12, 0.12, 'square'); },
    win: () => { [523, 659, 784, 1047].forEach((f, i) => beep(f, f, 0.16, 0.1, 'triangle', i * 0.1)); },
  };
  function define(name, fn) { presets[name] = fn; }
  function play(name) { const fn = presets[name]; if (fn) fn(); return !!fn; }

  function setMuted(on, remember = true) {
    muted = !!on;
    if (remember) { try { localStorage.setItem(MUTE_KEY, muted ? '1' : '0'); } catch (e) {} }
    return muted;
  }
  function setVolume(v) { vol = Math.max(0, Math.min(1, Number(v) || 0)); if (master) master.gain.value = vol; return vol; }

  for (const ev of ['pointerdown', 'keydown', 'touchstart']) window.addEventListener(ev, unlock, { passive: true });
  // 切到別的分頁就停音訊（省電，也不會回來時一次爆出一堆聲音）
  document.addEventListener('visibilitychange', () => {
    try { if (ac) { if (document.hidden) ac.suspend(); else ac.resume(); } } catch (e) {}
  });

  WJ.sfx = {
    beep, noise, play, define, unlock, setMuted, setVolume,
    get muted() { return muted; }, get volume() { return vol; }, names: () => Object.keys(presets),
    /** 給外掛用（例如 wj-sfxr.js）：拿到同一個音訊和總音量，跟著靜音、音量、切分頁暫停。還不能出聲時回傳 null */
    output: () => { try { const a = ctx(); return a ? { ac: a, master } : null; } catch (e) { return null; } },
  };
})();
