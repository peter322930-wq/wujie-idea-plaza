/* 創意廣場搜尋核心（12-23）：首頁的搜尋框和每個作品頁工具列的搜尋共用這一份。全部在瀏覽器裡算，不送任何東西到伺服器。
 * 做的事：同義詞關鍵字（下面的 KW）、標題／介紹／分類一起比對（也比對目前語言的譯文）、中文打錯順序或只對一半也找得到、
 *   英文打錯一兩個字也找得到、結果照「相關度 → 熱門度」排。
 * 新作品：在 KW 加一行（作品 id → 別人可能會打的詞，五種語言都可以放，空白隔開）；沒加也搜得到，只是只認標題和介紹裡有的字。
 * 這個檔不進多語字典（ideas_i18n\extract.py 不掃它），關鍵字不用翻譯。
 * 用法：wjSearch.rank('壓縮照片', WJ_WORKS, 熱門度函式) → 排好的作品陣列；wjSearch.text('關鍵字', [[權重, 文字], …]) → 分數（0＝不符合）。 */
(() => {
  'use strict';
  const KW = {
    luck: '運氣守恆 運氣 運勢 命運 人生 分配 點數 100點 取捨 平衡 倒霉 反轉 事業 財富 感情 家庭 健康 自由 哲學 結局 分享卡 小遊戲 运气守恒 运气 人生 分配 取舍 倒霉 luck fortune fate life balance allocate points tradeoff karma philosophy ending game 運 運気 人生 配分 バランス 結末 운 행운 인생 분배 균형 결말',
    renhua: '講人話 說人話 廢話 廢話產生器 幹話 官腔 發言人 記者會 鴨子 梗圖 搞笑 藉口 不想加班 狗屁不通 讲人话 废话 废话生成器 发言人 记者会 梗图 nonsense bullshit generator press conference duck meme funny excuse 記者会 言い訳 ミーム 헛소리 기자회견 오리 밈 변명',
    feihua: '廢話 廢話產生器 廢話生成器 廢話包裝機 官腔 幹話 公告 業配 翻譯官 人話翻譯 測驗 潛台詞 搞笑 狗屁不通 废话 废话生成器 官腔 套话 测验 潜台词 bullshit corporate jargon generator translator quiz funny 建前 本音 クイズ 헛소리 속마음 퀴즈',
    abyss: '肉鴿 射擊 打怪 地下城 闖關 彈幕 動作 手機遊戲 网页游戏 射击 roguelike roguelite shooter dungeon action bullet ローグライク シューティング ダンジョン 로그라이크 슈팅 던전',
    othello: '翻轉棋 奧賽羅 棋類 下棋 對戰 雙人 連線 桌遊 黑白棋 翻转棋 reversi othello board game chess multiplayer オセロ リバーシ ボードゲーム 오델로 리버시 보드게임',
    decide: '決策 選擇困難 選擇障礙 猶豫 抉擇 利弊 優缺點 事前驗屍 决策 选择 decision checklist premortem pros cons choose 意思決定 チェックリスト 결정 체크리스트',
    think: '批評 反駁 吵架 爭論 被罵 酸民 邏輯 論證 思考 批评 critic criticism argument logic debate 批判 議論 論理 비판 논리 토론',
    lab: '前端 網頁特效 動畫 效果 教學 範例 滾動 視差 程式 网页特效 frontend css animation effect demo scroll parallax tutorial フロントエンド アニメーション 프론트엔드 애니메이션',
    water: '浮力 物理 實驗 沉浮 阿基米德 密度 自然科學 教學 模擬 浮力 物理实验 buoyancy physics float sink density archimedes simulation 浮力 物理 実験 부력 물리 실험',
    zaohua: '人工生命 演化 進化 模擬 神經網路 AI 生態 生物 天擇 人工生命 进化 模拟 artificial life alife evolution neural network simulation ecosystem 人工生命 進化 シミュレーション 인공생명 진화 시뮬레이션',
    planaria: '渦蟲 再生 生物 實驗 顯微鏡 切片 細胞 生命科學 涡虫 再生 planaria flatworm regeneration biology microscope プラナリア 再生 플라나리아 재생',
    piano: '鋼琴 音樂 彈琴 琴鍵 樂器 節奏 火柴人 钢琴 音乐 piano music keyboard instrument stickman rhythm ピアノ 音楽 鍵盤 피아노 음악 건반',
    count: '字數 算字 計算字數 字元 幾個字 作文 文章長度 推文 限制字數 字数统计 word count character counter letters length 文字数 カウント 文字数カウント 글자수 세기 글자 수',
    password: '密碼 亂數密碼 產生密碼 強密碼 安全 帳號 密码 生成密码 password generator random passphrase strong secure パスワード 生成 비밀번호 생성 패스워드',
    base64: '編碼 解碼 轉碼 加密 圖片轉文字 编码 解码 base64 encode decode encoder decoder エンコード デコード 인코딩 디코딩',
    url: '網址 連結 編碼 解碼 亂碼 百分比 參數 网址 链接 url uri encode decode percent query string link エンコード リンク 인코딩 링크 주소',
    color: '顏色 色碼 調色 配色 選色 取色 對比 無障礙 颜色 色码 color colour hex rgb hsl cmyk picker converter contrast palette カラーコード 色 変換 색상 컬러 코드',
    timestamp: '時間戳 時間 日期 轉換 unix 毫秒 時區 时间戳 日期 timestamp epoch unix time date converter タイムスタンプ 日時 変換 타임스탬프 시간 변환',
    json: '格式化 排版 美化 壓縮 驗證 檢查 語法 格式化 json formatter validator beautify minify pretty lint 整形 フォーマット 検証 포맷 정리 검증',
    unit: '單位 換算 價錢 價格 金價 單價 多少錢 商品價錢 價格換算 每公斤 price per unit 价钱 价格 単価 価格 가격 단가 公分 英吋 公斤 磅 坪 台斤 甲 攝氏 華氏 公里 英里 单位换算 unit converter convert length weight temperature inch cm kg lb 単位 変換 換算 단위 변환 환산 평',
    qr: '二維碼 條碼 QR碼 行動條碼 製作 產生 wifi 名片 二维码 生成 qr qrcode code generator maker barcode QRコード 作成 QR코드 만들기',
    qrscan: '二維碼 掃描 掃碼 讀取 解析 辨識 條碼 相機 二维码 扫描 扫码 qr qrcode scanner reader scan decode QRコード 読み取り スキャン QR코드 스캔 리더',
    markdown: 'md 排版 轉換 語法 筆記 部落格 預覽 markdown html converter preview editor マークダウン 変換 마크다운 변환',
    csv: '試算表 excel 表格 轉檔 資料 轉換 匯出 表格 转换 csv json excel spreadsheet converter table 変換 表 변환 엑셀',
    compress: '壓縮 照片 相片 圖片 縮小 變小 檔案太大 壓縮照片 壓縮圖片 壓縮影片 影片 瘦身 容量 上傳限制 dc 压缩 图片 视频 缩小 compress compressor resize shrink reduce image photo picture video size discord 圧縮 画像 写真 動画 縮小 압축 사진 이미지 동영상 용량 解壓縮 解壓 解開 壓縮檔 壓縮包 zip 解压 解压缩 压缩包 unzip extract unpack archive 解凍 展開 압축풀기 압축해제',
    tangyuan: '冬至 湯圓 筷子 夾 小遊戲 節日 休閒 物理 汤圆 小游戏 tangyuan chopsticks winter solstice casual game dumpling 冬至 団子 箸 ミニゲーム 동지 젓가락 미니게임',
    isekai: '異世界 轉生 重開 人生 模擬器 文字遊戲 穿越 修仙 勇者 魔王 冒險者 職業 詞條 天賦 重生 异世界 转生 人生重开 模拟器 isekai reincarnation life simulator restart text adventure rpg hero demon lord 異世界 転生 人生 シミュレーター 이세계 전생 인생 시뮬레이터 환생',
    life: '人生 圓滿 圓滿度 幸福 快樂 健康 富有 自我評分 打分數 人生目標 生活平衡 生命之輪 心情 日記 紀錄 趨勢 分享小卡 自我檢視 反思 人生圆满 幸福感 自我评分 生活平衡 life fulfillment wheel of life balance happiness wellbeing self reflection mood tracker journal score 人生 充実度 幸福度 バランス 振り返り 自己評価 인생 만족도 행복 균형 자기평가 기록',
    longshort: '多空 跑酷 做多 做空 比特幣 BTC K線 K 線 行情 加密貨幣 幣圈 交易 爆倉 跳躍 蓄力 每日關卡 小遊戲 多空跑酷 比特币 行情 爆仓 小游戏 long short runner bitcoin crypto candlestick chart parkour daily level jump game ロング ショート ビットコイン パルクール ローソク足 롱 숏 비트코인 파쿠르 캔들',
    motion: '圖片序列 動畫 序列幀 逐格 逐幀 補幀 插幀 中間幀 動態 做動畫 圖片轉影片 圖片轉gif 照片轉影片 連拍 gif 製作 mp4 webm 時間軸 洋蔥皮 ai補幀 光流 rife 图片序列 动画 序列帧 逐帧 补帧 插帧 图片转视频 图片转gif 做gif image sequence animation frame interpolation interpolate tween inbetween ai rife optical flow images to video images to gif gif maker sprite onion skin timeline 連番 アニメ 補間 中割り 画像から動画 gif作成 フレーム補間 이미지 시퀀스 애니메이션 프레임 보간 중간 프레임 이미지 동영상 gif 만들기',
  between: '一筆之間 一筆 畫線 畫畫 火柴人 物理 解謎 益智 橋 斜坡 落石 墨水 沙盒 小遊戲 一笔之间 画线 火柴人 物理 解谜 益智 沙盒 小游戏 between the lines draw line physics puzzle stick figure stickman bridge sandbox game 一筆 線を描く 棒人間 物理パズル 한 획 선 그리기 막대 인간 물리 퍼즐',
    beai: '今天我當AI 當AI 扮AI 假裝AI 真人 AI 人工智慧 聊天 匿名 陌生人 問答 問問題 回答 猜身分 圖靈測試 面具 角色扮演 当AI 人工智能 匿名聊天 图灵测试 be the ai pretend ai human or ai turing test anonymous chat strangers roleplay ask ai AIになる 匿名チャット チューリングテスト AI になりきり AI 되기 익명 채팅 튜링 테스트',
    myshare: '領取 領錢 發錢 國債 國債鐘 債務 負債 每人負擔 惡搞 梗 時事 馬斯克 SpaceX 普發 好康 领取 国债 债务 恶搞 national debt per capita satire parody joke claim share musk taiwan 国の借金 一人あたり パロディ ネタ 국가부채 1인당 패러디',
    museum: '萬象博物館 博物館 數位博物館 藏品 圖鑑 展覽 文物 古物 恐龍 化石 青銅器 名畫 藝術 歷史 太空 探測器 老電腦 加密貨幣 比特幣 百科 知識 時間軸 万象博物馆 博物馆 数字博物馆 藏品 图鉴 文物 恐龙 化石 青铜器 名画 历史 百科 museum digital museum collection encyclopedia artifacts dinosaur fossil history art timeline 博物館 デジタル博物館 図鑑 恐竜 化石 歴史 박물관 디지털 박물관 도감 공룡 화석 역사',
    wishwell: '許願許願池 祈願 祈福 願望 祝福 投幣 硬幣 噴泉 星願 語錄 心情 療癒 放鬆 迷茫 焦慮 平安 小卡 许愿 许愿池 祈福 愿望 治愈 wish wishing well fountain coin blessing make a wish healing calm quote 願い事 願いの泉 祈り コイン 癒し 소원 소원의 샘 기도 동전 힐링',
    budget: '記帳 理財 存錢 預算 薪水 收入 支出 花費 儲蓄 投資 退休 財富自由 緊急預備金 631 记账 理财 存钱 预算 budget money finance saving savings salary expense fire retirement calculator 家計簿 貯金 予算 節約 가계부 저축 예산 재테크',
    pdf: '合併 分割 拆分 轉檔 轉圖片 圖片轉pdf 壓縮pdf 掃描 jpg png heic 文件 合并 拆分 转换 pdf merge split combine compress convert image jpg to 結合 分割 変換 圧縮 병합 분할 변환 압축',
  };
  // 分類也算關鍵字（打「遊戲」「工具」就列出那一區）
  const CAT = {
    game: '遊戲 小遊戲 游戏 game games ゲーム 게임', tool: '工具 小工具 免費工具 線上工具 tool tools utility ツール 도구', toy: '好玩 網頁玩具 互動 實驗 toy fun interactive おもしろ 재미',
    story: '故事 互動 story 物語 이야기', music: '音樂 音乐 music 音楽 음악', other: '其他 other',
  };
  const SUB = { pdf: 'pdf 文件', image: '圖片 影像 照片 图片 image photo 画像 이미지', life: '生活 日常 life 暮らし 생활', dev: '開發者 工程師 程式 开发者 developer dev 開発者 개발자', text: '文字 文章 text テキスト 텍스트', think: '思考 想法 thinking 思考 생각' };

  const norm = (s) => String(s == null ? '' : s).normalize('NFKC').toLowerCase();
  const RE_TOK = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}ー]+|(?:(?![\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}ー])[\p{L}\p{N}])+/gu;   // 中日韓一段、其他文字和數字一段（「pdf合併」→ pdf、合併）
  const RE_CJK = /^[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}ー]/u;
  const tokens = (q) => (norm(q).slice(0, 60).match(RE_TOK) || []).slice(0, 8);
  const field = (wt, text) => { const t = norm(text); return { wt, t, words: Array.from(new Set((t.match(RE_TOK) || []).filter((x) => !RE_CJK.test(x)))) }; };

  // 兩個英文字差幾個字母（只算到 max，超過就不管）
  function dist(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const cur = [i]; let low = i;
      for (let j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) cur[j] = Math.min(cur[j], prev[j - 1]);   // 相鄰兩個字母打反：shortcut，當成一次替換的價錢
        if (cur[j] < low) low = cur[j];
      }
      if (low > max) return max + 1;
      prev = cur;
    }
    return prev[b.length];
  }

  // 一個詞在一組欄位裡的分數（0＝沒中）
  function tokScore(tok, fields) {
    const cjk = RE_CJK.test(tok);
    let best = 0;
    for (const f of fields) {
      if (!f.t) continue;
      let hit = 0;
      if (cjk) hit = f.t.includes(tok) ? 1 : 0;
      else if (f.words.includes(tok)) hit = 1;                                   // 整個字一樣
      else if (f.words.some((w) => w.startsWith(tok))) hit = 0.85;               // 打到一半
      else if (tok.length >= 3 && f.t.includes(tok)) hit = 0.6;                  // 夾在別的字中間
      if (hit * f.wt > best) best = hit * f.wt;
    }
    if (best) return best;
    if (cjk && tok.length >= 3) {
      // 中文沒有整段命中：拆成兩個字一組（壓縮照片 → 壓縮、縮照、照片）分開找，順序不同也可以
      let got = 0, sum = 0; const n = tok.length - 1;
      for (let i = 0; i < n; i++) {
        const bg = tok.slice(i, i + 2); let w = 0;
        for (const f of fields) if (f.t.includes(bg) && f.wt > w) w = f.wt;
        if (w) { got++; sum += w; }
      }
      // 至少三分之一的組找得到才算（「記帳軟體」只中「記帳」也要找得到）；中得越少分數越低，會排在整段命中的後面
      return got / n >= 1 / 3 ? (sum / n) * 0.7 : 0;
    }
    if (!cjk && tok.length >= 4) {
      // 英文打錯字：4～7 個字母容許錯 1 個，8 個以上容許錯 2 個
      const max = tok.length >= 8 ? 2 : 1;
      for (const f of fields) {
        if (f.wt * 0.5 <= best) continue;
        if (f.words.some((w) => w.length >= 4 && dist(tok, w, max) <= max)) best = f.wt * 0.5;
      }
    }
    return best;
  }
  // 整句的分數：每個詞都要中（all）；回傳 { s 分數, n 中了幾個詞 }
  function score(toks, fields) {
    let s = 0, n = 0;
    for (const t of toks) { const x = tokScore(t, fields); if (x) { s += x; n++; } }
    return { s, n };
  }

  const cache = new Map();   // 作品的欄位整理一次就好（換語言會重新整理頁面，不用清）
  function fieldsOf(w) {
    let f = cache.get(w.id);
    if (f) return f;
    const tr = window.wjTr || ((x) => x);
    const two = (x) => { const y = tr(x); return y === x ? x : x + ' ' + y; };   // 原文＋目前語言的譯文都比
    f = [
      field(10, two(w.title)),
      field(7, (KW[w.id] || '') + ' ' + w.id),
      field(5, two(w.tagline)),
      field(4, (CAT[w.cat] || '') + ' ' + (SUB[w.sub] || '')),
      field(3, w.by),
      field(2, (w.desc || []).map(two).join(' ')),
    ];
    cache.set(w.id, f);
    return f;
  }

  /* 搜作品：每個詞都中的排前面；一個都沒有「全中」的才退一步列出「中了一部分」的。
   * pop(w)＝熱門度（瀏覽、讚…），只在相關度差不多時把熱門的往前推一點。 */
  function rank(q, works, pop) {
    const toks = tokens(q);
    if (!toks.length) return works.slice();
    const rows = [];
    for (const w of works) { const r = score(toks, fieldsOf(w)); if (r.n) rows.push({ w, s: r.s * (1 + 0.05 * Math.log10(1 + Math.max(0, pop ? pop(w) : 0))), all: r.n === toks.length }); }
    const full = rows.filter((r) => r.all);
    const out = (full.length ? full : rows).sort((a, b) => b.s - a.s || String(b.w.date).localeCompare(String(a.w.date)));
    // 只沾到一點邊的不列（分數不到第一名的 35%）：搜「壓縮照片」不該連 JSON 壓縮都跑出來
    return out.filter((r) => r.s >= out[0].s * 0.35).map((r) => r.w);
  }
  // 搜任意文字（點子牆的投稿用）：parts＝[[權重, 文字], …]，每個詞都要中才有分數
  function text(q, parts) {
    const toks = tokens(q);
    if (!toks.length) return 1;
    const r = score(toks, parts.map((p) => field(p[0], p[1])));
    return r.n === toks.length ? r.s : 0;
  }
  window.wjSearch = { rank, text, tokens };
})();
