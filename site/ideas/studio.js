/* 無界創意工作室：投稿、贊助登記、意見回饋三個表單。
 * 都送到現成的 /api/feedback（VPS feedback_api.py：存 feedback.jsonl、寄信給主人，寄不出去改傳 TG），遊戲代號 studio。
 * 這樣不用改伺服器；以後量大再換專用端點。打不到伺服器（本機預覽）時存在這台瀏覽器。 */
(() => {
  'use strict';
  const API = '/api/feedback', GAME = 'studio';
  const SRC = new URLSearchParams(location.search).get('s') || '';
  // 12-20：作品／工具頁的「意見回饋」「贊助支持」按鈕會帶 ?from=<作品id>，回饋和贊助登記裡註明是從哪頁來的
  const FROM = (/^[a-z0-9_-]{2,32}$/.exec(new URLSearchParams(location.search).get('from') || '') || [''])[0];
  const fromTitle = () => { const w = (window.WJ_WORKS || []).find((x) => x.id === FROM); return w ? w.title : FROM; };
  const fromTag = () => (FROM ? `\n（從「${fromTitle()}」${FROM} 頁面來）` : '');
  // 贊助方式：跟 wujie_engine/kit/donate.json 同一份資料（改那邊時這裡一起改）
  const PAY = [   // 換成你自己的收款方式（範例）
    { id: 'kofi', title: 'Ko-fi（信用卡／PayPal）', value: 'https://ko-fi.com/your-name', note: '留言欄請寫上你的贊助代碼。', link: true },
    { id: 'bank', title: '銀行轉帳', value: '（你的帳號）', note: '轉帳備註請寫上你的贊助代碼。' },
  ];
  const $ = (id) => document.getElementById(id);
  const TYPES = { game: '遊戲', tool: '小工具', toy: '好玩的網頁', story: '故事／互動體驗', music: '音樂', other: '其他' };

  async function post(kind, msg, name, contact, hp) {
    if (hp) return { ok: true }; // 機器人
    try {
      const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ game: GAME, kind, msg, name, contact }) });
      const j = await r.json().catch(() => ({}));
      if (r.ok && j.ok) return { ok: true };
      return { ok: false, why: j.error || '送出失敗，請稍後再試。' };
    } catch (e) {
      if (location.protocol === 'file:') { // 本機預覽
        const box = JSON.parse(localStorage.getItem('studio_preview') || '[]'); box.push({ kind, msg, name, contact, at: new Date().toISOString() });
        localStorage.setItem('studio_preview', JSON.stringify(box)); return { ok: true, preview: true };
      }
      return { ok: false, why: '連線失敗，請稍後再試。' };
    }
  }
  const say = (el, cls, text) => { el.className = 'msg ' + cls; el.textContent = text; };
  const tooSoon = (key) => Date.now() - (+localStorage.getItem(key) || 0) < 60000;

  // ---- 投稿 ----
  const f = $('f'), fm = $('msg'), fb = $('send');
  for (const el of f.querySelectorAll('[data-count]')) {
    const c = el.parentElement.querySelector('.count'); const up = () => { c.textContent = el.value.length + ' / ' + el.maxLength; };
    el.addEventListener('input', up); up();
  }
  // ---- 12-19 風格參考圖（最多 2 張）：在瀏覽器縮成長邊 ≤1600 的 JPEG（同時去掉照片裡的位置資訊），每張壓到 650KB 以下 ----
  const IMG_MAX = 2, IMG_BYTES = 650000;
  let refs = [];   // [{url: dataURL, kb}]
  const imgIn = $('imgIn'), imgPrev = $('imgPrev');
  async function shrink(file) {
    const bmp = await (window.createImageBitmap ? createImageBitmap(file).catch(() => null) : null) || await new Promise((ok, no) => {
      const im = new Image(); im.onload = () => ok(im); im.onerror = () => no(new Error('bad')); im.src = URL.createObjectURL(file);
    });
    let side = 1600, q = 0.85, url = '';
    for (let tries = 0; tries < 6; tries++) {
      const k = Math.min(1, side / Math.max(bmp.width, bmp.height));
      const c = document.createElement('canvas'); c.width = Math.max(16, Math.round(bmp.width * k)); c.height = Math.max(16, Math.round(bmp.height * k));
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height);
      url = c.toDataURL('image/jpeg', q);
      if (url.length * 0.75 < IMG_BYTES) return { url, kb: Math.round(url.length * 0.75 / 1024) };
      if (q > 0.6) q -= 0.12; else side = Math.round(side * 0.8);
    }
    throw new Error('big');
  }
  function drawRefs() {
    imgPrev.replaceChildren(...refs.map((r, i) => {
      const fig = document.createElement('figure');
      const im = document.createElement('img'); im.src = r.url; im.alt = `參考圖 ${i + 1}`;
      const x = document.createElement('button'); x.type = 'button'; x.textContent = '×'; x.setAttribute('aria-label', `移除參考圖 ${i + 1}`);
      x.onclick = () => { refs.splice(i, 1); drawRefs(); };
      const cap = document.createElement('figcaption'); cap.textContent = `${r.kb} KB`;
      fig.append(im, x, cap); return fig;
    }));
    imgIn.disabled = refs.length >= IMG_MAX;
  }
  imgIn.addEventListener('change', async () => {
    const files = [...imgIn.files].slice(0, IMG_MAX - refs.length);
    if (imgIn.files.length > files.length) say(fm, 'err', `最多 ${IMG_MAX} 張，多的先不放。`);
    for (const file of files) {
      if (!/^image\//.test(file.type)) { say(fm, 'err', `「${file.name}」不是圖片。`); continue; }
      try { refs.push(await shrink(file)); } catch (er) { say(fm, 'err', `「${file.name}」讀不出來，換一張試試（iPhone 的 HEIC 可以先截圖再上傳）。`); }
    }
    imgIn.value = ''; drawRefs();
  });

  f.addEventListener('submit', async (e) => {
    e.preventDefault(); const d = Object.fromEntries(new FormData(f));
    const title = (d.title || '').trim(), body = (d.body || '').trim();
    if (title.length < 4) return say(fm, 'err', '一句話說明至少寫 4 個字。');
    if (body.length < 20) return say(fm, 'err', '詳細說明至少寫 20 個字，讓我看得懂你想要什麼。');
    if (!d.agree) return say(fm, 'err', '請先勾選同意說明。');
    if (tooSoon('studio_idea')) return say(fm, 'err', '一分鐘內只能投一次，喝口水再來。');
    // 12-19 改送 /api/studio（studio_api.py）：有取名字的話記在帳號名下，創作者中心看得到進度
    let acct = ''; try { acct = localStorage.getItem('wj_acct') || ''; } catch (er) {}
    let r;
    fb.disabled = true;
    if (d.website) r = { ok: true };
    else if (location.protocol === 'file:') r = await post('idea', `【想法投稿】${title}\n\n${body}`, d.nick, d.contact, '');
    else {
      try {
        const res = await fetch('/api/studio', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
          op: 'submit', acct, type: d.type, title, body, ref: (d.ref || '').trim(), nick: (d.nick || '').trim(), contact: (d.contact || '').trim(), src: SRC || FROM, pub: !!d.pub, imgs: refs.map((x) => x.url) }) });
        const j = await res.json().catch(() => ({}));
        r = res.ok && j.ok ? { ok: true, sid: j.sid, linked: j.linked } : { ok: false, why: j.error || '送出失敗，請稍後再試。' };
      } catch (er) { r = { ok: false, why: '連線失敗，請稍後再試。' }; }
    }
    fb.disabled = false;
    if (!r.ok) return say(fm, 'err', r.why);
    const nImg = refs.length; refs = []; drawRefs();
    localStorage.setItem('studio_idea', Date.now()); f.reset(); f.querySelectorAll('[data-count]').forEach((el) => el.dispatchEvent(new Event('input')));
    window.dispatchEvent(new Event('wj:submitted'));
    say(fm, 'ok', r.preview ? '（本機預覽）已存在這台瀏覽器。' : `收到了！謝謝你的想法（編號 ${r.sid || '—'}）。被挑中的會在 Threads 和 X（Twitter）公布。` +
      (nImg ? `${nImg} 張參考圖也收到了，會盡量照這個風格做。` : '') + (d.pub ? '你勾了公開，工作室看過就會放上「點子牆」。' : '') + (r.linked ? '進度可以在「創作者中心」看到。' : ''));
  });

  // ---- 贊助：先留名 → 拿到代碼 → 才看到贊助方式 ----
  const sf = $('sf'), sm = $('smsg'), via = $('via');
  via.innerHTML = PAY.map((p) => `<option value="${p.id}">${p.title}</option>`).join('') + '<option value="undecided">還沒決定</option>';
  const code = () => 'WJ-' + Array.from(crypto.getRandomValues(new Uint8Array(4)), (b) => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[b % 31]).join('');
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function showPay(c, name) {
    $('codeBox').innerHTML = c ? `<p>謝謝 ${esc(name)}！你的贊助代碼：</p><div class="code">${c}</div><p class="note">轉帳備註、Ko-fi 留言或交易序號回報時寫上這個代碼，我就對得到是你。</p>` : '<p class="note">謝謝支持！以下是贊助方式。</p>';
    $('pay').innerHTML = PAY.map((p) => `<div class="addr"><b>${p.title}</b><code id="w_${p.id}">${esc(p.value)}</code>` +
      (p.link ? `<a href="${p.value}" target="_blank" rel="noopener">前往 Ko-fi</a>` : `<button type="button" class="alt" data-copy="${p.id}">複製</button>`) + `<small>${p.note}</small></div>`).join('');
    sf.hidden = true; $('payBox').hidden = false; $('payBox').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  sf.addEventListener('submit', async (e) => {
    e.preventDefault(); const d = Object.fromEntries(new FormData(sf)); const name = (d.name || '').trim();
    if (!name) return say(sm, 'err', '請寫一個署名，我才知道是誰贊助的。');
    if (tooSoon('studio_sp')) { const old = localStorage.getItem('studio_sp_code'); if (old) return showPay(old, name); }
    const c = code(); const vt = (PAY.find((p) => p.id === d.via) || { title: '還沒決定' }).title;
    const msg = `【贊助登記】代碼 ${c}\n署名：${name}\n想支持的點子：${(d.for || '').trim() || '（單純支持）'}\n方式：${vt}\n金額：${(d.amount || '').trim() || '（沒填）'}\n公開列名：${d.pub ? '可以' : '不要'}` + (SRC ? `\n（來源 ${SRC}）` : '') + fromTag();
    sf.querySelector('button[type=submit]').disabled = true; const r = await post('other', msg, name, (d.contact || '').trim(), d.website); sf.querySelector('button[type=submit]').disabled = false;
    if (!r.ok) return say(sm, 'err', r.why);
    localStorage.setItem('studio_sp', Date.now()); localStorage.setItem('studio_sp_code', c); showPay(c, name);
  });
  $('skip').addEventListener('click', () => showPay(null));
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-copy]'); if (!b) return;
    const t = $('w_' + b.dataset.copy).textContent;
    (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => { b.textContent = '已複製'; setTimeout(() => { b.textContent = '複製'; }, 1500); }).catch(() => {});
  });

  // ---- 意見回饋 ----
  const ff = $('ff'), fmm = $('fmsg');
  const fromNote = () => { // 從作品頁過來：顯示「回饋會附上哪個頁面」，贊助的「想支持哪個點子」先幫忙填好（works_data.js 比這支晚載入，所以等頁面載完）
    const p = document.createElement('p'); p.className = 'note';
    p.innerHTML = '<span>這則回饋會一起附上你剛剛用的頁面：</span><b></b>'; p.querySelector('b').textContent = fromTitle();
    ff.parentNode.insertBefore(p, ff);
    const fo = sf.querySelector('input[name=for]'); if (fo && !fo.value) fo.value = fromTitle();
  };
  if (FROM) { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fromNote); else fromNote(); }
  ff.addEventListener('submit', async (e) => {
    e.preventDefault(); const d = Object.fromEntries(new FormData(ff)); const m = (d.msg || '').trim();
    if (m.length < 5) return say(fmm, 'err', '內容至少寫 5 個字喔。');
    ff.querySelector('button[type=submit]').disabled = true; const r = await post(d.kind, '【工作室回饋】' + m + fromTag(),(d.name || '').trim(), (d.contact || '').trim(), d.website); ff.querySelector('button[type=submit]').disabled = false;
    if (!r.ok) return say(fmm, 'err', r.why);
    ff.reset(); say(fmm, 'ok', r.preview ? '（本機預覽）已存在這台瀏覽器。' : '謝謝你的意見！');
  });
})();
