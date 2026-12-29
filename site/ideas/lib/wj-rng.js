/* 無界共用庫・亂數包（window.WJ.rng）：可以指定種子的亂數（同種子＝同結果，每日挑戰、分享種子、重播都靠它）。
   ★ 這個檔是產生的，不要手改：來源 wujie_engine/wj/rng.js，重產 node wujie-site/shared_lib/build_rng.mjs
   可以單獨載入，不需要基礎包。用法與規則：wujie-site\ideas\lib\LIBRARY.md */
(() => {
  'use strict';
  const WJ = window.WJ = window.WJ || {};

  // ── 以下跟引擎同一份 ──
  // 無界引擎 wj/rng：兩條亂數（12-01，研究報告 M1）
  //  - rnd(S)：「遊戲亂數」。種子存在遊戲狀態 S.r 裡（跟存檔一起存），同種子＋同操作＝同結果，錄影才能重播。
  //            會影響遊戲結果的東西（掉落、生怪、委託、暴擊…）一律用它。
  //  - fx()  ：「特效亂數」。粒子、抖動、音高這些純畫面的東西用它，不會影響遊戲結果，也不用重播。
  // 遊戲邏輯檔（game.json 的 "logic"）裡出現 Math.random／Date.now 時，tools/build.mjs 會擋下來。

  /** 遊戲亂數（mulberry32），狀態放在 S.r；回傳 0～1 */
  function rnd (S) {
    let t = (S.r = (S.r + 0x6D2B79F5) | 0)
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const rndRange = (S, a, b) => a + rnd(S) * (b - a)
  const rndInt = (S, n) => Math.floor(rnd(S) * n)
  const rndPick = (S, arr) => arr[Math.floor(rnd(S) * arr.length)]

  /** 特效亂數：只給畫面用 */
  const fx = () => Math.random()
  const fxRange = (a, b) => a + Math.random() * (b - a)

  /** 獨立的小亂數產生器（測試機器人、關卡產生器用，不放在遊戲狀態裡） */
  function makeRng (seed = 1) { const h = { r: seed | 0 }; return () => rnd(h) }
  // ── 以上跟引擎同一份 ──

  /** 文字 → 種子（FNV-1a）。例：makeRng(seedOf('2026-12-23')) 就是「每天一樣」的亂數 */
  function seedOf (str) {
    let h = 0x811c9dc5
    for (const ch of String(str)) { h ^= ch.codePointAt(0); h = Math.imul(h, 0x01000193) }
    return h | 0
  }
  /** 洗牌（原地改、也回傳）。next＝makeRng() 給的函式 */
  function shuffle (next, arr) {
    for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); const t = arr[i]; arr[i] = arr[j]; arr[j] = t }
    return arr
  }

  WJ.rng = { rnd, rndRange, rndInt, rndPick, fx, fxRange, makeRng, seedOf, shuffle }
})();
