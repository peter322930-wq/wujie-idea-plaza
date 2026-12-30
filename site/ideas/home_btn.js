/* 回創意廣場的小按鈕（12-20）：給不是創意廣場自己做的作品頁用（例如 /water/，主人的 Codex 做的），只加小按鈕、不動頁面其他東西。
 * 用法：<script src="/intro/ideas/home_btn.js?v=3" data-after="#live" defer></script>
 *   data-after＝🏠 要排在哪個元素後面（找不到就固定在畫面左下角）；data-theme="dark" 換深色；
 *   data-id＝作品 id（沒寫就用網址第一段，例如 /water/ → water），意見回饋／贊助會標註從哪頁來。
 * 12-20 起頁面最底下一律加「💬 意見回饋」「☕ 贊助支持」一列，連到創意廣場同一份表單（跟 works/bar.js 一樣）。
 *   放頁尾不放在 🏠 旁邊：手機上頁首擠三顆會把別人的標題擠歪（/water/ 實測）。data-sup="off" 可關。
 * 12-21 v4：也記瀏覽和「真的用了」（見檔案最後）。
 * 12-21 v5（深淵房間大廳用）：不在 wujiegames.com 主網域時連結自動用完整網址；data-corner="right" 改放右下；
 *   data-show="#hubUI,#lobby"＝只有這些元素看得到時才顯示 🏠（遊戲中自動藏起來）；data-src="abyss"＝連到廣場時帶 ?s= 來源。
 * 12-21 v6：頁尾列後面加「官方 Threads／X」（social.js）；data-sup="off" 的頁面（深淵房間）不加。 */
