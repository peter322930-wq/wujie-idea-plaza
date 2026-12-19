/* 認真思考：拆解一個批評。步驟是資料，quick:true 的步驟在簡單版也會出現。內容只存 localStorage。 */
(() => {
  'use strict';
  const KIND = ['談東西本身（品質、對錯、效果）', '談流程／身分／誰同意', '情緒或立場'];
  const HOLD = ['還不確定', '站得住', '部分站得住', '站不住'];
  const PAIRS = ['對不對 vs 懂不懂', '好不好 vs 誰做的', '有沒有風險 vs 有沒有被批准', '有沒有用 vs 喜不喜歡', '現在做不到 vs 永遠做不到'];
  const STEPS = [
    { k: 'raw', t: 'raw', quick: true, title: '還原原話', hint: '把對方說的話完整貼上，不加料、不扭曲。再按下面的按鈕拆成一條一條。', ph: '例：用 AI 做的東西根本不算數。沒人看得懂它在幹嘛，也沒經過任何人審核就上線，這樣是在浪費大家的時間。' },
    { k: 'claims', t: 'list', quick: true, title: '每一條在談什麼？站得住嗎？', hint: '關鍵：這條理由談的是「東西本身」，還是「流程、身分、誰說了算」？', rows: 1, label: (i) => `第 ${i + 1} 條`,
      cols: [{ k: 't', l: '對方的說法' }, { k: 'kind', l: '在談什麼', opts: KIND }, { k: 'hold', l: '站得住嗎', opts: HOLD }, { k: 'why', l: '為什麼（一句話）' }] },
    { k: 'mix', t: 'chips', title: '有沒有兩件事被混在一起講？', hint: '勾選看得出來的，沒有的可以自己寫。', opts: PAIRS },
    { k: 'mixo', t: 'text', title: '其他混在一起的概念（選填）', ph: '例：「沒有經過我」被講成「不安全」' },
    { k: 'kw', t: 'text', title: '抓關鍵詞：哪個詞撐著整個論點？它可能有哪幾種意思？', hint: '挑對對方最有利的那個意思，用那個意思檢查還站不站得住。', ph: '例：「浪費」——浪費錢？浪費時間？還是本來可以拿去做別的事？取「時間」：實際上只花了兩小時，不算浪費。' },
    { k: 'prem', t: 'list', quick: true, title: '挖隱藏前提：論點要成立，必須有什麼是真的、但對方沒說出口？', hint: '價值前提＝什麼才重要；事實前提＝實際上是怎樣。論點最弱的地方通常在這裡。', rows: 2,
      cols: [{ k: 'p', l: '沒說出口的前提' }, { k: 'type', l: '類型', opts: ['價值前提', '事實前提'] }, { k: 'ok', l: '成立嗎', opts: ['不確定', '成立', '不成立'] }] },
    { k: 'facts', t: 'list', title: '事實核對：對方說的事實，實際上是怎樣？', hint: '查得到就寫結果，查不到就標「未查證」，不要猜。', rows: 1,
      cols: [{ k: 'f', l: '對方說的事實' }, { k: 'real', l: '實際上' }, { k: 'st', l: '狀態', opts: ['未查證', '已查證'] }] },
    { k: 'absurd', t: 'text', title: '歸謬測試：把同一套邏輯原封不動套到別的情況，結論還合理嗎？', ph: '例：照這個邏輯，用計算機算出來的帳也不算數。' },
    { k: 'contra', t: 'text', title: '自相矛盾：對方要求別人做到的，自己有做到嗎？' },
    { k: 'motive', t: 'text', title: '對方為什麼會這樣說？（厚道地想）', hint: '擔心被取代、習慣、真的踩過坑……動機只用來理解，不能拿來代替反駁。', warn: true },
    { k: 'right', t: 'list', quick: true, title: '對方說對的地方', hint: '直接承認，而且要具體。這一步最容易被跳過，也最重要。', rows: 1, cols: [{ k: 'a', l: '說對的地方' }] },
    { k: 'hist', t: 'text', title: '歷史類比（選填）：以前有沒有類似的事？後來怎麼了？', hint: '類比只當參考，不當證明。' },
    { k: 'loss', t: 'text', title: '真正的損失：這個變化讓誰真的失去了什麼？', ph: '例：原本靠手工做這件事的人，少了被需要的感覺' },
    { k: 'verdict', t: 'select', quick: true, title: '一句話判斷', opts: ['值得照做', '值得參考一部分', '主要是立場問題'] },
    { k: 'todo', t: 'text', quick: true, title: '我們該做什麼？（具體、做得到的）' },
    { k: 'ignore', t: 'text', title: '可以放下、不用理會的是哪部分？' },
    { k: 'reply', t: 'text', quick: true, title: '如果要回對方，一句厚道、有內容的話（選填）', hint: '可以幽默，但不要嘲諷。' },
  ];
  const SAMPLE = {
    raw: '用 AI 做的東西根本不算數。沒人看得懂它在幹嘛，也沒經過任何人審核就上線，這樣是在浪費大家的時間。',
    claims: [
      { t: '用 AI 做的東西根本不算數', kind: KIND[1], hold: '站不住', why: '談的是誰做的，沒談東西好不好' },
      { t: '沒人看得懂它在幹嘛', kind: KIND[0], hold: '部分站得住', why: '說明確實不夠，但看不懂不等於不對' },
      { t: '沒經過任何人審核就上線', kind: KIND[1], hold: '部分站得住', why: '有自動測試，但確實沒有人工審核' },
      { t: '是在浪費大家的時間', kind: KIND[2], hold: '還不確定', why: '要看實際用的人多不多' }],
    mix: ['對不對 vs 懂不懂', '好不好 vs 誰做的'],
    prem: [{ p: '只有人親手做的才有價值', type: '價值前提', ok: '不成立' }, { p: 'AI 做的東西沒有人檢查', type: '事實前提', ok: '不成立' }],
    right: [{ a: '說明文件確實太少，別人很難看懂' }, { a: '上線前沒讓別人看過，流程上可以更好' }],
    verdict: '值得參考一部分', todo: '補一頁白話說明；下次上線前先給兩個人試用。',
    reply: '你說得對，說明太少了，我補一份。不過它有跑測試，要不要先試用看看再說？',
  };

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const KEY = 'think_v1';
  // 12-20 多語：選項的值一律存中文原文（<option value>），畫面由 i18n.js 換；結論文字用 T／R 翻好再放進 #out（translate="no"）
  const T = window.wjT || ((k, ...a) => k.replace(/\{(\d+)\}/g, (_, i) => (a[i] === undefined ? '' : String(a[i])))), R = window.wjTr || ((s) => s);
  const W = /^(en|ko)/.test(window.WJ_LANG || ''), P = W ? { c: ', ', s: '; ', k: ': ', o: ' (', e: ') ' } : { c: '、', s: '；', k: '：', o: '（', e: '）' };   // 英韓用半形標點
  const sp = (l) => l + (/:$/.test(l) ? ' ' : '');   // 英文冒號後面補空格
  const OPTS = new Set(STEPS.flatMap((st) => [...(st.opts || []), ...(st.cols || []).flatMap((c) => c.opts || [])]));
  const tSample = (v) => (typeof v === 'string' ? (OPTS.has(v) ? v : R(v)) : Array.isArray(v) ? v.map(tSample) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, tSample(x)])) : v);
  let data = {};
  try { data = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { data = {}; }
  const blankRow = (st) => Object.fromEntries(st.cols.map((c) => [c.k, c.opts ? c.opts[0] : '']));
  const ensure = () => { for (const st of STEPS) if (st.t === 'list' && (!Array.isArray(data[st.k]) || !data[st.k].length)) data[st.k] = Array.from({ length: st.rows }, () => blankRow(st)); if (!Array.isArray(data.mix)) data.mix = []; };
  ensure();

  const visible = () => STEPS.filter((s) => data.full || s.quick);
  function field(st) {
    if (st.t === 'raw') return `<textarea data-k="raw" style="min-height:110px" placeholder="${esc(st.ph)}">${esc(data.raw || '')}</textarea><div class="bar" style="margin:10px 0 0"><button class="btn alt" data-split>拆成一條一條 ↓</button></div>`;
    if (st.t === 'text') return `<textarea data-k="${st.k}" placeholder="${esc(st.ph || '')}">${esc(data[st.k] || '')}</textarea>`;
    if (st.t === 'select') return `<select data-k="${st.k}"><option value="">請選擇</option>${st.opts.map((o) => `<option value="${esc(o)}"${data[st.k] === o ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
    if (st.t === 'chips') return `<div class="chips">${st.opts.map((o) => `<label><input type="checkbox" data-chip="${esc(o)}"${data.mix.includes(o) ? ' checked' : ''}>${esc(o)}</label>`).join('')}</div>`;
    return data[st.k].map((r, i) => `<div class="row cols" style="--c:${Math.min(st.cols.length, 2)}"><span class="n">${st.label ? st.label(i) : '#' + (i + 1)}</span>` +
      st.cols.map((c) => `<label>${st.cols.length > 1 ? esc(c.l) : ''}${c.opts
        ? `<select data-k="${st.k}" data-i="${i}" data-c="${c.k}">${c.opts.map((o) => `<option value="${esc(o)}"${r[c.k] === o ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select>`
        : `<input type="text" data-k="${st.k}" data-i="${i}" data-c="${c.k}" value="${esc(r[c.k])}" placeholder="${st.cols.length > 1 ? '' : esc(c.l)}">`}</label>`).join('') +
      `<button class="del" title="刪掉這一列" data-del="${st.k}" data-i="${i}">×</button></div>`).join('') + `<button class="add" data-add="${st.k}">＋ 再加一列</button>`;
  }
  function tipFor(st) {
    if (st.k === 'claims') {
      const ok = data.claims.filter((c) => c.t.trim());
      if (ok.length >= 2 && ok.every((c) => c.kind !== KIND[0])) return '<p class="tip warn">每一條都沒有談到東西本身。這種時候，真正想說的常常只有一句：「這件事沒有經過我。」</p>';
    }
    if (st.k === 'motive') return '<p class="tip">提醒：「他只是嫉妒」不是反駁。理由本身站不站得住，才是重點。</p>';
    return '';
  }
  function render() {
    $('mQuick').classList.toggle('on', !data.full); $('mFull').classList.toggle('on', !!data.full);
    $('steps').innerHTML = visible().map((st, i) => `<div class="step" data-step="${st.k}"><h3>${i + 1}. ${esc(st.title)}</h3>${st.hint ? `<p class="hint">${esc(st.hint)}</p>` : ''}${field(st)}<div class="tipbox">${tipFor(st)}</div></div>`).join('');
  }
  const refreshTip = (k) => { const box = document.querySelector(`[data-step="${k}"] .tipbox`); const st = STEPS.find((s) => s.k === k); if (box && st) box.innerHTML = tipFor(st); };

  let tm = 0, dirty = false;
  const flush = () => { clearTimeout(tm); if (!dirty) return; dirty = false; localStorage.setItem(KEY, JSON.stringify(data)); const t = new Date(); $('saved').textContent = `已自動存檔 ${t.getHours()}:${String(t.getMinutes()).padStart(2, '0')}`; };
  const save = () => { dirty = true; clearTimeout(tm); tm = setTimeout(flush, 300); };
  window.addEventListener('pagehide', flush);

  $('steps').addEventListener('input', (e) => {
    const el = e.target;
    if (el.dataset.chip) { const v = el.dataset.chip; data.mix = el.checked ? [...new Set([...data.mix, v])] : data.mix.filter((x) => x !== v); return save(); }
    const k = el.dataset.k; if (!k) return;
    if (el.dataset.i != null) {
      data[k][+el.dataset.i][el.dataset.c] = el.value;
      const st = STEPS.find((s) => s.k === k);
      if (+el.dataset.i === data[k].length - 1 && el.value && el.tagName === 'INPUT' && data[k].length < 15) {
        data[k].push(blankRow(st)); const pos = el.selectionStart; render();
        const again = document.querySelector(`[data-k="${k}"][data-i="${el.dataset.i}"][data-c="${el.dataset.c}"]`); again.focus(); again.setSelectionRange(pos, pos);
      }
      refreshTip(k);
    } else data[k] = el.value;
    save();
  });
  $('steps').addEventListener('change', (e) => { if (e.target.tagName === 'SELECT') e.target.dispatchEvent(new Event('input', { bubbles: true })); });
  $('steps').addEventListener('click', (e) => {
    const a = e.target.closest('[data-add]'), d = e.target.closest('[data-del]');
    if (a) { const st = STEPS.find((s) => s.k === a.dataset.add); data[st.k].push(blankRow(st)); render(); save(); }
    if (d) { const k = d.dataset.del; data[k].splice(+d.dataset.i, 1); ensure(); render(); save(); }
    if (e.target.closest('[data-split]')) {
      // 用句號、問號、驚嘆號、分號、換行拆句；短於 3 個字的併到前一句
      const parts = []; for (const s of (data.raw || '').split(/[。！？!?；;\n]+/).map((x) => x.trim()).filter(Boolean)) { if (s.length < 3 && parts.length) parts[parts.length - 1] += s; else parts.push(s); }
      if (!parts.length) return;
      const st = STEPS.find((s) => s.k === 'claims');
      data.claims = parts.map((t) => ({ ...blankRow(st), t })).concat([blankRow(st)]);
      render(); save(); document.querySelector('[data-step="claims"]').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });
  $('mQuick').onclick = () => { data.full = false; render(); save(); };
  $('mFull').onclick = () => { data.full = true; render(); save(); };
  $('sample').onclick = () => {
    if ((data.raw || '').trim() && !confirm('會用範例蓋掉你目前填的內容，確定嗎？')) return;
    const full = data.full; data = tSample(JSON.parse(JSON.stringify(SAMPLE))); data.full = full; ensure();
    data.claims.push(blankRow(STEPS[1])); render(); save(); $('result').hidden = true; window.scrollTo({ top: $('steps').offsetTop - 20, behavior: 'smooth' });
  };
  $('clear').onclick = () => { if (!confirm('確定全部清空？')) return; const full = data.full; data = { full }; ensure(); render(); save(); $('result').hidden = true; };

  const filled = (rows, keys) => (rows || []).filter((r) => keys.some((k) => String(r[k] || '').trim()));
  $('make').onclick = () => {
    const D = data, out = [];
    const add = (t, v) => { if (v && String(v).trim()) { const l = R(t); out.push(l + (/:$/.test(l) ? ' ' : '') + String(v).trim()); } };
    add('結論：', R(D.verdict || ''));
    const cl = filled(D.claims, ['t']);
    if (cl.length) out.push(R('拆解：') + '\n' + cl.map((c, i) => `${i + 1}. ${c.t} →${P.o}${R(c.kind).replace(/\s*[（(].*/, '')}${P.e}→ ${R(c.hold)}${c.why ? P.k + c.why : ''}`).join('\n'));
    if (cl.length >= 2 && cl.every((c) => c.kind !== KIND[0])) out.push(R('（每一條都沒談到東西本身，真正的意思可能只是「沒有經過我」。）'));
    if (D.full) {
      const mx = [...(D.mix || []), D.mixo].filter((x) => x && String(x).trim());
      if (mx.length) out.push(sp(R('混在一起的概念：')) + mx.map(R).join(P.c));
      add('關鍵詞：', D.kw);
    }
    const pr = filled(D.prem, ['p']);
    if (pr.length) out.push(sp(R('隱藏前提：')) + '\n' + pr.map((p) => T('・{0}：{1}（{2}）', R(p.type), p.p, R(p.ok))).join('\n'));
    if (D.full) {
      const fc = filled(D.facts, ['f']);
      if (fc.length) out.push(sp(R('事實核對：')) + '\n' + fc.map((f) => T('・{0} → {1}（{2}）', f.f, f.real || '—', R(f.st))).join('\n'));
      add('歸謬測試：', D.absurd); add('自相矛盾：', D.contra); add('對方的動機（理解用）：', D.motive);
    }
    const rt = filled(D.right, ['a']);
    if (rt.length) out.push(sp(R('對方說對的：')) + rt.map((r) => r.a).join(P.s));
    if (D.full) { add('歷史類比：', D.hist); add('真正的損失：', D.loss); }
    add('我們該做的：', D.todo);
    if (D.full) add('可以放下的：', D.ignore);
    add('可以怎麼回：', D.reply);
    $('out').textContent = out.length ? R('【認真思考：拆解一個批評】') + '\n\n' + (D.raw ? T('原話：「{0}」', D.raw.trim()) + '\n\n' : '') + out.join('\n\n') : R('還沒有填任何東西喔。');
    $('result').hidden = false; $('result').scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  $('copy').onclick = () => navigator.clipboard.writeText($('out').textContent).then(() => { $('copy').textContent = '已複製'; setTimeout(() => { $('copy').textContent = '複製文字'; }, 1500); }).catch(() => {});

  render();
})();
