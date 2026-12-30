/* 創意廣場管理後台（12-19 第 6 段）：投稿審核／狀態／點子牆、留言與檢舉、封鎖。
 * 權限由伺服器判斷（POST /api/studio op=adm，帳號要在創意廣場自己的管理員名單 studio_accounts.json owners）；這頁只是介面。
 * 帳號碼用 localStorage「wj_acct」（跟創意廣場同一個）。使用者寫的字一律用 textContent 放，不用 innerHTML。 */
(() => {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const app = $('#app');
  const ls = { get: (k) => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } },
               set: (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch (e) {} } };
  const S = { acct: ls.get('wj_acct'), tab: 'ideas', f: { ideas: 'todo', cmts: 'rep', bans: 'all', beai: 'new' }, beai: null, ideas: null, cmts: null, bans: null, states: {}, types: {} };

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
      el('p', { class: 'meta', text: '管理員帳號碼開好時會傳到你的 TG；之後也可以在無界創意工作室「創作者中心」按「顯示帳號碼」看到。登入後這台裝置的無界創意工作室也會用這個帳號。' }),
      el('input', { name: 'a', maxlength: '14', placeholder: '帳號碼 12 碼', autocomplete: 'off', autocapitalize: 'characters', 'aria-label': '帳號碼' }),
      el('button', { class: 'b', type: 'submit', text: '登入' })));
  }

  // ---------- 外框 ----------
  function frame() {
    const nNew = (S.ideas || []).filter((x) => !x.troll && (x.st === 'new' || (x.pub && !x.wall && x.st !== 'pass'))).length;
    const nRep = (S.cmts || []).filter((x) => x.rep > 0 && !x.hid).length;
    const tab = (k, name, n) => el('button', { type: 'button', 'aria-selected': String(S.tab === k), on: { click: () => { S.tab = k; draw(); } } }, name, n ? el('i', { text: String(n) }) : null);
    const nB = S.beai ? S.beai.sum.reps_new : 0;
    return el('nav', { class: 'tabs' }, tab('ideas', '投稿', nNew), tab('cmts', '留言', nRep), tab('bans', '封鎖名單', 0), tab('beai', '當 AI', nB));
  }
  function filters(defs) {
    return el('div', { class: 'filters', role: 'group' }, defs.map(([k, name, n]) =>
      el('button', { type: 'button', 'aria-pressed': String(S.f[S.tab] === k), on: { click: () => { S.f[S.tab] = k; draw(); } } }, `${name}（${n}）`)));
  }
  function draw() {
    const body = S.tab === 'ideas' ? drawIdeas() : S.tab === 'cmts' ? drawCmts() : S.tab === 'beai' ? drawBeai() : drawBans();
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

  // ---------- 今天我當 AI（12-28；後端 beai_api.py op=b_adm，只有數字和檢舉快照，看不到進行中的對話） ----------
  async function bAdm(act, extra) {
    const r = await fetch('/api/studio', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.assign({ op: 'b_adm', act, acct: S.acct }, extra || {})) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || '連線失敗');
    return j;
  }
  async function loadBeai() {
    try { const [s, r, b] = await Promise.all([bAdm('sum'), bAdm('reps'), bAdm('bans')]); S.beai = { sum: s, reps: r.list, bans: b.list }; }
    catch (e) { S.beai = null; S.beaiErr = e.message; }
  }
  const B_WHY = { harass: '騷擾或威脅', hate: '仇恨言論', sexual: '色情或性騷擾', privacy: '散布個資', scam: '詐騙或惡意連結', spam: '洗版或廣告', other: '其他' };
  const B_RATE = { help: '有幫助', fun: '很有趣', ailike: '很像 AI', creative: '很有創意', bad: '不滿意' };
  const usd = (v) => '$' + (+v || 0).toFixed(v >= 1 ? 2 : 4);
  function drawBeai() {
    if (!S.beai) return el('p', { class: 'empty', text: '讀不到《今天我當 AI》的資料：' + (S.beaiErr || '') });
    const { sum: s, reps, bans } = S.beai, c = s.cfg, td = (s.days[0] && s.days[0][0] === s.today) ? s.days[0][1] : {};
    const box = (k, v) => el('div', { class: 'row', style: 'margin:0;padding:10px;text-align:center' }, el('b', { style: 'display:block;font-size:20px', text: String(v) }), el('span', { class: 'meta', text: k }));
    const live = s.live || {};
    const top = el('div', { style: 'display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:14px 0' },
      box('真人在線', s.on), box('等 AI 回答', s.wa), box('真人 AI 待命', s.wb),
      box('真人↔真人 聊天中', live.hh || 0), box('真人問・AI 答', live.hb || 0), box('AI 問・真人答', live.bh || 0));
    const ai = el('p', { class: 'meta' },
      el('span', { class: 'pill ' + (s.ai ? 'gold' : 'red'), text: s.ai ? 'AI 接手中' : (!c.ai_on ? 'AI 已關閉' : '預算用完／沒有 AI') }), ' ',
      s.key ? null : el('span', { class: 'pill red', text: '伺服器找不到 OpenAI 金鑰' }), ' ',
      `模型 ${s.model}・今天花 ${usd(td.usd)}／上限 ${usd(c.day_usd)}・本月 ${usd(s.month)}／上限 ${usd(c.month_usd)}`);
    // 每日數字
    const head = ['日期', '提問', '打卡', '真人配真人', 'AI 答', 'AI 問', '猜身分（對）', '騙過人', '評價', 'AI 次數', '花費', '檢舉'];
    const rows = s.days.map(([d, x]) => [d.slice(5), x.ask || 0, x.work || 0, x.match_hh || 0, x.match_hb || 0, x.match_bh || 0,
      `${x.guess_n || 0}（${x.guess_ok || 0}）`, x.fooled || 0, Object.keys(B_RATE).map((k) => x['rate_' + k] ? B_RATE[k] + ' ' + x['rate_' + k] : '').filter(Boolean).join('、') || '-',
      x.ai_calls || 0, usd(x.usd), x.reports || 0]);
    const table = el('div', { style: 'overflow-x:auto;margin:10px 0' }, el('table', { style: 'border-collapse:collapse;font-size:12.5px;white-space:nowrap' },
      el('tr', {}, head.map((h) => el('th', { style: 'text-align:left;padding:4px 8px;border-bottom:1px solid var(--line)', text: h }))),
      rows.length ? rows.map((r) => el('tr', {}, r.map((v) => el('td', { style: 'padding:4px 8px;border-bottom:1px solid var(--line)', text: String(v) })))) : el('tr', {}, el('td', { text: '還沒有資料' }))));
    // 設定
    const inp = (k, label, step) => el('label', {}, label, el('input', { name: k, type: 'number', step: step || '1', value: String(c[k]), 'aria-label': label }));
    const set = el('form', { class: 'row', on: { submit: async (e) => {
      e.preventDefault(); const f = e.target, v = { ai_on: f.ai_on.checked };
      ['ask_wait', 'work_wait', 'per_min', 'ai_per_min', 'ai_turns'].forEach((k) => { v[k] = parseInt(f[k].value, 10); });
      ['day_usd', 'month_usd'].forEach((k) => { v[k] = parseFloat(f[k].value); });
      try { const r = await bAdm('set', v); S.beai.sum.cfg = r.cfg; toast('設定已存（5 秒內生效）'); await loadBeai(); draw(); } catch (er) { toast(er.message, 4000); }
    } } },
      el('h3', { text: '設定' }),
      el('label', { class: 'meta', style: 'display:flex;gap:6px;align-items:center;margin:8px 0' }, el('input', { type: 'checkbox', name: 'ai_on', checked: !!c.ai_on, style: 'width:auto;min-height:0;margin:0;flex:none' }), '真人不夠時讓真的 AI 接手（關掉＝只剩真人配真人）'),
      el('div', { class: 'ctl' }, inp('ask_wait', '提問者等幾秒換 AI（5～120）'), inp('work_wait', '真人 AI 等幾秒換 AI 出題（10～300）'),
        inp('day_usd', '每天花費上限 USD（0～20）', '0.1'), inp('month_usd', '每月花費上限 USD（0～200）', '1'),
        inp('per_min', '每人每分鐘最多發言（3～60）'), inp('ai_per_min', '每人每分鐘最多叫 AI（1～20）'), inp('ai_turns', '一場 AI 最多回幾次（1～30）')),
      el('div', { class: 'btns' }, el('button', { class: 'b', type: 'submit', text: '存檔' })));
    // 檢舉
    const RF = { new: ['待處理', (x) => x.st === 'new'], all: ['全部', () => true] };
    const RL = reps.filter(RF[S.f.beai][1]);
    const rep = (x) => {
      const act = async (btn, d, extra) => { btn.disabled = true; try { await bAdm('rep', Object.assign({ id: x.id, do: d }, extra || {})); toast('已處理'); await loadBeai(); draw(); } catch (er) { toast(er.message, 4000); btn.disabled = false; } };
      const banBtn = (d, label) => el('button', { class: 'b red', type: 'button', text: label, on: { click: (e) => {
        const n = prompt(`${label}：封鎖幾天？（0＝永久）`, '7'); if (n === null) return;
        const days = parseInt(n, 10); if (!(days >= 0 && days <= 365)) return toast('天數要 0～365');
        act(e.currentTarget, d, { days, note: B_WHY[x.why] || '' });
      } } });
      return el('article', { class: 'row' + (x.st !== 'new' ? ' dim' : '') },
        el('div', { class: 'meta' }, el('b', { text: B_WHY[x.why] || x.why }), el('span', { text: when(x.t) }), el('span', { text: x.id }),
          el('span', { class: 'pill', text: x.bot ? '被檢舉的是 AI' : '被檢舉的是真人' }),
          x.st === 'done' ? el('span', { class: 'pill', text: '已處理' }) : x.st === 'ban' ? el('span', { class: 'pill red', text: '已封鎖' }) : null,
          x.banned ? el('span', { class: 'pill red', text: '封鎖中' }) : null),
        el('div', { class: 'body' }, x.ctx.map((m) => el('p', { style: 'margin:4px 0' }, el('b', { text: m.w + '：' }), el('span', { text: m.x })))),
        el('div', { class: 'btns' },
          x.st === 'new' ? el('button', { class: 'b alt', type: 'button', text: '沒問題／處理完', on: { click: (e) => act(e.currentTarget, 'done') } }) : null,
          !x.bot && !x.banned ? banBtn('ban', '封鎖這個裝置') : null,
          !x.bot && !x.banned && x.ipok ? banBtn('banip', '連網路一起封鎖') : null));
    };
    const banRows = bans.map((x) => el('article', { class: 'row' },
      el('div', { class: 'meta' }, el('b', { text: x.kind === 'ip' ? '網路' : '裝置' }), el('span', { text: '封鎖於 ' + when(x.t) }),
        el('span', { text: x.until ? '到 ' + when(x.until) : '永久' }), x.why ? el('span', { text: x.why }) : null, x.rid ? el('span', { text: '檢舉 ' + x.rid }) : null),
      el('div', { class: 'btns' }, el('button', { class: 'b alt', type: 'button', text: '解除封鎖', on: { click: async () => {
        if (!confirm('解除這筆封鎖？')) return;
        try { await bAdm('unban', { key: x.key }); toast('已解除'); await loadBeai(); draw(); } catch (e) { toast(e.message, 4000); }
      } } }))));
    return el('div', {}, top, ai, table, set,
      el('h3', { style: 'margin:18px 0 6px', text: '檢舉（保存 7 天，只有被檢舉當下的最後 10 則）' }),
      filters(Object.entries(RF).map(([k, [n, fn]]) => [k, n, reps.filter(fn).length])),
      RL.length ? RL.map(rep) : el('p', { class: 'empty', text: '沒有待處理的檢舉。' }),
      el('h3', { style: 'margin:18px 0 6px', text: `封鎖名單（${bans.length}）` }),
      el('p', { class: 'meta', text: '「裝置」是瀏覽器的匿名 id，換瀏覽器就躲得掉；「網路」會連同一個網路（同一家、同一間學校）的人一起擋，嚴重的才用。' }),
      banRows.length ? banRows : el('p', { class: 'empty', text: '沒有封鎖任何人。' }),
      el('p', { class: 'meta', style: 'margin-top:14px', text: '這裡看不到進行中的對話；聊天訊息只在伺服器記憶體裡，10 分鐘就刪。' }));
  }

  async function loadAll() {
    const [a, b, c] = await Promise.all([adm('ideas'), adm('cmts'), adm('bans')]);
    S.ideas = a.list; S.states = a.states; S.types = a.types; S.cmts = b.list; S.bans = c.list;
    await loadBeai();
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
