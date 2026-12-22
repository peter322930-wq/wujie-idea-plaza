/* 無界創業工作室：分享列（分享到脆／X／複製連結／手機內建分享）。
 * 用法：頁面放 <script src=".../share.js" defer></script>，可在 <body data-share-name="作品名"> 指定名稱；
 * 預設插在 <footer> 前面，或放一個 <div id="share"></div> 指定位置。不用任何 API 金鑰。 */
(() => {
  'use strict';
  // 12-20 多語：畫面上的字由 i18n.js 換；分享出去的那句話（放在網址裡）用 wjT 翻
  const tt = window.wjT || ((k, ...a) => k.replace(/\{(\d+)\}/g, (_, i) => (a[i] === undefined ? '' : String(a[i]))));
  const tr = window.wjTr || ((s) => s);
  const L = { title: '喜歡的話，分享給朋友', th: '分享到 Threads', x: '分享到 X', copy: '複製連結', copied: '已複製！', more: '其他…',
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
    copy: '<svg class="lc" viewBox="0 0 24 24" width="1em" height="1em" style="fill:none;stroke:currentColor;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round;vertical-align:-.15em;flex:none" aria-hidden="true"><path d="m11 6 1.5-1.5a5 5 0 0 1 8.415 3.51A5 5 0 0 1 19.5 11.5L18 13" /><path d="m13 18-1.5 1.5a5 5 0 0 1-8.415-3.51A5 5 0 0 1 4.5 12.5L6 11" /><path d="m9 15 6-6" /></svg>',
  };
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
