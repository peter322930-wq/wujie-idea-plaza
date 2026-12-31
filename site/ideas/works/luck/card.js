/* 《運氣守恆》分享卡：1080×1350 PNG，全部在瀏覽器裡畫，不上傳 */
(() => {
  'use strict';
  const W = 1080, H = 1350, M = 84, F = ({ ja: '"Noto Sans JP","Hiragino Sans","Yu Gothic UI",', ko: '"Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",', 'zh-Hans': '"Noto Sans SC","PingFang SC","Microsoft YaHei",' }[window.WJ_LANG] || '') + '"Noto Sans TC","PingFang TC","Microsoft JhengHei",system-ui,sans-serif';
  const loadImg = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
  /** 依寬度斷行（中文逐字，英文單字不切開；標點不放行首） */
  function lines(g, s, max) {
    const out = []; let cur = '';
    for (const p of s.match(/[A-Za-z0-9'’.,!?:;-]+|[가-힣0-9.,!?]+|\s+|[^\s]/g) || []) {
      if (cur && g.measureText(cur + p).width > max && !/^[，。、！？：；」』）]$/.test(p)) { out.push(cur.trim()); cur = p; } else cur += p;
    }
    if (cur.trim()) out.push(cur.trim());
    return out;
  }
  /** 標題：在逗號斷行最好讀；放不下再縮小 */
  function titleLines(g, s, max) {
    for (let size = 104; size >= 56; size -= 4) {
      g.font = `900 ${size}px ${F}`;
      const parts = s.split(/(?<=，)/), l = parts.length > 1 && parts.every((p) => g.measureText(p).width <= max) && g.measureText(s).width > max ? parts : lines(g, s, max);
      if (l.length <= 2 && !(l.length === 2 && l[1].length < 3) && l.every((x) => g.measureText(x).width <= max)) return { size, l };
    }
    return { size: 56, l: lines(g, s, max).slice(0, 3) };
  }
  async function make(d, T) {
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    g.fillStyle = '#110d0a'; g.fillRect(0, 0, W, H);
    const mark = await loadImg('/intro/ideas/icon/mark.svg'); if (mark) g.drawImage(mark, M, 74, 75, 70);
    g.textBaseline = 'alphabetic'; g.fillStyle = '#c69743'; g.font = `800 40px ${F}`; g.fillText(T('運氣守恆'), M + 96, 106);
    g.fillStyle = '#9b9388'; g.font = `400 25px ${F}`; g.fillText(T('無界創意工作室'), M + 96, 142);
    g.textAlign = 'right'; g.font = `500 27px ${F}`; g.fillText(T('我這一年的結局'), W - M, 122); g.textAlign = 'left';
    const t = titleLines(g, d.title, W - 2 * M); let y = 224 + t.size;
    g.fillStyle = '#fff'; g.font = `900 ${t.size}px ${F}`; for (const l of t.l) { g.fillText(l, M, y); y += t.size * 1.2; }
    g.font = `500 38px ${F}`; g.fillStyle = '#f8e6c5'; y += 2; for (const l of lines(g, d.text, W - 2 * M).slice(0, 3)) { g.fillText(l, M, y); y += 58; }
    const by = Math.max(y + 6, 560), bh = 1010 - by; LuckBoard.drawColumns(g, d.scores, M - 14, by, W - 2 * M + 28, bh, d.top);
    const cw = (W - 2 * M + 28) / 6; g.textAlign = 'center';
    LuckCore.KEYS.forEach((k, i) => { const x = M - 14 + cw * (i + 0.5); g.fillStyle = k === d.top ? '#f8e6c5' : '#fff'; g.font = `800 46px ${F}`; g.fillText(d.scores[k], x, 1066); g.fillStyle = '#9b9388'; g.font = `500 28px ${F}`; g.fillText(d.names[i], x, 1106, cw - 8); });
    g.textAlign = 'left'; g.fillStyle = '#2a2520'; g.fillRect(M, 1144, W - 2 * M, 2);
    g.fillStyle = '#d8d3cc'; g.font = `500 32px ${F}`; g.fillText(T('小倒霉 {0} 次，大反轉 {1} 次', d.bad, d.rev), M, 1198);
    g.fillStyle = '#fff'; g.font = `800 36px ${F}`; g.fillText(T('你會怎麼分配你的 100 點運氣？'), M, 1256, W - 2 * M);
    g.fillStyle = '#c69743'; g.font = `700 32px ${F}`; g.fillText(d.url, M, 1302);
    return c;
  }
  window.LuckCard = { make };
})();
