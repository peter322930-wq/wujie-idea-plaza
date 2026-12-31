/* 作品頁小工具列（12-19 第 4 段）：打開作品就記一次瀏覽（同裝置同作品一天只算一次），右下角可以按讚、收藏、回介紹頁。
 * 用法：作品頁最後加 <script src="/intro/ideas/works/bar.js?v=6" data-id="作品id"></script>。裝置代碼、收藏碼跟創意廣場同一組（同網域 localStorage）。
 * 12-20 v7：來源追蹤（?s= 記 30 天、window.wjUsed() 記「真的用了」，報表 VPS python3 studio_api.py src）。
 * 12-21 v8：?notrack=1 標記主人裝置不算瀏覽；第一次在頁面本體操作就自動記「真的用了」。
 * 12-21 v9：頁尾意見回饋列後面加「官方 Threads／X」（載入 /intro/ideas/social.js）。
 * 12-20：頁尾一律加「意見回饋／贊助支持」兩顆按鈕，都連到創意廣場同一份表單（?from=<作品id> 標註從哪頁來；?s= 是分享來源，不要混用）。
 *   data-mode="support"＝只要這兩顆按鈕（不記瀏覽、沒有工具列和推薦，給總覽頁這種不是作品的頁面用）；data-rec="off"＝不要推薦。 */
