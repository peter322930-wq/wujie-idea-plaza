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

  // 新手引導：每個提示只出現到玩家看過／照做一次（存在另一個 key，eng.finish 重建存檔時才不會被洗掉）
  const tips = (() => { try { return JSON.parse(localStorage.getItem(KEY + '_tips')) || {}; } catch (e) { return {}; } })();
  const tipDone = k => { if (tips[k]) return; tips[k] = 1; try { localStorage.setItem(KEY + '_tips', JSON.stringify(tips)); } catch (e) { /* 無痕模式就每次都提示 */ } };
  let profile = load(), life = null, timer = null, moments = []; // moments＝這輩子的名場面（稀有事件），分享圖用

  // ---------- 首頁 ----------
  function home() {
    const seenD = (profile.deaths || []).length, seenO = (profile.origins || []).length;
    const pv = profile.prev, pd = pv && D.deaths.find(d => d.id === pv.death);   // 多代傳承：上一輩子的摘要（舊存檔沒有）
    show(h('section', { class: 'screen' },
      h('h1', null, h('small', null, t('第 {0} 次轉生', (profile.times || 0) + 1)), t('異世界人生'), h('br'), t('重開模擬器')),
      h('p', { class: 'lead' }, t('你死了，死得不太體面。沒關係，這裡還有一輩子。')),
      h('div', { class: 'record' },
        h('div', null, h('b', null, profile.times || 0), h('span', null, t('已經活過幾輩子'))),
        h('div', null, h('b', null, profile.best || 0), h('span', null, t('最高總評'))),
        h('div', null, h('b', null, seenD + ' / ' + D.deaths.length), h('span', null, t('死法圖鑑'))),
        h('div', null, h('b', null, seenO + ' / ' + D.origins.length), h('span', null, t('前世死因')))),
      pv && pd ? h('p', { class: 'hint' }, t('上一次轉生：{0}，享年 {1} 歲，死因是「{2}」。這個世界還留著一點痕跡。', jobName(pv.job), pv.age, pd.name)) : null,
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
    go.addEventListener('click', () => pickWish(Array.from(picked)));
    paint();
    show(h('section', { class: 'screen' }, h('h2', null, t('女神讓你挑 {0} 個詞條', need)), h('p', { class: 'hint' }, t('這是開局的通用詞條。之後每次轉職，還能再挑一個那個職業專屬的。')), list, h('div', { class: 'push stack' }, go)));
  }

  // ---------- 開局心願（12-27）：點一下就決定；也可以不選 ----------
  function pickWish(traits) {
    const rec = profile.wishes || {};
    const card = w => { const r = rec[w.id]; return h('button', { class: 'trait g1', onclick: () => allocate(traits, w.id) }, h('b', null, w.name), h('span', null, w.desc),
      r ? h('span', { class: 'wrec' }, t('許過 {0} 次，達成 {1} 次', r.n, r.ok)) : null); };
    show(h('section', { class: 'screen' }, h('h2', null, t('這一輩子，你最想要什麼？')),
      h('p', { class: 'hint' }, t('選了之後，跟心願有關的事比較容易發生。這輩子結束時，女神會告訴你達成了沒有。')),
      h('div', { class: 'traits' }, ...(D.wishes || []).map(card)),
      h('div', { class: 'push stack' }, h('button', { class: 'ghost', onclick: () => allocate(traits, null) }, t('隨便啦，活著就好')))));
  }

  // ---------- 分配點數 ----------
  function allocate(traits, wish) {
    const a = {}; E.ALLOC.forEach(k => (a[k] = 0));
    const used = () => E.ALLOC.reduce((n, k) => n + a[k], 0);
    const leftB = h('b', null, R.points), go = h('button', { class: 'primary' }, t('開始這一輩子')), rows = {}, leftT = ((LANG && LANG['還剩 {0} 點']) || '還剩 {0} 點').split('{0}');   // 中間要插一個會變的數字，所以拿原樣的句子自己切
    const paint = () => { const l = R.points - used(); leftB.textContent = l; go.disabled = l !== 0; E.ALLOC.forEach(k => { rows[k].i.value = a[k]; rows[k].o.textContent = a[k]; }); };
    const grid = h('div', { class: 'alloc' });
    E.ALLOC.forEach(k => {
      const i = h('input', { type: 'range', min: 0, max: R.cap, step: 1, value: 0, 'aria-label': D.stats[k] }), o = h('output', null, '0');
      i.addEventListener('input', () => { a[k] = 0; a[k] = Math.min(Number(i.value), R.points - used()); paint(); });
      // 滑桿兩邊的 −／＋：一次一點（朋友 12-25 反應手機上很難拉到剛好的數字）
      const bump = d => { a[k] = Math.max(0, Math.min(R.cap, a[k] + d, a[k] + (R.points - used()))); paint(); };
      const minus = h('button', { type: 'button', class: 'step', 'aria-label': D.stats[k] + ' −1', onclick: e => { e.preventDefault(); bump(-1); } }, '−');
      const plus = h('button', { type: 'button', class: 'step', 'aria-label': D.stats[k] + ' +1', onclick: e => { e.preventDefault(); bump(1); } }, '+');
      rows[k] = { i, o }; grid.append(h('div', { class: 'arow' }, h('span', null, D.stats[k]), minus, i, plus, o));
    });
    const random = () => { E.ALLOC.forEach(k => (a[k] = 0)); let l = R.points; while (l > 0) { const k = E.ALLOC[Math.floor(Math.random() * E.ALLOC.length)]; if (a[k] < R.cap) { a[k]++; l--; } } paint(); };
    go.addEventListener('click', () => play(a, traits, wish));
    paint();
    show(h('section', { class: 'screen' }, h('h2', null, t('分配你的天生資質')),
      h('p', { class: 'left' }, leftT[0], leftB, leftT[1] || ''), h('p', { class: 'hint' }, t('每項最多 {0} 點。信仰、善惡、精神狀態、聲望、壽命不能分配，只會在這一輩子裡變動。', R.cap)),
      !tips.alloc ? h('p', { class: 'coach' }, t('拉滑桿或按兩邊的 −／＋ 分配，不知道怎麼分就按「交給命運」。')) : null,
      grid, h('div', { class: 'row push' }, h('button', { class: 'ghost', onclick: random }, t('交給命運')), go)));
    go.addEventListener('click', () => tipDone('alloc'));
  }

  // ---------- 人生 ----------
  function play(alloc, traits, wish) {
    life = eng.start({ alloc, traits, profile, wish: wish || null }); moments = [];
    const s = life.state, prev = {};
    const ageB = h('b', null, t('出生前')), badges = h('span', { class: 'badges' }), stats = h('div', { class: 'stats' }), cells = {};
    SHOWN.forEach(k => { const b = h('b', null, s.v[k]), c = h('div', null, h('span', null, D.stats[k]), b); cells[k] = { c, b }; prev[k] = s.v[k]; stats.append(c); });
    const log = h('ul', { class: 'log', 'aria-live': 'polite' });
    const nextB = h('button', { class: 'primary' }, t('過一年')), autoB = h('button', { class: 'ghost' }, t('自動'));
    const ctrl = h('div', { class: 'ctrl row' }, autoB, nextB);

    // 句子後面標這一句讓數值變了多少（玩家 12-25 反應要一直上下看）；壽命不顯示
    const dv = l => {
      const ks = l.d ? SHOWN.filter(k => l.d[k]) : [];
      return ks.length ? h('span', { class: 'dv' }, ...ks.map(k => h('span', { class: l.d[k] > 0 ? 'up' : 'down' }, D.stats[k] + (l.d[k] > 0 ? '+' : '−') + Math.abs(l.d[k])))) : null;
    };
    const lineEl = l => {
      const g = l.grade ? ' g' + l.grade : '';
      if (l.t === 'origin') return h('p', { class: g }, h('span', { class: 'tag' }, t('前世')), l.text);
      if (l.t === 'trait') return h('p', { class: g }, h('span', { class: 'tag' }, t('詞條')), t('{0}：{1}', l.name, l.text)); // 詞條說明本來就寫了數值，不再標
      if (l.t === 'wish') return h('p', { class: 'g1' }, h('span', { class: 'tag' }, t('心願')), t('{0}：{1}', l.name, l.text));
      if (l.t === 'job') return h('p', { class: 'g1' }, h('span', { class: 'tag' }, t('轉職')), t('你成為了{0}。', l.name));
      if (l.t === 'world') return h('p', { class: 'world' }, (l.over ? t('【落幕】') : t('【世界大事】')) + l.text, dv(l));
      if (l.t === 'death') return h('p', { class: 'death' }, h('b', null, l.name), l.text);
      return h('p', { class: g }, l.text, dv(l));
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
      r.lines.forEach(l => { box.append(lineEl(l)); if ((l.t === 'event' || (l.t === 'world' && !l.over)) && l.grade >= 2) moments.push({ age: r.age, text: l.text, grade: l.grade, w: l.t === 'world' ? 1 : 0 }); });
      refresh(); log.scrollTop = log.scrollHeight;
      if (r.choice) ask(r.choice); else if (r.ended) finish();
    };
    const stopAuto = () => { clearInterval(timer); timer = null; autoB.textContent = t('自動'); };
    const step = () => { if (s.ended || s.pending) return; put(life.next(), true); };
    function ask(c) {
      stopAuto(); nextB.disabled = true; autoB.disabled = true;
      const veil = h('div', { class: 'veil', role: 'dialog', 'aria-modal': 'true', translate: 'no' }), isTrait = c.kind === 'trait';
      // 可以先把視窗收起來看前面的紀錄（朋友 12-25 反應選詞條時看不到剛剛發生什麼），下面換成「回到選擇」
      const back = h('button', { class: 'primary' }, t('回到選擇'));
      const peek = () => { tipDone('peek'); veil.hidden = true; autoB.hidden = nextB.hidden = true; ctrl.append(back); back.focus(); };
      back.addEventListener('click', () => { back.remove(); autoB.hidden = nextB.hidden = false; veil.hidden = false; (sheet.querySelector('.trait, .sheet > button') || back).focus(); });
      const choose = o => { veil.remove(); back.remove(); autoB.hidden = nextB.hidden = false; nextB.disabled = false; autoB.disabled = false; box.append(h('p', { class: 'picked' }, isTrait ? t('你選了詞條「{0}」', o.name) : t('你選了「{0}」', o.name))); put(life.choose(o.id), false); };
      const sheet = h('div', { class: 'sheet' }, h('div', { class: 'shead' }, h('h2', null, isTrait ? t('成為{0}：挑一個詞條', jobName(c.job)) : t('你要怎麼做？')), h('button', { class: 'peek', onclick: peek }, t('先看紀錄'))),
        isTrait ? h('p', { class: 'hint' }, t('這個職業專屬的詞條，三選一。')) : h('p', { class: 'q' }, box.lastChild ? box.lastChild.firstChild.textContent : ''),
        !tips.peek ? h('p', { class: 'coach' }, t('想先看看前面發生了什麼，可以按右上角「先看紀錄」，看完再按「回到選擇」。')) : null);
      c.options.forEach(o => sheet.append(isTrait ? traitCard(o, false, () => choose(o)) : h('button', { onclick: () => choose(o) }, o.name)));
      veil.addEventListener('click', e => { if (e.target === veil) peek(); }); // 點視窗外面也是先收起來
      veil.append(sheet); document.body.append(veil); (sheet.querySelector('.trait, .sheet > button') || sheet.querySelector('button')).focus();
    }
    function finish() {
      stopAuto();
      ctrl.replaceChildren(h('button', { class: 'primary', onclick: summary }, t('看這一輩子的總結')));
    }
    // 第一次玩：下面多一行操作說明，「過一年」按鈕會閃，按過就不再提示
    const coach = !tips.play ? h('p', { class: 'coach' }, t('按「過一年」或點紀錄往下過；「自動」會一直過到要你選擇才停。句子後面的綠字、紅字是這一句讓數值變了多少。')) : null;
    if (coach) nextB.classList.add('pulse');
    const firstStep = () => { if (!coach || tips.play) return; tipDone('play'); nextB.classList.remove('pulse'); setTimeout(() => coach.remove(), 8000); };
    nextB.addEventListener('click', firstStep); autoB.addEventListener('click', firstStep);
    nextB.addEventListener('click', step);
    log.addEventListener('click', step);
    autoB.addEventListener('click', () => { if (timer) return stopAuto(); autoB.textContent = t('停'); timer = setInterval(step, 650); });

    show(h('section', { class: 'screen play' }, h('div', { class: 'top' }, h('div', { class: 'who' }, ageB, badges), stats), log, coach, ctrl), false);
    put({ age: -1, lines: life.opening }, true);
  }

  // ---------- 總結 ----------
  const WRES = () => [t('沒達成'), t('差一點'), t('達成')];
  function summary() {
    const m = life.summary(), d = m.death, p = m.scoreParts;
    profile = eng.finish(profile, life); save(profile);
    const top = E.ALLOC.map(k => [k, m.hi[k]]).sort((a, b) => b[1] - a[1]).slice(0, 4).map(x => D.stats[x[0]] + ' ' + x[1]).join(t('、'));
    const next = h('div', null);
    show(h('section', { class: 'screen' },
      h('div', { class: 'verdict' }, h('small', null, t('享年 {0} 歲', m.age)), h('b', null, d.name, m.newDeath ? h('span', { class: 'new' }, t('新死法')) : null), h('p', null, d.text),
        m.title ? h('p', { class: 'epitaph' }, h('small', null, t('墓誌銘')), h('br'), t('「{0}」', m.title)) : null),
      m.wish ? h('div', { class: 'wishres r' + m.wish.res }, h('b', null, t('心願：{0}', m.wish.name), h('span', { class: 'wtag' }, WRES()[m.wish.res])), h('p', null, m.wish.text)) : null,
      h('div', { class: 'row' }, h('button', { class: 'primary', onclick: home }, t('再轉生一次')), h('button', { class: 'ghost', onclick: () => { if (window.wjEv) window.wjEv('share'); shareImg(m, top); } }, t('分享結果圖'))),
      next,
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
      h('p', { class: 'hint' }, t('你這一輩子留下的痕跡，下一次轉生也許會遇到。')),
      h('div', { class: 'stack push' }, h('button', { class: 'ghost', onclick: codex }, t('翻開死法圖鑑')))), true);
    if (window.wjEnd) window.wjEnd(next); else next.remove();   // 12-31 創意廣場的推薦卡（bar.js）；單獨開原型時沒有
  }

  // ---------- 結算分享圖（12-25 主人要的：給創作者／玩家截一張就能貼） ----------
  const CJK = '⺀-ヿ㐀-鿿豈-﫿＀-￯';
  const TOK = new RegExp('[' + CJK + ']|[^\\s' + CJK + ']+|\\s+', 'g'), NOHEAD = /^[、。，．,.!?！？」』）)〉》…ー:：;；]/;
  function drawCard(m, top) {
    const W = 1080, P = 88, IW = W - P * 2, cv = document.createElement('canvas'), x = cv.getContext('2d');
    // 字型照語言排：日文用日文字型（不然漢字是中文寫法）、韓文用韓文字型、簡中用簡中字型
    const lg = window.WJ_LANG || 'zh-Hant';
    const FS = { ja: ['"Noto Serif JP","Yu Mincho","YuMincho","Hiragino Mincho ProN","MS PMincho"', '"Noto Sans JP","Yu Gothic UI","Yu Gothic","Hiragino Sans","Meiryo"'],
      ko: ['"Noto Serif KR","Batang","AppleMyungjo"', '"Noto Sans KR","Malgun Gothic","Apple SD Gothic Neo"'],
      'zh-Hans': ['"Noto Serif SC","Source Han Serif SC","Songti SC","SimSun"', '"Noto Sans SC","PingFang SC","Microsoft YaHei"'] }[lg] || ['', ''];
    const SERIF = (FS[0] ? FS[0] + ',' : '') + '"Noto Serif TC","Source Han Serif TC","Songti TC","PMingLiU",serif';
    const SANS = (FS[1] ? FS[1] + ',' : '') + '"Noto Sans TC","PingFang TC","Microsoft JhengHei",system-ui,sans-serif';
    cv.lang = lg;
    const wrap = (s, font, maxW) => { // 中日一字一斷、英韓照單字斷；句號逗號不放行首
      x.font = font; const out = []; let line = '';
      for (const k of String(s).match(TOK) || []) {
        const tr = line + k;
        if (line.trim() && x.measureText(tr.trimEnd()).width > maxW && !NOHEAD.test(k)) { out.push(line.trimEnd()); line = /^\s+$/.test(k) ? '' : k; } else line = tr;
      }
      if (line.trim()) out.push(line.trim());
      return out;
    };
    const ops = []; let y = 0;
    const text = (s, size, o) => { o = o || {}; const font = (o.bold ? '700 ' : '') + size + 'px ' + (o.sans ? SANS : SERIF); const ls = wrap(s, font, o.w || IW); const lh = Math.round(size * (o.lh || 1.5));
      ls.forEach(l => { ops.push({ k: 't', s: l, font, c: o.c || '#2b2118', x: o.x || P, y: y + size }); y += lh; }); return ls.length; };
    y = 96; text(t('異世界人生重開模擬器'), 30, { sans: true, bold: true, c: '#a8322a' }); y += 26;
    text(t('享年 {0} 歲', m.age), 36, { c: '#7d6c56' }); y += 8;
    text(m.death.name, 76, { bold: true, lh: 1.3 }); y += 10;
    text(m.death.text, 38, { lh: 1.65 }); y += 14;
    if (m.title) { text(t('「{0}」', m.title), 40, { bold: true, c: '#a8322a', lh: 1.4 }); }
    y += 20;
    ops.push({ k: 'l', y }); y += 44;
    const row = (label, val) => { // 標籤太長（外語）就自己一行、值放下一行
      x.font = '26px ' + SANS; const lw = x.measureText(label).width, ls = lw > 210 ? Math.floor(26 * 210 / lw) : 26, long = ls < 19, y0 = y; // 稍長就縮字，太長才換行
      ops.push({ k: 't', s: label, font: (long ? 26 : ls) + 'px ' + SANS, c: '#7d6c56', x: P, y: y + 34 });
      if (long) { y += 44; text(val, 34, { lh: 1.5 }); } else { text(val, 34, { x: P + 230, w: IW - 230, lh: 1.5 }); y = Math.max(y, y0 + 52); }
      y += 10;
    };
    row(t('前世死因'), m.origin.name);
    row(t('職業經歷'), m.jobs.length ? m.jobs.map(jobName).join(' → ') : t('一輩子的平民'));
    row(t('最強的幾項'), top);
    if (m.wish) row(t('心願'), m.wish.name + t('（{0}）', WRES()[m.wish.res]));
    row(t('總評'), String(m.score));
    const best = moments.slice().sort((a, b) => a.w - b.w || b.grade - a.grade || a.age - b.age).slice(0, 3).sort((a, b) => a.age - b.age);
    if (best.length) {
      y += 20; ops.push({ k: 'l', y }); y += 44;
      text(t('這輩子的名場面'), 30, { sans: true, bold: true, c: '#a8322a' }); y += 10;
      best.forEach(b => { const y0 = y; ops.push({ k: 't', s: t('{0} 歲', b.age), font: '700 28px ' + SANS, c: b.grade >= 3 ? '#b06d12' : '#6a3d9f', x: P, y: y + 32 }); y = y0; text(b.text, 32, { x: P + 130, w: IW - 130, lh: 1.6 }); y += 18; });
    }
    y += 40; const FOOT = 150, H = Math.max(1080, y + FOOT);
    cv.width = W; cv.height = H;
    x.fillStyle = '#f4ecd8'; x.fillRect(0, 0, W, H);
    x.strokeStyle = '#cdbb96'; x.lineWidth = 3; x.strokeRect(30, 30, W - 60, H - 60 - FOOT + 30);
    for (const o of ops) {
      if (o.k === 'l') { x.fillStyle = '#cdbb96'; x.fillRect(P, o.y, IW, 2); continue; }
      x.font = o.font; x.fillStyle = o.c; x.fillText(o.s, o.x, o.y);
    }
    x.fillStyle = '#2b2118'; x.fillRect(0, H - FOOT, W, FOOT);
    x.fillStyle = '#f4ecd8'; x.font = '700 34px ' + SERIF; x.fillText(t('你的人生會怎麼過？'), P, H - FOOT / 2 + 12);
    x.font = '30px ' + SANS; x.textAlign = 'right'; x.fillStyle = '#eadfc3'; x.fillText('wujiegames.com/isekai', W - P, H - FOOT / 2 + 12); x.textAlign = 'left';
    return cv;
  }
  async function shareImg(m, top) {
    try { if (document.fonts && document.fonts.ready) await document.fonts.ready; } catch (e) { /* 沒有就用系統字 */ }
    const blob = await new Promise(r => drawCard(m, top).toBlob(r, 'image/png'));
    if (!blob) return;
    const name = 'isekai-life-' + m.age + '.png';
    const msg = t('我在異世界活了 {0} 歲，死因是「{1}」。', m.age, m.death.name) + ' https://wujiegames.com/isekai/';
    try { // 手機：叫出系統分享（可以直接丟到 LINE、X、IG）
      const file = new File([blob], name, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] }) && matchMedia('(pointer: coarse)').matches) { await navigator.share({ files: [file], text: msg }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    if (window.WJ && WJ.download) WJ.download(blob, name, 'image/png');
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
    if (window.WJ && WJ.toast) WJ.toast(t('結果圖已下載'));
  }

  // ---------- 死法圖鑑 ----------
  function codex() {
    const seenD = new Set(profile.deaths || []), seenO = new Set(profile.origins || []);
    // 12-26 沒收集的職業專屬死法給提示（條件寫 JOB?[職業] 的），玩家才知道要往哪個職業玩
    const hintOf = x => { const m = /JOBS?\?\[(\w+)\]/.exec(x.if || ''); return m ? t('提示：{0}的專屬死法', m[1] === 'none' ? t('一輩子的平民') : jobName(m[1])) : ''; };
    const item = (x, seen) => h('div', null, seen ? h('b', null, x.name) : h('b', { class: 'no' }, t('？？？')), seen ? h('br') : null, seen ? plain(x.text) : null,
      !seen && hintOf(x) ? h('span', { class: 'dexhint' }, hintOf(x)) : null);
    show(h('section', { class: 'screen' }, h('h2', null, t('死法圖鑑')),
      h('p', { class: 'hint' }, t('異世界的死法 {0} / {1}，前世死因 {2} / {3}。遇過一次就會登記。', seenD.size, D.deaths.length, seenO.size, D.origins.length)),
      h('h2', null, t('在異世界')), h('div', { class: 'codex' }, ...D.deaths.map(x => item(x, seenD.has(x.id)))),
      h('h2', null, t('前世')), h('div', { class: 'codex' }, ...D.origins.map(x => item(x, seenO.has(x.id)))),
      D.wishes ? h('h2', null, t('心願')) : null,
      D.wishes ? h('div', { class: 'codex' }, ...D.wishes.map(w => { const r = (profile.wishes || {})[w.id]; return h('div', null, h('b', { class: r && r.ok ? '' : 'no' }, w.name), h('br'), r ? t('許過 {0} 次，達成 {1} 次', r.n, r.ok) : t('還沒許過這個心願')); })) : null,
      h('div', { class: 'stack push' }, h('button', { class: 'primary', onclick: home }, t('回去')))), true);
  }

  home();
})();
