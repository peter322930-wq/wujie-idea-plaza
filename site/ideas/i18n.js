/* 創意廣場多語（12-19；12-20 加子頁面字典、整段翻譯）。網頁上的中文是原文（繁中）；切到別的語言就照字典換掉。
 * 字典：創意廣場首頁 lang/<代碼>.js；其他頁面在 <script src=".../i18n.js" data-pack="terms"> 指定 → lang/terms.<代碼>.js。
 * 換的範圍：文字節點、placeholder／aria-label／title／alt、網頁標題、confirm／prompt／alert 的訊息。
 * 一句話裡夾著 <b>、<a> 的段落（p、li、td、h1～h4、有 data-tb 的元素）整段一起翻：key 寫成「文字<b1>粗體</b1>文字<a2>連結</a2>」，
 *   譯文裡的標籤會換回原本的元素（連結網址照舊）。
 * 使用者寫的東西（留言、投稿、名字、簡介）放在 translate="no" 裡面，不會被換。
 * 字典 key＝繁中原文（空白縮成一格），{0}{1}＝會變的部分。字典由 ideas_i18n/ 的工具產生，不要手改。
 * 程式裡要翻譯帶使用者內容的句子：wjT('來自投稿「{0}」', 標題)；翻一段固定文字：wjTr('結論')。 */