(() => {
  'use strict';
  const me = document.currentScript, id = me && me.dataset.id;
  if (!id || location.protocol === 'file:') return;
  const API = '/api/studio', HOME = '/intro/ideas/';
  const onlySupport = me.dataset.mode === 'support';
  const ls = { get: (k) => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } },
               set: (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch (e) {} } };
  let did = ls.get('wj_did');
  if (!did) { did = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => (b % 36).toString(36)).join(''); ls.set('wj_did', did); }
  let code = ls.get('wj_code');
  // 12-20 來源追蹤（v7）：網址帶 ?s=代碼（廣告、業配、分享）就記在這台瀏覽器 30 天，之後回來、真的用了工具都算這個來源。
  // 記完把 ?s= 從網址列拿掉，免得使用者複製網址分享出去也被算成廣告。工具頁在使用者真的用了的時候呼叫 window.wjUsed && wjUsed()。
  const SRC = (() => {
    const u = new URL(location.href), q = (u.searchParams.get('s') || '').toLowerCase();
    if (/^[a-z0-9_-]{2,24}$/.test(q)) {
      ls.set('wj_src', q + '|' + Date.now());
      if (!onlySupport) { u.searchParams.delete('s'); try { history.replaceState(history.state, '', u.pathname + u.search + u.hash); } catch (e) {} }
      return q;
    }
    const [s, t] = ls.get('wj_src').split('|');
    return s && Date.now() - Number(t) < 30 * 864e5 ? s : '';
  })();
  // 12-21 主人的裝置不算：任何一頁網址加 ?notrack=1 標記這台瀏覽器（?notrack=0 取消），之後不送瀏覽／使用紀錄（讚和收藏照常）
  const q0 = new URL(location.href).searchParams.get('notrack');
  if (q0 === '1' || q0 === '0') ls.set('wj_notrack', q0 === '1' ? '1' : '');
  const NOTRACK = ls.get('wj_notrack') === '1';
  const beacon = (b) => { if (NOTRACK && (b.op === 'view' || b.op === 'use' || b.op === 'stay' || b.op === 'ev')) return; try { navigator.sendBeacon(API, new Blob([JSON.stringify(b)], { type: 'application/json' })); } catch (e) {} };
  // 12-26 v12 停留時長：只算畫面在前景的秒數，切走／關掉／每 5 分鐘送一段 {op:'stay', sec}，後端加總（報表 python3 studio_api.py stay）
  // shortcut: 畫面開著但人走開也算，後端一台裝置一天一作品最多 4 小時；要更準再加「幾分鐘沒操作就停」
  const stayTimer = () => {
    let acc = 0, t0 = document.visibilityState === 'visible' ? Date.now() : 0;
    const flush = () => {
      if (t0) { acc += Date.now() - t0; t0 = document.visibilityState === 'visible' ? Date.now() : 0; }
      const sec = Math.floor(acc / 1000);
      if (sec >= 1) { acc -= sec * 1000; beacon({ op: 'stay', id, did, sec: Math.min(sec, 1800) }); }
    };
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { if (!t0) t0 = Date.now(); } else flush(); });
    addEventListener('pagehide', flush);
    setInterval(() => { if (t0) flush(); }, 300000);
  };
  let usedSent = false;
  window.wjUsed = () => { if (usedSent || onlySupport) return; usedSent = true; beacon({ op: 'use', id, did, s: SRC }); };
  // 12-21「真的用了」通用判斷：第一次在頁面本體打字、選檔、拖檔或按按鈕就算（工具列、推薦、回饋區不算）；頁面自己呼叫 wjUsed() 也行
  // shortcut: 按任何按鈕都算「用了」，比「真的產出結果」寬鬆；要更準就在各工具產出結果時自己呼叫 wjUsed()
  // 12-31 v19 事件：看「玩完之後往哪走」。k＝end 玩完一輪、nimp 推薦卡真的被看到、nclk 點推薦卡、rclk 點下面的「你可能也喜歡」、ask 投稿、home 回首頁、share、fav、follow
  //   to＝目標作品 id。報表 VPS python3 studio_api.py ev [天數]；主人的裝置（notrack）不送。頁面自己的分享鈕呼叫 window.wjEv && wjEv('share')
  const ev = (k, to) => { if (!onlySupport) beacon({ op: 'ev', id, did, k, to: to || '' }); };
  window.wjEv = ev;
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a,button'); if (!a) return;
    if (a.matches('.wj-share [data-sx],.wj-share [data-copy],.wj-share a')) return ev('share');
    if (a.closest('.wjsoc')) return ev('follow');
    if (a.dataset.go) { if (a.dataset.go === 'abyss') seen('abyss'); return ev(a.closest('.wjend') ? 'nclk' : 'rclk', a.dataset.go); }   // 深淵房間在別的網域，點了就當看過
    const u = a.getAttribute('href') || '';
    if (u.startsWith(HOME) && /#submit$/.test(u)) return ev('ask');
    if (new RegExp('^' + HOME + '(\\?[^#]*)?$').test(u)) ev('home');
  }, true);
  // 這台裝置看過哪些作品（結束畫面優先推還沒看過的）
  const seen = (w) => { const l = ls.get('wj_seen').split(',').filter(Boolean); if (w && !l.includes(w)) { l.push(w); ls.set('wj_seen', l.slice(-80).join(',')); } return l; };
  const own = (t) => t && t.closest && t.closest('.wjend,.wjbar,.wjrec,.wjsup,.wjtoast,.wjfind');
  const onUse = (e) => {
    const t = e.target;
    if (own(t)) return;
    if (e.type === 'click' && !(t.closest && t.closest('button,[role=button],input[type=checkbox],input[type=radio],select,label'))) return;
    window.wjUsed();
    for (const k of ['input', 'change', 'drop', 'click']) document.removeEventListener(k, onUse, true);
  };
  if (!onlySupport) for (const k of ['input', 'change', 'drop', 'click']) document.addEventListener(k, onUse, true);
  const call = (body) => fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    .then((r) => r.json().then((j) => { if (!r.ok) throw new Error(j.error || '連線失敗'); return j; }));
  const fmt = (n) => (n >= 10000 ? (Math.round(n / 1000) / 10) + '萬' : Number(n || 0).toLocaleString('zh-TW'));

  const css = document.createElement('style');
  css.textContent = `.wjbar{position:fixed;right:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:9999;display:flex;align-items:center;gap:2px;
    background:rgba(20,17,14,.92);border:1px solid #3a3226;border-radius:999px;padding:3px 6px;font:600 13px/1 system-ui,sans-serif;color:#cfc8bf;
    box-shadow:0 4px 18px rgba(0,0,0,.4);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}
    .wjbar button,.wjbar a{background:none;border:0;color:inherit;font:inherit;display:inline-flex;align-items:center;gap:4px;min-height:36px;padding:0 8px;border-radius:999px;cursor:pointer;text-decoration:none}
    .wjbar button:hover,.wjbar a:hover{background:rgba(199,151,67,.15)}
    .wjbar svg{width:16px;height:16px;fill:currentColor}
    .wjbar .wm{width:21px;height:20px}.wjrec .home .wm{width:44px;height:41px;fill:currentColor}
    .wjbar .on{color:#c79743}.wjbar a{color:#c79743}
    .wjbar .x{padding:0 6px;color:#8f8a84}
    .wjtoast{position:fixed;left:50%;bottom:calc(64px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:9999;background:#181512;color:#fff;border:1px solid #c79743;border-radius:12px;padding:10px 14px;font:14px/1.5 system-ui,sans-serif;max-width:88vw;text-align:center}
    @media (max-width:480px){.wjbar .h{display:none}}
    body{padding-bottom:calc(64px + env(safe-area-inset-bottom))}
    .wjrec{max-width:820px;margin:44px auto 0;padding:0 20px}
    .wjrec h2{font-size:18px;margin:0 0 12px}
    .wjrec .g{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:10px}
    .wjrec a{display:grid;gap:4px;align-content:start;background:var(--surface,#181512);border:1px solid var(--line,#2a2520);border-radius:12px;padding:14px;color:var(--ink,#fff);text-decoration:none}
    .wjrec a:hover,.wjrec a:focus-visible{border-color:#c79743;outline:none}
    .wjrec i{font-style:normal;font-size:22px;color:#c79743;line-height:1}.wjrec b{font-size:15px}.wjrec span{color:#8f8a84;font-size:13px;line-height:1.5}
    .cv{position:relative;display:grid;place-items:center;aspect-ratio:16/10;overflow:hidden;border-radius:8px;background:#14110d;font-style:normal}
    .cv img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block;margin:0;max-width:none}
    .wjrec .cv{margin-bottom:6px}.wjrec .cv i{font-size:34px}
    @media (max-width:520px){.wjrec .g{grid-template-columns:repeat(2,minmax(0,1fr))}.wjrec a{padding:10px}.toolgrid{grid-template-columns:repeat(2,minmax(0,1fr))}.toolgrid a{padding:10px}}
    .wjfind .cv{width:64px;grid-row:span 2;border-radius:8px}
    .wjrec a.home{border-style:dashed;color:#c79743;align-content:center;text-align:center}
    .wjask{max-width:780px;margin:44px auto 0;padding:18px 20px;display:flex;flex-wrap:wrap;align-items:center;gap:12px 20px;background:var(--surface,#181512);border:1px solid var(--line,#2a2520);border-radius:12px;color:var(--ink,#fff);line-height:1.6;text-align:left}
    .wjask div{flex:1 1 260px;min-width:0}.wjask b{display:block;font-size:17px}.wjask span{display:block;color:#8f8a84;font-size:14px}
    .wjask a{display:inline-flex;align-items:center;min-height:44px;padding:0 20px;border-radius:12px;background:#c79743;color:#120d06;font-weight:800;font-size:15px;text-decoration:none;white-space:nowrap}
    .wjask a:hover,.wjask a:focus-visible{filter:brightness(1.1)}
    @media (max-width:820px){.wjask{margin-left:20px;margin-right:20px}}
    .wjsup{max-width:820px;margin:28px auto 0;padding:0 20px;display:flex;flex-wrap:wrap;align-items:center;gap:10px}
    .wjsup p{margin:0 auto 0 0;color:#8f8a84;font-size:14px;line-height:1.5}
    .wjsup a{display:inline-flex;align-items:center;gap:6px;min-height:42px;padding:0 16px;border-radius:999px;border:1px solid var(--line,#3a3226);background:var(--surface,#181512);color:var(--ink,#fff);font-weight:600;font-size:14px;text-decoration:none;white-space:nowrap}
    .wjsup a:hover,.wjsup a:focus-visible{border-color:#c79743;outline:none}
    .wjsup a.sp{border-color:#c79743;color:#c79743}
    .wjfind{position:fixed;right:12px;bottom:calc(60px + env(safe-area-inset-bottom));z-index:9999;width:min(380px,calc(100vw - 24px));box-sizing:border-box;background:rgba(20,17,14,.97);border:1px solid #3a3226;border-radius:12px;padding:10px;
      box-shadow:0 8px 28px rgba(0,0,0,.5);font:14px/1.5 system-ui,"Noto Sans TC","Microsoft JhengHei",sans-serif;color:#cfc8bf;text-align:left}
    .wjfind[hidden]{display:none}
    .wjfind input{width:100%;box-sizing:border-box;background:#181512;color:#fff;border:1px solid #3a3226;border-radius:999px;padding:9px 14px;font:inherit;font-size:16px;margin:0}
    .wjfind input:focus{outline:2px solid #c79743;outline-offset:1px}
    .wjfind .r{display:grid;gap:2px;margin-top:6px;max-height:50vh;overflow:auto}.wjfind .r:empty{display:none}
    .wjfind a{display:grid;grid-template-columns:auto minmax(0,1fr);column-gap:10px;align-items:center;padding:8px 10px;border-radius:12px;color:#fff;text-decoration:none}
    .wjfind a:hover,.wjfind a:focus-visible{background:rgba(199,151,67,.15);outline:none}
    .wjfind a i{font-style:normal;font-size:20px;color:#c79743;grid-row:span 2;line-height:1}
    .wjfind a b{font-size:14.5px}.wjfind a span{grid-column:2;color:#8f8a84;font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .wjfind a.all{display:block;color:#c79743;font-weight:600;text-align:center}
    /* 結束畫面的推薦卡：顏色跟著所在的遊戲走（currentColor），放在哪個底色都看得到 */
    .wjend{display:grid;gap:8px;text-align:left;font-size:15px;line-height:1.5;color:inherit}
    .wjend .nx{display:grid;grid-template-columns:92px minmax(0,1fr) auto;gap:12px;align-items:center;padding:8px 12px 8px 8px;border:1px solid #8f8a84;border-radius:12px;color:inherit;text-decoration:none}
    .wjend .nx:hover{background:rgba(199,151,67,.16)}.wjend .nx:focus-visible{outline:2px solid currentColor;outline-offset:2px}
    .wjend .nx b{display:block;font-size:16px;line-height:1.3}.wjend .nx small{display:block;font-size:13px;line-height:1.45;opacity:.85}
    .wjend .cv{color:#c79743}.wjend .cv i{font-size:26px;font-style:normal}
    .wjend .go{font-weight:700;font-size:14px;white-space:nowrap}
    .wjend .ln{display:flex;flex-wrap:wrap;align-items:center;gap:0 16px;font-size:14px}
    .wjend .ln a,.wjend .ln button{display:inline-flex;align-items:center;min-height:40px;padding:0;border:0;background:none;color:inherit;font:inherit;letter-spacing:0;text-decoration:underline;text-underline-offset:3px;cursor:pointer}
    @media (max-width:420px){.wjend .nx{grid-template-columns:84px minmax(0,1fr)}.wjend .go{display:none}}
    .wjend.slim .ln{display:none}.wjend.slim .nx{grid-template-columns:56px minmax(0,1fr) auto;padding:5px 10px 5px 5px}.wjend.slim .nx small{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.wjend.slim .nx b{font-size:14.5px}
    body:has(.wjend) .wjbar{display:none}
    @media print{.wjask,.wjbar,.wjtoast,.wjrec,.wjsup,.wjfind{display:none}}`;
  document.head.appendChild(css);
  const heart = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7.6-4.7-9.7-9.3C.8 8.4 2.9 4.8 6.5 4.8c2.1 0 3.6 1.2 5.5 3.2 1.9-2 3.4-3.2 5.5-3.2 3.6 0 5.7 3.6 4.2 6.9C19.6 16.3 12 21 12 21z"/></svg>';
  const star = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6.2 6.7.7-5 4.6 1.4 6.7L12 17.3l-6 3.4 1.4-6.7-5-4.6 6.7-.7z"/></svg>';
  // 12-30 v16：回首頁的圖示換成無界標誌（原稿 wujie-site\brand，_favicon\make.py 產生）；推薦上面加「想要別的工具？」投稿入口
  const mark = '<svg class="wm" viewBox="0 0 575 539" aria-hidden="true"><path d="M12 138L163.5 138L221.7 224L195 262.5L139 179.5L79 179.5L157 344L287.5 156L418 344L496 179.5L436 179.5L380 262.5L353.3 224L411.5 138L563 138L379.7 527L242.3 324.7L268.7 287L373.5 440L396.5 389.5L287.5 231.5L178.5 389.5L202 440L251.7 367L278 405L195.3 527ZM287.5 11.5C289.9 48.7 304.8 64.5 340 67C304.8 69.5 289.9 85.3 287.5 122.5C285.1 85.3 270.2 69.5 235 67C270.2 64.5 285.1 48.7 287.5 11.5Z"/></svg>';
  const mag = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M15.5 15.5l5 5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
  const bar = document.createElement('div');
  bar.className = 'wjbar'; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', '按讚和收藏');
  const s = { l: 0, sN: 0, liked: false, faved: false };
  function draw() {
    bar.innerHTML = `<button type="button" data-k="find" aria-label="搜尋無界創意工作室">${mag}</button><button type="button" data-k="like" class="${s.liked ? 'on' : ''}" aria-pressed="${s.liked}" aria-label="按讚（目前 ${s.l}）">${heart}${fmt(s.l)}</button>
      <button type="button" data-k="star" class="${s.faved ? 'on' : ''}" aria-pressed="${s.faved}" aria-label="收藏（目前 ${s.sN}）">${star}${fmt(s.sN)}</button>
      <a href="${HOME}#w/${id}">介紹・留言</a><a href="${HOME}" aria-label="回無界創意工作室">${mark}<span class="h">無界創意工作室</span></a><button type="button" class="x" data-k="hide" aria-label="收起來">×</button>`;
    for (const b of document.querySelectorAll('.wjend [data-fav]')) b.textContent = tr(s.faved ? '已收藏' : '收藏這個遊戲');
  }
  const tr = (x) => (window.wjTr ? window.wjTr(x) : x);
  let tt;
  function toast(html, ms = 2600) {
    let t = document.querySelector('.wjtoast');
    if (!t) { t = document.createElement('div'); t.className = 'wjtoast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.innerHTML = html; t.hidden = false; clearTimeout(tt); tt = setTimeout(() => { t.hidden = true; }, ms);
  }
  bar.addEventListener('click', async (e) => {
    const b = e.target.closest('button[data-k]'); if (!b) return;
    if (b.dataset.k === 'hide') { bar.remove(); if (find) find.remove(); return; }
    if (b.dataset.k === 'find') return openFind();
    b.disabled = true;
    try {
      if (b.dataset.k === 'like') {
        const r = await call({ op: 'like', id, did, on: !s.liked }); s.l = r.l; s.liked = !!r.on;
      } else {
        let fresh = false;
        if (!s.faved && !code) { code = (await call({ op: 'newcode' })).code; ls.set('wj_code', code); fresh = true; }
        const r = await call({ op: 'star', id, code, on: !s.faved }); s.sN = r.s; s.faved = !!r.on;
        if (s.faved) ev('fav');
        toast(fresh ? `已收藏！收藏碼 <b>${code}</b>，在無界創意工作室「我的收藏」可以找回。` : s.faved ? '已加進我的收藏' : '已從收藏移除', fresh ? 6000 : 2200);
      }
    } catch (er) { toast(String(er.message).replace(/[<>&]/g, '')); }
    draw();
  });
  // 「你可能也喜歡」：從 works_data.js 挑 3 個（同分類優先，再看讚和瀏覽），最後一格回創意廣場
  const esc = (t) => String(t).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  function loadWorks() {
    return new Promise((ok) => {
      if (window.WJ_WORKS) return ok(window.WJ_WORKS);
      const sc = document.createElement('script');
      sc.src = HOME + 'works_data.js?v=' + Math.floor(Date.now() / 3600e3);   // 每小時換一次，新作品最慢一小時出現
      sc.onload = () => ok(window.WJ_WORKS || []); sc.onerror = () => ok([]);
      document.head.appendChild(sc);
    });
  }
  // 12-23 搜尋：每個作品頁都能直接搜整個創意廣場（search.js 跟首頁共用，按了放大鏡才載入）；Enter 或「看全部」帶 ?q= 回首頁
  let find, counts = {};
  async function openFind() {
    if (find) { find.hidden = !find.hidden; if (!find.hidden) find.querySelector('input').focus(); return; }
    find = document.createElement('div');
    find.className = 'wjfind'; find.setAttribute('role', 'search');
    find.innerHTML = '<input type="search" placeholder="想找什麼？例如：壓縮照片、記帳、小遊戲" aria-label="搜尋無界創意工作室" enterkeyhint="search" autocomplete="off"><div class="r" aria-live="polite"></div>';
    document.body.appendChild(find);
    const inp = find.querySelector('input'), out = find.querySelector('.r');
    find.addEventListener('keydown', (e) => {   // 不讓遊戲頁把打字當成操作
      e.stopPropagation();
      if (e.key === 'Escape') find.hidden = true;
      else if (e.key === 'Enter' && inp.value.trim()) location.href = HOME + '?q=' + encodeURIComponent(inp.value.trim());
    });
    inp.focus();
    const all = await loadWorks();
    if (!window.wjSearch) await new Promise((ok) => { const sc = document.createElement('script'); sc.src = HOME + 'search.js?v=' + Math.floor(Date.now() / 3600e3); sc.onload = sc.onerror = ok; document.head.appendChild(sc); });
    const pop = (w) => { const c = counts[w.id] || {}; return (c.v || 0) + (c.l || 0) * 3 + (c.s || 0) * 5; };
    const show = () => {
      const q = inp.value.trim();
      if (!q || !window.wjSearch) { out.innerHTML = ''; return; }
      const hit = window.wjSearch.rank(q, all, pop);
      out.innerHTML = hit.slice(0, 5).map((w) => `<a href="${esc(w.url)}"${/^https:\/\/wujiegames\.com\//.test(w.url) ? '' : ' target="_blank" rel="noopener"'}>${cv(w)}<b>${esc(w.title)}</b><span>${esc(w.tagline)}</span></a>`).join('')
        + `<a class="all" href="${HOME}?q=${encodeURIComponent(q)}">${hit.length ? '在無界創意工作室看全部結果 →' : '這裡沒找到，到無界創意工作室再找找或許願 →'}</a>`;
    };
    inp.addEventListener('input', show);
    show();
  }
  // 12-31 結束畫面的「下一個」：遊戲結算時呼叫 wjEnd(放卡片的元素, { slim })，只放一張推薦卡＋一句投稿提示。
  // 配對人工挑、照順序：先推這台裝置沒看過的，都看過就每天輪一個。要加別的遊戲，在 PAIRS 補一筆，再到它的結算畫面呼叫 wjEnd
  const PAIRS = {
    isekai: { ask: '想到新的死法或職業？告訴我們', to: [
      ['between', '看完別人的一生，換你動手：畫一條線，幫火柴人活著走到終點。'],
      ['tangyuan', '這輩子死得夠多了，先來夾三顆湯圓。'],
      ['abyss', '想自己動手打？一間一間往下打的射擊遊戲。']] },
    between: { ask: '想到新的關卡玩法？告訴我們', to: [
      ['isekai', '火柴人走到終點了，換你重活一次，看看這輩子會怎麼死。'],
      ['longshort', '一樣是往前跑，這次的地形是昨天的比特幣 K 線。'],
      ['othello', '還想動腦的話，跟電腦下一盤，或開房間找朋友。']] },
  };
  window.wjEnd = async (box, o) => {
    const P = PAIRS[id]; if (!P || !box) return;
    ev('end');
    const all = await loadWorks(), been = seen();
    const list = P.to.map(([k, why]) => [all.find((w) => w.id === k), why]).filter((x) => x[0]);
    if (!list.length || !box.isConnected) return;
    const [w, why] = list.find((x) => !been.includes(x[0].id)) || list[Math.floor(Date.now() / 864e5) % list.length];
    const out = !/^https:\/\/wujiegames\.com\//.test(w.url);
    box.className = 'wjend' + (o && o.slim ? ' slim' : '');
    box.innerHTML = `<a class="nx" data-go="${w.id}" href="${esc(w.url)}${out ? `?s=${id}_end` : ''}"${out ? ' target="_blank" rel="noopener"' : ''}>${cv(w)}<span><b>${esc(tr(w.title))}</b><small>${esc(tr(why))}</small></span><span class="go">${esc(tr('直接開始'))}</span></a>
      <div class="ln"><a href="${HOME}?from=${id}#submit">${esc(tr(P.ask))}</a><button type="button" data-fav>${esc(tr(s.faved ? '已收藏' : '收藏這個遊戲'))}</button><a href="${HOME}">${esc(tr('看全部作品'))}</a></div>`;
    box.querySelector('[data-fav]').onclick = () => { const b = bar.querySelector('[data-k=star]'); if (b) b.click(); };
    const nx = box.querySelector('.nx');
    new IntersectionObserver((es, ob) => { if (es.some((x) => x.isIntersecting)) { ob.disconnect(); ev('nimp', w.id); } }, { threshold: 0.6 }).observe(nx);
  };
  // 封面小圖（12-30）：疊在備用圖示上面，載不到就拿掉、露出圖示
  const cv = (w) => `<em class="cv"><i>${w.icon}</i>${w.img ? `<img src="${esc(w.img)}" width="640" height="400" alt="${esc(w.cover.alt)}" loading="lazy" decoding="async">` : ''}</em>`;
  document.addEventListener('error', (e) => { const t = e.target; if (t.tagName === 'IMG' && t.parentNode && t.parentNode.className === 'cv') t.remove(); }, true);
  // 用完工具之後的下一步：告訴我們還想要什麼（連到創意投稿）
  function ask(all) {
    const self = all.find((w) => w.id === id), tool = self && self.cat === 'tool';
    const box = document.createElement('section');
    box.className = 'wjask'; box.setAttribute('aria-label', '投稿點子');
    box.innerHTML = tool
      ? `<div><b>想要別的工具？</b><span>告訴我你想做什麼，挑中的就做出來，免費給大家用。</span></div><a href="${HOME}?from=${id}#submit">說說你的想法</a>`
      : `<div><b>有想玩、想看的東西？</b><span>說說你的想法，挑中的就做出來，署名是你的。</span></div><a href="${HOME}?from=${id}#submit">說說你的想法</a>`;
    const at = document.querySelector('.wjrec') || document.querySelector('.wjsup');
    at.parentNode.insertBefore(box, at);
  }
  async function rec(cnt) {
    if (me.dataset.rec === 'off') return;
    const all = await loadWorks(), self = all.find((w) => w.id === id);
    // 同分類 2 個＋別的分類 1 個（讓工具和遊戲互相導流）；熱門的機率高一點，但每次打開不一樣
    const score = (w) => Math.random() * (1 + Math.min(((cnt[w.id] || {}).l || 0) * 3 + ((cnt[w.id] || {}).v || 0) / 5, 30) / 10);
    const rank = (list) => list.map((w) => [score(w), w]).sort((a, b) => b[0] - a[0]).map((x) => x[1]);
    const others = all.filter((w) => w.id !== id), same = rank(others.filter((w) => self && w.cat === self.cat)), diff = rank(others.filter((w) => !self || w.cat !== self.cat));
    const pick = [...same.slice(0, 2), ...diff.slice(0, 1)];
    for (const w of [...same.slice(2), ...diff.slice(1)]) { if (pick.length >= 3) break; pick.push(w); }
    if (!pick.length) return;
    const box = document.createElement('section');
    box.className = 'wjrec'; box.setAttribute('aria-label', '你可能也喜歡');
    box.innerHTML = `<h2>你可能也喜歡</h2><div class="g">${pick.map((w) => `<a data-go="${w.id}" href="${esc(w.url)}"${/^https:\/\/wujiegames\.com\//.test(w.url) ? '' : ' target="_blank" rel="noopener"'}>${cv(w)}<b>${esc(w.title)}</b><span>${esc(w.tagline)}</span></a>`).join('')}
      <a class="home" href="${HOME}"><i>${mark}</i><b>逛無界創意工作室 →</b><span>更多免費工具、小遊戲和大家的點子</span></a></div>`;
    const at = document.querySelector('.wjsup') || document.querySelector('footer');
    if (at) at.parentNode.insertBefore(box, at); else document.body.appendChild(box);
  }
  // 意見回饋／贊助：每頁都有，連到創意廣場同一份表單
  function support() {
    const q = '?from=' + encodeURIComponent(id);
    const box = document.createElement('section');
    box.className = 'wjsup'; box.setAttribute('aria-label', '意見回饋和贊助');
    box.innerHTML = `<p>覺得好用、發現 bug，或想要什麼新功能？</p><a href="${HOME}${q}#feedback"><svg class="lc" viewBox="0 0 24 24" width="1em" height="1em" style="fill:none;stroke:currentColor;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round;vertical-align:-.15em;flex:none" aria-hidden="true"><path d="M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719" /></svg>意見回饋</a><a class="sp" href="${HOME}${q}#sponsor"><svg class="lc" viewBox="0 0 24 24" width="1em" height="1em" style="fill:none;stroke:currentColor;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round;vertical-align:-.15em;flex:none" aria-hidden="true"><path d="M10 2v2" /><path d="M14 2v2" /><path d="M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1" /><path d="M6 2v2" /></svg>贊助支持</a>`;
    const ft = document.querySelector('footer');
    if (ft) ft.parentNode.insertBefore(box, ft); else document.body.appendChild(box);
    // 12-21 v9：意見回饋列後面接「官方 Threads／X」（social.js，帳號只在那個檔改）
    const s = document.createElement('script'); s.src = '/intro/ideas/social.js?v=2'; s.dataset.theme = 'dark'; document.head.appendChild(s);
  }
  async function start() {
    support();
    if (onlySupport) return;
    beacon({ op: 'view', id, did, s: SRC }); seen(id);
    stayTimer();
    try {
      const body = { op: 'get', did }; if (code) body.code = code;
      const r = await call(body), c = (r.c || {})[id] || {};
      counts = r.c || {};
      s.l = c.l || 0; s.sN = c.s || 0; s.liked = (r.mine || []).includes(id);
      if (code && r.codeok) s.faved = (r.fav || []).includes(id); else if (code && !r.codeok) { code = ''; ls.set('wj_code', ''); }
    } catch (e) {}
    draw(); document.body.appendChild(bar);
    ask(await loadWorks());
    rec(counts);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
