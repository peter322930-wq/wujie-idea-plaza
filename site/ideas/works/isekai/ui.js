/* 異世界人生重開模擬器｜畫面（上線頁由 tools\build_page.js 產生）
 * 多語：畫面上的字一律用 t 包起來（原文加參數）；window.IsekaiLang＝{ 原文: 譯文 }（lang.<語言>.js，沒有就顯示原文）。
 * 資料檔的字（事件、死法、詞條…）在最前面用同一份字典直接換掉，所以引擎和下面的程式都不用管語言。 */
(function () {
  'use strict';
  const E = window.IsekaiEngine, D = window.IsekaiData, LANG = window.IsekaiLang || null;
  const t = (s, ...a) => ((LANG && LANG[s]) || s).replace(/\{(\d)\}/g, (m, i) => a[i]);
  if (LANG) (function walk(o) { for (const k in o) { const v = o[k]; if (typeof v === 'string') { if (LANG[v]) o[k] = LANG[v]; } else if (v && typeof v === 'object') walk(v); } })(D);
  const eng = E.create(D), R = E.RULES;
  const KEY = 'isekai_profile_v1';
  const SHOWN = E.ALLOC.concat(['FTH', 'KRM', 'SAN', 'REP']); // 壽命不顯示，讓玩家自己猜
  const app = document.getElementById('app'), foot = document.getElementById('foot') || {};   // 上線版的頁尾固定顯示，沒有 #foot

  function h(tag, attrs) {
    const el = document.createElement(tag);
    for (const k in attrs || {}) {
      if (k === 'class') el.className = attrs[k]; else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] !== false && attrs[k] != null) el.setAttribute(k, attrs[k]);
    }
    for (let i = 2; i < arguments.length; i++) { const c = arguments[i]; if (c == null || c === false) continue; el.append(c.nodeType ? c : document.createTextNode(String(c))); }
    return el;
  }
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  const save = p => { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) { /* 無痕模式存不了就算了 */ } };
  const plain = x => String(x).replace(/\{(\w+)\}/g, (m, k) => (D.vars[k] ? D.vars[k].village : m));
  const jobName = id => (D.jobs.find(j => j.id === id) || {}).name || id;
  const show = (el, footer) => { app.replaceChildren(el); foot.hidden = !footer; if (el.classList.contains('play')) app.scrollIntoView(); else window.scrollTo(0, 0); };   // 人生畫面佔滿一個螢幕，捲到剛好對齊

  let profile = load(), life = null, timer = null;

  // ---------- 首頁 ----------
  function home() {
    const seenD = (profile.deaths || []).length, seenO = (profile.origins || []).length;
    show(h('section', { class: 'screen' },
      h('h1', null, h('small', null, t('第 {0} 次轉生', (profile.times || 0) + 1)), t('異世界人生'), h('br'), t('重開模擬器')),
      h('p', { class: 'lead' }, t('你死了，死得不太體面。沒關係，這裡還有一輩子。')),
      h('div', { class: 'record' },
        h('div', null, h('b', null, profile.times || 0), h('span', null, t('已經活過幾輩子'))),
        h('div', null, h('b', null, profile.best || 0), h('span', null, t('最高總評'))),
        h('div', null, h('b', null, seenD + ' / ' + D.deaths.length), h('span', null, t('死法圖鑑'))),
        h('div', null, h('b', null, seenO + ' / ' + D.origins.length), h('span', null, t('前世死因')))),
      h('div', { class: 'stack push' },
        h('button', { class: 'primary', onclick: pickTraits }, t('開始轉生')),
        h('button', { class: 'ghost', onclick: codex }, t('翻開死法圖鑑')))), true);
  }

  // ---------- 選通用詞條 ----------
  function traitCard(t, on, click) {
    return h('button', { class: 'trait g' + (t.grade || 0) + (on ? ' on' : ''), 'aria-pressed': on ? 'true' : 'false', onclick: click }, h('b', null, t.name), h('span', null, t.desc || t.text));
  }
  function pickTraits() {
    const draw = eng.drawTraits(), picked = new Set(), need = Math.min(R.pick, draw.length);
    const list = h('div', { class: 'traits' }), go = h('button', { class: 'primary', disabled: '' }, t('選好了'));
    const paint = () => {
      list.replaceChildren.apply(list, draw.map(t => traitCard(t, picked.has(t.id), () => { if (picked.has(t.id)) picked.delete(t.id); else if (picked.size < need) picked.add(t.id); paint(); })));
      go.disabled = picked.size !== need; go.textContent = picked.size === need ? t('選好了') : t('還要選 {0} 個', need - picked.size);
    };
    go.addEventListener('click', () => allocate(Array.from(picked)));
    paint();
    show(h('section', { class: 'screen' }, h('h2', null, t('女神讓你挑 {0} 個詞條', need)), h('p', { class: 'hint' }, t('這是開局的通用詞條。之後每次轉職，還能再挑一個那個職業專屬的。')), list, h('div', { class: 'push stack' }, go)));
  }

  // ---------- 分配點數 ----------
  function allocate(traits) {
    const a = {}; E.ALLOC.forEach(k => (a[k] = 0));
    const used = () => E.ALLOC.reduce((n, k) => n + a[k], 0);
    const leftB = h('b', null, R.points), go = h('button', { class: 'primary' }, t('開始這一輩子')), rows = {}, leftT = ((LANG && LANG['還剩 {0} 點']) || '還剩 {0} 點').split('{0}');   // 中間要插一個會變的數字，所以拿原樣的句子自己切
    const paint = () => { const l = R.points - used(); leftB.textContent = l; go.disabled = l !== 0; E.ALLOC.forEach(k => { rows[k].i.value = a[k]; rows[k].o.textContent = a[k]; }); };
    const grid = h('div', { class: 'alloc' });
    E.ALLOC.forEach(k => {
      const i = h('input', { type: 'range', min: 0, max: R.cap, step: 1, value: 0, 'aria-label': D.stats[k] }), o = h('output', null, '0');
      i.addEventListener('input', () => { a[k] = 0; a[k] = Math.min(Number(i.value), R.points - used()); paint(); });
      rows[k] = { i, o }; grid.append(h('label', null, D.stats[k], i, o));
    });
    const random = () => { E.ALLOC.forEach(k => (a[k] = 0)); let l = R.points; while (l > 0) { const k = E.ALLOC[Math.floor(Math.random() * E.ALLOC.length)]; if (a[k] < R.cap) { a[k]++; l--; } } paint(); };
    go.addEventListener('click', () => play(a, traits));
    paint();
    show(h('section', { class: 'screen' }, h('h2', null, t('分配你的天生資質')),
      h('p', { class: 'left' }, leftT[0], leftB, leftT[1] || ''), h('p', { class: 'hint' }, t('每項最多 {0} 點。信仰、善惡、精神狀態、聲望、壽命不能分配，只會在這一輩子裡變動。', R.cap)),
      grid, h('div', { class: 'row push' }, h('button', { class: 'ghost', onclick: random }, t('交給命運')), go)));
  }

  // ---------- 人生 ----------
  function play(alloc, traits) {
    life = eng.start({ alloc, traits, profile });
    const s = life.state, prev = {};
    const ageB = h('b', null, t('出生前')), badges = h('span', { class: 'badges' }), stats = h('div', { class: 'stats' }), cells = {};
    SHOWN.forEach(k => { const b = h('b', null, s.v[k]), c = h('div', null, h('span', null, D.stats[k]), b); cells[k] = { c, b }; prev[k] = s.v[k]; stats.append(c); });
    const log = h('ul', { class: 'log', 'aria-live': 'polite' });
    const nextB = h('button', { class: 'primary' }, t('過一年')), autoB = h('button', { class: 'ghost' }, t('自動'));
    const ctrl = h('div', { class: 'ctrl row' }, autoB, nextB);

    const lineEl = l => {
      const g = l.grade ? ' g' + l.grade : '';
      if (l.t === 'origin') return h('p', { class: g }, h('span', { class: 'tag' }, t('前世')), l.text);
      if (l.t === 'trait') return h('p', { class: g }, h('span', { class: 'tag' }, t('詞條')), t('{0}：{1}', l.name, l.text));
      if (l.t === 'job') return h('p', { class: 'g1' }, h('span', { class: 'tag' }, t('轉職')), t('你成為了{0}。', l.name));
      if (l.t === 'world') return h('p', { class: 'world' }, (l.over ? t('【落幕】') : t('【世界大事】')) + l.text);
      if (l.t === 'death') return h('p', { class: 'death' }, h('b', null, l.name), l.text);
      return h('p', { class: g }, l.text);
    };
    const refresh = () => {
      ageB.textContent = s.age < 0 ? t('出生前') : t('{0} 歲', s.age);
      badges.replaceChildren(h('span', { class: 'badge' }, jobName(s.job)));
      (D.badges || []).forEach(b => { if (s.tag.has(b.tag)) badges.append(h('span', { class: 'badge' }, b.name)); }); // 修仙境界之類用標籤記的稱號
      s.wld.forEach(id => badges.append(h('span', { class: 'badge w' }, D.world.find(w => w.id === id).name)));
      SHOWN.forEach(k => { const v = s.v[k], c = cells[k]; c.b.textContent = v; c.c.className = v > prev[k] ? 'up' : v < prev[k] ? 'down' : ''; prev[k] = v; });
    };
    let box = null;
    const put = (r, fresh) => {
      if (fresh) { box = h('div', null); log.append(h('li', { class: 'year' }, h('span', null, r.age < 0 ? '' : t('{0} 歲', r.age)), box)); }
      r.lines.forEach(l => box.append(lineEl(l)));
      refresh(); log.scrollTop = log.scrollHeight;
      if (r.choice) ask(r.choice); else if (r.ended) finish();
    };
    const stopAuto = () => { clearInterval(timer); timer = null; autoB.textContent = t('自動'); };
    const step = () => { if (s.ended || s.pending) return; put(life.next(), true); };
    function ask(c) {
      stopAuto(); nextB.disabled = true; autoB.disabled = true;
      const veil = h('div', { class: 'veil', role: 'dialog', 'aria-modal': 'true', translate: 'no' }), isTrait = c.kind === 'trait';
      const choose = o => { veil.remove(); nextB.disabled = false; autoB.disabled = false; box.append(h('p', { class: 'picked' }, isTrait ? t('你選了詞條「{0}」', o.name) : t('你選了「{0}」', o.name))); put(life.choose(o.id), false); };
      const sheet = h('div', { class: 'sheet' }, h('h2', null, isTrait ? t('成為{0}：挑一個詞條', jobName(c.job)) : t('你要怎麼做？')),
        isTrait ? h('p', { class: 'hint' }, t('這個職業專屬的詞條，三選一。')) : h('p', { class: 'q' }, box.lastChild ? box.lastChild.textContent : ''));
      c.options.forEach(o => sheet.append(isTrait ? traitCard(o, false, () => choose(o)) : h('button', { onclick: () => choose(o) }, o.name)));
      veil.append(sheet); document.body.append(veil); sheet.querySelector('button').focus();
    }
    function finish() {
      stopAuto();
      ctrl.replaceChildren(h('button', { class: 'primary', onclick: summary }, t('看這一輩子的總結')));
    }
    nextB.addEventListener('click', step);
    log.addEventListener('click', step);
    autoB.addEventListener('click', () => { if (timer) return stopAuto(); autoB.textContent = t('停'); timer = setInterval(step, 650); });

    show(h('section', { class: 'screen play' }, h('div', { class: 'top' }, h('div', { class: 'who' }, ageB, badges), stats), log, ctrl), false);
    put({ age: -1, lines: life.opening }, true);
  }

  // ---------- 總結 ----------
  function summary() {
    const m = life.summary(), d = m.death, p = m.scoreParts;
    profile = eng.finish(profile, life); save(profile);
    const top = E.ALLOC.map(k => [k, m.hi[k]]).sort((a, b) => b[1] - a[1]).slice(0, 4).map(x => D.stats[x[0]] + ' ' + x[1]).join(t('、'));
    show(h('section', { class: 'screen' },
      h('div', { class: 'verdict' }, h('small', null, t('享年 {0} 歲', m.age)), h('b', null, d.name, m.newDeath ? h('span', { class: 'new' }, t('新死法')) : null), h('p', null, d.text)),
      h('dl', null,
        h('dt', null, t('前世死因')), h('dd', null, m.origin.name, m.newOrigin ? h('span', { class: 'new' }, t('新')) : null),
        h('dt', null, t('職業經歷')), h('dd', null, m.jobs.length ? m.jobs.map(jobName).join(' → ') : t('一輩子的平民')),
        h('dt', null, t('最強的幾項')), h('dd', null, top),
        h('dt', null, t('善惡／信仰')), h('dd', null, m.now.KRM + ' / ' + m.now.FTH),
        h('dt', null, t('聲望')), h('dd', null, m.hi.REP),
        h('dt', null, t('總評')), h('dd', null, h('b', null, m.score), ' ' + t('＝ 能力最高值合計 {0} ＋ 年齡的一半 {1} ＋ 聲望 {2}', p.stats, p.age, p.rep))),
      h('div', { class: 'record' },
        h('div', null, h('b', null, m.codex.deaths[0] + ' / ' + m.codex.deaths[1]), h('span', null, t('死法圖鑑'))),
        h('div', null, h('b', null, m.codex.origins[0] + ' / ' + m.codex.origins[1]), h('span', null, t('前世死因')))),
      h('div', { class: 'stack push' }, h('button', { class: 'primary', onclick: home }, t('再轉生一次')), h('button', { class: 'ghost', onclick: codex }, t('翻開死法圖鑑')))), true);
  }

  // ---------- 死法圖鑑 ----------
  function codex() {
    const seenD = new Set(profile.deaths || []), seenO = new Set(profile.origins || []);
    const item = (x, seen) => h('div', null, seen ? h('b', null, x.name) : h('b', { class: 'no' }, t('？？？')), seen ? h('br') : null, seen ? plain(x.text) : null);
    show(h('section', { class: 'screen' }, h('h2', null, t('死法圖鑑')),
      h('p', { class: 'hint' }, t('異世界的死法 {0} / {1}，前世死因 {2} / {3}。遇過一次就會登記。', seenD.size, D.deaths.length, seenO.size, D.origins.length)),
      h('h2', null, t('在異世界')), h('div', { class: 'codex' }, ...D.deaths.map(x => item(x, seenD.has(x.id)))),
      h('h2', null, t('前世')), h('div', { class: 'codex' }, ...D.origins.map(x => item(x, seenO.has(x.id)))),
      h('div', { class: 'stack push' }, h('button', { class: 'primary', onclick: home }, t('回去')))), true);
  }

  home();
})();
