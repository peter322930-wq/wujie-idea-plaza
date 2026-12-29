/* 無界共用庫・復古音效外掛（WJ.sfx.fx）：用 jsfxr（sfxr 的網頁版，Unlicense）在瀏覽器裡現場合成跳躍、金幣、爆炸這類 8-bit 音效。
   要先載 wj-sfx.js 和 vendor/jsfxr.js（約 40 KB，要用的頁面才載）：
     <script src="/intro/ideas/lib/wj-sfx.js?v=2"></script>
     <script src="/intro/ideas/lib/vendor/jsfxr.js?v=1"></script>
     <script src="/intro/ideas/lib/wj-sfxr.js?v=1"></script>
   用法：
     WJ.sfx.fx('jump')                 現成音（pickupCoin laserShoot explosion powerUp hitHurt jump blipSelect synth tone click random）
                                       同一個名字第一次會隨機調一個，之後一直用同一個（不會每次聽起來都不一樣）；{ fresh: true } 換一個新的
     WJ.sfx.fx('5EoyNVSy…')            在 https://sfxr.me 調好按「copy link」得到的短碼，或按 serialize 得到的 JSON 物件
     WJ.sfx.fx('jump', { vol: 0.5 })   音量 0～1（再乘上全站音量）
     WJ.sfx.fxDefine('myJump', 短碼或 JSON)  取名字，之後 WJ.sfx.fx('myJump')
   跟 WJ.sfx 共用靜音、音量、切分頁暫停。第一次點畫面前呼叫不會出聲也不會出錯。 */
(() => {
  'use strict';
  const WJ = window.WJ;
  if (!WJ || !WJ.sfx || !window.jsfxr || !window.jsfxr.sfxr) { try { console.warn('wj-sfxr：要先載 wj-sfx.js 和 vendor/jsfxr.js'); } catch (e) {} return; }
  const S = window.jsfxr.sfxr;
  const PRESETS = ['pickupCoin', 'laserShoot', 'explosion', 'powerUp', 'hitHurt', 'jump', 'blipSelect', 'synth', 'tone', 'click', 'random'];
  const named = new Map();     // 名字 → 參數（JSON 或短碼）
  const buffers = new Map();   // 名字或短碼 → AudioBuffer（合成一次就好）

  function params(sound, fresh) {
    if (typeof sound !== 'string') return sound;                       // 已經是 JSON 參數
    if (!fresh && named.has(sound)) return named.get(sound);
    if (PRESETS.indexOf(sound) >= 0) { const p = S.generate(sound); named.set(sound, p); return p; }
    return sound;                                                      // 當成 sfxr.me 的短碼
  }
  function bufferFor(sound, fresh, ac) {
    const key = typeof sound === 'string' ? sound : null;
    if (key && !fresh && buffers.has(key)) return buffers.get(key);
    const src = S.toWebAudio(params(sound, fresh), ac);
    const buf = src && src.buffer;
    if (key && buf) { if (fresh) buffers.delete(key); buffers.set(key, buf); }
    return buf;
  }
  function fx(sound, opt = {}) {
    if (WJ.sfx.muted) return false;
    try {
      const out = WJ.sfx.output(); if (!out) return false;
      const buf = bufferFor(sound, !!opt.fresh, out.ac); if (!buf) return false;
      const s = out.ac.createBufferSource(), g = out.ac.createGain();
      s.buffer = buf; g.gain.value = opt.vol == null ? 1 : Math.max(0, Math.min(1, opt.vol));
      s.connect(g); g.connect(out.master); s.start(out.ac.currentTime + (opt.delay || 0));
      return true;
    } catch (e) { return false; }
  }
  function fxDefine(name, sound) { named.set(name, sound); buffers.delete(name); }

  WJ.sfx.fx = fx;
  WJ.sfx.fxDefine = fxDefine;
  WJ.sfx.fxPresets = () => PRESETS.slice();
})();
