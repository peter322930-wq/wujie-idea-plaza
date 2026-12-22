/* 無界官方社群連結（12-21 主人）：Threads、X 圖示按鈕，旁邊標「官方」。換帳號、加平台只改下面 LINKS。
 * 誰會載入：works/bar.js（頁尾意見回饋列後面自動加）、home_btn.js（外部頁的頁尾列後面自動加）；
 *   其他頁面自己加一行：<script src="/intro/ideas/social.js?v=1" data-after="<CSS 選擇器>" data-theme="dark" defer></script>
 *   data-after＝排在哪個元素後面（沒寫：排在意見回饋列後面，再沒有就放頁面最底下）；data-theme="dark" 深色底用。
 * 語言跟著 wj_lang（換語言頁面會重新整理）；圖示是 Simple Icons（CC0）。 */
(() => {
  'use strict';
  if (document.querySelector('.wjsoc')) return;   // 一頁只放一次
  const me = document.currentScript;
  const D = (me && me.dataset) || {};
  const LINKS = [
    { name: 'Threads', url: 'https://www.threads.com/@yyds342',
      svg: 'M12.186 24h-.007c-3.581-.024-6.334-1.205-8.184-3.509C2.35 18.44 1.5 15.586 1.472 12.01v-.017c.03-3.579.879-6.43 2.525-8.482C5.845 1.205 8.6.024 12.18 0h.014c2.746.02 5.043.725 6.826 2.098 1.677 1.29 2.858 3.13 3.509 5.467l-2.04.569c-1.104-3.96-3.898-5.984-8.304-6.015-2.91.022-5.11.936-6.54 2.717C4.307 6.504 3.616 8.914 3.589 12c.027 3.086.718 5.496 2.057 7.164 1.43 1.783 3.631 2.698 6.54 2.717 2.623-.02 4.358-.631 5.8-2.045 1.647-1.613 1.618-3.593 1.09-4.798-.31-.71-.873-1.3-1.634-1.75-.192 1.352-.622 2.446-1.284 3.272-.886 1.102-2.14 1.704-3.73 1.79-1.202.065-2.361-.218-3.259-.801-1.063-.689-1.685-1.74-1.752-2.964-.065-1.19.408-2.285 1.33-3.082.88-.76 2.119-1.207 3.583-1.291a13.853 13.853 0 0 1 3.02.142c-.126-.742-.375-1.332-.75-1.757-.513-.586-1.308-.883-2.359-.89h-.029c-.844 0-1.992.232-2.721 1.32L7.734 7.847c.98-1.454 2.568-2.256 4.478-2.256h.044c3.194.02 5.097 1.975 5.287 5.388.108.046.216.094.321.142 1.49.7 2.58 1.761 3.154 3.07.797 1.82.871 4.79-1.548 7.158-1.85 1.81-4.094 2.628-7.277 2.65Zm1.003-11.69c-.242 0-.487.007-.739.021-1.836.103-2.98.946-2.916 2.143.067 1.256 1.452 1.839 2.784 1.767 1.224-.065 2.818-.543 3.086-3.71a10.5 10.5 0 0 0-2.215-.221z' },
    { name: 'X', url: 'https://x.com/p0terfgggikk',
      svg: 'M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z' },
  ];
  const lang = (() => { try { return localStorage.getItem('wj_lang') || ''; } catch (e) { return ''; } })() || (navigator.language || '');
  const pick = (zhs, zht, ja, ko, en) => (/^zh-(cn|sg|hans)/i.test(lang) ? zhs : /^zh/i.test(lang) ? zht : /^ja/i.test(lang) ? ja : /^ko/i.test(lang) ? ko : en);
  const OFF = pick('官方', '官方', '公式', '공식', 'Official');
  const FOLLOW = pick('关注我们', '追蹤我們', 'フォローする', '팔로우하기', 'Follow us');
  function go() {
    if (document.querySelector('.wjsoc')) return;
    const dark = D.theme === 'dark' || (!D.theme && !!document.querySelector('.wjsup'));   // bar.js 的頁面都是深色
    const fg = dark ? '#e8e2d6' : '#1d2a2e', sub = dark ? '#8f8a84' : '#5b6b70', bd = dark ? '#3a3226' : 'rgba(14,107,116,.28)', bg = dark ? 'rgba(24,21,18,.85)' : 'rgba(255,255,255,.85)';
    const css = document.createElement('style');
    css.textContent = `.wjsoc{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:8px;margin:14px auto 18px;padding:0 16px;font:14px/1.5 system-ui,"Noto Sans TC","Microsoft JhengHei",sans-serif;color:${sub}}
      .wjsoc .l{margin-right:2px}
      .wjsoc a{display:inline-flex;align-items:center;gap:7px;min-height:38px;padding:0 14px;border-radius:999px;text-decoration:none;font-weight:600;background:${bg};color:${fg};border:1px solid ${bd};white-space:nowrap}
      .wjsoc a:hover,.wjsoc a:focus-visible{border-color:#c9a45a;outline:none}
      .wjsoc svg{width:16px;height:16px;fill:currentColor;flex:none}
      .wjsoc .o{font-size:12px;font-weight:700;padding:1px 6px;border-radius:999px;background:#c9a45a;color:#14110e}
      @media print{.wjsoc{display:none}}`;
    document.head.appendChild(css);
    const row = document.createElement('div');
    row.className = 'wjsoc'; row.setAttribute('translate', 'no'); row.setAttribute('aria-label', FOLLOW);
    const l = document.createElement('span'); l.className = 'l'; l.textContent = FOLLOW; row.appendChild(l);
    for (const s of LINKS) {
      const a = document.createElement('a');
      a.href = s.url; a.target = '_blank'; a.rel = 'noopener me';
      a.setAttribute('aria-label', OFF + ' ' + s.name);
      a.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${s.svg}"/></svg><span></span><span class="o"></span>`;
      a.children[1].textContent = s.name; a.children[2].textContent = OFF;
      row.appendChild(a);
    }
    const after = (D.after && document.querySelector(D.after)) || document.querySelector('.wjsup2') || document.querySelector('.wjsup');
    if (after) after.insertAdjacentElement('afterend', row); else document.body.appendChild(row);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();
