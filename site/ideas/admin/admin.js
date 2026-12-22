/* 創意廣場管理後台（12-19 第 6 段）：投稿審核／狀態／點子牆、留言與檢舉、封鎖。
 * 權限由伺服器判斷（POST /api/studio op=adm，帳號要在創意廣場自己的管理員名單 studio_accounts.json owners）；這頁只是介面。
 * 帳號碼用 localStorage「wj_acct」（跟創意廣場同一個）。使用者寫的字一律用 textContent 放，不用 innerHTML。 */
(() => {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const app = $('#app');
  const ls = { get: (k) => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } },
               set: (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch (e) {} } };
  const S = { acct: ls.get('wj_acct'), tab: 'ideas', f: { ideas: 'todo', cmts: 'rep', bans: 'all' }, ideas: null, cmts: null, bans: null, states: {}, types: {} };

  async function adm(act, extra) {
    const r = await fetch('/api/studio', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.assign({ op: 'adm', act, acct: S.acct }, extra || {})) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(j.error || '連線失敗'); e.status = r.status; throw e; }
    return j;
  }
  let tt;
  function toast(m, ms = 2400) { const t = $('#toast'); t.textContent = m; t.hidden = false; clearTimeout(tt); tt = setTimeout(() => { t.hidden = true; }, ms); }
  function el(tag, attrs, ...kids) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === 'on') for (const [ev, fn] of Object.entries(v)) e.addEventListener(ev, fn);
      else if (k === 'class') e.className = v; else if (k === 'text') e.textContent = v; else e.setAttribute(k, v === true ? '' : v);
    }
    for (const c of kids.flat()) if (c != null && c !== false) e.append(c.nodeType ? c : String(c));
    return e;
  }
  const when = (t) => { const d = new Date(t * 1000); return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };

  // ---------- 登入 ----------
  function gate(msg) {
    app.replaceChildren(el('form', { class: 'gate', on: { submit: async (e) => {
      e.preventDefault();
      const a = e.target.a.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (a.length !== 12) return toast('帳號碼是 12 碼。');
      S.acct = a; start(true);
    } } },
      el('b', { text: msg || '用管理員帳號碼登入' }),
      el('p', { class: 'meta', text: '管理員帳號碼開好時會傳到你的 TG；之後也可以在創意廣場「創作者中心」按「顯示帳號碼」看到。登入後這台裝置的創意廣場也會用這個帳號。' }),
      el('input', { name: 'a', maxlength: '14', placeholder: '帳號碼 12 碼', autocomplete: 'off', autocapitalize: 'characters', 'aria-label': '帳號碼' }),
      el('button', { class: 'b', type: 'submit', text: '登入' })));
  }

  // ---------- 外框 ----------
  function frame() {
    const nNew = (S.ideas || []).filter((x) => !x.troll && (x.st === 'new' || (x.pub && !x.wall && x.st !== 'pass'))).length;
    const nRep = (S.cmts || []).filter((x) => x.rep > 0 && !x.hid).length;
    const tab = (k, name, n) => el('button', { type: 'button', 'aria-selected': String(S.tab === k), on: { click: () => { S.tab = k; draw(); } } }, name, n ? el('i', { text: String(n) }) : null);
    return el('nav', { class: 'tabs' }, tab('ideas', '投稿', nNew), tab('cmts', '留言', nRep), tab('bans', '封鎖名單', 0));
  }
  function filters(defs) {
    return el('div', { class: 'filters', role: 'group' }, defs.map(([k, name, n]) =>
      el('button', { type: 'button', 'aria-pressed': String(S.f[S.tab] === k), on: { click: () => { S.f[S.tab] = k; draw(); } } }, `${name}（${n}）`)));
  }
  function draw() {
    const body = S.tab === 'ideas' ? drawIdeas() : S.tab === 'cmts' ? drawCmts() : drawBans();
    const y = window.scrollY;
    app.replaceChildren(frame(), body);
    window.scrollTo(0, y);
  }

  // ---------- 投稿 ----------
  const IF = {
    todo: ['待處理', (x) => !x.troll && (x.st === 'new' || (x.pub && !x.wall && x.st !== 'pass'))],
    wall: ['點子牆上', (x) => x.wall],
    troll: ['來亂區', (x) => x.troll],
    doing: ['挑中／製作中', (x) => x.st === 'picked' || x.st === 'making'],
    all: ['全部', () => true],
  };
  function drawIdeas() {
    const L = S.ideas || [];
    const rows = L.filter(IF[S.f.ideas][1]);
    return el('div', {}, filters(Object.entries(IF).map(([k, [n, fn]]) => [k, n, L.filter(fn).length])),
      rows.length ? rows.map(ideaRow) : el('p', { class: 'empty', text: '這裡沒有東西。' }));
  }
  function ideaRow(x) {
    const st = el('select', { 'aria-label': '狀態' }, Object.entries(S.states).map(([k, v]) => el('option', { value: k, selected: x.st === k, text: v })));
    const work = el('input', { value: x.work, placeholder: '做好的作品 id（例如 decide）', 'aria-label': '作品 id' });
    const note = el('input', { value: x.note, maxlength: '200', placeholder: '給投稿人的一句話（會顯示在他的創作者中心）', 'aria-label': '給投稿人的話' });
    const who = x.name ? '@' + x.name : x.nick ? x.nick + '（沒登入）' : '匿名';
    const save = async (btn, extra) => {
      btn.disabled = true;
      try { const r = await adm('iset', Object.assign({ sid: x.sid }, extra)); x.st = r.st; x.wall = r.wall; x.troll = r.troll; Object.assign(x, extra.st !== undefined ? { note: extra.note, work: extra.work } : {}); toast('已存檔'); draw(); }
      catch (e) { toast(e.message, 4000); btn.disabled = false; }
    };
    return el('article', { class: 'row' + (x.st === 'pass' ? ' dim' : '') },
      el('h3', { text: x.title }),
      el('div', { class: 'meta' }, el('span', { text: x.sid }), el('b', { text: who }), el('span', { text: S.types[x.type] || x.type }), el('span', { text: when(x.t) }),
        x.src ? el('span', { text: '來源 ' + x.src }) : null,
        x.troll ? el('span', { class: 'pill red', text: '來亂區（名字顯示「某位路人」）' }) : x.wall ? el('span', { class: 'pill gold', text: `點子牆上・${x.votes} 票` }) : x.pub ? el('span', { class: 'pill gold', text: '想公開，待核准' }) : null,
        x.banned ? el('span', { class: 'pill red', text: '已封鎖' }) : null),
      el('p', { class: 'body', text: x.body }),
      x.ref ? el('p', { class: 'meta', text: '參考：' + x.ref }) : null,
      x.imgs ? el('div', { class: 'refimgs' }, el('button', { class: 'b alt', type: 'button', text: `看風格參考圖（${x.imgs} 張）`, on: { click: async (e) => {
        const box = e.currentTarget.parentElement; e.currentTarget.disabled = true;
        try {
          for (let n = 1; n <= x.imgs; n++) {
            const r = await adm('img', { sid: x.sid, n });
            box.append(el('a', { href: r.src, target: '_blank', rel: 'noopener' }, el('img', { src: r.src, alt: `參考圖 ${n}` })));
          }
          e.target.remove();
        } catch (er) { toast(er.message, 4000); }
      } } })) : null,
      x.contact ? el('p', { class: 'priv', text: '聯絡方式（不公開）：' + x.contact }) : null,
      el('div', { class: 'ctl' }, el('label', {}, '狀態', st), el('label', {}, '作品', work), el('label', { class: 'full' }, '給投稿人的話', note)),
      el('div', { class: 'btns' },
        el('button', { class: 'b', type: 'button', text: '存檔', on: { click: (e) => save(e.currentTarget, { st: st.value, note: note.value, work: work.value.trim() }) } }),
        x.trollok ? el('button', { class: 'b alt', type: 'button', text: x.troll ? '從來亂區拿下' : '標成來亂', on: { click: (e) => { if (!x.troll && !confirm('放進「來亂區」公開給大家看？名字會變「某位路人」、網址電話會自動遮掉。\n色情、罵人、攻擊特定人、有別人個資的不要放，直接刪除。')) return; save(e.currentTarget, { troll: !x.troll }); } } }) : null,
        x.pub && !x.troll ? el('button', { class: 'b alt', type: 'button', text: x.wall ? '從點子牆拿下' : '放上點子牆', on: { click: (e) => save(e.currentTarget, { wall: !x.wall }) } }) : null,
        el('button', { class: 'b red', type: 'button', text: '刪除', on: { click: async (e) => {
          if (!confirm(`刪除「${x.title}」？刪了就找不回來。`)) return;
          try { await adm('idel', { sid: x.sid }); S.ideas = S.ideas.filter((y) => y !== x); toast('已刪除'); draw(); } catch (er) { toast(er.message, 4000); }
        } } }),
        x.banned ? null : el('button', { class: 'b red', type: 'button', text: '封鎖投稿人', on: { click: () => ban({ sid: x.sid }, who) } })));
  }

  // ---------- 留言 ----------
  const CF = { rep: ['被檢舉', (x) => x.rep > 0 && !x.hid], hid: ['已隱藏', (x) => x.hid], all: ['全部', () => true] };
  function drawCmts() {
    const L = S.cmts || [];
    const rows = L.filter(CF[S.f.cmts][1]);
    return el('div', {}, filters(Object.entries(CF).map(([k, [n, fn]]) => [k, n, L.filter(fn).length])),
      rows.length ? rows.map(cmtRow) : el('p', { class: 'empty', text: S.f.cmts === 'rep' ? '沒有被檢舉的留言。' : '這裡沒有東西。' }));
  }
  function cmtRow(x) {
    const set = async (btn, d, msg) => {
      btn.disabled = true;
      try { await adm('cset', { cid: x.cid, do: d }); if (d === 'del') S.cmts = S.cmts.filter((y) => y !== x); else { x.hid = d === 'hide'; if (d === 'show') x.rep = 0; } toast(msg); draw(); }
      catch (e) { toast(e.message, 4000); btn.disabled = false; }
    };
    return el('article', { class: 'row' + (x.hid ? ' dim' : '') },
      el('div', { class: 'meta' }, el('b', { text: x.name }), el('span', { text: '在 ' + x.id }), el('span', { text: when(x.t) }), el('span', { text: x.cid }),
        x.rep ? el('span', { class: 'pill red', text: `檢舉 ${x.rep}` }) : null, x.hid ? el('span', { class: 'pill', text: '已隱藏' }) : null,
        x.banned ? el('span', { class: 'pill red', text: '已封鎖' }) : null),
      el('p', { class: 'body', text: x.text }),
      el('div', { class: 'btns' },
        x.hid ? el('button', { class: 'b alt', type: 'button', text: '恢復顯示（清掉檢舉）', on: { click: (e) => set(e.currentTarget, 'show', '已恢復') } })
          : el('button', { class: 'b alt', type: 'button', text: '隱藏', on: { click: (e) => set(e.currentTarget, 'hide', '已隱藏') } }),
        x.rep && !x.hid ? el('button', { class: 'b alt', type: 'button', text: '沒問題（清掉檢舉）', on: { click: (e) => set(e.currentTarget, 'show', '已清掉檢舉') } }) : null,
        el('button', { class: 'b red', type: 'button', text: '刪除', on: { click: (e) => { if (confirm('刪除這則留言？')) set(e.currentTarget, 'del', '已刪除'); } } }),
        x.banned ? null : el('button', { class: 'b red', type: 'button', text: '封鎖這個人', on: { click: () => ban({ cid: x.cid }, x.name) } })));
  }

  // ---------- 封鎖 ----------
  async function ban(target, who) {
    const why = prompt(`封鎖「${who}」：之後不能留言、投稿、投票。\n原因（只有你看得到，可以留空）：`, '');
    if (why === null) return;
    try { await adm('ban', Object.assign({ why }, target)); toast('已封鎖'); await loadAll(); } catch (e) { toast(e.message, 4000); }
  }
  function drawBans() {
    const L = S.bans || [];
    const clr = el('form', { class: 'gate', style: 'margin:14px 0 0;max-width:none', on: { submit: async (e) => {   // 12-19 第 7 段：清掉不妥的頭像／簡介
      e.preventDefault(); const n = e.target.n.value.trim(); if (!n) return;
      if (!confirm(`清掉「${n}」的頭像和個人簡介？`)) return;
      try { const r = await adm('aclr', { name: n }); toast(r.had ? '已清掉' : '這個人本來就沒有頭像和簡介'); e.target.reset(); } catch (er) { toast(er.message, 4000); }
    } } }, el('b', { text: '清掉某人的頭像和個人簡介' }),
      el('p', { class: 'meta', text: '頭像、簡介是公開的，有人換新的會傳到你的 TG。不妥就在這裡輸入他的名字清掉（不會封鎖，他之後還能重設；一直亂放再封鎖）。' }),
      el('input', { name: 'n', maxlength: '12', placeholder: '名字', 'aria-label': '要清掉頭像和簡介的名字' }),
      el('button', { class: 'b red', type: 'submit', text: '清掉' }));
    return el('div', {}, clr, el('p', { class: 'meta', style: 'margin-top:14px', text: '被封鎖的帳號不能留言、投稿、投票；沒登入的投稿人是封鎖他的網路，只擋投稿。' }),
      L.length ? L.map((x) => el('article', { class: 'row' },
        el('div', { class: 'meta' }, el('b', { text: x.name }), el('span', { text: x.kind }), el('span', { text: when(x.t) })),
        x.why ? el('p', { class: 'body', text: '原因：' + x.why }) : null,
        el('div', { class: 'btns' }, el('button', { class: 'b alt', type: 'button', text: '解除封鎖', on: { click: async () => {
          if (!confirm(`解除「${x.name}」的封鎖？`)) return;
          try { await adm('unban', { key: x.key }); toast('已解除'); await loadAll(); } catch (e) { toast(e.message, 4000); }
        } } })))) : el('p', { class: 'empty', text: '沒有封鎖任何人。' }));
  }

  async function loadAll() {
    const [a, b, c] = await Promise.all([adm('ideas'), adm('cmts'), adm('bans')]);
    S.ideas = a.list; S.states = a.states; S.types = a.types; S.cmts = b.list; S.bans = c.list;
    draw();
  }
  async function start(fromLogin) {
    if (!S.acct) return gate();
    try {
      await loadAll();
      if (fromLogin) ls.set('wj_acct', S.acct);
    } catch (e) {
      if (e.status === 403 || e.status === 404) { S.acct = fromLogin ? '' : S.acct; return gate(fromLogin ? '這個帳號碼沒有管理權限。' : '這台裝置登入的帳號不是管理員。用管理員帳號碼登入：'); }
      app.replaceChildren(el('p', { class: 'empty', text: e.message }));
    }
  }
  start(false);
})();
