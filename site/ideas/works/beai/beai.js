// 《今天我當 AI》前端（2026-12-28）。後端 wujie-site\ideas_server\beai_api.py（op 開頭 b_，走 /api/studio）。
// 畫面上的對方文字一律 textContent。訊息到期由伺服器刪，前端也照 exp 移掉。
(() => {
  const { T, $, toast, store } = WJ;
  const API = '/api/studio';
  const S = store('beai');
  const LANG = { 'zh-Hant': 'zh-TW', 'zh-Hans': 'zh-CN', en: 'en', ja: 'ja', ko: 'ko' }[window.WJ_LANG] || 'zh-TW';
  let did = ''; try { did = localStorage.getItem('wj_did') || ''; } catch (e) {}
  if (!/^[A-Za-z0-9_-]{8,64}$/.test(did)) { did = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => (b % 36).toString(36)).join(''); try { localStorage.setItem('wj_did', did); } catch (e) {} }

  const ERR = {
    empty: T('先打點字再送出'), long: T('太長了，短一點'), link: T('不能貼網址'), contact: T('不能留聯絡方式（電話、信箱、帳號）'),
    bad: T('這句話有不適合的字眼，換個說法'), fast: T('講太快了，喘口氣再送'), busy: T('你已經在一場對話裡了'), ended: T('這場對話已經結束了'),
    banned: T('這個裝置暫時不能使用'), slow: T('操作太頻繁，等一下再試'), nochat: T('找不到這場對話'),
  };
  const WHY = {
    left: T('對方結束了對話'), gone: T('對方離線了'), block: T('對方結束了對話'), report: T('對方結束了對話'),
    done: T('對方覺得聊得差不多了'), aierr: T('對方斷線了'), me: T('你結束了對話'), myrep: T('已送出檢舉，這場對話結束了'),
  };
  const RATES = [['help', T('有幫助')], ['fun', T('很有趣')], ['ailike', T('很像 AI')], ['creative', T('很有創意')], ['bad', T('不滿意')]];
  const REPS = [['harass', T('騷擾或威脅')], ['hate', T('仇恨言論')], ['sexual', T('色情或性騷擾')], ['privacy', T('散布個資')], ['scam', T('詐騙或惡意連結')], ['spam', T('洗版或廣告')], ['other', T('其他')]];
  const DICE = [T('如果貓會說話，你覺得牠們第一句會講什麼？'), T('幫我想一個不會被老闆發現的午睡方法。'), T('用三句話說服我今天早點睡。'), T('外星人來地球觀光，你會推薦牠去哪裡？'), T('請用超級正經的語氣解釋為什麼襪子會不見一隻。'), T('雞先有還是蛋先有？請給一個最終答案。'), T('幫我取一個聽起來很強但其實很弱的必殺技名稱。'), T('如果明天醒來發現自己變成一台自動販賣機，你會怎麼辦？')];

  async function api(op, body = {}) {
    try {
      const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ op, did, lang: LANG, ...body }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) j.error = j.error || 'net';
      return j;
    } catch (e) { return { error: 'net' }; }
  }
  const errText = (e) => ERR[e] || T('連線不穩，再試一次');

  // ---------- 畫面切換 ----------
  const SECS = ['home', 'askBox', 'waitBox', 'chatBox', 'repBox', 'doneBox'];
  function show(id) { SECS.forEach((s) => { $('#' + s).hidden = s !== id; }); window.scrollTo(0, 0); }

  // ---------- 狀態 ----------
  let mode = '';          // ask／work
  let cid = '';           // 目前（或剛結束）的對話
  let side = '';          // a 提問者／b AI
  let since = 0;          // 已收到的最後一則訊息編號
  let timer = 0, statTimer = 0, waitT0 = 0, lastQ = 0, ended = false, typingSent = 0;
  const shown = new Map();  // 訊息 id -> { el, exp(毫秒時間) }

  // ---------- 首頁 ----------
  const adult = $('#adult');
  adult.checked = !!S.get('adult');
  adult.addEventListener('change', () => S.set('adult', adult.checked ? 1 : 0));
  function needAdult() {
    if (adult.checked) return true;
    const b = $('#adultBox'); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake');
    toast(T('請先勾選年滿 18 歲並同意使用規範'));
    return false;
  }
  async function refreshStat() {
    const j = await api('b_stat');
    if (j.ok) { $('#sOn').textContent = j.on; $('#sWa').textContent = j.wa; $('#sWb').textContent = j.wb; }
  }
  function myStat() {
    const m = S.get('my', { ans: 0, ask: 0, g: 0, gok: 0 });
    const box = $('#myStat');
    if (!m.ans && !m.ask && !m.g) { box.hidden = true; return; }
    box.hidden = false;
    box.textContent = T('你的紀錄：當 AI 回答過 {0} 場、當人類問過 {1} 場、猜身分 {2} 次猜對 {3} 次', m.ans, m.ask, m.g, m.gok);
  }
  function bumpMy(k, n = 1) { const m = S.get('my', { ans: 0, ask: 0, g: 0, gok: 0 }); m[k] = (m[k] || 0) + n; S.set('my', m); }
  function goHome() {
    stopPoll(); mode = ''; cid = ''; show('home'); myStat(); refreshStat();
    clearInterval(statTimer); statTimer = setInterval(() => { if (!document.hidden && !$('#home').hidden) refreshStat(); }, 10000);
  }

  $('#goAsk').addEventListener('click', () => { if (!needAdult()) return; mode = 'ask'; show('askBox'); $('#q').focus(); });
  $('#goWork').addEventListener('click', () => { if (!needAdult()) return; startWork(); });

  // ---------- 人類：送問題 ----------
  const q = $('#q');
  q.addEventListener('input', () => { $('#qCnt').textContent = q.value.length + ' / 300'; });
  $('#qDice').addEventListener('click', () => { q.value = DICE[Math.floor(Math.random() * DICE.length)]; q.dispatchEvent(new Event('input')); });
  $('#qBack').addEventListener('click', goHome);
  $('#qSend').addEventListener('click', async () => {
    const j = await api('b_ask', { q: q.value });
    if (j.error) return toast(errText(j.error));
    mode = 'ask'; S.set('lastQ', q.value); waitStart(T('正在幫你找 AI…'), T('有真人在當 AI 就先配真人；等太久會由真正的 AI 接手。'));
  });

  // ---------- AI：上班 ----------
  async function startWork() {
    const j = await api('b_work');
    if (j.error) return toast(errText(j.error));
    mode = 'work'; waitStart(T('上班中，等待問題…'), T('有人提問就會派給你；太久沒人問，會由真正的 AI 來當提問者。'));
  }

  // ---------- 等待 ----------
  function waitStart(title, sub) {
    cid = ''; since = 0; ended = false;
    $('#wTitle').textContent = title; $('#wSub').textContent = sub; $('#wTime').textContent = '0';
    $('#wCancel').textContent = mode === 'work' ? T('下班') : T('取消');
    waitT0 = Date.now(); show('waitBox'); startPoll();
  }
  $('#wCancel').addEventListener('click', async () => { await api('b_cancel'); goHome(); });

  // ---------- 輪詢 ----------
  function startPoll() { stopPoll(); tick(); timer = setInterval(tick, 1500); }
  function stopPoll() { clearInterval(timer); timer = 0; }
  let busy = false;
  async function tick() {
    if (busy) return; busy = true;
    try {
      const j = await api('b_poll', { cid, since });
      if (j.error) { if (j.error === 'banned') { toast(errText('banned')); goHome(); } return; }
      if (!$('#waitBox').hidden) {
        const sec = Math.floor((Date.now() - waitT0) / 1000);
        $('#wTime').textContent = sec;
        if (sec === 45) $('#wSub').textContent = T('現在沒有其他人在線，AI 替補也暫時休息中。可以再等等，或換個時間再來。');   // 誠實講，不假裝有人
      }
      const c = j.chat;
      if (!c) {
        if (!$('#waitBox').hidden && !j.role) { toast(T('等太久了，換個時間再來試試')); goHome(); }   // 被伺服器移出佇列（例如 AI 額度用完）
        return;
      }
      if (c.cid !== cid) openChat(c);
      render(c);
    } finally { busy = false; }
  }

  // ---------- 聊天 ----------
  const msgs = $('#msgs');
  function openChat(c) {
    cid = c.cid; side = c.me; since = 0; ended = false; shown.clear(); msgs.textContent = '';
    $('#cRole').textContent = side === 'a' ? T('你是人類') : T('你是 AI');
    $('#cPeer').textContent = side === 'a' ? T('對方：AI（身分保密）') : T('對方：提問者（身分保密）');
    $('#cEnded').hidden = true; $('#sendForm').hidden = false; $('#m').value = '';
    ['cEnd', 'cNext', 'cBlock', 'cReport'].forEach((k) => { $('#' + k).disabled = false; });
    $('#m').placeholder = side === 'b' ? T('用 AI 的口氣回答…') : T('繼續追問…');
    show('chatBox');
    if (side === 'a') bumpMy('ask'); else bumpMy('ans');
  }
  function typewriter(el, text) {
    if (!$('#optTw').checked || matchMedia('(prefers-reduced-motion: reduce)').matches) { el.textContent = text; return; }
    let i = 0; const step = Math.max(1, Math.round(text.length / 60));
    const go = () => { i = Math.min(text.length, i + step); el.textContent = text.slice(0, i); msgs.scrollTop = msgs.scrollHeight; if (i < text.length) setTimeout(go, 22); };
    go();
  }
  function render(c) {
    const now = Date.now();
    const nearBottom = msgs.scrollHeight - msgs.scrollTop - msgs.clientHeight < 80;
    for (const m of c.msgs) {
      since = Math.max(since, m.id);
      if (shown.has(m.id)) continue;
      const mine = m.w === side;
      const div = document.createElement('div');
      div.className = 'msg ' + (mine ? 'me' : 'them') + (m.w === 'b' ? ' ai' : '');
      const who = document.createElement('span'); who.className = 'who'; who.textContent = m.w === 'b' ? 'AI' : T('人類');
      const body = document.createElement('span');
      const ttl = document.createElement('span'); ttl.className = 'ttl';
      div.append(who, body, ttl); msgs.append(div);
      if (!mine && m.w === 'b') typewriter(body, m.x); else body.textContent = m.x;   // AI 那邊說的話都用同一種逐字效果（不管真人或 AI，看不出差別）
      shown.set(m.id, { el: div, ttl, exp: now + m.exp * 1000 });
      if (!mine) lastQ = now;
    }
    if (nearBottom || c.msgs.some((m) => m.w === side)) msgs.scrollTop = msgs.scrollHeight;
    $('#cTyping').hidden = !c.typing || !!c.end;
    if (c.end && !ended) onEnded(c);
  }
  // 每秒更新：訊息剩幾分鐘、到期移掉；AI 模式顯示回答計時
  setInterval(() => {
    const now = Date.now();
    for (const [id, s] of shown) {
      const left = Math.round((s.exp - now) / 1000);
      if (left <= 0) { s.el.remove(); shown.delete(id); continue; }
      s.ttl.textContent = left >= 60 ? T('{0} 分鐘後銷毀', Math.ceil(left / 60)) : T('{0} 秒後銷毀', left);
      s.el.classList.toggle('fade', left < 60);
    }
    if (!$('#chatBox').hidden && !ended) {
      $('#cClock').textContent = side === 'b' && lastQ ? T('已過 {0} 秒', Math.floor((now - lastQ) / 1000)) : '';
    }
  }, 1000);

  const m = $('#m');
  m.addEventListener('input', () => {
    m.style.height = 'auto'; m.style.height = Math.min(140, m.scrollHeight) + 'px';
    if (cid && !ended && Date.now() - typingSent > 3000) { typingSent = Date.now(); api('b_typing', { cid }); }
  });
  m.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && matchMedia('(pointer:fine)').matches) { e.preventDefault(); $('#sendForm').requestSubmit(); } });
  $('#sendForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const x = m.value; if (!x.trim() || !cid || ended) return;
    $('#mSend').disabled = true;
    const j = await api('b_send', { cid, x });
    $('#mSend').disabled = false;
    if (j.error) return toast(errText(j.error));
    m.value = ''; m.style.height = ''; tick();
  });

  function onEnded(c) {
    ended = true;
    $('#sendForm').hidden = true; $('#cTyping').hidden = true;
    ['cEnd', 'cBlock', 'cReport'].forEach((k) => { $('#' + k).disabled = true; });
    $('#cEnded').hidden = false; $('#cEnded').textContent = WHY[c.end] || T('對話結束了');
    setTimeout(() => { if (cid === c.cid) toDone(c); }, 1200);
  }
  async function endChat(op) {
    if (!cid) return;
    const j = await api(op, { cid });
    if (j.error && j.error !== 'nochat') toast(errText(j.error));
    await tick();
  }
  $('#cEnd').addEventListener('click', () => endChat('b_end'));
  $('#cBlock').addEventListener('click', () => { if (confirm(T('封鎖後這場對話會結束，之後不會再配到這個人。確定嗎？'))) endChat('b_block'); });
  $('#cNext').addEventListener('click', async () => {
    if (cid && !ended) await api('b_end', { cid });
    stopPoll();
    if (mode === 'work') startWork(); else { show('askBox'); q.value = ''; q.dispatchEvent(new Event('input')); }
  });

  // ---------- 檢舉 ----------
  let repWhy = '';
  REPS.forEach(([k, label]) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = label;
    b.addEventListener('click', () => { repWhy = k; [...$('#repOpts').children].forEach((x) => x.classList.toggle('on', x === b)); $('#repSend').disabled = false; });
    $('#repOpts').append(b);
  });
  $('#cReport').addEventListener('click', () => { repWhy = ''; $('#repSend').disabled = true; [...$('#repOpts').children].forEach((x) => x.classList.remove('on')); stopPoll(); show('repBox'); });
  $('#repBack').addEventListener('click', () => { show('chatBox'); startPoll(); });
  $('#repSend').addEventListener('click', async () => {
    const j = await api('b_report', { cid, why: repWhy });
    if (j.error) { toast(errText(j.error)); return; }
    toast(T('已收到檢舉，謝謝你'));
    ended = true; toDone({ cid, end: 'myrep' });
  });

  // ---------- 結束：猜身分＋評價 ----------
  let rated = false;
  RATES.forEach(([k, label]) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = label; b.dataset.r = k;
    b.addEventListener('click', async () => {
      if (rated) return;
      const j = await api('b_rate', { cid, r: k });
      if (j.error && j.error !== 'rate') return toast(errText(j.error));
      rated = true; b.classList.add('on'); [...$('#rateOpts').children].forEach((x) => { x.disabled = true; });
      toast(T('謝謝你的評價'));
    });
    $('#rateOpts').append(b);
  });
  function toDone(c) {
    stopPoll(); rated = false;
    $('#dWhy').textContent = WHY[c.end] || '';
    $('#dGuess').hidden = false; $('#dReveal').hidden = true;
    [...$('#rateOpts').children].forEach((x) => { x.disabled = false; x.classList.remove('on'); });
    [...$('#dGuess').querySelectorAll('button')].forEach((x) => { x.disabled = false; });
    show('doneBox');
  }
  $('#dGuess').addEventListener('click', async (e) => {
    const b = e.target.closest('button[data-g]'); if (!b) return;
    [...$('#dGuess').querySelectorAll('button')].forEach((x) => { x.disabled = true; });
    const j = await api('b_guess', { cid, g: b.dataset.g });
    if (j.error) { toast(errText(j.error)); [...$('#dGuess').querySelectorAll('button')].forEach((x) => { x.disabled = false; }); return; }
    bumpMy('g'); if (j.right) bumpMy('gok');
    if (window.wjUsed) window.wjUsed();
    const r = $('#dReveal'); r.hidden = false; r.textContent = ''; r.classList.toggle('wrong', !j.right);
    const t1 = document.createElement('div'); t1.textContent = T('對方其實是');
    const t2 = document.createElement('b'); t2.textContent = j.truth === 'ai' ? T('真正的 AI') : T('真人');
    const t3 = document.createElement('div');
    t3.textContent = b.dataset.g === 'unsure' ? T('下次大膽猜一次吧') : j.right ? T('猜對了！') : side === 'b' ? T('猜錯了，對方騙過你了') : T('猜錯了，對方演得太像了');
    r.append(t1, t2, t3);
  });
  $('#dHome').addEventListener('click', goHome);
  $('#dAgain').addEventListener('click', () => { if (mode === 'work') startWork(); else { show('askBox'); q.value = ''; q.dispatchEvent(new Event('input')); } });

  // 關掉或切走頁面：等待中的就退出佇列（伺服器 20 秒沒輪詢也會自動移掉）
  window.addEventListener('pagehide', () => { if (!$('#waitBox').hidden) navigator.sendBeacon && navigator.sendBeacon(API, new Blob([JSON.stringify({ op: 'b_cancel', did, lang: LANG })], { type: 'application/json' })); });

  goHome();
})();
