/* 無界共用庫・基礎包（window.WJ）：提示訊息、複製、下載、選檔／拖放、文字跳脫、本機小存檔。
   全部在瀏覽器裡跑，不連任何伺服器；不需要任何樣式檔（提示訊息的樣式自己帶）。
   用法與規則：wujie-site\ideas\lib\LIBRARY.md；測試：node wujie-site\shared_lib\test_lib.mjs */
(() => {
  'use strict';
  const WJ = window.WJ = window.WJ || {};

  /** 多語：頁面有載 i18n.js 就走字典，沒有就原文（{0}{1} 會代入後面的參數） */
  const T = (k, ...a) => (window.wjT ? window.wjT(k, ...a) : k.replace(/\{(\d+)\}/g, (_, i) => (a[i] === undefined ? '' : String(a[i]))));
  const $ = (s, r = document) => r.querySelector(s);
  const num = (n) => Number(n).toLocaleString('en-US');

  /** 把使用者輸入的文字放進 innerHTML 之前一定要過這個 */
  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ESC[c]);

  /** 畫面下方的提示訊息；ms＝停留毫秒 */
  let tEl = null, tTimer = 0;
  function toast(msg, ms = 1800) {
    if (!tEl) {
      const st = document.createElement('style');
      st.textContent = '.wj-toast{position:fixed;left:50%;bottom:calc(72px + env(safe-area-inset-bottom));transform:translateX(-50%);max-width:88vw;text-align:center;background:#181512;color:#fff;border:1px solid var(--accent,#d9a441);border-radius:12px;padding:10px 14px;font-size:14px;line-height:1.4;z-index:9999;pointer-events:none}.wj-toast[hidden]{display:none}';
      document.head.appendChild(st);
      tEl = document.createElement('div'); tEl.className = 'wj-toast'; tEl.setAttribute('role', 'status');
      document.body.appendChild(tEl);
    }
    tEl.textContent = String(msg); tEl.hidden = false;
    clearTimeout(tTimer); tTimer = setTimeout(() => { tEl.hidden = true; }, ms);
  }

  /** 複製文字；成功回 true。quiet＝不跳提示 */
  async function copy(text, quiet = false) {
    if (!text) { if (!quiet) toast(T('沒有內容可以複製')); return false; }
    let ok = true;
    try { await navigator.clipboard.writeText(text); }
    catch (e) {   // 舊瀏覽器、非 https
      const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { ok = document.execCommand('copy') !== false; } catch (e2) { ok = false; }
      ta.remove();
    }
    if (ok && !quiet) toast(T('已複製'));
    return ok;
  }

  /** 下載一個已經有的網址（blob: 或 data:） */
  function downloadUrl(url, name) {
    const a = document.createElement('a'); a.href = url; a.download = name || 'download';
    a.style.display = 'none'; document.body.appendChild(a); a.click(); a.remove();
  }
  /** 下載：data 可以是文字、Blob、ArrayBuffer、Uint8Array。type 只在不是 Blob 時用。
      給 Excel 開的 CSV 自己在文字前面加 '﻿'。 */
  function download(data, name, type) {
    const blob = (typeof Blob !== 'undefined' && data instanceof Blob) ? data
      : new Blob([data], { type: type || (typeof data === 'string' ? 'text/plain;charset=utf-8' : 'application/octet-stream') });
    const url = URL.createObjectURL(blob);
    downloadUrl(url, name);
    setTimeout(() => URL.revokeObjectURL(url), 30000);   // 大檔在 Safari 要一點時間才開始存
    return blob.size;
  }

  /** 跳出選檔視窗；回傳 Promise<File[]>（取消＝空陣列）。opt：{ accept:'image/*', multiple:true } */
  function pickFile(opt = {}) {
    return new Promise((resolve) => {
      const inp = document.createElement('input'); inp.type = 'file';
      if (opt.accept) inp.accept = opt.accept;
      if (opt.multiple) inp.multiple = true;
      inp.style.display = 'none'; document.body.appendChild(inp);
      const done = (list) => { inp.remove(); resolve(Array.from(list || [])); };
      inp.addEventListener('change', () => done(inp.files));
      inp.addEventListener('cancel', () => done([]));
      inp.click();
    });
  }

  /** 讓一個區塊可以拖檔案進來；拖在上面時會加 class「wj-drag」。回傳取消用的函式 */
  function onDrop(el, cb) {
    let depth = 0;
    const hasFiles = (e) => !!e.dataTransfer && Array.from(e.dataTransfer.types || []).includes('Files');
    const over = (e) => { if (hasFiles(e)) e.preventDefault(); };
    const enter = (e) => { if (!hasFiles(e)) return; e.preventDefault(); depth++; el.classList.add('wj-drag'); };
    const leave = () => { depth = Math.max(0, depth - 1); if (!depth) el.classList.remove('wj-drag'); };
    const drop = (e) => {
      if (!hasFiles(e)) return;
      e.preventDefault(); depth = 0; el.classList.remove('wj-drag');
      const files = Array.from(e.dataTransfer.files || []);
      if (files.length) cb(files);
    };
    el.addEventListener('dragover', over); el.addEventListener('dragenter', enter);
    el.addEventListener('dragleave', leave); el.addEventListener('drop', drop);
    return () => {
      el.removeEventListener('dragover', over); el.removeEventListener('dragenter', enter);
      el.removeEventListener('dragleave', leave); el.removeEventListener('drop', drop);
    };
  }

  /** 本機小存檔（只存在這台瀏覽器）。ns＝作品 id，避免不同作品的 key 撞在一起。值會轉 JSON。
      無痕模式或空間滿了不會丟錯：get 回預設值、set 回 false。
      shortcut: 沒有版本升級、防竄改、存檔碼；遊戲進度要這些時改用引擎 wujie_engine\wj\save.js 的做法（第二批）。 */
  function store(ns) {
    const key = (k) => ns + ':' + k;
    return {
      get(k, d = null) { try { const v = localStorage.getItem(key(k)); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
      set(k, v) { try { localStorage.setItem(key(k), JSON.stringify(v)); return true; } catch (e) { return false; } },
      del(k) { try { localStorage.removeItem(key(k)); } catch (e) {} },
    };
  }

  Object.assign(WJ, { T, $, num, esc, toast, copy, download, downloadUrl, pickFile, onDrop, store });
})();
