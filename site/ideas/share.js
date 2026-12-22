/* 無界創業工作室：分享列（分享到脆／X／LINE／IG／Discord／複製連結／手機內建分享）。
 * 用法：頁面放 <script src=".../share.js" defer></script>，可在 <body data-share-name="作品名"> 指定名稱；
 * 預設插在 <footer> 前面，或放一個 <div id="share"></div> 指定位置。不用任何 API 金鑰。 */
(() => {
  'use strict';
  // 12-20 多語：畫面上的字由 i18n.js 換；分享出去的那句話（放在網址裡）用 wjT 翻
  const tt = window.wjT || ((k, ...a) => k.replace(/\{(\d+)\}/g, (_, i) => (a[i] === undefined ? '' : String(a[i]))));
  const tr = window.wjTr || ((s) => s);
  const L = { title: '喜歡的話，分享給朋友', th: '分享到 Threads', x: '分享到 X', copy: '複製連結', copied: '已複製！', more: '其他…', line: '分享到 LINE', ig: '分享到 IG', dc: '分享到 Discord', igDone: '已複製，貼到 IG 就能分享', dcDone: '已複製，貼到 Discord 就能分享',
    text: (n) => n ? tt('我在「無界創業工作室」發現了「{0}」，你也來試試看', tr(n)) : tr('「無界創業工作室」：你說想法，我做網頁。有想做的東西可以來投稿') };
  const css = `.wj-share{margin:36px 0 0;padding:18px;border:1px solid var(--line,#2a2520);border-radius:14px;background:var(--surface,#181512)}
.wj-share h2{font-size:17px;margin:0 0 12px}
.wj-share .wj-row{display:flex;flex-wrap:wrap;gap:10px}
.wj-share a,.wj-share button{display:inline-flex;align-items:center;gap:8px;min-height:46px;padding:10px 16px;border-radius:10px;font:inherit;font-size:15px;font-weight:700;text-decoration:none;cursor:pointer;border:1px solid var(--line,#2a2520);background:var(--bg,#0c0a08);color:var(--ink,#fff)}
.wj-share a:hover,.wj-share button:hover{border-color:var(--accent,#c9a45a)}
.wj-share svg{width:18px;height:18px;fill:currentColor;flex:none}`;
  const ICON = {
    th: '<b style="font-size:18px;line-height:1" aria-hidden="true">@</b>',
    x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>',
    // LINE／Instagram／Discord 圖示：Simple Icons（CC0），只取路徑、跟 X 一樣單色
    line: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19.365 9.863c.349 0 .63.285.63.631 0 .345-.281.63-.63.63H17.61v1.125h1.755c.349 0 .63.283.63.63 0 .344-.281.629-.63.629h-2.386c-.345 0-.627-.285-.627-.629V8.108c0-.345.282-.63.63-.63h2.386c.346 0 .627.285.627.63 0 .349-.281.63-.63.63H17.61v1.125h1.755zm-3.855 3.016c0 .27-.174.51-.432.596-.064.021-.133.031-.199.031-.211 0-.391-.09-.51-.25l-2.443-3.317v2.94c0 .344-.279.629-.631.629-.346 0-.626-.285-.626-.629V8.108c0-.27.173-.51.43-.595.06-.023.136-.033.194-.033.195 0 .375.104.495.254l2.462 3.33V8.108c0-.345.282-.63.63-.63.345 0 .63.285.63.63v4.771zm-5.741 0c0 .344-.282.629-.631.629-.345 0-.627-.285-.627-.629V8.108c0-.345.282-.63.63-.63.346 0 .628.285.628.63v4.771zm-2.466.629H4.917c-.345 0-.63-.285-.63-.629V8.108c0-.345.285-.63.63-.63.348 0 .63.285.63.63v4.141h1.756c.348 0 .629.283.629.63 0 .344-.282.629-.629.629M24 10.314C24 4.943 18.615.572 12 .572S0 4.943 0 10.314c0 4.811 4.27 8.842 10.035 9.608.391.082.923.258 1.058.59.12.301.079.766.038 1.08l-.164 1.02c-.045.301-.24 1.186 1.049.645 1.291-.539 6.916-4.078 9.436-6.975C23.176 14.393 24 12.458 24 10.314"/></svg>',
    ig: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077"/></svg>',
    dc: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189Z"/></svg>',
    copy: '<svg class="lc" viewBox="0 0 24 24" width="1em" height="1em" style="fill:none;stroke:currentColor;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round;vertical-align:-.15em;flex:none" aria-hidden="true"><path d="m11 6 1.5-1.5a5 5 0 0 1 8.415 3.51A5 5 0 0 1 19.5 11.5L18 13" /><path d="m13 18-1.5 1.5a5 5 0 0 1-8.415-3.51A5 5 0 0 1 4.5 12.5L6 11" /><path d="m9 15 6-6" /></svg>',
  };
  // 12-22 LINE／IG／Discord。LINE 有官方分享網址；IG 和 Discord 沒有「分享連結」的入口，做成複製後提示貼上（手機另有「其他…」叫出系統分享選單）。
  // 作品卡的分享選單、作者主頁（plaza.js）也用這個：wjShareExtra(那句話, 來源標記→網址, 不要圖示)
  const escA = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  window.wjShareExtra = (text, url, plain) => {
    const ic = (k) => (plain ? '' : ICON[k]);
    return `<a href="https://social-plugins.line.me/lineit/share?url=${encodeURIComponent(url('share_line'))}&text=${encodeURIComponent(text)}" target="_blank" rel="noopener">${ic('line')}${L.line}</a>
      <button type="button" data-sx="ig" data-u="${escA(url('share_ig'))}">${ic('ig')}<span>${L.ig}</span></button>
      <button type="button" data-sx="dc" data-u="${escA(text + ' ' + url('share_dc'))}">${ic('dc')}<span>${L.dc}</span></button>`;
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-sx]'); if (!b) return;
    const s = b.querySelector('span'), ig = b.dataset.sx === 'ig', v = b.dataset.u;
    navigator.clipboard.writeText(v).then(() => { s.textContent = ig ? L.igDone : L.dcDone; setTimeout(() => { s.textContent = ig ? L.ig : L.dc; }, 3500); }).catch(() => { prompt(L.copy, v); });
  });
  function init() {
    const name = document.body.dataset.shareName || '';
    // 分享出去的網址加來源標記（?s=），之後報表看得出是從脆還是 X 來的
    const base = location.origin + location.pathname;
    const url = (s) => base + '?s=' + s;
    const text = L.text(name);
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    const box = document.createElement('section'); box.className = 'wj-share';
    box.innerHTML = `<h2>${L.title}</h2><div class="wj-row">
      <a href="https://www.threads.net/intent/post?text=${encodeURIComponent(text + ' ' + url('share_th'))}" target="_blank" rel="noopener">${ICON.th}${L.th}</a>
      <a href="https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url('share_x'))}" target="_blank" rel="noopener">${ICON.x}${L.x}</a>
      ${window.wjShareExtra(text, url)}
      <button type="button" data-copy>${ICON.copy}<span>${L.copy}</span></button>
      ${navigator.share ? `<button type="button" data-native>${L.more}</button>` : ''}</div>`;
    box.querySelector('[data-copy]').onclick = (e) => {
      const b = e.currentTarget.querySelector('span');
      navigator.clipboard.writeText(url('share_link')).then(() => { b.textContent = L.copied; setTimeout(() => { b.textContent = L.copy; }, 1500); }).catch(() => { prompt(L.copy, url('share_link')); });
    };
    const nb = box.querySelector('[data-native]');
    if (nb) nb.onclick = () => navigator.share({ title: document.title, text, url: url('share_native') }).catch(() => {});
    const slot = document.getElementById('share');
    if (slot) slot.replaceWith(box);
    else { const f = document.querySelector('footer'); const wrap = document.createElement('div'); wrap.className = 'wrap'; wrap.appendChild(box); f ? f.before(wrap) : document.body.appendChild(wrap); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