(() => {
  'use strict';
  const me = document.currentScript;
  const D = (me && me.dataset) || {};
  const onMain = /^(www\.)?wujiegames\.com$|^127\.0\.0\.1$|^localhost$/.test(location.hostname);
  const HOME = (onMain ? '' : 'https://wujiegames.com') + '/intro/ideas/';
  const SQ = /^[a-z0-9_-]{2,24}$/.test(D.src || '') ? '?s=' + D.src : '';
  const lang = (() => { try { return localStorage.getItem('wj_lang') || ''; } catch (e) { return ''; } })() || (navigator.language || '');
  const pick = (zhs, zht, ja, ko, en) => (/^zh-(cn|sg|hans)/i.test(lang) ? zhs : /^zh/i.test(lang) ? zht : /^ja/i.test(lang) ? ja : /^ko/i.test(lang) ? ko : en);
  const L = pick('无界创意工作室', '無界創意工作室', '無界スタジオ', '무계 스튜디오', 'Wujie Studio');
  const LF = pick('意见反馈', '意見回饋', 'フィードバック', '의견 보내기', 'Feedback');
  const LS = pick('赞助支持', '贊助支持', '支援する', '후원하기', 'Support us');
  const LQ = pick('觉得好玩、发现 bug，或有什么想法？', '覺得好玩、發現 bug，或有什麼想法？', '楽しかった？バグや意見があればどうぞ。', '재미있었나요? 버그나 의견이 있으면 알려 주세요.', 'Enjoyed it, found a bug, or have an idea?');
  const id = ((me && me.dataset.id) || (location.pathname.split('/')[1] || '')).toLowerCase();
  const q = /^[a-z0-9_-]{2,32}$/.test(id) ? '?from=' + id : '';
  function go() {
    const dark = me && me.dataset.theme === 'dark';
    const fg = dark ? '#c79743' : '#0e6b74', bg = dark ? 'rgba(20,17,14,.85)' : 'rgba(255,255,255,.85)', bd = dark ? '#3a3226' : 'rgba(14,107,116,.28)';
    const css = document.createElement('style');
    css.textContent = `.wjhome{display:inline-flex;align-items:center;gap:5px;margin-left:10px;padding:4px 11px;border-radius:999px;font:600 13px/1.4 system-ui,"Noto Sans TC","Microsoft JhengHei",sans-serif;text-decoration:none;white-space:nowrap;
      background:${bg};color:${fg};border:1px solid ${bd};flex:none}
      .wjhome:hover{background:${dark ? '#211d19' : '#fff'};border-color:currentColor}
      .wjhome svg{width:19px;height:18px;fill:currentColor}
      .wjhome.fix{position:fixed;left:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:9999;margin:0;box-shadow:0 2px 10px rgba(0,0,0,.18)}
      @media (max-width:520px){.wjhome:not(.fix) .t{display:none}.wjhome:not(.fix){padding:5px 7px;margin-left:6px}}
      .wjsup2{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:8px;margin:28px auto 18px;padding:0 16px calc(env(safe-area-inset-bottom) + 8px);font:14px/1.5 system-ui,"Noto Sans TC","Microsoft JhengHei",sans-serif;color:${dark ? '#8f8a84' : '#5b6b70'}}
      .wjsup2 span{flex-basis:100%;text-align:center}
      .wjsup2 a{display:inline-flex;align-items:center;gap:5px;min-height:38px;padding:0 14px;border-radius:999px;text-decoration:none;font-weight:600;background:${bg};color:${fg};border:1px solid ${bd}}
      .wjsup2 a:hover{border-color:currentColor}
      @media print{.wjhome,.wjsup2{display:none}}`;
    document.head.appendChild(css);
    const a = document.createElement('a');
    a.className = 'wjhome'; a.href = HOME + SQ; a.title = L; a.setAttribute('aria-label', L);
    a.innerHTML = '<svg class="wm" viewBox="0 0 575 539" aria-hidden="true"><path d="M12 138L163.5 138L221.7 224L195 262.5L139 179.5L79 179.5L157 344L287.5 156L418 344L496 179.5L436 179.5L380 262.5L353.3 224L411.5 138L563 138L379.7 527L242.3 324.7L268.7 287L373.5 440L396.5 389.5L287.5 231.5L178.5 389.5L202 440L251.7 367L278 405L195.3 527ZM287.5 11.5C289.9 48.7 304.8 64.5 340 67C304.8 69.5 289.9 85.3 287.5 122.5C285.1 85.3 270.2 69.5 235 67C270.2 64.5 285.1 48.7 287.5 11.5Z"/></svg><span class="t"></span>';
    a.querySelector('.t').textContent = L;
    const after = me && me.dataset.after && document.querySelector(me.dataset.after);
    if (after) after.insertAdjacentElement('afterend', a); else { a.classList.add('fix'); if (D.corner === 'right') { a.style.left = 'auto'; a.style.right = '12px'; } document.body.appendChild(a); }
    if (D.show) {   // shortcut: 每 0.4 秒看一次那些元素有沒有顯示（不用改遊戲程式）；之後遊戲本身有狀態事件再改成監聽
      const vis = () => { try { return Array.from(document.querySelectorAll(D.show)).some((el) => el.getClientRects().length > 0); } catch (e) { return true; } };
      const tick = () => { a.style.display = vis() ? '' : 'none'; };
      tick(); setInterval(tick, 400);
    }
    if (me && me.dataset.sup === 'off') return;
    const row = document.createElement('div');
    row.className = 'wjsup2'; row.setAttribute('role', 'group'); row.setAttribute('aria-label', LF + ' / ' + LS);
    const mk = (href, ic, text) => { const x = document.createElement('a'); x.href = href; x.innerHTML = ic; x.append(text); return x; };
    const sp = document.createElement('span'); sp.textContent = LQ;
    row.append(sp, mk(HOME + q + '#feedback', '<svg class="lc" viewBox="0 0 24 24" width="1em" height="1em" style="fill:none;stroke:currentColor;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round;vertical-align:-.15em;flex:none" aria-hidden="true"><path d="M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719" /></svg>', LF), mk(HOME + q + '#sponsor', '<svg class="lc" viewBox="0 0 24 24" width="1em" height="1em" style="fill:none;stroke:currentColor;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round;vertical-align:-.15em;flex:none" aria-hidden="true"><path d="M10 2v2" /><path d="M14 2v2" /><path d="M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1" /><path d="M6 2v2" /></svg>', LS));
    document.body.appendChild(row);
    // 12-21 v6：頁尾列後面接「官方 Threads／X」（social.js，帳號只在那個檔改）
    const s = document.createElement('script'); s.src = HOME + 'social.js?v=2'; if (dark) s.dataset.theme = 'dark'; else s.dataset.theme = 'light'; document.head.appendChild(s);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();

  // 12-21 瀏覽／「真的用了」紀錄（跟 works/bar.js 同一組裝置代碼、來源、?notrack=1）：Codex 做的頁面不用改自己的檔也能算數。
  //   作品 id 不在創意廣場清單裡，伺服器會直接忽略。data-track="off" 可關。
  if (!q || location.protocol === 'file:' || (me && me.dataset.track === 'off')) return;
  const ls = { get: (k) => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } },
               set: (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch (e) {} } };
  const u = new URL(location.href), nt = u.searchParams.get('notrack');
  if (nt === '1' || nt === '0') ls.set('wj_notrack', nt === '1' ? '1' : '');
  if (ls.get('wj_notrack') === '1') return;
  let did = ls.get('wj_did');
  if (!did) { did = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => (b % 36).toString(36)).join(''); ls.set('wj_did', did); }
  const sq = (u.searchParams.get('s') || '').toLowerCase();
  if (/^[a-z0-9_-]{2,24}$/.test(sq)) ls.set('wj_src', sq + '|' + Date.now());
  const [s0, t0] = ls.get('wj_src').split('|');
  const SRC = s0 && Date.now() - Number(t0) < 30 * 864e5 ? s0 : '';
  const beacon = (op) => { try { navigator.sendBeacon('/api/studio', new Blob([JSON.stringify({ op, id, did, s: SRC })], { type: 'application/json' })); } catch (e) {} };
  beacon('view');
  // 12-26 停留時長：跟 works/bar.js 的 stayTimer 同一套（畫面在前景才算，切走／關掉／每 5 分鐘送一段秒數）
  // 這支檔的網址 ?v=7 寫在 Codex 的頁面裡、不改它們，所以改完要清 Cloudflare 快取（C:\AI\stay_track_20261226\cf_purge.py）
  {
    let acc = 0, ts = document.visibilityState === 'visible' ? Date.now() : 0;
    const flush = () => {
      if (ts) { acc += Date.now() - ts; ts = document.visibilityState === 'visible' ? Date.now() : 0; }
      const sec = Math.floor(acc / 1000);
      if (sec >= 1) { acc -= sec * 1000; try { navigator.sendBeacon('/api/studio', new Blob([JSON.stringify({ op: 'stay', id, did, sec: Math.min(sec, 1800) })], { type: 'application/json' })); } catch (e) {} }
    };
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { if (!ts) ts = Date.now(); } else flush(); });
    addEventListener('pagehide', flush);
    setInterval(() => { if (ts) flush(); }, 300000);
  }
  // 第一次在頁面上按下（滑鼠、手指、鍵盤）就算「用了」；點我們自己的 🏠 和回饋列不算
  const onUse = (e) => {
    if (e.target && e.target.closest && e.target.closest('.wjhome,.wjsup2')) return;
    beacon('use');
    for (const k of ['pointerdown', 'keydown']) removeEventListener(k, onUse, true);
  };
  for (const k of ['pointerdown', 'keydown']) addEventListener(k, onUse, true);
})();
