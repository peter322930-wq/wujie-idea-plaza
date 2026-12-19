/* 作品頁小工具列（12-19 第 4 段）：打開作品就記一次瀏覽（同裝置同作品一天只算一次），右下角可以按讚、收藏、回介紹頁。
 * 用法：作品頁最後加 <script src="../bar.js?v=1" data-id="作品id"></script>。裝置代碼、收藏碼跟創意廣場同一組（同網域 localStorage）。 */
(() => {
  'use strict';
  const me = document.currentScript, id = me && me.dataset.id;
  if (!id || location.protocol === 'file:') return;
  const API = '/api/studio', HOME = '/intro/ideas/';
  const ls = { get: (k) => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } },
               set: (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch (e) {} } };
  let did = ls.get('wj_did');
  if (!did) { did = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => (b % 36).toString(36)).join(''); ls.set('wj_did', did); }
  let code = ls.get('wj_code');
  const call = (body) => fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    .then((r) => r.json().then((j) => { if (!r.ok) throw new Error(j.error || '連線失敗'); return j; }));
  const fmt = (n) => (n >= 10000 ? (Math.round(n / 1000) / 10) + '萬' : Number(n || 0).toLocaleString('zh-TW'));

  const css = document.createElement('style');
  css.textContent = `.wjbar{position:fixed;right:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:9999;display:flex;align-items:center;gap:2px;
    background:rgba(20,17,14,.92);border:1px solid #3a3226;border-radius:999px;padding:3px 6px;font:600 13px/1 system-ui,sans-serif;color:#cfc8bf;
    box-shadow:0 4px 18px rgba(0,0,0,.4);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}
    .wjbar button,.wjbar a{background:none;border:0;color:inherit;font:inherit;display:inline-flex;align-items:center;gap:4px;min-height:36px;padding:0 8px;border-radius:999px;cursor:pointer;text-decoration:none}
    .wjbar button:hover,.wjbar a:hover{background:rgba(201,164,90,.15)}
    .wjbar svg{width:16px;height:16px;fill:currentColor}
    .wjbar .on{color:#c9a45a}.wjbar a{color:#c9a45a}
    .wjbar .x{padding:0 6px;color:#8f8a84}
    .wjtoast{position:fixed;left:50%;bottom:calc(64px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:9999;background:#181512;color:#fff;border:1px solid #c9a45a;border-radius:12px;padding:10px 14px;font:14px/1.5 system-ui,sans-serif;max-width:88vw;text-align:center}
    @media print{.wjbar,.wjtoast{display:none}}`;
  document.head.appendChild(css);
  const heart = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7.6-4.7-9.7-9.3C.8 8.4 2.9 4.8 6.5 4.8c2.1 0 3.6 1.2 5.5 3.2 1.9-2 3.4-3.2 5.5-3.2 3.6 0 5.7 3.6 4.2 6.9C19.6 16.3 12 21 12 21z"/></svg>';
  const star = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6.2 6.7.7-5 4.6 1.4 6.7L12 17.3l-6 3.4 1.4-6.7-5-4.6 6.7-.7z"/></svg>';
  const bar = document.createElement('div');
  bar.className = 'wjbar'; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', '按讚和收藏');
  const s = { l: 0, sN: 0, liked: false, faved: false };
  function draw() {
    bar.innerHTML = `<button type="button" data-k="like" class="${s.liked ? 'on' : ''}" aria-pressed="${s.liked}" aria-label="按讚（目前 ${s.l}）">${heart}${fmt(s.l)}</button>
      <button type="button" data-k="star" class="${s.faved ? 'on' : ''}" aria-pressed="${s.faved}" aria-label="收藏（目前 ${s.sN}）">${star}${fmt(s.sN)}</button>
      <a href="${HOME}#w/${id}">介紹・留言</a><button type="button" class="x" data-k="hide" aria-label="收起來">×</button>`;
  }
  let tt;
  function toast(html, ms = 2600) {
    let t = document.querySelector('.wjtoast');
    if (!t) { t = document.createElement('div'); t.className = 'wjtoast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.innerHTML = html; t.hidden = false; clearTimeout(tt); tt = setTimeout(() => { t.hidden = true; }, ms);
  }
  bar.addEventListener('click', async (e) => {
    const b = e.target.closest('button[data-k]'); if (!b) return;
    if (b.dataset.k === 'hide') { bar.remove(); return; }
    b.disabled = true;
    try {
      if (b.dataset.k === 'like') {
        const r = await call({ op: 'like', id, did, on: !s.liked }); s.l = r.l; s.liked = !!r.on;
      } else {
        let fresh = false;
        if (!s.faved && !code) { code = (await call({ op: 'newcode' })).code; ls.set('wj_code', code); fresh = true; }
        const r = await call({ op: 'star', id, code, on: !s.faved }); s.sN = r.s; s.faved = !!r.on;
        toast(fresh ? `已收藏！收藏碼 <b>${code}</b>，在創意廣場「我的收藏」可以找回。` : s.faved ? '已加進我的收藏' : '已從收藏移除', fresh ? 6000 : 2200);
      }
    } catch (er) { toast(String(er.message).replace(/[<>&]/g, '')); }
    draw();
  });
  async function start() {
    try { navigator.sendBeacon(API, new Blob([JSON.stringify({ op: 'view', id, did })], { type: 'application/json' })); } catch (e) {}
    try {
      const body = { op: 'get', did }; if (code) body.code = code;
      const r = await call(body), c = (r.c || {})[id] || {};
      s.l = c.l || 0; s.sN = c.s || 0; s.liked = (r.mine || []).includes(id);
      if (code && r.codeok) s.faved = (r.fav || []).includes(id); else if (code && !r.codeok) { code = ''; ls.set('wj_code', ''); }
    } catch (e) {}
    draw(); document.body.appendChild(bar);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
