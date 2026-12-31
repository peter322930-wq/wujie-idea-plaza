/* 無界創意工作室「創意廣場」（12-19）：分頁（熱門／最新／創意投稿／我的收藏）、作品卡片、瀏覽／讚／收藏、分享、搜尋、收藏碼。
 * 伺服器：POST /api/studio（server/studio_api.py）。新作品：加進 works_data.js（說明寫在那個檔開頭）。 */
(() => {
  'use strict';
  // 多語（i18n.js）沒載到時照原文
  const wjT = window.wjT || ((k, ...a) => k.replace(/\{(\d+)\}/g, (_, i) => (a[i] === undefined ? '' : String(a[i]))));
  const wjTr = window.wjTr || ((s) => s);
  const SITE = 'https://wujiegames.com/intro/ideas/';
  const WORKS = window.WJ_WORKS || [];   // 作品清單在 works_data.js
  // 新作品：desc＝介紹（幾段文字）、log＝更新紀錄 [日期, 一句話]（新的寫在後面，頁面上會倒過來排）
  const API = '/api/studio';
  const PREVIEW = location.protocol === 'file:';
  // 12-21 主人裝置不算瀏覽：網址加 ?notrack=1 標記（?notrack=0 取消），跟 works/bar.js、home_btn.js 同一個鍵
  const NOTRACK = (() => { try { const q = new URL(location.href).searchParams.get('notrack'); if (q === '1') localStorage.setItem('wj_notrack', '1'); else if (q === '0') localStorage.removeItem('wj_notrack'); return localStorage.getItem('wj_notrack') === '1'; } catch (e) { return false; } })();
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ---- 裝置代碼（按讚用）、收藏碼（收藏庫用）----
  const ls = { get: (k) => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } },
               set: (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch (e) {} } };
  let did = ls.get('wj_did');
  if (!did) { did = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => (b % 36).toString(36)).join(''); ls.set('wj_did', did); }
  let code = ls.get('wj_code');
  // 12-21 首頁也記來源：網址帶 ?s=代碼（Threads、X、廣告）就跟 works/bar.js 一樣記在這台瀏覽器 30 天（同一個鍵 wj_src），
  // 之後點進作品頁也算這個來源；記完把 ?s= 從網址列拿掉。首頁瀏覽記成作品 id「_home」（同裝置一天一次，只進來源報表）。
  const SRC = (() => {
    const u = new URL(location.href), q = (u.searchParams.get('s') || '').toLowerCase();
    if (/^[a-z0-9_-]{2,24}$/.test(q)) {
      ls.set('wj_src', q + '|' + Date.now());
      u.searchParams.delete('s'); try { history.replaceState(history.state, '', u.pathname + u.search + u.hash); } catch (e) {}
      return q;
    }
    const [s, t] = ls.get('wj_src').split('|');
    return s && Date.now() - Number(t) < 30 * 864e5 ? s : '';
  })();
  if (!PREVIEW && !NOTRACK) { try { navigator.sendBeacon(API, new Blob([JSON.stringify({ op: 'view', id: '_home', did, s: SRC })], { type: 'application/json' })); } catch (e) {} }
  // 12-26 首頁停留時長：跟 works/bar.js 的 stayTimer 同一套（畫面在前景才算，切走／關掉／每 5 分鐘送一段秒數）
  if (!PREVIEW && !NOTRACK) {
    let acc = 0, t0 = document.visibilityState === 'visible' ? Date.now() : 0;
    const flush = () => {
      if (t0) { acc += Date.now() - t0; t0 = document.visibilityState === 'visible' ? Date.now() : 0; }
      const sec = Math.floor(acc / 1000);
      if (sec >= 1) { acc -= sec * 1000; try { navigator.sendBeacon(API, new Blob([JSON.stringify({ op: 'stay', id: '_home', did, sec: Math.min(sec, 1800) })], { type: 'application/json' })); } catch (e) {} }
    };
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { if (!t0) t0 = Date.now(); } else flush(); });
    addEventListener('pagehide', flush);
    setInterval(() => { if (t0) flush(); }, 300000);
  }

  const st ={ c: {}, mine: new Set(), fav: [], tab: 'hot', q: '', cat: 'all', sub: 'all' };

  async function call(body) {
    if (PREVIEW) throw new Error('preview');
    const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || '連線失敗，等一下再試。');
    return j;
  }

  // ---- 小圖示（自己畫的簡單幾何，不用外部圖庫）----
  const I = {
    eye: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5C6.5 5 2.7 9.3 1.5 12c1.2 2.7 5 7 10.5 7s9.3-4.3 10.5-7C21.3 9.3 17.5 5 12 5zm0 11.5A4.5 4.5 0 1 1 12 7.5a4.5 4.5 0 0 1 0 9zm0-2.3a2.2 2.2 0 1 0 0-4.4 2.2 2.2 0 0 0 0 4.4z"/></svg>',
    heart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7.6-4.7-9.7-9.3C.8 8.4 2.9 4.8 6.5 4.8c2.1 0 3.6 1.2 5.5 3.2 1.9-2 3.4-3.2 5.5-3.2 3.6 0 5.7 3.6 4.2 6.9C19.6 16.3 12 21 12 21z"/></svg>',
    star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6.2 6.7.7-5 4.6 1.4 6.7L12 17.3l-6 3.4 1.4-6.7-5-4.6 6.7-.7z"/></svg>',
    share: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8l4.6 4.6-1.5 1.5-2-2V15h-2.2V6.9l-2 2-1.5-1.5zM5 11h3v2H7v6h10v-6h-1v-2h3v10H5z"/></svg>',
  };
  const fmt = (n) => (n >= 10000 ? (Math.round(n / 1000) / 10) + '萬' : Number(n || 0).toLocaleString('zh-TW'));
  I.cmt = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H10l-5 4v-4H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zm3 5v2h10V9zm0 4v2h7v-2z"/></svg>';
  const cnt = (id) => st.c[id] || { v: 0, l: 0, s: 0, m: 0 };
  const score = (w) => { const c = cnt(w.id); return c.v + c.l * 3 + c.s * 5 + (c.m || 0) * 4; };

  // 封面圖（12-30）：疊在備用圖示上面，載不到就拿掉、露出圖示。big＝大圖（輪播、介紹頁），first＝首屏那張先載
  const cov = (w, big, first) => (w.img ? `<img class="cov" src="${big ? w.imgL : w.img}"${big ? ` srcset="${w.img} 640w, ${w.imgL} 1280w" sizes="(max-width:860px) 320px, 560px"` : ''} width="640" height="400" alt="${esc(w.cover.alt)}" decoding="async" ${first ? 'fetchpriority="high"' : 'loading="lazy" fetchpriority="low"'}>` : '');
  document.addEventListener('error', (e) => { if (e.target.classList && e.target.classList.contains('cov')) e.target.remove(); }, true);
  function card(w, big) {
    const c = cnt(w.id), liked = st.mine.has(w.id), faved = st.fav.includes(w.id);
    return `<article class="card${big ? ' wd' : ''}" data-id="${w.id}">
      <div class="c-top">${big ? `<div class="c-ico">${w.icon}${cov(w, true, true)}</div>` : `<a class="c-ico" href="#w/${w.id}" tabindex="-1" aria-hidden="true">${w.icon}${cov(w)}</a>`}
        <div class="c-txt">${big ? `<h2>${esc(w.title)}</h2>` : `<h3><a href="#w/${w.id}">${esc(w.title)}</a></h3>`}<p>${esc(w.tagline)}</p>
        <div class="c-by">創意提供：<b>@${esc(w.by)}</b><span class="c-tag">${wjIcon(catOf(w).icon)}${catOf(w).name}</span>${big ? `<span>${w.date.replace(/-/g, '/')} 上線</span>` : ''}</div></div></div>
      <div class="c-bar">
        <span class="stat" title="瀏覽數">${I.eye}<i>${fmt(c.v)}</i></span>
        <button type="button" class="stat act${liked ? ' on' : ''}" data-like aria-pressed="${liked}" aria-label="按讚（目前 ${c.l}）">${I.heart}<i>${fmt(c.l)}</i></button>
        <button type="button" class="stat act star${faved ? ' on' : ''}" data-star aria-pressed="${faved}" aria-label="收藏（目前 ${c.s}）">${I.star}<i>${fmt(c.s)}</i></button>
        <button type="button" class="stat act" data-cmt aria-label="留言（目前 ${c.m || 0} 則）">${I.cmt}<i>${fmt(c.m || 0)}</i></button>
        <button type="button" class="stat act" data-share aria-label="分享">${I.share}</button>
        <a class="go" href="${w.url}" data-go${/^https:\/\/wujiegames\.com\//.test(w.url) ? '' : ' target="_blank" rel="noopener"'}>立即體驗</a>
      </div></article>`;
  }

  // ---- 12-29 改版（參考 4388.fun）：格狀卡片 tile()、精選輪播 renderHero()、右欄排行 renderRank()。舊的 card() 留給作品介紹頁和創作者中心 ----
  const LC = (p) => `<svg class="lc" viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;   // Lucide（ISC）線條圖示
  const L = {
    star: LC('<path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z"/>'),
    play: LC('<polygon points="6 3 20 12 6 21 6 3"/>'),
    prev: LC('<path d="m15 18-6-6 6-6"/>'),
    next: LC('<path d="m9 18 6-6-6-6"/>'),
  };
  const ext = (w) => (/^https:\/\/wujiegames\.com\//.test(w.url) ? '' : ' target="_blank" rel="noopener"');
  const tagOf = (w) => (catOf(w).k === 'tool' && subName(w)) || catOf(w).name;
  function tile(w) {
    const c = cnt(w.id), faved = st.fav.includes(w.id), k = catOf(w).k;
    return `<article class="card gc t-${k}" data-id="${w.id}">
      <a class="g-cov" href="${w.url}" data-go${ext(w)} tabindex="-1" aria-hidden="true">${w.icon}${cov(w)}</a>
      <button type="button" class="g-fav${faved ? ' on' : ''}" data-star aria-pressed="${faved}" aria-label="收藏">${L.star}</button>
      <h3><a href="${w.url}" data-go${ext(w)}>${esc(w.title)}</a></h3>
      <p>${esc(w.hook || w.tagline)}</p>
      <div class="g-meta"><span class="g-cat">${esc(tagOf(w))}</span><a class="g-st" href="#w/${w.id}" title="介紹・留言">${c.v ? `<span>${I.eye}${fmt(c.v)}</span>` : '介紹'}${c.l ? `<span>${I.heart}${fmt(c.l)}</span>` : ''}</a></div>
    </article>`;
  }
  // 精選：最新 3 個＋熱門 2 個（不重複），7 秒換一張；滑鼠移上去、切到別的分頁、系統設定減少動態時不自動換
  const hs = { i: 0, list: [], hover: false };
  function heroList() {
    const nw = WORKS.slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);
    const hot = WORKS.filter((w) => !nw.includes(w)).sort((a, b) => score(b) - score(a)).slice(0, 2);
    return [...nw.map((w) => [w, '新上線']), ...hot.map((w) => [w, '熱門'])];
  }
  function renderHero() {
    const H = $('#hero');
    H.hidden = !(st.tab === 'hot' || st.tab === 'new') || !!st.q.trim() || st.cat !== 'all';
    if (H.hidden) return;
    hs.list = heroList(); if (hs.i >= hs.list.length) hs.i = 0;
    const [w, lab] = hs.list[hs.i], faved = st.fav.includes(w.id), k = catOf(w).k;
    H.innerHTML = `<div class="card hero-in t-${k}" data-id="${w.id}">
        <a class="h-vis" href="${w.url}" data-go${ext(w)} tabindex="-1" aria-hidden="true">${w.icon}${cov(w, true, true)}<span class="h-tag">${esc(tagOf(w))}</span></a>
        <div class="h-txt"><div class="h-lab">${esc(lab)}</div>
          <h2><a href="${w.url}" data-go${ext(w)}>${esc(w.title)}</a></h2><p>${esc(w.tagline)}</p>
          <div class="h-act"><a class="h-go" href="${w.url}" data-go${ext(w)}>${L.play}立即體驗</a>
            <button type="button" class="h-fav${faved ? ' on' : ''}" data-star aria-pressed="${faved}">${L.star}收藏</button>
            <a class="h-more" href="#w/${w.id}">介紹・留言</a></div></div></div>
      <div class="h-nav"><button type="button" class="arr" data-hp="-1" aria-label="上一個">${L.prev}</button>${hs.list.map((x, i) =>
        `<button type="button" class="h-dot" data-hi="${i}" aria-label="${esc(x[0].title)}" aria-current="${i === hs.i}"></button>`).join('')}<button type="button" class="arr" data-hp="1" aria-label="下一個">${L.next}</button></div>`;
  }
  function renderRank() {
    const top = WORKS.slice().sort((a, b) => cnt(b.id).v - cnt(a.id).v || score(b) - score(a)).slice(0, 10);
    $('#rankList').innerHTML = top.map((w, i) => `<li><a class="rk" href="${w.url}" data-rid="${w.id}"${ext(w)}><b>${i + 1}</b><span>${esc(w.title)}</span><i title="瀏覽數">${cnt(w.id).v ? I.eye + fmt(cnt(w.id).v) : ''}</i></a></li>`).join('');
  }
  function renderSub() {
    const tot = WORKS.reduce((s, w) => s + (cnt(w.id).v || 0), 0);
    $('#msub').innerHTML = [esc(wjT('共 {0} 個作品', WORKS.length)), esc(wjTr('全部免費、不用註冊')), tot ? esc(wjT('累計瀏覽 {0} 次', fmt(tot))) : ''].filter(Boolean).join('・');
  }
  const viewBeacon = (id) => { if (!PREVIEW && !NOTRACK) { try { navigator.sendBeacon(API, new Blob([JSON.stringify({ op: 'view', id, did, s: SRC })], { type: 'application/json' })); } catch (er) {} } };

  // ---- 分類（12-19 主人：要有大分類，一眼看到想點的區；投稿表單的類型也是這幾個）----
  const CATS = [
    { k: 'game', icon: 'gamepad-2', name: '遊戲' },
    { k: 'tool', icon: 'wrench', name: '小工具' },
    { k: 'toy', icon: 'shapes', name: '好玩的網頁' },
    { k: 'story', icon: 'book-open', name: '故事／互動' },
    { k: 'music', icon: 'audio-lines', name: '音樂' },
    { k: 'other', icon: 'ellipsis', name: '其他' },
  ];
  const catOf = (w) => CATS.find((c) => c.k === w.cat) || CATS[CATS.length - 1];
  // 12-23 主人：小工具太多（17 個），點「小工具」後下面多一排小分類；作品的 sub 寫在 works_data.js
  // 12-29 主人：還沒必要分這麼細 → PDF 併進「圖片與 QR」
  const SUBS = [
    { k: 'image', name: '圖片與 QR' },
    { k: 'life', name: '生活' },
    { k: 'dev', name: '開發者' },
    { k: 'text', name: '文字' },
    { k: 'think', name: '思考' },
  ];
  const subName = (w) => (SUBS.find((s) => s.k === w.sub) || {}).name || '';
  function renderCats() {
    const qr = qRank();   // 搜尋中：分類上的數字跟著變成「這個詞在這一類中了幾個」
    const pool = (st.tab === 'fav' ? st.fav.map((id) => WORKS.find((w) => w.id === id)).filter(Boolean) : WORKS).filter((w) => !qr || qr.has(w.id));
    const n = (k) => pool.filter((w) => k === 'all' || catOf(w).k === k).length;
    $('#cats').innerHTML = [{ k: 'all', icon: '', name: '全部' }, ...CATS.filter((c) => st.cat === c.k || WORKS.some((w) => catOf(w).k === c.k))].map((c) =>
      `<button type="button" data-cat="${c.k}" aria-pressed="${st.cat === c.k}">${c.icon ? wjIcon(c.icon) : ''}${c.name}<i>${n(c.k)}</i></button>`).join('');
    const sb = $('#subs'), tools = pool.filter((w) => catOf(w).k === 'tool');
    sb.hidden = st.cat !== 'tool' || !tools.length;
    if (!sb.hidden) sb.innerHTML = [{ k: 'all', name: '全部' }, ...SUBS].map((s) =>
      `<button type="button" data-sub="${s.k}" aria-pressed="${st.sub === s.k}">${s.name}<i>${tools.filter((w) => s.k === 'all' || w.sub === s.k).length}</i></button>`).join('');
  }
  // 12-23 搜尋：相關度交給 search.js（同義詞、打錯字、順序不同都找得到；說明在那個檔）。qRank()＝這次搜尋中了哪些作品、各排第幾（沒在搜尋回 null）
  const SE = window.wjSearch;
  let qKey = null, qMap = null;
  function qRank() {
    const q = st.q.trim();
    if (!q) return null;
    if (qKey !== q) {
      qKey = q;
      const hit = SE ? SE.rank(q, WORKS, score) : WORKS.filter((w) => [w.title, w.tagline, w.by, catOf(w).name, subName(w)].join(' ').toLowerCase().includes(q.toLowerCase()));
      qMap = new Map(hit.map((w, i) => [w.id, i]));
    }
    return qMap;
  }
  const qText = (q, parts) => (SE ? SE.text(q, parts) > 0 : parts.map((p) => p[1]).join(' ').toLowerCase().includes(q.toLowerCase()));
  function match(w) {
    const r = qRank();
    return (st.cat === 'all' || catOf(w).k === st.cat) && (st.cat !== 'tool' || st.sub === 'all' || w.sub === st.sub) && (!r || r.has(w.id));
  }
  // 搜尋框下面那一行：沒打字時給幾個常找的詞；有打字時提醒「另一邊也有」（作品 ↔ 點子牆），一次搜尋兩邊都看得到
  const TRY = ['壓縮照片', 'PDF 合併', 'QR Code', '記帳', '小遊戲'];
  const wallHits = (q) => (wl.list || []).filter((x) => qText(q, [[3, x.title], [1, x.body], [1, x.who], [1, x.ref]])).length;
  // 搜了但一個作品都沒中：停手 2 秒後記一次（伺服器只記「哪一天、哪個詞、幾次」，不記是誰；主人裝置 ?notrack=1 不記）。拿來當許願清單。
  let missT = 0; const missSent = new Set();
  function missLog(q) {
    clearTimeout(missT);
    if (PREVIEW || NOTRACK || q.length < 2 || q.length > 40 || missSent.has(q)) return;
    missT = setTimeout(() => {
      if (st.q.trim() !== q || qRank().size) return;
      missSent.add(q);
      try { navigator.sendBeacon(API, new Blob([JSON.stringify({ op: 'miss', q })], { type: 'application/json' })); } catch (e) {}
    }, 2000);
  }
  function qx() {
    const box = $('#qx'); if (!box) return;
    const q = st.q.trim();
    if (q && !qRank().size) missLog(q); else clearTimeout(missT);
    if (!q && !st.qf) { box.innerHTML = ''; return; }
    if (!q) { box.innerHTML = `<span>${esc(wjTr('試試看：'))}</span>` + TRY.map((t) => `<button type="button" data-try>${esc(wjTr(t))}</button>`).join(''); return; }
    if (st.tab === 'wall') {
      const n = qRank().size;
      box.innerHTML = n ? `<a href="#hot">${esc(wjT('作品裡也有 {0} 個符合，去看看 →', n))}</a>` : '';
      return;
    }
    if (!wl.list && !wl.busy && !PREVIEW && q.length >= 2) {   // 第一次搜尋才去拿點子牆（跟點「點子牆」分頁是同一個請求）
      wl.busy = true; wl.acct = id8.acct;
      call({ op: 'wall', acct: id8.acct || undefined }).then((r) => { wl.list = r.list || []; }).catch(() => {}).then(() => { wl.busy = false; if (wl.list) qx(); });
    }
    const n = wallHits(q);
    box.innerHTML = n ? `<a href="#wall">${esc(wjT('點子牆也有 {0} 則符合的點子，去看看 →', n))}</a>` : '';
  }

  function chrome() { renderCats(); renderHero(); renderRank(); renderSub(); }   // 左欄分類、精選、右欄排行、標題下那行數字：每一頁都在
  // 12-31 分組：「熱門作品」沒在搜尋、沒選分類時分三區，每區先放 6 個（照熱門排），其餘按「再看 N 個」展開。音樂等數量少的併在最後一區
  const GROUPS = [['game', '小遊戲', '不用下載，打開就能玩。'], ['tool', '小工具', '處理檔案、算數字、整理文字。'], ['toy', '好玩的網頁', '沒什麼用，但會想多點幾下。']], GN = 6, opened = new Set();
  const gkey = (w) => (GROUPS.some((g) => g[0] === catOf(w).k) ? catOf(w).k : 'toy');
  const grouped = (ws) => GROUPS.map(([k, name, why]) => {
    const a = ws.filter((w) => gkey(w) === k), rest = opened.has(k) ? 0 : a.length - GN;
    return !a.length ? '' : `<div class="gh"><h2>${name}</h2><span>${why}</span></div>` + (rest > 0 ? a.slice(0, GN) : a).map((w) => tile(w)).join('')
      + (rest > 0 ? `<button type="button" class="gmore" data-more="${k}">${esc(wjT('再看 {0} 個', rest))}</button>` : '');
  }).join('');
  function render() {
    chrome();
    if (st.tab === 'work') return renderWork();
    if (st.tab === 'wall') return renderWall();
    const list = $('#cards'), fl = $('#favcards');
    const catName = st.cat === 'all' ? '' : CATS.find((c) => c.k === st.cat).name;
    if (st.tab === 'hot' || st.tab === 'new') {
      const qr = qRank();   // 搜尋中照相關度排，不照熱門／最新
      const ws = WORKS.filter(match).sort(qr ? (a, b) => qr.get(a.id) - qr.get(b.id) : st.tab === 'hot'
        ? (a, b) => score(b) - score(a) || b.date.localeCompare(a.date)
        : (a, b) => b.date.localeCompare(a.date) || score(b) - score(a));
      list.innerHTML = (st.tab === 'hot' && !qr && st.cat === 'all' ? grouped(ws) : ws.map((x) => tile(x)).join('')) + (st.q && !ws.length
        ? '<a class="empty" href="#submit"><b>找不到符合的作品</b>換個關鍵字試試看；還是沒有的話，告訴我們你想要什麼，下一個可能就做它。→ 去許願</a>'
        : !ws.length ? `<a class="empty" href="#submit"><b>「${catName}」這一區還沒有作品</b>有想看的${catName}？投稿給我們 → 去投稿</a>`
        : st.q ? '' : '<a class="empty" href="#submit"><b>下一個可能就是你的</b>投稿被做出來的，會放在這裡。→ 去投稿</a>');
    }
    if (st.tab === 'fav') {
      $('#myCode').textContent = code || '';
      $('#hasCode').hidden = !code; $('#noCode').hidden = !!code;
      const ws = st.fav.map((id) => WORKS.find((w) => w.id === id)).filter(Boolean).filter(match).reverse();
      fl.innerHTML = ws.length ? ws.map((x) => tile(x)).join('')
        : `<div class="empty"><b>${st.q || st.cat !== 'all' ? '收藏裡沒有符合的作品' : '還沒有收藏'}</b>${st.q ? '換個關鍵字試試看。' : '在作品上點 ⭐ 就會加進來。'}</div>`;
    }
  }

  // ---- 分頁（網址 #hot／#new／#submit／#fav；#sponsor、#feedback 也會切到投稿頁）----
  const TABS = ['hot', 'new', 'wall', 'submit', 'fav', 'creator', 'work', 'user'];
  let lastTab = 'hot';
  const TITLE0 = document.title;
  function show(tab, anchor) {
    if (!TABS.includes(tab)) tab = 'hot';
    if (tab === 'work' && !WORKS.some((w) => w.id === st.work)) tab = 'hot';
    if (tab === 'user' && !/^[a-z2-9]{8}$/.test(st.upid || '')) tab = 'hot';
    if (tab !== 'work' && tab !== 'user') { lastTab = tab; document.title = TITLE0; }
    const solo = tab === 'submit' || tab === 'creator' || tab === 'work' || tab === 'wall' || tab === 'user';
    $('#p-user').hidden = tab !== 'user';
    st.tab = tab;
    document.querySelectorAll('.tabs [data-tab]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === tab)));
    $('#p-list').hidden = !(tab === 'hot' || tab === 'new');
    $('#p-submit').hidden = tab !== 'submit';
    $('#p-fav').hidden = tab !== 'fav';
    $('#p-creator').hidden = tab !== 'creator';
    $('#p-work').hidden = tab !== 'work';
    $('#p-wall').hidden = tab !== 'wall';
    if (tab === 'wall') loadWall();
    $('#cbtn').toggleAttribute('aria-current', tab === 'creator'); if (tab === 'creator') $('#cbtn').setAttribute('aria-current', 'page');
    if (tab === 'creator') renderCreator();
    if (tab === 'work') { chrome(); renderWork(true); window.scrollTo(0, 0); } else if (tab === 'user') { chrome(); renderUser(); window.scrollTo(0, 0); } else render();
    if (anchor) { const el = document.getElementById(anchor); if (el) setTimeout(() => el.scrollIntoView({ block: 'start' }), 0); }
    qx();
  }
  function fromHash() {
    const h = location.hash.slice(1);
    if (h === 'sponsor' || h === 'feedback') return show('submit', h);
    if (h.startsWith('w/')) { st.work = h.slice(2); return show('work'); }
    if (h.startsWith('u/')) { st.upid = h.slice(2); return show('user'); }
    show(h || 'hot');
  }

  // ================= 點子牆（#wall；12-19 第 5 段）=================
  // 投稿人勾「願意公開」＋工作室核准（VPS：python3 studio_api.py ipub <編號>）才會出現。有名字的帳號一則一票、可收回，不能投自己的。
  I.up = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5l8.5 9.5H15v7.5H9V13H3.5z"/></svg>';
  const ymd = (t) => { const d = new Date(t * 1000); return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`; };
  const wl = { list: null, sort: 'top', order: null, open: new Set(), acct: null };
  async function loadWall(force) {
    if (wl.acct !== id8.acct) { wl.acct = id8.acct; wl.list = null; }
    if (wl.list && !force) return renderWall();
    if (PREVIEW) { wl.list = []; return renderWall(true); }
    $('#wallList').innerHTML = '<p class="note">載入中…</p>';
    try { wl.list = (await call({ op: 'wall', acct: id8.acct || undefined })).list || []; } catch (e) { wl.list = []; }
    renderWall(true);
  }
  // 12-21 來亂區：工作室手動標的明顯來亂投稿；後端已經把名字拿掉、網址電話遮掉，這裡一律顯示「某位路人」、不能投票
  async function renderTrolls() {
    const L = $('#wallList');
    if (!wl.trolls) {
      if (PREVIEW) wl.trolls = [];
      else {
        L.innerHTML = '<p class="note">載入中…</p>';
        try { wl.trolls = (await call({ op: 'trolls' })).list || []; } catch (e) { wl.trolls = []; }
      }
    }
    if (st.tab !== 'wall' || wl.sort !== 'troll') return;
    const q = st.q.trim();
    const rows = wl.trolls.filter((x) => !q || qText(q, [[3, x.title], [1, x.body]]));
    const head = '<p class="note">一看就是來亂的投稿，工作室挑出來給大家看看。名字一律是「某位路人」，網址、電話、聯絡方式都遮掉了。</p>';
    if (!rows.length) { L.innerHTML = head + '<div class="empty"><b>目前沒有人來亂</b>大家都很乖。</div>'; return; }
    L.innerHTML = head + rows.map((x, i) => `<article class="card idea troll" data-ti="${i}">
        <div><h3 translate="no"></h3><div class="meta"><b>某位路人</b><span class="c-tag">${TY_NAME[x.type] || '其他'}</span><span>${esc(x.d)}</span></div>
        <p class="body${wl.open.has('t' + i) ? '' : ' clip'}" translate="no"></p>
        <div class="more">${x.body.length > 90 ? `<button type="button" class="link-btn" data-tmore>${wl.open.has('t' + i) ? '收起' : '展開全文'}</button>` : ''}</div></div></article>`).join('');
    L.querySelectorAll('.troll').forEach((el, i) => { el.querySelector('h3').textContent = rows[i].title; el.querySelector('.body').textContent = rows[i].body; });
    wl.trows = rows;
  }
  function renderWall(resort) {
    const L = $('#wallList'); if (!wl.list || st.tab !== 'wall') return;
    document.querySelectorAll('[data-ws]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.ws === wl.sort)));
    if (wl.sort === 'troll') return renderTrolls();
    if (resort || !wl.order) {   // 只有載入、換排序時重排；投完票不跳位置
      wl.order = wl.list.slice().sort(wl.sort === 'top' ? (a, b) => b.votes - a.votes || b.t - a.t : (a, b) => b.t - a.t).map((x) => x.sid);
    }
    const q = st.q.trim();
    const rows = wl.order.map((s) => wl.list.find((x) => x.sid === s)).filter(Boolean)
      .filter((x) => !q || qText(q, [[3, x.title], [1, x.body], [1, x.who], [1, x.ref]]));
    if (!rows.length) {
      L.innerHTML = q ? '<div class="empty"><b>找不到符合的點子</b>換個關鍵字試試看。</div>'
        : '<a class="empty" href="#submit"><b>點子牆還是空的</b>投稿時勾「願意公開到點子牆」，工作室看過就會出現在這裡。→ 去投稿</a>';
      return;
    }
    L.innerHTML = rows.map((x) => `<article class="card idea" data-sid="${esc(x.sid)}">
        <button type="button" class="vote${x.voted ? ' on' : ''}" data-vote aria-pressed="${x.voted}"${x.mine ? ' disabled' : ''} aria-label="${x.mine ? '自己的點子' : '想玩，投一票'}（目前 ${x.votes} 票）">${I.up}<b>${fmt(x.votes)}</b>${x.mine ? '我的' : x.voted ? '已投' : '想玩'}</button>
        <div><h3 translate="no"></h3><div class="meta">${pnHTML(x.who, x.av, false, x.named)}<span class="c-tag">${TY_NAME[x.type] || '其他'}</span><span>${ymd(x.t)}</span>${x.st !== 'new' && x.st !== 'seen' ? `<span class="st ${esc(x.st)}">${ST_NAME[x.st] || ''}</span>` : ''}</div>
        <p class="body${wl.open.has(x.sid) ? '' : ' clip'}" translate="no"></p>${x.ref ? '<p class="ref" translate="no"></p>' : ''}
        <div class="more">${x.body.length > 90 ? `<button type="button" class="link-btn" data-more>${wl.open.has(x.sid) ? '收起' : '展開全文'}</button>` : ''}${x.work ? ` <a class="link-btn" href="#w/${esc(x.work)}">已經做出來了 → 去看作品</a>` : ''}</div></div></article>`).join('');
    L.querySelectorAll('.idea').forEach((el, i) => {
      const x = rows[i];
      el.querySelector('h3').textContent = x.title;
      el.querySelector('.meta b').textContent = x.named ? '@' + x.who : x.who;
      el.querySelector('.body').textContent = x.body;
      const r = el.querySelector('.ref'); if (r) r.textContent = wjTr('參考：') + x.ref;
    });
  }
  async function onWallClick(e) {
    const ws = e.target.closest('[data-ws]');
    if (ws) { wl.sort = ws.dataset.ws; return renderWall(true); }
    const tm = e.target.closest('[data-tmore]');
    if (tm) { const k = 't' + tm.closest('.troll').dataset.ti; wl.open.has(k) ? wl.open.delete(k) : wl.open.add(k); return renderTrolls(); }
    const el = e.target.closest('.idea'); if (!el) return;
    const x = wl.list.find((y) => y.sid === el.dataset.sid); if (!x) return;
    if (e.target.closest('[data-more]')) { wl.open.has(x.sid) ? wl.open.delete(x.sid) : wl.open.add(x.sid); return renderWall(); }
    const b = e.target.closest('[data-vote]'); if (!b || b.disabled) return;
    if (PREVIEW) return toast('本機預覽沒有連伺服器。');
    if (!id8.acct || !id8.name) return toast('先取一個名字才能投票。<br><a href="#creator">去創作者中心取名字 →</a>', 5000);
    b.disabled = true;
    try {
      const r = await call({ op: 'vote', sid: x.sid, acct: id8.acct, on: !x.voted });
      x.votes = r.votes; x.voted = !!r.on; toast(r.on ? '投票了！' : '已收回這一票');
    } catch (er) { toast(esc(er.message), 4000); }
    renderWall();
  }

  // ================= 作品介紹頁（#w/<作品id>；12-19 第 4 段）=================
  // 介紹、更新紀錄、最新留言、問題回報、相關作品。按讚／收藏／留言／分享跟卡片用同一套。
  const wk = { id: '', cm: null };
  function related(w) {
    return WORKS.filter((x) => x.id !== w.id)
      .sort((a, b) => (catOf(b).k === catOf(w).k) - (catOf(a).k === catOf(w).k) || score(b) - score(a)).slice(0, 3);
  }
  function renderWork(fresh) {
    const w = WORKS.find((x) => x.id === st.work); if (!w) return;
    const P = $('#p-work');
    const n = cnt(w.id).m || 0;
    if (wk.id === w.id && !fresh && $('#wHead')) {   // 只更新數字，不洗掉正在打的問題回報
      $('#wHead').innerHTML = card(w, true); $('#wRel').innerHTML = related(w).map((x) => tile(x)).join('');
      $('#wCmN').textContent = fmt(n); return renderWorkCm();
    }
    wk.id = w.id; wk.cm = null; loadWorkCm(w);
    const log = (w.log || []).slice().reverse();
    document.title = `${w.title}｜無界創意工作室`;
    P.innerHTML = `<a class="wback" href="#${lastTab}">← 回無界創意工作室</a>
      <div id="wHead">${card(w, true)}</div>
      <section class="wsec"><h3>介紹</h3>${(w.desc || [w.tagline]).map((p) => `<p>${esc(p)}</p>`).join('')}</section>
      ${log.length ? `<section class="wsec"><h3>更新紀錄</h3><ul class="wlog">${log.map(([d, t]) => `<li><time>${esc(d.replace(/-/g, '/'))}</time>${esc(t)}</li>`).join('')}</ul></section>` : ''}
      <section class="wsec"><h3>留言（<span id="wCmN">${fmt(n)}</span>）</h3><div class="wcm" id="wCm"></div></section>
      <section class="wsec"><h3>遇到問題？</h3>
        <form class="wbug" id="wBug" novalidate>
          <p class="note" style="margin:0">壞掉、看不懂、手機跑版都可以說。寫清楚你用什麼裝置、做了什麼、發生什麼事。</p>
          <textarea name="msg" maxlength="1500" placeholder="例如：用 Android 手機開，按「下一步」之後畫面變白" aria-label="問題內容"></textarea>
          <input type="text" name="contact" maxlength="100" placeholder="怎麼通知你修好了（選填，不會公開）" aria-label="聯絡方式（選填）">
          <div class="hp" aria-hidden="true"><label>網站<input type="text" name="website" tabindex="-1" autocomplete="off"></label></div>
          <button type="submit" class="small">送出問題回報</button><p class="msg" id="wBugMsg" role="status"></p>
        </form></section>
      <section class="wsec"><h3>你可能也喜歡</h3><div class="cards grid" id="wRel">${related(w).map((x) => tile(x)).join('')}</div></section>`;
    renderWorkCm();
  }
  async function loadWorkCm(w) {
    if (PREVIEW) { wk.cm = []; return renderWorkCm(); }
    try { wk.cm = ((await call({ op: 'clist', id: w.id })).list || []).slice(0, 3); } catch (e) { wk.cm = []; }
    if (wk.id === w.id) renderWorkCm();
  }
  function renderWorkCm() {
    const B = $('#wCm'); if (!B) return;
    if (!wk.cm) { B.innerHTML = '<p class="note cempty">載入中…</p>'; return; }
    const n = cnt(wk.id).m || 0;
    B.innerHTML = (wk.cm.length ? wk.cm.map((x) => `<div class="cmt"><div class="cmt-h">${pnHTML(x.name, x.av, x.owner)}${x.owner ? '<span class="badge">開發者</span>' : ''}<span class="t">${ago(x.t)}</span></div><p translate="no"></p></div>`).join('')
      : '<p class="note cempty">還沒有人留言，來當第一個吧！</p>')
      + `<button type="button" class="small alt" data-cmt>${n > wk.cm.length ? `看全部 ${fmt(n)} 則留言・我要留言` : '我要留言'}</button>`;
    B.querySelectorAll('.cmt p').forEach((p, i) => { p.textContent = wk.cm[i].text; });
  }
  async function onWorkBug(e) {
    e.preventDefault();
    const f = e.target, w = WORKS.find((x) => x.id === wk.id), m = $('#wBugMsg'), btn = f.querySelector('button');
    const msg = f.msg.value.trim();
    m.className = 'msg';
    if (f.website.value) { f.reset(); m.className = 'msg ok'; m.textContent = '收到了，謝謝你！'; return; }
    if (msg.length < 5) { m.className = 'msg err'; m.textContent = '內容至少寫 5 個字喔。'; return; }
    if (PREVIEW) { m.textContent = '本機預覽沒有連伺服器。'; return; }
    btn.disabled = true;
    try {
      const r = await fetch('/api/feedback', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
        game: 'studio', kind: 'bug', msg: `【作品問題回報：${w.title}（${w.id}）】${msg}\n（${navigator.userAgent.slice(0, 160)}）`,
        name: id8.name || '', contact: f.contact.value.trim() }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.ok) throw new Error(j.error || '送出失敗，等一下再試。');
      f.reset(); m.className = 'msg ok'; m.textContent = '收到了，謝謝你！修好會更新在上面的「更新紀錄」。';
    } catch (er) { m.className = 'msg err'; m.textContent = er.message; }
    btn.disabled = false;
  }

  // ---- 提示訊息 ----
  let toastT;
  function toast(msg, ms = 2600) {
    const t = $('#toast'); t.innerHTML = msg; t.hidden = false;
    clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, ms);
  }

  // ---- 分享選單 ----
  function shareMenu(w, btn) {
    const text = wjT('我在「無界創意工作室」發現了「{0}」，你也來試試看', wjTr(w.title));
    const u = (s) => w.url + (w.url.includes('?') ? '&' : '?') + 's=' + s;
    const m = $('#shareMenu');
    m.innerHTML = `<b>分享「${esc(w.title)}」</b>
      <a href="https://www.threads.net/intent/post?text=${encodeURIComponent(text + ' ' + u('share_th'))}" target="_blank" rel="noopener">分享到 Threads</a>
      <a href="https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(u('share_x'))}" target="_blank" rel="noopener">分享到 X（Twitter）</a>
      ${window.wjShareExtra ? wjShareExtra(text, u, true) : ''}
      <button type="button" data-copy>複製連結</button>
      ${navigator.share ? '<button type="button" data-native>其他…</button>' : ''}
      <button type="button" class="x" data-close>關閉</button>`;
    m.hidden = false;
    m.querySelector('[data-copy]').onclick = () => {
      navigator.clipboard.writeText(u('share_link')).then(() => toast('已複製連結！')).catch(() => prompt('複製連結', u('share_link')));
      m.hidden = true;
    };
    const nb = m.querySelector('[data-native]');
    if (nb) nb.onclick = () => { navigator.share({ title: w.title, text, url: u('share_native') }).catch(() => {}); m.hidden = true; };
    m.querySelector('[data-close]').onclick = () => { m.hidden = true; btn.focus(); };
    m.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => { m.hidden = true; }));
    // IG／Discord：share.js 負責複製，這裡關選單並用 toast 提示（選單關了看不到按鈕上的字）
    m.querySelectorAll('[data-sx]').forEach((b) => b.addEventListener('click', () => { toast(b.dataset.sx === 'ig' ? '已複製，貼到 IG 就能分享' : '已複製，貼到 Discord 就能分享', 3500); m.hidden = true; }));
    m.querySelector('a').focus();
  }

  // ---- 按讚／收藏／體驗 ----
  async function onCardClick(e) {
    const el = e.target.closest('[data-like],[data-star],[data-share],[data-cmt],[data-go]');
    if (!el) return;
    const id = el.closest('.card').dataset.id, w = WORKS.find((x) => x.id === id);
    if (el.hasAttribute('data-go')) {   // 從廣場點進去算一次瀏覽（同裝置同作品一天只算一次）
      if (!PREVIEW && !NOTRACK) { try { navigator.sendBeacon(API, new Blob([JSON.stringify({ op: 'view', id, did, s: SRC })], { type: 'application/json' })); } catch (er) {} }
      return;
    }
    if (el.hasAttribute('data-share')) return shareMenu(w, el);
    if (el.hasAttribute('data-cmt')) return openComments(w, el);
    if (PREVIEW) return toast('本機預覽沒有連伺服器。');
    el.disabled = true;
    try {
      if (el.hasAttribute('data-like')) {
        const on = !st.mine.has(id);
        const r = await call({ op: 'like', id, did, on });
        st.c[id] = { ...cnt(id), v: r.v, l: r.l };
        r.on ? st.mine.add(id) : st.mine.delete(id);
      } else {
        const on = !st.fav.includes(id);
        let fresh = false;
        if (on && !code) { const r0 = await call({ op: 'newcode' }); code = r0.code; ls.set('wj_code', code); fresh = true; }
        const r = await call({ op: 'star', id, code, on });
        st.c[id] = { ...cnt(id), s: r.s };
        st.fav = st.fav.filter((x) => x !== id); if (r.on) st.fav.push(id);
        if (fresh) toast(`已收藏！你的收藏碼是 <b>${esc(code)}</b><br>換手機或電腦時，到「我的收藏」輸入這組碼就看得到。`, 7000);
        else toast(r.on ? '已加進我的收藏' : '已從收藏移除');
      }
    } catch (er) {
      if (String(er.message).includes('找不到這組收藏碼')) { code = ''; ls.set('wj_code', ''); st.fav = []; }
      toast(esc(er.message));
    }
    render();
  }

  // ================= 名字（12-19：創意廣場自己的帳號系統，全站唯一；7 天改一次、保留字等規則由伺服器管）=================
  // 帳號碼存在 localStorage「wj_acct」。伺服器：/api/studio 的 areg（取名字＝開帳號）／ame（帳號碼登入）／aname（改名）。
  const NAME_RE = /^[0-9A-Za-z_一-鿿㐀-䶿]{1,12}$/;
  const id8 = { acct: ls.get('wj_acct'), name: '', nameNext: 0, showAcct: false, av: '', bio: '' };
  const meSet = (r) => { id8.name = r.name || ''; id8.nameNext = r.nameNext || 0; id8.av = r.av || ''; id8.bio = r.bio || ''; id8.pid = r.pid || ''; id8.unread = r.unread || 0; if (id8.unread) cr.list = null; };
  function drawDot() { const d = $('#cDot'); if (!d) return; d.hidden = !id8.unread; d.textContent = id8.unread > 9 ? '9+' : String(id8.unread || ''); }
  const fmtAcct = (a) => a ? a.match(/.{1,4}/g).join('-') : '';
  async function acctApi(op, body) {
    if (PREVIEW) throw new Error('本機預覽沒有連伺服器。');
    const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ op }, body || {})) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(j.error || '連線失敗，等一下再試。'); e.status = r.status; throw e; }
    return j;
  }
  function idHTML(inSheet) {
    if (!id8.acct) return `<form data-f="mk" class="idform">
        <b>${inSheet ? '留言前先取一個名字' : '先取一個名字'}</b>
        <p class="note">${inSheet ? '' : '你的投稿和作品會記在這個名字底下。'}名字全站唯一，別人取過就不能用。1～12 個中文、英文、數字或底線。</p>
        <div class="codeform"><input name="n" maxlength="12" placeholder="你的名字" aria-label="你的名字" autocomplete="nickname"><button type="submit" class="small">取這個名字</button></div>
      </form>
      <details class="idlogin"><summary>已經有帳號？用帳號碼登入</summary>
        <form data-f="login" class="codeform"><input name="a" maxlength="14" placeholder="帳號碼 12 碼" aria-label="帳號碼" autocomplete="off" autocapitalize="characters"><button type="submit" class="small alt">登入</button></form>
      </details>`;
    if (!id8.name) return `<form data-f="rename" class="idform"><b>這個帳號還沒取名字</b>
        <p class="note">名字全站唯一，別人取過就不能用。</p>
        <div class="codeform"><input name="n" maxlength="12" placeholder="你的名字" aria-label="你的名字"><button type="submit" class="small">取這個名字</button></div></form>`;
    if (inSheet) return '';
    const wait = id8.nameNext && id8.nameNext * 1000 > Date.now() ? Math.ceil((id8.nameNext * 1000 - Date.now()) / 86400000) : 0;
    return `<div class="idform"><div class="prof">${avHTML(id8.name, id8.av, 'lg')}<div class="prof-r">
        <div class="me">你的名字<b translate="no">${esc(id8.name)}</b></div>
        <div class="acctrow"><button type="button" class="small alt" data-a="avpick">${id8.av ? '換頭像' : '上傳頭像'}</button>${id8.av ? '<button type="button" class="link-btn" data-a="avdel">拿掉頭像</button>' : ''}
          <input type="file" id="avIn" accept="image/*" hidden></div></div></div>
      ${id8.pid ? `<a class="empty umine" href="#u/${esc(id8.pid)}"><b>我的作者主頁</b>大家看得到你被實現的投稿和點子牆上的點子，可以一鍵分享到 Threads、X →</a>` : ''}
      <form data-f="bio" class="bioform"><textarea name="b" maxlength="80" rows="2" placeholder="一句話介紹自己（選填，別人點你的名字會看到）" aria-label="個人簡介"></textarea>
        <div class="cpost-r"><span class="count" id="bioCount"></span><button type="submit" class="small alt">儲存簡介</button></div></form>
      <p class="note" style="margin-top:0">頭像和簡介會公開。不要放真實照片、電話、地址這類個資，也不能放網址或聯絡方式。</p>
      <p class="note">帳號碼是你的鑰匙：換手機、換電腦或清掉瀏覽器資料後，用它登入就能找回名字。<b>不要給別人看。</b></p>
      <div class="acctrow">${id8.showAcct ? `<code class="acct">${fmtAcct(id8.acct)}</code><button type="button" class="small alt" data-a="copyacct">複製</button><button type="button" class="link-btn" data-a="hideacct">藏起來</button>`
        : '<button type="button" class="small alt" data-a="showacct">顯示帳號碼</button>'}</div>
      <details class="idlogin"><summary>改名字${wait ? `（還要 ${wait} 天才能改）` : '（7 天能改一次）'}</summary>
        <form data-f="rename" class="codeform"><input name="n" maxlength="12" placeholder="新名字" aria-label="新名字"><button type="submit" class="small alt">改名</button></form></details>
      <button type="button" class="link-btn" data-a="logout">登出這台裝置</button>
      <details class="quit"><summary>刪除我的帳號</summary>
        <p class="note">會刪掉你的名字、頭像、簡介、作者主頁、留言、投稿（含參考圖）和投過的票，刪了就找不回來。已經做出來的作品會留著。名字會保留 30 天不讓別人拿去用。</p>
        <form data-f="quit" class="codeform"><input name="c" maxlength="12" placeholder="輸入你的名字確認" aria-label="輸入你的名字確認刪除" autocomplete="off"><button type="submit" class="small red">永久刪除</button></form></details></div>`;
  }
  function renderId() {
    drawDot();
    const box = $('#idBox'); if (box) box.innerHTML = idHTML(false);
    const bt = box && box.querySelector('textarea[name=b]');
    if (bt) { bt.value = id8.bio || ''; const n = () => { $('#bioCount').textContent = bt.value.length + '/80'; }; n(); bt.addEventListener('input', n); }
    if (cs.w) renderCForm();
    const aw = $('#asWho');
    if (aw) aw.innerHTML = id8.name ? `以 <b translate="no">${esc(id8.name)}</b> 的名義投稿，進度可以在<a href="#creator">創作者中心</a>看到。`
      : '還沒取名字也可以投，但投稿不會出現在你的創作者中心。<a href="#creator">先去取名字</a>';
    if (st.tab === 'creator') renderCreator();
    if (st.tab === 'user') renderUser();
    if (st.tab === 'wall' && wl.acct !== id8.acct) loadWall();
  }

  // ================= 創作者中心（12-19）：自己的投稿進度、已上線的作品、累計瀏覽／讚 =================
  const ST_NAME = { new: '已收到', seen: '已看過', picked: '被挑中', making: '製作中', done: '已上線', pass: '這次沒採用' };
  const TY_NAME = { game: '遊戲', tool: '小工具', toy: '好玩的網頁', story: '故事／互動', music: '音樂', other: '其他' };
  const cr = { list: null, acct: '' };
  async function renderCreator() {
    const B = $('#crBody');
    if (!id8.acct || !id8.name) { B.innerHTML = ''; return; }
    if (cr.acct !== id8.acct) { cr.list = null; cr.acct = id8.acct; }
    if (!cr.list) {
      B.innerHTML = '<p class="note">載入中…</p>';
      try { const r = await call({ op: 'mine', acct: id8.acct, seen: true }); cr.list = r.list || []; cr.owner = !!r.owner; id8.unread = 0; drawDot(); } catch (e) { cr.list = []; cr.owner = false; }
      if (st.tab !== 'creator') return;
    }
    const linked = new Set(cr.list.map((x) => x.work).filter(Boolean));
    const mine = WORKS.filter((w) => w.by === id8.name || linked.has(w.id));
    const sum = (k) => mine.reduce((a, w) => a + (cnt(w.id)[k] || 0), 0);
    const date = (t) => { const d = new Date(t * 1000); return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`; };
    B.innerHTML = (cr.owner ? '<a class="empty" href="admin/" style="margin-bottom:14px"><b>管理後台</b>審核投稿、點子牆、留言檢舉、封鎖 →</a>' : '') + `<div class="tiles">
        <div class="tile"><b>${fmt(sum('v'))}</b><span>累計瀏覽</span></div>
        <div class="tile"><b>${fmt(sum('l'))}</b><span>累計獲讚</span></div>
        <div class="tile"><b>${fmt(sum('s'))}</b><span>被收藏</span></div>
        <div class="tile"><b>${fmt(sum('m'))}</b><span>收到的留言</span></div></div>
      <h3 class="crh">已經做出來的作品（${mine.length}）</h3>
      <div class="cards">${mine.length ? mine.map((x) => card(x)).join('') : '<div class="empty"><b>還沒有上線的作品</b>你的投稿被做出來後，會出現在這裡，瀏覽和讚也會算進上面的數字。</div>'}</div>
      <h3 class="crh">我的投稿（${cr.list.length}）</h3>
      ${cr.list.length ? cr.list.map((x) => `<div class="sub${x.nu ? ' hasnu' : ''}"><div class="sub-h"><b translate="no"></b>${x.nu ? '<span class="nu">有新進度</span>' : ''}<span class="st ${esc(x.st)}">${ST_NAME[x.st] || x.st}</span></div>
        <small>${TY_NAME[x.type] || ''}・${date(x.t)}・編號 ${esc(x.sid)}${x.imgs ? `・附 ${x.imgs} 張參考圖` : ''}${x.wall ? `・<a href="#wall">在點子牆上（${fmt(x.votes || 0)} 票）</a>` : x.pub ? '・想公開，等工作室看過' : ''}</small>${x.note ? '<p class="snote" translate="no"></p>' : ''}</div>`).join('')
        : '<a class="empty" href="#submit"><b>還沒有投稿</b>有想做的東西？去「創意投稿」寫下來 →</a>'}`;
    B.querySelectorAll('.sub').forEach((el, i) => {
      el.querySelector('.sub-h b').textContent = cr.list[i].title;
      const n = el.querySelector('.snote'); if (n) n.textContent = wjTr('工作室：') + cr.list[i].note;
    });
  }
  window.addEventListener('wj:submitted', () => { cr.list = null; });
  async function loadId() {
    if (!id8.acct || PREVIEW) return renderId();
    try { meSet(await acctApi('ame', { acct: id8.acct })); }
    catch (e) { if (e.status === 404) { id8.acct = ''; ls.set('wj_acct', ''); } }
    renderId();
  }
  async function onIdSubmit(e) {
    const f = e.target.closest('form[data-f]'); if (!f) return;
    e.preventDefault();
    const btn = f.querySelector('button[type=submit]'); btn.disabled = true;
    try {
      if (f.dataset.f === 'login') {
        const a = f.a.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
        if (a.length !== 12) throw new Error('帳號碼是 12 碼，再檢查一下。');
        const r = await acctApi('ame', { acct: a });
        id8.acct = a; ls.set('wj_acct', a); meSet(r);
        toast(id8.name ? `歡迎回來，${esc(id8.name)}！` : '登入了，接著取個名字吧。');
      } else if (f.dataset.f === 'quit') {
        const c = f.c.value.normalize('NFKC').trim();
        if (c !== id8.name) throw new Error('名字不對，要輸入你現在的名字。');
        if (!confirm(`真的要永久刪除「${id8.name}」這個帳號嗎？`)) { btn.disabled = false; return; }
        await acctApi('aquit', { acct: id8.acct, confirm: c });
        id8.acct = ''; id8.name = ''; id8.av = ''; id8.bio = ''; id8.pid = ''; id8.unread = 0; ls.set('wj_acct', '');
        cr.list = null; wl.list = null; up.d = null;
        toast('帳號已經刪除了。謝謝你來過。', 5000);
      } else if (f.dataset.f === 'bio') {
        const r = await acctApi('aprof', { acct: id8.acct, bio: f.b.value.trim() });
        id8.bio = r.bio || ''; up.d = null; toast(id8.bio ? '簡介存好了。' : '簡介清掉了。');
      } else {
        const n = f.n.value.normalize('NFKC').trim();
        if (!NAME_RE.test(n)) throw new Error('名字只能用 1～12 個中文、英文、數字或底線。');
        // 沒帳號：取名字＝開帳號（伺服器一次做完，名字被用走就不會開帳號）；有帳號：改名
        const r = id8.acct ? await acctApi('aname', { acct: id8.acct, name: n }) : await acctApi('areg', { name: n });
        if (r.acct) { id8.acct = r.acct; ls.set('wj_acct', r.acct); }
        id8.name = r.name || n; id8.nameNext = r.nameNext || 0; if (r.pid) id8.pid = r.pid; up.d = null;
        toast(`好了，你現在叫「${esc(id8.name)}」！<br>帳號碼在「創作者中心」按「顯示帳號碼」可以看到，記得存起來。`, 6000);
      }
    } catch (er) { toast(esc(er.message), 4000); }
    btn.disabled = false; renderId();
  }
  function onIdClick(e) {
    const b = e.target.closest('[data-a]'); if (!b) return;
    const a = b.dataset.a;
    if (a === 'showacct' || a === 'hideacct') { id8.showAcct = a === 'showacct'; renderId(); }
    if (a === 'copyacct') navigator.clipboard.writeText(fmtAcct(id8.acct)).then(() => toast('已複製帳號碼，存在安全的地方。')).catch(() => prompt('帳號碼', fmtAcct(id8.acct)));
    if (a === 'logout' && confirm('登出前請確定你已經記下帳號碼，不然名字找不回來。要登出嗎？')) {
      id8.acct = ''; id8.name = ''; id8.av = ''; id8.bio = ''; id8.pid = ''; ls.set('wj_acct', ''); renderId(); toast('已登出這台裝置。');
    }
    if (a === 'avpick') $('#avIn').click();
    if (a === 'avdel' && confirm('拿掉頭像？')) setAv('');
  }

  // ================= 頭像＋個人簡介（12-19 第 7 段）=================
  // 頭像：瀏覽器把圖從中間裁成 256×256 JPEG 再上傳（伺服器會清掉照片裡的拍攝資料）；網址 /intro/studio_av/<檔名>
  const AV_URL = '/intro/studio_av/';
  const AVF = /^a_[0-9a-f]{16}\.jpg$/;
  function avHTML(name, av, cls) {
    return AVF.test(av || '') ? `<img class="av ${cls || ''}" translate="no" src="${AV_URL}${av}" alt="" loading="lazy" decoding="async">`
      : `<span class="av ${cls || ''}" aria-hidden="true" translate="no">${esc(Array.from(String(name || '?'))[0] || '?')}</span>`;
  }
  function avCrop(file) {
    return new Promise((ok, no) => {
      const u = URL.createObjectURL(file), img = new Image();
      img.onerror = () => { URL.revokeObjectURL(u); no(new Error('這張圖讀不到，換一張試試。')); };
      img.onload = () => {
        URL.revokeObjectURL(u);
        const w = img.naturalWidth, h = img.naturalHeight, s = Math.min(w, h);
        if (s < 16) return no(new Error('圖太小了，換一張試試。'));
        const c = document.createElement('canvas'); c.width = c.height = 256;
        const g = c.getContext('2d'); g.fillStyle = '#14110e'; g.fillRect(0, 0, 256, 256);
        g.drawImage(img, (w - s) / 2, (h - s) / 2, s, s, 0, 0, 256, 256);
        for (const q of [0.88, 0.8, 0.7, 0.6]) { const d = c.toDataURL('image/jpeg', q); if (d.length < 150000) return ok(d); }
        no(new Error('這張圖太複雜了，換一張試試。'));
      };
      img.src = u;
    });
  }
  async function setAv(data) {
    try {
      const r = await acctApi('aprof', { acct: id8.acct, av: data });
      id8.av = r.av || ''; toast(data ? '頭像換好了！' : '頭像拿掉了。');
      wl.list = null; cr.list = null; up.d = null;
    } catch (er) { toast(esc(er.message), 4000); }
    renderId();
  }
  async function onAvPick(e) {
    if (e.target.id !== 'avIn' || !e.target.files[0]) return;
    const f = e.target.files[0]; e.target.value = '';
    try { toast('上傳中…'); await setAv(await avCrop(f)); } catch (er) { toast(esc(er.message), 4000); }
  }
  // 點名字 → 個人小卡
  async function openProfile(name) {
    const S = $('#pSheet'), B = $('#pBody');
    B.innerHTML = '<p class="note cempty">載入中…</p>'; S.hidden = false; document.body.classList.add('noscroll');
    setTimeout(() => $('#pClose').focus(), 0);
    try {
      const r = await call({ op: 'aview', name });
      const d = new Date(r.t * 1000);
      B.innerHTML = `<div class="pcard">${avHTML(r.name, r.av, 'xl')}<div><div class="pname"><b translate="no"></b>${r.owner ? '<span class="badge">開發者</span>' : ''}</div>
        <p class="pbio" translate="no"></p><small>${r.t ? `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()} 加入` : ''}${r.done.length ? `・${r.done.length} 個投稿被實現` : ''}${r.wall ? `・點子牆上有 ${r.wall} 個點子` : ''}</small>
        <p style="margin:12px 0 0"><a class="small" href="#u/${esc(r.pid)}" data-pgo>看作者主頁・分享 →</a></p></div></div>`;
      B.querySelector('.pname b').textContent = r.name;
      const p = B.querySelector('.pbio'); p.textContent = r.bio || wjTr('（還沒寫簡介）'); if (!r.bio) p.classList.add('none');
    } catch (er) { B.innerHTML = `<p class="note cempty">${esc(er.message === 'preview' ? '本機預覽沒有連伺服器。' : er.message)}</p>`; }
  }
  function closeProfile() {
    $('#pSheet').hidden = true;
    if ($('#cSheet').hidden) document.body.classList.remove('noscroll');
  }
  // ================= 作者主頁（#u/<公開代碼>；12-19）=================
  // 分享網址是 /intro/ideas/u/<代碼>/（伺服器寫的小頁面，帶 Threads／X 預覽卡片，打開會跳回這裡）
  const up = { pid: '', d: null };
  const SH_X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>';
  const uUrl = (s) => `${location.origin}/intro/ideas/u/${up.pid}/?s=${s}`;
  const uText = () => id8.pid && id8.pid === up.pid ? wjTr('這是我在「無界創意工作室」的作者主頁，來看看我被實現的點子')
    : wjT('來看看「{0}」在「無界創意工作室」被實現的點子', up.d.name);
  async function renderUser() {
    const P = $('#p-user'), pid = st.upid, back = `<a class="wback" href="#${lastTab}">← 回無界創意工作室</a>`;
    if (up.pid !== pid || !up.d) {
      up.pid = pid; up.d = null;
      P.innerHTML = back + '<p class="note">載入中…</p>';
      try { up.d = await call({ op: 'aview', pid }); }
      catch (e) { if (up.pid === pid) P.innerHTML = back + '<div class="empty"><b>找不到這位作者</b>網址可能打錯了，或這個帳號已經刪除。</div>'; return; }
      if (st.tab !== 'user' || up.pid !== pid) return;
    }
    const r = up.d, mine = !!id8.pid && id8.pid === pid, d = new Date(r.t * 1000);
    document.title = `${r.name} 的作者主頁｜無界創意工作室`;
    const ids = [...new Set(r.done.map((x) => x.work).concat(WORKS.filter((w) => w.by === r.name).map((w) => w.id)))];
    const done = ids.map((id) => WORKS.find((w) => w.id === id)).filter(Boolean);
    const from = (id) => (r.done.find((x) => x.work === id && x.title) || {}).title || '';
    const txt = uText();
    P.innerHTML = `${back}
      <div class="uhead">${avHTML(r.name, r.av, 'xl')}<div class="uh-r"><div class="pname"><h2 translate="no"></h2>${r.owner ? '<span class="badge">開發者</span>' : ''}</div>
        <p class="pbio" translate="no"></p><small>${r.t ? `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()} 加入` : ''}${mine ? '・<a href="#creator">改頭像和簡介</a>' : ''}</small>
        ${mine ? '' : `<details class="urep"><summary>檢舉這位作者的頭像或簡介</summary><form data-urep>
          <select name="why" aria-label="檢舉原因"><option value="nsfw">不雅／色情</option><option value="hate">歧視／霸凌</option><option value="fake">冒充別人</option><option value="ip">侵權</option><option value="spam">廣告／洗版</option><option value="other">其他</option></select>
          <button type="submit" class="small alt">送出檢舉</button></form></details>`}</div></div>
      <div class="tiles t3"><div class="tile"><b>${fmt(done.length)}</b><span>被實現的投稿</span></div>
        <div class="tile"><b>${fmt(r.wall)}</b><span>牆上的點子</span></div><div class="tile"><b>${fmt(r.votes)}</b><span>得到的票</span></div></div>
      <section class="wj-share ushare"><h2>${mine ? '分享我的作者主頁' : '分享這個作者主頁'}</h2><div class="wj-row">
        <a href="https://www.threads.net/intent/post?text=${encodeURIComponent(txt + ' ' + uUrl('share_th'))}" target="_blank" rel="noopener"><b style="font-size:18px;line-height:1" aria-hidden="true">@</b>分享到 Threads</a>
        <a href="https://x.com/intent/post?text=${encodeURIComponent(txt)}&url=${encodeURIComponent(uUrl('share_x'))}" target="_blank" rel="noopener">${SH_X}分享到 X</a>
        ${window.wjShareExtra ? wjShareExtra(txt, uUrl) : ''}
        <button type="button" data-ucopy>${wjIcon('link')}<span>複製連結</span></button>
        ${navigator.share ? '<button type="button" data-unative>其他…</button>' : ''}</div></section>
      <section class="wsec"><h3>被實現的投稿（${done.length}）</h3>
        ${done.length ? `<div class="cards">${done.map((w) => `<div class="udone">${card(w)}${from(w.id) ? '<p class="ufrom" translate="no"></p>' : ''}</div>`).join('')}</div>`
          : `<div class="empty"><b>還沒有被實現的投稿</b>${mine ? '投稿被工作室做成作品後，會出現在這裡。' : '這位作者的點子被做出來後，會出現在這裡。'}</div>`}</section>
      <section class="wsec"><h3>點子牆上的點子（${r.wall}）</h3>
        ${r.ideas.length ? r.ideas.map((x) => `<a class="sub uidea" href="${x.work ? '#w/' + esc(x.work) : '#wall'}"><div class="sub-h"><b translate="no"></b><span class="st ${esc(x.st)}">${ST_NAME[x.st] || ''}</span></div>
          <small>${TY_NAME[x.type] || ''}・${fmt(x.votes)} 票・${ymd(x.t)}</small></a>`).join('')
          : '<div class="empty"><b>點子牆上還沒有他的點子</b>投稿時勾「願意公開到點子牆」，工作室看過就會出現。</div>'}</section>`;
    P.querySelector('.uhead h2').textContent = r.name;
    const b = P.querySelector('.uhead .pbio'); b.textContent = r.bio || wjTr('（還沒寫簡介）'); if (!r.bio) b.classList.add('none');
    P.querySelectorAll('.udone').forEach((el, i) => { const f = el.querySelector('.ufrom'); if (f) f.textContent = wjT('來自投稿「{0}」', from(done[i].id)); });
    P.querySelectorAll('.uidea').forEach((el, i) => { el.querySelector('b').textContent = r.ideas[i].title; });
  }
  function onUserClick(e) {
    const c = e.target.closest('[data-ucopy]');
    if (c) {
      const s = c.querySelector('span:last-child');
      return navigator.clipboard.writeText(uUrl('share_link')).then(() => { s.textContent = '已複製！'; setTimeout(() => { s.textContent = '複製連結'; }, 1500); })
        .catch(() => prompt('複製連結', uUrl('share_link')));
    }
    if (e.target.closest('[data-unative]')) return navigator.share({ title: document.title, text: uText(), url: uUrl('share_native') }).catch(() => {});
    onCardClick(e);
  }
  const pnHTML = (name, av, owner, named) => named === false ? '<b translate="no"></b>'
    : `<button type="button" class="pn" data-pn="${esc(name)}" aria-label="看 ${esc(name)} 的個人小卡">${avHTML(name, av, 'sm')}<b class="${owner ? 'dev' : ''}" translate="no">${esc(name)}</b></button>`;

  // ================= 留言 =================
  const cs = { w: null, list: [], back: null };
  const ago = (t) => { const s = Date.now() / 1000 - t; if (s < 60) return '剛剛'; if (s < 3600) return Math.floor(s / 60) + ' 分鐘前';
    if (s < 86400) return Math.floor(s / 3600) + ' 小時前'; const d = new Date(t * 1000); return `${d.getMonth() + 1}/${d.getDate()}`; };
  function renderCList() {
    const L = $('#cList');
    L.innerHTML = cs.list.length ? cs.list.map((x) => `<div class="cmt" data-cid="${esc(x.cid)}">
        <div class="cmt-h">${pnHTML(x.name, x.av, x.owner)}${x.owner ? '<span class="badge">開發者</span>' : ''}<span class="t">${ago(x.t)}</span>
        <button type="button" class="link-btn" data-c="${x.mine ? 'del' : 'rep'}">${x.mine ? '刪除' : '檢舉'}</button></div>
        <p translate="no"></p></div>`).join('') : '<p class="note cempty">還沒有人留言，來當第一個吧！</p>';
    L.querySelectorAll('.cmt p').forEach((p, i) => { p.textContent = cs.list[i].text; });
  }
  function renderCForm() {
    const F = $('#cForm');
    const idh = idHTML(true);
    F.innerHTML = idh || `<form id="cPost" class="cpost"><div class="as">以 <b translate="no">${esc(id8.name)}</b> 的身分留言</div>
      <textarea name="t" maxlength="300" placeholder="說說你的想法…（不能放網址、電話、聯絡方式）" aria-label="留言內容" required></textarea>
      <div class="cpost-r"><span class="count" id="cCount">0/300</span><button type="submit" class="small">送出</button></div></form>`;
    const ta = F.querySelector('textarea');
    if (ta) ta.addEventListener('input', () => { $('#cCount').textContent = ta.value.length + '/300'; });
  }
  async function loadComments() {
    $('#cList').innerHTML = '<p class="note cempty">載入中…</p>';
    try { const r = await call({ op: 'clist', id: cs.w.id, acct: id8.acct || undefined }); cs.list = r.list || []; }
    catch (e) { cs.list = []; }
    renderCList();
  }
  function openComments(w, btn) {
    cs.w = w; cs.back = btn;
    $('#cTitle').textContent = `「${w.title}」的留言`;
    $('#cSheet').hidden = false; document.body.classList.add('noscroll');
    renderCForm(); loadComments();
    setTimeout(() => $('#cClose').focus(), 0);
  }
  function closeComments() {
    $('#cSheet').hidden = true; document.body.classList.remove('noscroll');
    if (cs.back && document.contains(cs.back)) cs.back.focus();
    if (st.tab === 'work' && cs.w && cs.w.id === wk.id) { wk.cm = null; renderWorkCm(); loadWorkCm(cs.w); }
    cs.w = null;
  }
  async function onCSubmit(e) {
    if (e.target.id !== 'cPost') return onIdSubmit(e);
    e.preventDefault();
    const f = e.target, btn = f.querySelector('button'), t = f.t.value.trim();
    if (!t) return toast('留言不能是空的。');
    btn.disabled = true;
    try {
      await call({ op: 'cpost', id: cs.w.id, acct: id8.acct, text: t });
      f.t.value = ''; $('#cCount').textContent = '0/300';
      const c = cnt(cs.w.id); st.c[cs.w.id] = { ...c, m: (c.m || 0) + 1 };
      await loadComments(); render(); toast('留言送出了！');
    } catch (er) {
      if (/取一個名字/.test(er.message)) { id8.name = ''; renderCForm(); }
      toast(esc(er.message), 4000);
    }
    btn.disabled = false;
  }
  async function onCClick(e) {
    const b = e.target.closest('[data-c]');
    if (!b) return onIdClick(e);
    const cid = b.closest('.cmt').dataset.cid;
    try {
      if (b.dataset.c === 'del') {
        if (!confirm('確定刪掉這則留言？')) return;
        await call({ op: 'cdel', cid, acct: id8.acct });
        const c = cnt(cs.w.id); st.c[cs.w.id] = { ...c, m: Math.max(0, (c.m || 0) - 1) };
        await loadComments(); render(); toast('已刪除。');
      } else {
        if (!confirm('檢舉這則留言？（不雅、騷擾、廣告、洩漏個資）')) return;
        await call({ op: 'creport', cid }); toast('收到檢舉了，謝謝你。'); b.remove();
      }
    } catch (er) { toast(esc(er.message), 4000); }
  }

  async function load() {
    if (PREVIEW) return render();
    try {
      const body = { op: 'get', did }; if (code) body.code = code;
      const r = await call(body);
      st.c = r.c || {}; st.mine = new Set(r.mine || []);
      if (code) { if (r.codeok) st.fav = r.fav || []; else { code = ''; ls.set('wj_code', ''); } }
    } catch (e) {}
    render();
  }

  // ---- 輸入別的收藏碼（換裝置）----
  async function useCode(e) {
    e.preventDefault();
    const inp = $('#codeIn'), v = inp.value.trim();
    if (!/^wj[-\s]?[a-z0-9]{4}[-\s]?[a-z0-9]{4}$/i.test(v)) return toast('收藏碼長得像 WJ-XXXX-XXXX，再檢查一下。');
    if (PREVIEW) return toast('本機預覽沒有連伺服器。');
    try {
      const r = await call({ op: 'get', did, code: v });
      if (!r.codeok) return toast('找不到這組收藏碼。');
      const c = v.toUpperCase().replace(/[^A-Z0-9]/g, '');
      code = `${c.slice(0, 2)}-${c.slice(2, 6)}-${c.slice(6)}`; ls.set('wj_code', code);
      st.fav = r.fav || []; st.c = r.c || st.c; inp.value = '';
      toast(`已切換到收藏庫 ${esc(code)}`); render();
    } catch (er) { toast(esc(er.message)); }
  }

  function init() {
    document.querySelectorAll('.tabs [data-tab]').forEach((b) => { b.onclick = () => { history.replaceState(null, '', '#' + b.dataset.tab); show(b.dataset.tab); }; });
    window.addEventListener('hashchange', fromHash);
    $('#p-list').addEventListener('click', onCardClick);
    $('#p-list').addEventListener('click', (e) => {
      const b = e.target.closest('[data-more]'); if (!b) return;
      const n = [...$('#cards').querySelectorAll('.gc')].filter((x) => x.compareDocumentPosition(b) & 4).pop().dataset.id;
      opened.add(b.dataset.more); render();
      let x = $('#cards').querySelector(`[data-id="${n}"]`).nextElementSibling; if (x) x.querySelector('h3 a').focus({ preventScroll: true });   // 鍵盤操作接著往下
    });
    // 首頁點了幾次投稿（跟作品頁同一種事件，VPS python3 studio_api.py ev）
    document.addEventListener('click', (e) => { if (e.target.closest('a[href="#submit"]') && !PREVIEW && !NOTRACK) { try { navigator.sendBeacon(API, new Blob([JSON.stringify({ op: 'ev', id: '_home', did, k: 'ask' })], { type: 'application/json' })); } catch (er) {} } });
    $('#p-fav').addEventListener('click', onCardClick);
    $('#p-creator').addEventListener('click', onCardClick);
    $('#p-work').addEventListener('click', (e) => {
      const b = e.target.closest('#wCm [data-cmt]');
      if (b) return openComments(WORKS.find((x) => x.id === wk.id), b);
      onCardClick(e);
    });
    $('#p-work').addEventListener('submit', onWorkBug);
    $('#p-wall').addEventListener('click', onWallClick);
    const LIST = ['hot', 'new', 'fav', 'wall'];
    const toList = () => { if (!LIST.includes(st.tab)) { history.replaceState(null, '', '#hot'); show('hot'); } };   // 在投稿、作品介紹這些沒有清單的頁：先回作品清單
    const setQ = (v) => {   // 開始搜尋時先回到「全部」分類（搜尋是找整個廣場；之後再點分類可以縮小範圍）
      const was = st.q.trim(); st.q = v;
      if (v.trim()) toList();
      if (!was && v.trim() && st.tab !== 'fav' && st.tab !== 'wall') { st.cat = 'all'; st.sub = 'all'; }
      render(); qx();
    };
    // 12-29 搜尋框一直在頂列（不用先按放大鏡）；「試試看」那排詞只在點進搜尋框、還沒打字時出現
    $('#q').addEventListener('input', (e) => setQ(e.target.value));
    $('#q').addEventListener('focus', () => { st.qf = true; qx(); });
    $('#q').addEventListener('blur', () => { setTimeout(() => { st.qf = false; qx(); }, 250); });
    $('#sform').addEventListener('submit', (e) => { e.preventDefault(); setQ($('#q').value); $('#q').blur(); const m = $('.mainc'); if (m && m.getBoundingClientRect().top < 0) m.scrollIntoView({ block: 'start' }); });
    $('#qx').addEventListener('mousedown', (e) => { if (e.target.closest('[data-try]')) e.preventDefault(); });   // 點「試試看」的詞時不要讓搜尋框先失焦把那排收掉
    $('#qx').addEventListener('click', (e) => { const b = e.target.closest('[data-try]'); if (!b) return; $('#q').value = b.textContent; setQ(b.textContent); $('#q').focus(); });
    // 別的頁面（作品頁工具列的搜尋）帶 ?q=關鍵字 過來：直接搜好；用完把 ?q= 從網址列拿掉
    { const u = new URL(location.href), q0 = (u.searchParams.get('q') || '').slice(0, 60);
      if (q0.trim()) { $('#q').value = st.q = q0; u.searchParams.delete('q'); try { history.replaceState(history.state, '', u.pathname + u.search + u.hash); } catch (e) {} } }
    $('#cats').addEventListener('click', (e) => { const b = e.target.closest('[data-cat]'); if (!b) return; st.cat = b.dataset.cat; st.sub = 'all'; toList(); render(); });
    $('#subs').addEventListener('click', (e) => { const b = e.target.closest('[data-sub]'); if (!b) return; st.sub = b.dataset.sub; toList(); render(); });
    // 隨機玩一個：直接打開（算一次從廣場點進去的瀏覽）
    $('#rnd').onclick = () => { const w = WORKS[Math.floor(Math.random() * WORKS.length)]; if (!w) return; viewBeacon(w.id); location.href = w.url; };
    $('#rankList').addEventListener('click', (e) => { const a = e.target.closest('[data-rid]'); if (a) viewBeacon(a.dataset.rid); });
    // 精選輪播
    const H = $('#hero');
    H.addEventListener('click', (e) => {
      const b = e.target.closest('[data-hp],[data-hi]');
      if (b) { const n = hs.list.length; hs.i = b.dataset.hi != null ? +b.dataset.hi : (hs.i + +b.dataset.hp + n) % n; renderHero(); const f = H.querySelector(b.dataset.hi != null ? `[data-hi="${hs.i}"]` : `[data-hp="${b.dataset.hp}"]`); if (f) f.focus(); return; }
      onCardClick(e);
    });
    H.addEventListener('mouseenter', () => { hs.hover = true; }); H.addEventListener('mouseleave', () => { hs.hover = false; });
    H.addEventListener('focusin', () => { hs.hover = true; }); H.addEventListener('focusout', () => { hs.hover = false; });
    const calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!calm) setInterval(() => { if (H.hidden || hs.hover || document.hidden || hs.list.length < 2) return; hs.i = (hs.i + 1) % hs.list.length; renderHero(); }, 7000);
    $('#codeForm').addEventListener('submit', useCode);
    $('#copyCode').onclick = () => navigator.clipboard.writeText(code).then(() => toast('已複製收藏碼')).catch(() => prompt('收藏碼', code));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { $('#shareMenu').hidden = true; if (!$('#pSheet').hidden) closeProfile(); else if (!$('#cSheet').hidden) closeComments(); } });
    $('#idBox').addEventListener('submit', onIdSubmit);
    $('#idBox').addEventListener('click', onIdClick);
    $('#idBox').addEventListener('change', onAvPick);
    document.addEventListener('click', (e) => { const p = e.target.closest('[data-pn]'); if (p) { e.stopPropagation(); openProfile(p.dataset.pn); } }, true);
    $('#pSheet').addEventListener('click', (e) => { if (e.target.id === 'pSheet' || e.target.closest('#pClose')) closeProfile();
      else if (e.target.closest('[data-pgo]')) { closeProfile(); if (!$('#cSheet').hidden) closeComments(); } });
    $('#p-user').addEventListener('click', onUserClick);
    $('#p-user').addEventListener('submit', async (e) => {   // 檢舉作者（3 個不同網路檢舉會自動清掉頭像和簡介）
      const f = e.target.closest('[data-urep]'); if (!f) return;
      e.preventDefault(); const b = f.querySelector('button'); b.disabled = true;
      try { await call({ op: 'areport', pid: up.pid, why: f.why.value }); f.closest('details').outerHTML = '<p class="note urep">已經收到檢舉，工作室會看。謝謝你。</p>'; }
      catch (er) { toast(esc(er.message), 4000); b.disabled = false; }
    });
    $('#cForm').addEventListener('submit', onCSubmit);
    $('#cSheet').addEventListener('click', (e) => { if (e.target.id === 'cSheet' || e.target.closest('#cClose')) closeComments(); else onCClick(e); });
    fromHash(); load(); loadId();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
