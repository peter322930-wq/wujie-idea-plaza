/* 做決定前檢查表：每個情境是一份資料（步驟＋怎麼整理成結論），畫面由資料自動產生。內容只存在 localStorage。 */
(() => {
  'use strict';
  const MODES = {
    launch: {
      icon: '<svg class="lc" viewBox="0 0 24 24" width="1em" height="1em" style="color:#c9a45a;fill:none;stroke:currentColor;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round;vertical-align:-.15em;flex:none" aria-hidden="true"><path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5" /><path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09" /><path d="M9 12a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.4 22.4 0 0 1-4 2z" /><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 .05 5 .05" /></svg>', name: '要推出或改一個東西', short: '新功能、新規則、新活動、調價格……動手前先想它會怎麼出包。',
      lead: '先假設它已經失敗了，再回頭找原因。這叫「事前驗屍」，比事後檢討便宜多了。',
      steps: [
        { k: 'what', t: 'text', title: '你要做什麼？', ph: '例：下個月把會員費從 99 元調到 149 元' },
        { k: 'fail', t: 'list', title: '假設兩週後這件事出包了，最可能是因為什麼？', hint: '想像已經失敗了，回頭寫原因。寫具體的：三個真的原因，勝過十個空泛的。', rows: 3,
          cols: [{ k: 'why', l: '出包的原因' }, { k: 'odds', l: '機率', opts: ['高', '中', '低'] }, { k: 'guard', l: '事先怎麼防' }] },
        { k: 'abuse', t: 'list', title: '如果有人故意鑽漏洞、濫用、只撿便宜，會怎麼做？', hint: '站在最會鑽漏洞的人那邊想一次。', rows: 2,
          cols: [{ k: 'how', l: '怎麼鑽' }, { k: 'stop', l: '怎麼擋' }] },
        { k: 'week', t: 'text', title: '然後呢？一週後，誰的做法會因此改變？', ph: '例：老會員趁漲價前一次續一年' },
        { k: 'month', t: 'text', title: '再然後呢？一個月後會變成什麼樣子？' },
        { k: 'watch', t: 'text', title: '做了之後要盯哪些數字或跡象？', ph: '例：退訂率、客服抱怨數' },
        { k: 'concl', t: 'text', title: '所以，動手前要先改什麼？', hint: '這會是結論的第一句。' },
      ],
      out: (d, L) => [L.head('結論', d.concl), L.head('要做的事', d.what), L.list('可能出包的原因', d.fail, (r) => r.why + (r.odds ? (W ? ' ' : '') + T('（機率{0}）', R(r.odds)) : '') + (r.guard ? ' ' + T('→ 防：{0}', r.guard) : '')),
        L.list('可能被鑽的漏洞', d.abuse, (r) => r.how + (r.stop ? ' ' + T('→ 擋：{0}', r.stop) : '')), L.head('一週後', d.week), L.head('一個月後', d.month), L.head('之後要盯', d.watch)],
    },
    why: {
      icon: '<svg class="lc" viewBox="0 0 24 24" width="1em" height="1em" style="color:#c9a45a;fill:none;stroke:currentColor;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round;vertical-align:-.15em;flex:none" aria-hidden="true"><path d="m17 2 4 4-4 4" /><path d="M3 11v-1a4 4 0 0 1 4-4h14" /><path d="m7 22-4-4 4-4" /><path d="M21 13v1a4 4 0 0 1-4 4H3" /></svg>', name: '問題一直發生，找不到原因', short: '修好了又壞、同樣的錯一直犯，找出真正能動手改的那個原因。',
      lead: '連問「為什麼」，問到一個你能實際動手改的原因就停。不一定剛好五次。',
      steps: [
        { k: 'prob', t: 'text', title: '發生了什麼問題？', hint: '只寫看得到的事實，先不要猜原因。', ph: '例：這個月第三次忘記繳信用卡費' },
        { k: 'whys', t: 'list', title: '為什麼會這樣？（一層一層往下問）', hint: '每一行回答上一行的「為什麼」。', rows: 5, label: (i) => `第 ${i + 1} 個為什麼`, cols: [{ k: 'a', l: '因為……' }] },
        { k: 'root', t: 'text', title: '哪一個是你能動手改的根本原因？' },
        { k: 'fix', t: 'text', title: '要怎麼改？', ph: '例：設定自動扣款' },
        { k: 'lesson', t: 'text', title: '學到什麼，下次怎麼避免同類的事？' },
      ],
      out: (d, L) => [L.head('問題', d.prob), L.list('往下問', d.whys, (r, i) => T('為什麼{0}：{1}', i + 1, r.a)), L.head('根本原因', d.root), L.head('修法', d.fix), L.head('教訓', d.lesson)],
    },
    first: {
      icon: '<svg class="lc" viewBox="0 0 24 24" width="1em" height="1em" style="color:#c9a45a;fill:none;stroke:currentColor;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round;vertical-align:-.15em;flex:none" aria-hidden="true"><rect width="18" height="18" x="3" y="3" rx="2" /><path d="M12 9v6" /><path d="M16 15v6" /><path d="M16 3v6" /><path d="M3 15h18" /><path d="M3 9h18" /><path d="M8 15v6" /><path d="M8 3v6" /></svg>', name: '卡住了，越想越複雜', short: '回到最基本：什麼一定要成立？其他都可以拿掉重想。',
      lead: '把「一直以來都這樣做」的習慣拿掉，只留下真的非成立不可的條件，再找最簡單的做法。',
      steps: [
        { k: 'stuck', t: 'text', title: '你卡在什麼事情上？' },
        { k: 'must', t: 'list', title: '哪些條件一定要成立？（拿掉就不成立的）', rows: 3, cols: [{ k: 'a', l: '一定要成立的條件' }] },
        { k: 'habit', t: 'list', title: '哪些是你以為必要、其實只是習慣或假設的？', rows: 2, cols: [{ k: 'a', l: '其實可以拿掉的假設' }] },
        { k: 'simple', t: 'text', title: '只滿足上面那些條件，最簡單的做法是什麼？' },
      ],
      out: (d, L) => [L.head('卡住的事', d.stuck), L.list('一定要成立', d.must, (r) => r.a), L.list('可以拿掉的假設', d.habit, (r) => r.a), L.head('最簡單的做法', d.simple)],
    },
    moscow: {
      icon: '<svg class="lc" viewBox="0 0 24 24" width="1em" height="1em" style="color:#c9a45a;fill:none;stroke:currentColor;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round;vertical-align:-.15em;flex:none" aria-hidden="true"><path d="M13 5h8" /><path d="M13 12h8" /><path d="M13 19h8" /><path d="m3 17 2 2 4-4" /><path d="m3 7 2 2 4-4" /></svg>', name: '事情太多，排不出順序', short: '把待辦分成「一定要、應該要、可以做、這次不做」。',
      lead: '「一定要」只放不做就會出大事的：卡住別人、跟錢或資料有關、有人在等的。',
      steps: [
        { k: 'goal', t: 'text', title: '這次的目標或期限是什麼？', ph: '例：週五前讓網站可以收訂單' },
        { k: 'items', t: 'list', title: '列出所有待辦，一件一件分類', rows: 4,
          cols: [{ k: 'a', l: '事情' }, { k: 'c', l: '分類', opts: ['一定要', '應該要', '可以做', '這次不做'] }, { k: 'r', l: '理由（選填）' }] },
      ],
      out: (d, L) => [L.head('目標', d.goal), ...['一定要', '應該要', '可以做', '這次不做'].map((c) =>
        L.list(c, (d.items || []).filter((r) => (r.c || '一定要') === c), (r) => r.a + (r.r ? (W ? ' (' + r.r + ')' : '（' + r.r + '）') : '')))],
    },
    ab: {
      icon: '<svg class="lc" viewBox="0 0 24 24" width="1em" height="1em" style="color:#c9a45a;fill:none;stroke:currentColor;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round;vertical-align:-.15em;flex:none" aria-hidden="true"><path d="M12 3v18" /><path d="m19 8 3 8a5 5 0 0 1-6 0zV7" /><path d="M3 7h1a17 17 0 0 0 8-2 17 17 0 0 0 8 2h1" /><path d="m5 8 3 8a5 5 0 0 1-6 0zV7" /><path d="M7 21h10" /></svg>', name: '要在 A 和 B 之間選', short: '選了一個，就等於放棄另一個。把代價攤開來比。',
      lead: '每一項都比一下兩邊；最後一定要寫你選哪個，不要停在「看情況」。',
      steps: [
        { k: 'a', t: 'text', title: '選項 A', ph: '例：這個月專心做新功能' },
        { k: 'b', t: 'text', title: '選項 B', ph: '例：這個月先修舊的 bug' },
        { k: 'cmp', t: 'list', title: '逐項比較', rows: 4, preset: [{ x: '能帶來的好處' }, { x: '要花的時間' }, { x: '風險（最壞會怎樣）' }, { x: '選了它，就做不了什麼' }],
          cols: [{ k: 'x', l: '比什麼' }, { k: 'pa', l: 'A' }, { k: 'pb', l: 'B' }] },
        { k: 'pick', t: 'select', title: '你選哪個？', opts: ['A', 'B', '兩個都不選，改做別的'] },
        { k: 'reason', t: 'text', title: '一句話理由' },
      ],
      out: (d, L) => [L.head('結論', d.pick ? T('選 {0}', d.pick === 'A' ? 'A' + (W ? ': ' : '：') + (d.a || '') : d.pick === 'B' ? 'B' + (W ? ': ' : '：') + (d.b || '') : R(d.pick)) : ''), L.head('理由', d.reason),
        L.head('A', d.a), L.head('B', d.b), L.list('比較', d.cmp, (r) => W ? `${r.x} | A: ${r.pa || '—'} | B: ${r.pb || '—'}` : `${r.x}｜A：${r.pa || '—'}｜B：${r.pb || '—'}`)],
    },
    idea: {
      icon: '<svg class="lc" viewBox="0 0 24 24" width="1em" height="1em" style="color:#c9a45a;fill:none;stroke:currentColor;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round;vertical-align:-.15em;flex:none" aria-hidden="true"><path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5" /><path d="M9 18h6" /><path d="M10 22h4" /></svg>', name: '有個點子，要不要做', short: '先替它講最好的話，再找最狠的反對，最後一定要下結論。',
      lead: '先當它最強的支持者，再當最兇的反對者。兩邊都講到最好，判斷才不會被情緒帶走。',
      steps: [
        { k: 'idea', t: 'text', title: '點子是什麼？' },
        { k: 'pro', t: 'list', title: '支持它最強的理由', hint: '假裝你是它最熱情的推銷員。', rows: 3, cols: [{ k: 'a', l: '支持理由' }] },
        { k: 'con', t: 'list', title: '反對它最強的理由', hint: '成本、風險、之後要一直維護、別人的反應。', rows: 3, cols: [{ k: 'a', l: '反對理由' }] },
        { k: 'pick', t: 'select', title: '結論', opts: ['做', '不做', '改成別的樣子再做', '先小規模試試'] },
        { k: 'reason', t: 'text', title: '為什麼？（改成什麼樣子／怎麼試）' },
      ],
      out: (d, L) => [L.head('結論', R(d.pick)), L.head('理由', d.reason), L.head('點子', d.idea), L.list('支持', d.pro, (r) => r.a), L.list('反對', d.con, (r) => r.a)],
    },
  };

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let mode = null, data = {};
  const KEY = (m) => 'decide_' + m;
  // 12-20 多語：選項的值一律存中文原文（<option value>），畫面由 i18n.js 換；結論文字用 T／R 翻好再放進 #out（translate="no"）
  const T = window.wjT || ((k, ...a) => k.replace(/\{(\d+)\}/g, (_, i) => (a[i] === undefined ? '' : String(a[i])))), R = window.wjTr || ((s) => s);
  const W = /^(en|ko)/.test(window.WJ_LANG || '');   // 英韓用半形標點

  $('cards').innerHTML = Object.entries(MODES).map(([k, m]) => `<button class="card" data-mode="${k}"><i>${m.icon}</i><b>${m.name}</b><span>${m.short}</span></button>`).join('');
  $('cards').addEventListener('click', (e) => { const b = e.target.closest('[data-mode]'); if (b) open(b.dataset.mode); });
  $('back').onclick = () => { flush(); $('saved').textContent = ''; $('work').hidden = true; $('pick').hidden = false; history.replaceState(null, '', location.pathname); window.scrollTo(0, 0); };

  function blankRow(st, i) { const r = {}; st.cols.forEach((c) => { r[c.k] = (st.preset && st.preset[i] && st.preset[i][c.k] && R(st.preset[i][c.k])) || (c.opts ? c.opts[0] : ''); }); return r; }
  function open(m) {
    mode = m; const M = MODES[m];
    try { data = JSON.parse(localStorage.getItem(KEY(m)) || '{}'); } catch (e) { data = {}; }
    for (const st of M.steps) if (st.t === 'list' && !Array.isArray(data[st.k])) data[st.k] = Array.from({ length: st.rows }, (_, i) => blankRow(st, i));
    $('wtitle').textContent = M.name; $('wlead').textContent = M.lead;
    render(); $('pick').hidden = true; $('work').hidden = false; $('result').hidden = true;
    history.replaceState(null, '', '#' + m); window.scrollTo(0, 0);
  }
  function field(st) {
    if (st.t === 'text') return `<textarea data-k="${st.k}" placeholder="${esc(st.ph || '')}">${esc(data[st.k] || '')}</textarea>`;
    if (st.t === 'select') return `<select data-k="${st.k}"><option value="">請選擇</option>${st.opts.map((o) => `<option value="${esc(o)}"${data[st.k] === o ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
    const rows = data[st.k].map((r, i) => `<div class="row cols" style="--c:${st.cols.length}"><span class="n">${st.label ? st.label(i) : '#' + (i + 1)}</span>` +
      st.cols.map((c) => `<label>${st.cols.length > 1 ? esc(c.l) : ''}${c.opts
        ? `<select data-k="${st.k}" data-i="${i}" data-c="${c.k}">${c.opts.map((o) => `<option value="${esc(o)}"${r[c.k] === o ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select>`
        : `<input type="text" data-k="${st.k}" data-i="${i}" data-c="${c.k}" value="${esc(r[c.k])}" placeholder="${st.cols.length > 1 ? '' : esc(c.l)}">`}</label>`).join('') +
      `<button class="del" title="刪掉這一列" data-del="${st.k}" data-i="${i}">×</button></div>`).join('');
    return rows + `<button class="add" data-add="${st.k}">＋ 再加一列</button>`;
  }
  function render() {
    $('steps').innerHTML = MODES[mode].steps.map((st, i) => `<div class="step"><h3>${i + 1}. ${esc(st.title)}</h3>${st.hint ? `<p class="hint">${esc(st.hint)}</p>` : ''}${field(st)}</div>`).join('');
  }
  let tm = 0, dirty = false;
  const flush = () => { clearTimeout(tm); if (!dirty || !mode) return; dirty = false; localStorage.setItem(KEY(mode), JSON.stringify(data)); const t = new Date(); $('saved').textContent = `已自動存檔 ${t.getHours()}:${String(t.getMinutes()).padStart(2, '0')}`; };
  const save = () => { dirty = true; clearTimeout(tm); tm = setTimeout(flush, 300); };
  window.addEventListener('pagehide', flush);
  $('steps').addEventListener('input', (e) => {
    const el = e.target, k = el.dataset.k; if (!k) return;
    if (el.dataset.i != null) {
      const row = data[k][+el.dataset.i]; row[el.dataset.c] = el.value;
      // 最後一列開始打字 → 自動多一列，不用找按鈕
      const st = MODES[mode].steps.find((s) => s.k === k);
      if (+el.dataset.i === data[k].length - 1 && el.value && data[k].length < 12 && el.tagName === 'INPUT') { data[k].push(blankRow(st, data[k].length)); const pos = el.selectionStart; render(); const again = $('steps').querySelector(`[data-k="${k}"][data-i="${el.dataset.i}"][data-c="${el.dataset.c}"]`); again.focus(); again.setSelectionRange(pos, pos); }
    } else data[k] = el.value;
    save();
  });
  $('steps').addEventListener('change', (e) => { if (e.target.tagName === 'SELECT') e.target.dispatchEvent(new Event('input', { bubbles: true })); });
  $('steps').addEventListener('click', (e) => {
    const a = e.target.closest('[data-add]'), d = e.target.closest('[data-del]');
    if (a) { const st = MODES[mode].steps.find((s) => s.k === a.dataset.add); data[st.k].push(blankRow(st, data[st.k].length)); render(); save(); }
    if (d) { data[d.dataset.del].splice(+d.dataset.i, 1); if (!data[d.dataset.del].length) data[d.dataset.del].push(blankRow(MODES[mode].steps.find((s) => s.k === d.dataset.del), 0)); render(); save(); }
  });

  const L = {
    head: (t, v) => (v && String(v).trim() ? `■ ${R(t)}\n${String(v).trim()}` : ''),
    list: (t, rows, fmt) => { const ok = (rows || []).filter((r) => Object.entries(r).some(([k, v]) => k !== 'x' && k !== 'c' && k !== 'odds' && String(v || '').trim()));
      return ok.length ? `■ ${R(t)}\n` + ok.map((r, i) => `${i + 1}. ${fmt(r, i)}`).join('\n') : ''; },
  };
  $('make').onclick = () => {
    const parts = MODES[mode].out(data, L).filter(Boolean);
    $('out').textContent = parts.length ? T('【做決定前檢查表｜{0}】', R(MODES[mode].name)) + '\n\n' + parts.join('\n\n') : R('還沒有填任何東西喔。');
    $('result').hidden = false; $('result').scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  $('copy').onclick = () => navigator.clipboard.writeText($('out').textContent).then(() => { $('copy').textContent = '已複製'; setTimeout(() => { $('copy').textContent = '複製文字'; }, 1500); }).catch(() => {});
  $('clear').onclick = () => { if (!confirm('確定清空這個情境填的內容？')) return; localStorage.removeItem(KEY(mode)); open(mode); };

  const h = location.hash.slice(1); if (MODES[h]) open(h);
})();
