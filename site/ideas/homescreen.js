/* 首頁「加到手機主畫面」（12-31 主人要的，只有手機看得到）。
 * 分頁上方一條可以關掉的橫條（按過或關掉就不再出現，記在 wj_a2hs）＋頁尾一個固定連結。
 * Android Chrome 會給安裝事件 → 直接跳系統視窗；其他瀏覽器沒有這種功能，改成教使用者自己按；LINE、FB 這類內建瀏覽器先請他換瀏覽器。
 * 圖示和名稱在 manifest.webmanifest；display 用 minimal-ui 是為了留著上一頁按鈕（作品是一頁一頁的網頁，不是單頁 App）。
 * 五語直接寫在這裡，不進字典（extract.py 不掃這個檔）。改這個檔要升首頁的 homescreen.js?v= */
(() => {
  'use strict';
  const phone = matchMedia('(pointer:coarse)').matches && Math.min(screen.width, screen.height) < 600;
  const installed = navigator.standalone || ['standalone', 'minimal-ui', 'fullscreen'].some((m) => matchMedia(`(display-mode:${m})`).matches);
  if (!phone || installed) return;
  const ALL = {
    'zh-Hant': { t: '把無界放到手機主畫面', s: '下次點圖示就能開', add: '加入', x: '不用了', foot: '加到手機主畫面', h: '加到主畫面', ok: '知道了',
      ios: ['點瀏覽器的分享按鈕（方框加向上箭頭）。找不到的話，先點「⋯」選單。', '往下滑，選「加入主畫面」。', '按右上角的按鈕完成。'],
      and: ['點瀏覽器的選單按鈕（通常是「⋮」）。', '選「新增至主畫面」或「安裝應用程式」，每支手機的字會有一點不同。', '按「新增」或「安裝」完成。'],
      app: ['你現在用的是其他 App 內建的瀏覽器，這裡沒辦法加。', '打開右上角或右下角的選單，選「用瀏覽器開啟」。', '在瀏覽器裡再按一次「加到手機主畫面」。'] },
    'zh-Hans': { t: '把无界放到手机主屏幕', s: '下次点图标就能打开', add: '添加', x: '不用了', foot: '添加到手机主屏幕', h: '添加到主屏幕', ok: '知道了',
      ios: ['点浏览器的分享按钮（方框加向上箭头）。找不到的话，先点“⋯”菜单。', '往下滑，选“添加到主屏幕”。', '按右上角的按钮完成。'],
      and: ['点浏览器的菜单按钮（通常是“⋮”）。', '选“添加到主屏幕”或“安装应用”，每部手机的文字会略有不同。', '按“添加”或“安装”完成。'],
      app: ['你现在用的是其他 App 内置的浏览器，这里没办法添加。', '打开右上角或右下角的菜单，选“在浏览器中打开”。', '在浏览器里再按一次“添加到手机主屏幕”。'] },
    en: { t: 'Put Wujie on your home screen', s: 'Open it with one tap next time', add: 'Add', x: 'No thanks', foot: 'Add to home screen', h: 'Add to home screen', ok: 'Got it',
      ios: ['Tap your browser\'s Share button (a square with an up arrow). If you don\'t see it, open the "⋯" menu first.', 'Scroll down and choose "Add to Home Screen".', 'Tap the button in the top right to finish.'],
      and: ['Open your browser\'s menu (usually "⋮").', 'Choose "Add to Home screen" or "Install app". The wording varies a little between phones.', 'Tap "Add" or "Install" to finish.'],
      app: ['You\'re in another app\'s built-in browser, which can\'t do this.', 'Open the menu in a corner of the screen and choose "Open in browser".', 'Then tap "Add to home screen" again there.'] },
    ja: { t: '無界をホーム画面に追加', s: '次からはアイコンですぐ開けます', add: '追加', x: '今はしない', foot: 'ホーム画面に追加', h: 'ホーム画面に追加', ok: 'OK',
      ios: ['ブラウザの共有ボタン（四角に上向き矢印）をタップします。見つからないときは、先に「⋯」メニューを開いてください。', '下にスクロールして「ホーム画面に追加」を選びます。', '右上のボタンを押して完了です。'],
      and: ['ブラウザのメニュー（多くは「⋮」）を開きます。', '「ホーム画面に追加」または「アプリをインストール」を選びます。表示は機種によって少し違います。', '「追加」または「インストール」を押して完了です。'],
      app: ['今は別のアプリの内蔵ブラウザで開いているため、追加できません。', '画面の端にあるメニューから「ブラウザで開く」を選びます。', 'ブラウザでもう一度「ホーム画面に追加」を押してください。'] },
    ko: { t: '무계를 홈 화면에 추가하기', s: '다음부터 아이콘으로 바로 열어요', add: '추가', x: '괜찮아요', foot: '홈 화면에 추가', h: '홈 화면에 추가', ok: '확인',
      ios: ['브라우저의 공유 버튼(네모에 위쪽 화살표)을 눌러요. 안 보이면 먼저 "⋯" 메뉴를 열어요.', '아래로 내려 "홈 화면에 추가"를 골라요.', '오른쪽 위 버튼을 누르면 끝나요.'],
      and: ['브라우저 메뉴(보통 "⋮")를 열어요.', '"홈 화면에 추가" 또는 "앱 설치"를 골라요. 휴대폰마다 문구가 조금 달라요.', '"추가" 또는 "설치"를 누르면 끝나요.'],
      app: ['지금은 다른 앱에 들어 있는 브라우저라서 추가할 수 없어요.', '화면 구석의 메뉴에서 "브라우저에서 열기"를 골라요.', '브라우저에서 "홈 화면에 추가"를 다시 눌러 주세요.'] },
  };
  const T = ALL[window.WJ_LANG] || ALL['zh-Hant'], UA = navigator.userAgent;
  const how = /Line\/|FBAN|FBAV|FB_IAB|Instagram|Barcelona|MicroMessenger|Twitter|TikTok|BytedanceWebview|; wv\)/i.test(UA) ? T.app : /iPhone|iPad|iPod/.test(UA) ? T.ios : T.and;
  const seen = () => { try { return localStorage.getItem('wj_a2hs'); } catch (e) { return ''; } };
  const css = document.createElement('style');
  css.textContent = `#a2hs{display:flex;align-items:center;gap:10px;margin:0 0 14px;padding:8px 6px 8px 10px;background:var(--surface);border:1px solid var(--line);border-radius:12px}
    #a2hs img{width:40px;height:40px;border-radius:8px;flex:none}
    #a2hs p{margin:0;flex:1;min-width:0;line-height:1.35;font-size:14.5px;font-weight:700;color:var(--ink)}#a2hs small{display:block;font-size:12.5px;font-weight:400;color:var(--muted)}
    #a2hs button{flex:none;border:0;min-height:44px;font:inherit;font-size:14.5px;font-weight:800;cursor:pointer}
    #a2hs [data-k=add]{background:var(--fill,#c79743);color:#1a1206;border-radius:999px;padding:0 16px}
    #a2hs [data-k=x]{background:none;color:var(--muted);width:36px;padding:0;font-size:20px;font-weight:400}
    #a2foot{background:none;border:0;padding:6px 0;min-height:0;font:inherit;color:inherit;text-decoration:underline;cursor:pointer}
    .a2how ol{margin:0;padding:16px 20px 4px 40px;overflow:auto}.a2how li{margin:0 0 12px;line-height:1.6;font-size:16px;color:var(--ink)}
    .a2how [data-k=ok]{margin:4px 16px 16px;min-height:48px;border:0;border-radius:12px;background:var(--fill,#c79743);color:#1a1206;font:inherit;font-weight:800;cursor:pointer}`;
  document.head.appendChild(css);
  let ev = null, bar = null;
  const done = () => { try { localStorage.setItem('wj_a2hs', '1'); } catch (e) {} if (bar) bar.remove(); bar = null; };
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); ev = e; });
  addEventListener('appinstalled', done);
  function guide() {
    const back = document.activeElement, m = document.createElement('div');
    m.className = 'sheet a2how'; m.setAttribute('translate', 'no');
    m.innerHTML = `<div class="sheet-in" role="dialog" aria-modal="true" aria-label="${T.h}"><div class="sheet-h"><b>${T.h}</b></div><ol>${how.map((x) => `<li>${x}</li>`).join('')}</ol><button type="button" data-k="ok">${T.ok}</button></div>`;
    const close = () => { m.remove(); removeEventListener('keydown', key); if (back && back.isConnected) back.focus(); };
    const key = (e) => { if (e.key === 'Escape') close(); };
    m.addEventListener('click', (e) => { if (e.target === m || e.target.dataset.k === 'ok') { close(); if (how !== T.app) done(); } });
    addEventListener('keydown', key);
    document.body.appendChild(m); m.querySelector('[data-k=ok]').focus();
  }
  async function add() {
    if (!ev) return guide();
    const e = ev; ev = null;   // 同一個事件只能叫一次
    try { await e.prompt(); if ((await e.userChoice).outcome === 'accepted') done(); } catch (er) { guide(); }
  }
  const tabs = document.querySelector('.mainc .tabs'), foot = document.querySelector('footer .wrap');
  if (tabs && !seen()) {
    bar = document.createElement('div'); bar.id = 'a2hs'; bar.setAttribute('translate', 'no');
    bar.innerHTML = `<img src="/intro/ideas/icon/favicon-192.png?v=2" width="40" height="40" alt=""><p>${T.t}<small>${T.s}</small></p><button type="button" data-k="add">${T.add}</button><button type="button" data-k="x" aria-label="${T.x}">×</button>`;
    bar.addEventListener('click', (e) => { const k = e.target.dataset.k; if (k === 'add') add(); else if (k === 'x') done(); });
    tabs.before(bar);
  }
  if (foot) {
    const b = document.createElement('button'); b.type = 'button'; b.id = 'a2foot'; b.textContent = T.foot; b.setAttribute('translate', 'no'); b.onclick = add;
    foot.append('・', b);
  }
})();
