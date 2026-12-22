/* 無界免費工具箱：共用小函式（每個工具頁先載這個）。全部在瀏覽器裡跑，不連任何伺服器。 */
window.WJK = (() => {
  'use strict';
  const T = (k, ...a) => (window.wjT ? window.wjT(k, ...a) : k.replace(/\{(\d+)\}/g, (_, i) => (a[i] === undefined ? '' : String(a[i]))));
  const $ = (s, r = document) => r.querySelector(s);
  let tt;
  function toast(msg, ms = 1800) {
    let t = $('.toast');
    if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = msg; t.hidden = false; clearTimeout(tt); tt = setTimeout(() => { t.hidden = true; }, ms);
  }
  async function copy(text) {
    if (!text) { toast(T('沒有內容可以複製')); return; }
    try { await navigator.clipboard.writeText(text); }
    catch (e) {   // 舊瀏覽器、非 https
      const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (e2) {} ta.remove();
    }
    toast(T('已複製'));
  }
  const store = {   // 只存在這台瀏覽器
    get: (k, d = '') => { try { const v = localStorage.getItem('wjt_' + k); return v === null ? d : v; } catch (e) { return d; } },
    set: (k, v) => { try { localStorage.setItem('wjt_' + k, v); } catch (e) {} },
  };
  const num = (n) => Number(n).toLocaleString('en-US');
  return { T, $, toast, copy, store, num };
})();
