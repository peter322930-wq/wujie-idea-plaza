/* 《運氣守恆》流程和畫面：首屏 → 分配 → 12 個月 → 結局。規則在 core.js、文案在 data.js、運氣盤在 board.js */
(() => {
  'use strict';
  const C = LuckCore, D = LuckData, { T, $, toast, copy, download, store } = WJ;
  const save = store('luck'), URL_ = 'https://wujiegames.com/luck/', SHORT = 'wujiegames.com/luck';
  const nm = (k) => T(D.ASPECTS[k].name), sgn = (n) => (n > 0 ? '+' + n : n < 0 ? '−' + -n : '0');
  const beep = (...a) => WJ.sfx.beep(...a), note = (n, v = 0.045, d = 0) => { const f = WJ.juice.note(n, 261.63); beep(f, f, 0.16, v, 'triangle', d); };
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  let phase = 'intro', pick = { ...C.PRESETS.even }, st = null, last = null, auto = false, timer = 0, res = null, blob = null, cardUrl = '';
  let landN = 0;
  const board = LuckBoard.create($('#board'), () => { note(landN++ % 10, 0.03); });

  // ── 柱子下面的名字和分數 ──
  const cells = {};
  for (const k of C.KEYS) { const d = el('div', 'cell'), v = el('b', '', '0'), n = el('span', '', nm(k)), x = el('i'); d.append(v, n, x); $('#cells').append(d); cells[k] = { d, v, x }; }
  function showScores(s, eff) {
    for (const k of C.KEYS) {
      const c = cells[k]; c.v.textContent = s[k]; c.x.textContent = eff && eff[k] ? sgn(eff[k]) : ''; c.d.classList.toggle('up', !!(eff && eff[k] > 0)); c.d.classList.toggle('down', !!(eff && eff[k] < 0));
      if (eff && eff[k]) { c.x.style.animation = 'none'; void c.x.offsetWidth; c.x.style.animation = ''; }
    }
    $('#board').setAttribute('aria-label', C.KEYS.map((k) => nm(k) + ' ' + s[k]).join('、'));
  }

  function go(p) {
    phase = p; document.body.dataset.phase = p;
    for (const id of ['intro', 'pick', 'year', 'end']) $('#' + id).hidden = id !== p;
    $('#side').hidden = false; $('#cells').hidden = p === 'intro'; $('#meter').hidden = p !== 'year';
    board.setMode(p === 'intro' ? 'ring' : p === 'pick' ? 'pick' : 'year'); board.setHot(null); board.refit();
    clearTimeout(timer);
  }
  const top = () => { const r = $('#play').getBoundingClientRect(); if (r.top < 0 || r.top > 160) $('#play').scrollIntoView({ block: 'start', behavior: 'instant' }); };

  // ── 分配 ──
  const rows = {};
  for (const k of C.KEYS) {
    const row = el('div', 'arow'), id = 'r-' + k, lab = el('label'), dn = el('button', 'pm', '−'), up = el('button', 'pm', '+'), r = el('input'), o = el('output', '', '0');
    lab.htmlFor = id; lab.append(el('b', '', nm(k)), el('small', '', T(D.ASPECTS[k].desc)));
    r.type = 'range'; r.id = id; r.min = 0; r.max = C.MAX_PICK; r.step = 1; o.htmlFor = id;
    dn.type = up.type = 'button'; dn.setAttribute('aria-label', T('{0}減 1', nm(k))); up.setAttribute('aria-label', T('{0}加 1', nm(k)));
    r.oninput = () => change(k, +r.value); dn.onclick = () => change(k, pick[k] - 1); up.onclick = () => change(k, pick[k] + 1);
    row.append(lab, o, dn, r, up); $('#rows').append(row); rows[k] = { r, o, dn, up };
  }
  let tick = 0;
  function change(k, v) {
    v = Math.max(0, Math.min(C.MAX_PICK, v)); if (v === pick[k]) return;
    pick[k] = v; const now = performance.now(); if (now - tick > 45) { tick = now; beep(300 + v * 14, 300 + v * 14, 0.04, 0.03, 'triangle'); }
    drawPick(k);
  }
  /** 一句即時回饋：先講剛動的那一項，沒什麼好講的再看整體 */
  function remark(k) {
    const one = (q) => {
      const v = pick[q];
      if (v === 0) return T('{0} 0 點。你直接放棄這一項了。系統尊重你的選擇。', nm(q));
      if (q === 'health' && v < 8) return T('你把身體當成不用還的貸款。');
      if (q === 'freedom' && v < 8) return T('該有的可能都會有，就是時間不是你的。');
      if (v >= 30) return T('{0}很順。順到系統開始注意你了。', nm(q));
      return '';
    };
    const v = C.KEYS.map((q) => pick[q]);
    return (k && one(k)) || (Math.max(...v) - Math.min(...v) <= 3 ? T('很穩。穩到有點無聊，但無聊有時是福氣。') : '') || [C.ranked(pick)[5], ...C.ranked(pick)].map(one).find(Boolean) || T('看起來是個正常人的人生。系統暫時沒意見。');
  }
  function drawPick(k) {
    const sum = C.sum(pick), left = 100 - sum, go_ = $('#go');
    for (const q of C.KEYS) { const w = rows[q]; w.r.value = pick[q]; w.o.textContent = pick[q]; w.r.style.setProperty('--p', pick[q] / C.MAX_PICK * 100 + '%'); w.dn.disabled = pick[q] <= 0; w.up.disabled = pick[q] >= C.MAX_PICK; }
    showScores(pick); board.set(pick, { pool: true, over: Math.max(0, -left), last: k || C.ranked(pick)[0] });
    const m = $('#left'); m.textContent = left > 0 ? T('還剩 {0} 點', left) : left < 0 ? T('超出 {0} 點', -left) : T('剛好 100 點'); m.className = left < 0 ? 'over' : left > 0 ? 'more' : 'ok';
    go_.disabled = left !== 0; go_.textContent = left > 0 ? T('還有 {0} 點沒分完', left) : left < 0 ? T('多了 {0} 點，要收回來', -left) : T('就這樣過一年');
    $('#remark').textContent = remark(k);
  }
  const setPick = (p) => { pick = { ...p }; beep(420, 520, 0.08, 0.05, 'triangle'); drawPick(); };
  for (const b of document.querySelectorAll('[data-preset]')) b.onclick = () => setPick(C.PRESETS[b.dataset.preset]);
  $('#rand').onclick = () => setPick(C.randomPick(Math.random));
  $('#start').onclick = () => { go('pick'); top(); drawPick(); };

  // ── 12 個月 ──
  const KIND = { good: '順風', bad_small: '小倒霉', tradeoff: '有得有失', calm: '平靜', rebound: '觸底反彈', reversal: '系統結算' };
  $('#go').onclick = () => {
    if (C.sum(pick) !== 100) return;
    st = C.create(pick, D.EVENTS, Math.random); last = null; res = null;
    $('#months').replaceChildren(...Array.from({ length: 12 }, () => el('i')));
    go('year'); top(); board.set(st.s); step();
    if (window.wjUsed) wjUsed();
  };
  function step() {
    clearTimeout(timer);
    if (phase !== 'year') return;
    if (st.month >= C.MONTHS) return finish();
    const x = last = C.next(st), type = x.ev.type, rev = type === 'reversal'; landN = 0;
    const card = $('#card'); card.className = 'ecard ' + type; card.style.animation = 'none'; void card.offsetWidth; card.style.animation = '';
    $('#mon').textContent = T('{0} 月', x.month); $('#kind').textContent = T(KIND[type]);
    $('#et').textContent = (rev ? T('系統結算：') : '') + T(x.ev.title); $('#ex').textContent = T(x.ev.text);
    const ef = $('#eff'); ef.replaceChildren();
    for (const k of C.KEYS) if (x.eff[k]) ef.append(el('span', x.eff[k] > 0 ? 'p' : 'm', nm(k) + ' ' + sgn(x.eff[k])));
    if (!ef.children.length) ef.append(el('span', '', T('六項都沒變')));
    ef.append(el('span', 'r', T('反轉值 {0}', sgn(x.dr))));
    $('#months').children[x.month - 1].className = type;
    showScores(x.s, x.eff); board.set(x.s, rev ? { strike: x.ev.category } : {});
    board.setHot(!rev && x.r >= 70 ? C.ranked(x.s)[0] : null);
    meter(x);
    if (rev) { beep(150, 38, 0.6, 0.24, 'sawtooth'); WJ.sfx.noise(0.3, 0.16); } else if (type === 'bad_small') beep(260, 170, 0.16, 0.07, 'triangle'); else if (type === 'calm') note(0, 0.03);
    $('#next').textContent = x.month < C.MONTHS ? T('下一個月') : T('看這一年的結果');
    if (auto) timer = setTimeout(step, rev ? 4200 : 3000);
  }
  function meter(x) {
    const r = x.r; $('#rv').textContent = r; $('#rbar').style.width = r + '%'; $('#meter').className = r >= 70 ? 'danger' : ''; $('#rtrack').setAttribute('aria-valuenow', r);
    const over = C.pressure(x.s);
    $('#rhint').textContent = x.ev.type === 'reversal' ? T('結算完了，壓力先歸位。') : r >= 70 ? T('系統開始注意你了。') : x.ev.type === 'bad_small' ? T('小倒霉幫你擋掉了一點。') : over ? T('{0}太高，光是維持它就會累積壓力。', nm(C.ranked(x.s)[0])) : T('太順會上升，小倒霉會下降。');
  }
  $('#next').onclick = step;
  $('#auto').onchange = (e) => { auto = e.target.checked; clearTimeout(timer); if (auto && phase === 'year') timer = setTimeout(step, 1200); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) clearTimeout(timer); else if (auto && phase === 'year') timer = setTimeout(step, 1500); });

  // ── 結局 ──
  function finish() {
    res = C.summary(st); go('end'); top(); showScores(res.scores); board.set(res.scores);
    const E = D.ENDINGS[res.ending];
    $('#etitle').textContent = T(E.title); $('#etext').textContent = T(E.text);
    const f = $('#facts'); f.replaceChildren();
    const add = (a, b) => { const d = el('div'); d.append(el('dt', '', a), el('dd', '', b)); f.append(d); };
    add(T('這一年最順'), res.best ? nm(res.best) + ' ' + sgn(res.diff[res.best]) : T('沒有特別順的'));
    add(T('這一年最慘'), res.worst ? nm(res.worst) + ' ' + sgn(res.diff[res.worst]) : T('沒有特別慘的'));
    add(T('小倒霉'), T('{0} 次', res.bad)); add(T('大反轉'), T('{0} 次', res.rev)); add(T('最高反轉值'), String(res.maxR));
    note(0, 0.05); note(2, 0.05, 0.12); note(4, 0.06, 0.24); note(7, 0.05, 0.4);
    save.set('last', { v: 1, ending: res.ending, scores: res.scores, pick: res.pick, at: new Date().toISOString().slice(0, 10) });
    if (window.wjEv) wjEv('end');
    blob = null; const mine = res;
    LuckCard.make(card(), T).then((c) => new Promise((r) => c.toBlob(r, 'image/png'))).then((b) => {
      if (mine !== res) return; blob = b; if (cardUrl) URL.revokeObjectURL(cardUrl); cardUrl = URL.createObjectURL(b); $('#cardimg').src = cardUrl; $('#cardimg').hidden = false;
    }).catch(() => { $('#cardimg').hidden = true; });
    $('#etitle').focus({ preventScroll: true });
  }
  const card = () => ({ title: T(D.ENDINGS[res.ending].title), text: T(D.ENDINGS[res.ending].text), scores: res.scores, names: C.KEYS.map(nm), bad: res.bad, rev: res.rev, url: SHORT, top: C.ranked(res.scores)[0] });
  function shareText() {
    const o = C.ranked(res.pick), hi = res.pick[o[0]], even = hi - res.pick[o[5]] <= 3;
    const how = even ? T('我把運氣平均分給六件事') : hi >= 30 ? T('我把運氣押在{0}', nm(o[0])) : T('我把最多的運氣放在{0}', nm(o[0]));
    return how + (res.rev ? T('，結果被系統結算了') : '') + T('。我的結局是「{0}」。你會怎麼分配 100 點運氣？', T(D.ENDINGS[res.ending].title));
  }
  $('#again').onclick = () => { go('pick'); top(); drawPick(); };
  $('#copy').onclick = async () => { if (await copy(shareText() + '\n' + URL_, true)) toast(T('分享文案複製好了')); else toast(T('複製不了，請手動選取文字')); if (window.wjEv) wjEv('share'); };
  const fileName = () => 'luck_' + res.ending + '.png';
  $('#dl').onclick = () => { if (!blob) return toast(T('圖還在畫，等一秒再按')); download(blob, fileName()); toast(T('結果卡已下載')); if (window.wjEv) wjEv('share'); };
  const canShare = (() => { try { return matchMedia('(pointer: coarse)').matches && navigator.canShare && navigator.canShare({ files: [new File(['x'], 'x.png', { type: 'image/png' })] }); } catch (e) { return false; } })();
  $('#share').hidden = !canShare;
  $('#share').onclick = async () => { if (!blob) return toast(T('圖還在畫，等一秒再按')); try { await navigator.share({ files: [new File([blob], fileName(), { type: 'image/png' })], text: shareText() + ' ' + URL_ }); if (window.wjEv) wjEv('share'); } catch (e) {} };

  // ── 其他 ──
  const mute = $('#mute'), showMute = () => { mute.setAttribute('aria-pressed', String(WJ.sfx.muted)); mute.setAttribute('aria-label', WJ.sfx.muted ? T('打開聲音') : T('關掉聲音')); mute.classList.toggle('off', WJ.sfx.muted); };
  mute.onclick = () => { WJ.sfx.setMuted(!WJ.sfx.muted); showMute(); }; showMute();
  const L = save.get('last'); if (L && L.v === 1 && D.ENDINGS[L.ending]) { $('#lastrun').hidden = false; $('#lastrun').textContent = T('上一次的結局：{0}', T(D.ENDINGS[L.ending].title)); }
  go('intro');
  window.__luck = { get st() { return st; }, get phase() { return phase; }, get res() { return res; }, get pick() { return pick; }, get blob() { return blob; }, step, shareText, setPick, board };
})();