(() => {
  'use strict';
  const LANGS = [['zh-Hant', '繁中'], ['zh-Hans', '简中'], ['en', 'EN'], ['ja', '日本'], ['ko', '한국']];   // 手機選單只有 64px 寬，標籤要短
  const READY = ['zh-Hant', 'zh-Hans', 'en', 'ja', 'ko'];   // 有字典的語言（翻好一種就加一種）
  const V = 73;                             // 字典版本：重產字典要升
  const CJK = /[㐀-鿿豈-﫿぀-ヿ]/;
  const ok = (c) => (READY.includes(c) ? c : '');
  function pick() {
    let s = ''; try { s = localStorage.getItem('wj_lang') || ''; } catch (e) {}
    const q = new URLSearchParams(location.search).get('lang') || '';
    if (ok(q)) { try { localStorage.setItem('wj_lang', q); } catch (e) {} return q; }
    if (ok(s)) return s;
    for (const l of navigator.languages || [navigator.language || '']) {
      const x = String(l).toLowerCase();
      if (/^zh-(cn|sg|hans)/.test(x)) return ok('zh-Hans') || 'zh-Hant';
      if (x.startsWith('zh')) return 'zh-Hant';
      for (const c of ['ja', 'ko', 'en']) if (x.startsWith(c)) return ok(c) || 'zh-Hant';
    }
    return 'zh-Hant';
  }
  const L = pick();
  const me = document.currentScript, PACK = (me && me.dataset.pack) || '';
  document.documentElement.lang = L;
  const FONT = { 'zh-Hans': '"Noto Sans SC","PingFang SC","Microsoft YaHei"', ja: '"Noto Sans JP","Hiragino Sans","Yu Gothic UI","Meiryo"', ko: '"Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic"' }[L];
  if (FONT) document.write('<style>:root{--font:' + FONT + ',system-ui,sans-serif}' + (L === 'ko' ? 'body{word-break:keep-all;overflow-wrap:break-word}' : '') + '</style>');   // 繁中字型沒有的字會跳別的字型，粗細不一；韓文照詞換行
  window.WJ_LANG = L;
  if (L !== 'zh-Hant') {
    document.documentElement.style.visibility = 'hidden';   // 翻好再顯示，避免先閃一下中文
    setTimeout(() => { document.documentElement.style.visibility = ''; }, 2500);
    document.write(`<script src="${me.src.replace(/i18n\.js.*$/, '')}lang/${PACK ? PACK + '.' : ''}${L}.js?v=${V}"><\/script>`);
  }

  const norm = (s) => s.replace(/\s+/g, ' ').trim();
  const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  let D = {}, PAT = [], FR = [], VAL = new Set(), ready = false;
  function prep() {   // 字典是緊接著載入的，第一次用到時才整理
    if (ready) return; ready = true;
    D = window.WJ_I18N || {}; VAL = new Set(Object.values(D));
    for (const [k, v] of Object.entries(D)) {
      if (k === v || k.includes('<')) continue;
      if (/\{\d+\}/.test(k)) {
        const parts = k.split(/\{(\d+)\}/), order = [];
        let re = '^';
        parts.forEach((p, i) => { if (i % 2) { re += '([\\s\\S]+?)'; order.push(+p); } else re += escRe(p); });
        PAT.push([new RegExp(re + '$'), order, v, k.length]);
      } else if (k.length >= 2) FR.push([k, v]);
    }
    FR.sort((a, b) => b[0].length - a[0].length);
    PAT.sort((a, b) => b[3] - a[3]);
  }
  const fill = (v, get) => v.replace(/\{(\d+)\}/g, (_, i) => get(+i));
  function tr(s) {
    if (!s || !CJK.test(s)) return s;
    prep();
    const lead = s.match(/^\s*/)[0], tail = s.match(/\s*$/)[0], n = norm(s);
    if (D[n] !== undefined) return lead + D[n] + tail;
    for (const [re, order, v] of PAT) {
      const m = n.match(re);
      if (m) return lead + fill(v, (i) => { const g = m[order.indexOf(i) + 1] || ''; return D[norm(g)] !== undefined ? D[norm(g)] : g; }) + tail;
    }
    if (L === 'ja' && (/[ぁ-んァ-ヶ]/.test(n) || VAL.has(n))) return s;   // 已經是日文（wjT／wjTr 翻好放進來的），裡面的漢字不要再當中文換一次（登録不要→登録いいえ）
    let out = n, hit = false;   // 句子被 HTML 切開時：換掉裡面認得的片段
    for (const [k, v] of FR) if (out.includes(k)) { out = out.split(k).join(v); hit = true; }
    return hit ? lead + out + tail : s;
  }
  // 程式用：翻譯帶參數的句子（參數原樣放進去，不翻）
  window.wjT = (k, ...a) => { if (L !== 'zh-Hant') prep(); return fill(L === 'zh-Hant' || D[k] === undefined ? k : D[k], (i) => (a[i] === undefined ? '' : String(a[i]))); };
  window.wjTr = (s) => (L === 'zh-Hant' ? s : tr(String(s)));

  const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'NOSCRIPT', 'CODE']);
  const ATTR = ['placeholder', 'aria-label', 'title', 'alt'];
  const tdone = new WeakMap(), adone = new WeakMap();
  const no = (el) => !el || SKIP.has(el.tagName) || el.closest('[translate="no"]');
  function doText(t) {
    if (tdone.get(t) === t.nodeValue || no(t.parentElement)) return;
    const v = tr(t.nodeValue);
    if (v !== t.nodeValue) t.nodeValue = v;
    tdone.set(t, t.nodeValue);
  }
  function doEl(el) {
    if (!el || el.closest('[translate="no"]')) return;   // textarea 的內容不翻，但 placeholder 要翻
    const seen = adone.get(el) || {};
    for (const a of ATTR) {
      const v = el.getAttribute(a);
      if (!v || seen[a] === v || !CJK.test(v)) continue;
      const x = tr(v); if (x !== v) el.setAttribute(a, x); seen[a] = x;
    }
    adone.set(el, seen);
  }
  // 整段翻譯（跟 ideas_i18n/extract.py 的 canon() 規則一樣）
  const BLOCK = 'p,li,td,th,h1,h2,h3,h4,[data-tb]';
  const INLINE = new Set(['B', 'STRONG', 'I', 'EM', 'A', 'BR', 'SPAN', 'SMALL', 'U', 'MARK', 'KBD', 'CODE']);
  const bdone = new WeakSet();
  function doBlock(el) {
    if (bdone.has(el) || no(el) || !el.firstElementChild) return;
    const map = []; let s = '';
    for (const c of el.childNodes) {
      if (c.nodeType === 3) s += c.nodeValue;
      else if (c.nodeType === 1) {
        if (!INLINE.has(c.tagName)) return;
        map.push(c); const t = c.tagName.toLowerCase() + map.length;
        s += c.tagName === 'BR' ? `<${t}>` : `<${t}>${c.textContent}</${t}>`;
      }
    }
    if (!CJK.test(s)) return;
    prep();
    const v = D[norm(s)]; if (v === undefined) return;
    const out = [], re = /<([a-z]+)(\d+)>(?:([\s\S]*?)<\/\1\2>)?/g; let i = 0, m;
    while ((m = re.exec(v))) {
      if (m.index > i) out.push(document.createTextNode(v.slice(i, m.index)));
      const o = map[+m[2] - 1]; i = re.lastIndex;
      if (!o) continue;
      const e = o.cloneNode(false); if (m[3] !== undefined && o.tagName !== 'BR') e.textContent = m[3];
      out.push(e);
    }
    if (i < v.length) out.push(document.createTextNode(v.slice(i)));
    el.replaceChildren(...out);
    bdone.add(el);
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let t;
    while ((t = w.nextNode())) tdone.set(t, t.nodeValue);   // 已經是譯文，不要再換一次
  }
  function walk(root) {
    if (root.nodeType === 3) return doText(root);
    if (root.nodeType !== 1) return;
    if (root.matches(BLOCK)) doBlock(root);
    root.querySelectorAll(BLOCK).forEach(doBlock);
    doEl(root); root.querySelectorAll('[placeholder],[aria-label],[title],[alt]').forEach(doEl);
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let t; while ((t = w.nextNode())) doText(t);
  }
  function picker() {   // 語言切換：首頁放在右上角按鈕旁邊；其他頁面放在 data-langbox
    const hb = document.querySelector('.hbtns'), lb = document.querySelector('[data-langbox]'), box = hb || lb;
    if (!box || document.getElementById('wjLang')) return;
    const s = document.createElement('select');
    s.id = 'wjLang'; s.className = 'langsel'; s.setAttribute('translate', 'no'); s.setAttribute('aria-label', 'Language');
    s.innerHTML = LANGS.filter(([c]) => READY.includes(c)).map(([c, n]) => `<option value="${c}"${c === L ? ' selected' : ''}>${n}</option>`).join('');
    s.onchange = () => {
      try { localStorage.setItem('wj_lang', s.value); } catch (e) {}
      const u = new URL(location.href); u.searchParams.delete('lang'); location.replace(u.toString());
    };
    if (!hb) {
      const st = document.createElement('style');
      st.textContent = '[data-langbox]{float:right;margin:0 0 6px 10px}[data-langbox] .langsel{background:var(--surface,#181512);color:var(--ink,#fff);border:1px solid var(--line,#2a2520);border-radius:999px;font:inherit;font-size:14px;padding:6px 10px;cursor:pointer}';
      document.head.appendChild(st);
    }
    box.prepend(s);
  }
  function start() {
    picker();
    if (L === 'zh-Hant') return;
    prep();
    for (const f of ['alert', 'confirm', 'prompt']) {
      const o = window[f];
      window[f] = function (m, ...a) { return o.call(window, tr(String(m == null ? '' : m)), ...a); };
    }
    walk(document.documentElement);
    document.documentElement.style.visibility = '';
    new MutationObserver((ms) => {
      for (const m of ms) {
        if (m.type === 'characterData') doText(m.target);
        else m.addedNodes.forEach(walk);
      }
    }).observe(document.documentElement, { childList: true, subtree: true, characterData: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
