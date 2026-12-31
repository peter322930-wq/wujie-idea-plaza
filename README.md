# 無界創意工作室・創意廣場（wujie-idea-plaza）

![創意廣場](site/ideas/og/home.png)

線上版：[wujiegames.com/intro/ideas](https://wujiegames.com/intro/ideas/)

這是我自己網站上的「創意廣場」。想法很簡單：大家把想做的網頁、小遊戲、小工具丟進來，我挑喜歡的做出來，做好就放在廣場上給大家玩。

我不會寫程式，整個網站是用 vibe coding 做的（我講要什麼、AI 寫，我自己測、自己改方向）。功能都是一點一點加上去的，有朋友說想要什麼就加什麼，所以有些地方寫法不一定漂亮，但它現在每天真的在跑。

## 裡面有什麼

- 作品廣場：熱門／最新排序、分類、搜尋、瀏覽數、按讚、收藏（不用註冊，用收藏碼換裝置）、分享到 Threads、X、LINE、IG、Discord
- 作品介紹頁：介紹、更新紀錄、留言、問題回報、相關作品
- 創意投稿：可以附 1～2 張風格參考圖（伺服器會清掉照片裡的 GPS 等資訊、圖片不公開）
- 點子牆：投稿人願意公開＋站長核准才上牆，有名字的帳號一則一票
- 帳號：只要取一個名字，不用 email；給你一組帳號碼當鑰匙
- 創作者中心：自己的投稿進度、被做出來的作品、累計瀏覽和讚
- 頭像、個人簡介、作者主頁（可以分享，有自己的預覽卡片）
- 管理後台：審投稿、上下點子牆、處理留言檢舉、封鎖、清掉不妥的頭像
- 規則與條款、隱私政策頁（台灣的個資法寫法）
- 五種語言：繁中、簡中、英文、日文、韓文，右上角切換（v1.1 加的，下面有說明）
- 免費工具箱（v1.2 加的）：13 個小工具，全部在瀏覽器裡跑、檔案不會上傳。字數統計、隨機密碼、Base64、URL 編碼、色碼轉換、時間戳、JSON 格式化、單位轉換、QR Code 產生和讀取、Markdown／HTML 互轉、CSV／JSON 互轉、圖片和影片壓縮到指定大小
- 新作品（v1.2 加的）：造化生（一群會自己演化的人工生命）、夾湯圓（冬至小遊戲，美術全部用 canvas 畫；v1.4 起可以換湯底，薑湯、油、水銀、紅茶、海水、綠茶的浮力和手感都不一樣）
- v1.5 加的：廣場搜尋重寫（打錯字、只記得一半、用英日韓文找都找得到，作品頁工具列也能直接搜；搜不到的詞伺服器只記「詞和次數」，不記是誰搜的）、兩個新工具（PDF 合併／拆分／轉圖片、每月理財試算表）、壓縮工具可以把壓好的照片、影片、音檔一起打包成一個 ZIP（原本就夠小的圖不會再被壓大）、新作品「異世界人生重開模擬器」
- v1.6 加的：工作室改名叫「無界創意工作室」（原本叫無界創業工作室，覺得「創意」比較貼切），分享預覽圖跟著重做；新作品「星願之泉」（線上許願池）、「領取你的那一份」（時事惡搞）、「今天我當 AI」（真人扮 AI 的匿名聊天，這裡只有前端，配對和 AI 替補的後端沒放）；新工具「人生圓滿度」；共用小函式庫 `lib/`；PDF 工具併進「圖片與 QR」分類
- v1.7 加的：
  - 新作品「講人話」（發言鴨替你開記者會講官腔，再被記者逼出真心話）和「廢話包裝機」（把一句真話包成一大篇廢話，再一句一句拆回來，另外有「人話翻譯官」測驗），這兩個內容目前只有中文
  - 新頁面：關於無界、免費小遊戲總覽
  - 首頁可以切換黑底和白底；手機可以把網站加到主畫面
  - 換了新標誌；每個作品都有自己的封面和分享圖，都是實際操作的畫面
  - 單位轉換多了「商品價錢」，可以把「一台兩多少錢」換成「一公斤多少錢」
- v1.8 加的：
  - 新遊戲「運氣守恆」：100 點運氣分給事業、財富、感情、家庭、健康、自由，看這一年怎麼過。76 個事件、12 種結局、五種語言，玩完可以存結果卡。是哲學小遊戲，不是算命
  - 首頁上半部重排，手機上比較快看到作品
  - 玩完一輪會推薦下一個作品（`works/bar.js` 的 `wjEnd()`，配對寫在 `PAIRS`）；伺服器多了事件統計，只記「哪個作品、哪個動作、幾台裝置」，裝置代碼只存雜湊，留 60 天
  - 共用庫多了 `lib/wj-juice.js`（頓格、震動、壓扁拉長、碎片、連擊音階這類打擊感）

前端是純 HTML／CSS／JavaScript，沒有框架。後端是一支 Python 小伺服器，只用標準函式庫，資料存成 JSON 檔。

## 資料夾

```
site/ideas/     網站前端（直接放到靜態網站的 /intro/ideas/ 底下）
  admin/        管理後台
  terms/        規則與條款
  works/        作品（做決定前檢查表、認真思考、網頁拆解實驗室、造化生、夾湯圓、異世界人生重開模擬器、星願之泉、領取你的那一份、今天我當 AI、講人話、廢話包裝機、運氣守恆）
  about/        關於無界，v1.7 加的
  games/        小遊戲總覽（卡片由 i18n/seo_build.py 產生），v1.7 加的
  covers/       作品封面，v1.7 加的
  tools/        免費工具箱（每個工具一個資料夾；lib/ 是第三方函式庫）
  lib/          共用小函式庫（提示訊息、下載、存檔、畫布、音效…），v1.6 加的
  works_data.js 作品清單（新作品加在這裡）
  search.js     搜尋（新作品在裡面的 KW 補一行關鍵字），v1.5 加的
  _template/    新工具頁的範本
  _icons/       用到的 Lucide 圖示
  og/           分享預覽圖
  i18n.js       切換語言的程式
  lang/         各語言的字典（工具產生的，不要手改）
server/         後端 API
  studio_api.py       所有功能都在這
  studio_server.py    只聽 127.0.0.1:8793 的小伺服器
  wj_safe.py          共用的安全小工具（讀請求、次數限制、安全寫檔），v1.2 加的
  studio.service      systemd 設定範例
  studio_items.json   作品白名單（新作品要加進來）
  studio_filter.json  不雅字、聯絡方式過濾規則
  tg.env.example      Telegram 通知設定範例
i18n/           翻譯工具（抽字串、簡體轉換、DeepSeek 翻英日韓、檢查漏翻、本機測試伺服器）
```

## 比較大的作品另外放

比較複雜、會一直改版的作品各自開了 repo，這裡就不重複放：

- 異世界人生重開模擬器：[isekai-life-restart](https://github.com/peter322930-wq/isekai-life-restart)（這裡也有一份，但以那邊為準）
- 多空跑酷：[long-short-runner](https://github.com/peter322930-wq/long-short-runner)
- 圖片序列動畫工作室：[image-motion-studio](https://github.com/peter322930-wq/image-motion-studio)
- 一筆之間：[between-the-lines](https://github.com/peter322930-wq/between-the-lines)

作品清單裡的「萬象博物館」目前只有線上版，程式沒有放在這裡。

## 自己架起來

1. 把 `site/ideas` 放到你的網站。
2. 把 `server/` 放到主機，`python3 studio_server.py` 就會跑起來（只聽本機 8793）。
3. 用 nginx 之類的把 `POST /api/studio` 轉過去，並用 `X-WJ-IP` 帶使用者真正的 IP：

```nginx
location = /api/studio {
    proxy_pass http://127.0.0.1:8793/api/studio;
    proxy_set_header X-WJ-IP $remote_addr;
    client_max_body_size 2m;
}
```

4. 上線前一定要設環境變數 `STUDIO_SALT`（隨便一串很長的亂數）。IP、裝置代碼都只存雜湊，鹽不換的話別人算得出來。
5. 想收通知就把 `tg.env.example` 複製成 `tg.env` 填好。
6. 開管理員帳號：`python3 studio_api.py mkowner 你的名字`（帳號碼會傳到你的 Telegram）。其他指令跑 `python3 studio_api.py` 會列出來。

幾個要自己改的地方：

- `server/studio_api.py` 的 `SITE`（分享卡片用的網址）、`AV_DIR`／`UPAGE_DIR`（頭像和作者主頁要寫到網站的哪個資料夾）
- `site/ideas/studio.js` 的 `PAY`、`site/ideas/works/wishwell/data.js` 的 `pay`（贊助方式，現在是範例）
- `site/ideas/icon/` 的標誌和 `site/ideas/about/` 的介紹（那是我自己的，換成你的）
- 贊助登記和意見回饋表單是送到另一支 `/api/feedback`，那支不在這個 repo 裡，要自己接或拿掉

## 多語（v1.1）

網頁上寫的都是繁中，切到別的語言時，`i18n.js` 照字典把字換掉。投稿、留言、名字、簡介這些大家自己寫的東西不會被翻。

改了網頁上的中文之後，照這個順序跑一次：

```
python i18n/extract.py            抽出所有要翻的中文 → keys.json、packs.json
python i18n/build_zhs.py          簡體中文（OpenCC，要先 pip install opencc）
python i18n/translate.py en       英文（ja、ko 一樣），只翻新加的句子
```

`translate.py` 用 DeepSeek，要先設環境變數 `DEEPSEEK_API_KEY`。翻好的句子存在 `i18n/<語言>.json`，覺得哪句怪就直接改那個檔再跑一次。跑完記得把 `i18n.js` 裡的 `V` 加一，不然瀏覽器會拿到舊字典。

每一頁有自己的字典：首頁是 `lang/en.js`，其他頁在 `<script src="i18n.js" data-pack="terms">` 指定，就會讀 `lang/terms.en.js`。

## 授權

**這個專案不能商用。** 用的是 [PolyForm Noncommercial 1.0.0](LICENSE)：

- 可以：自己看、自己學、改來用在個人專案、學校作業、非營利團體
- 不行：拿去賺錢，例如做成收費服務、接案交給客戶、放進公司產品

想商用的話開個 issue 找我談。

因為有限制商用，嚴格說這不算 OSI 定義的「開源」，比較準確的說法是公開原始碼。

例外：

- `site/ideas/works/lab/` 裡的示範本來就用 MIT 發布在 [reverse-engineering-web](https://github.com/peter322930-wq/reverse-engineering-web)，那個資料夾照 MIT（見裡面的 `LICENSE-MIT.txt`）。
- `site/ideas/tools/lib/` 是別人寫的函式庫，原封不動放進來，各自照原本的授權（MIT、Apache-2.0、MPL-2.0、LGPL-3.0），清單和授權全文在那個資料夾的 `README.txt` 和 `*.LICENSE`。
- `site/ideas/_icons/` 的圖示來自 [Lucide](https://lucide.dev)（ISC）。

## 參與貢獻

有 bug 或想法都可以開 issue。也可以直接到 [創意廣場](https://wujiegames.com/intro/ideas/) 投稿，說不定下一個做的就是你的點子。

## 贊助

[![Ko-fi](https://img.shields.io/badge/Ko--fi-贊助-ff5e5b?logo=ko-fi&logoColor=white)](https://ko-fi.com/peter322930)

---

## English

The "Idea Plaza" of Wujie Studio: people submit ideas for small web games and tools, I build the ones I like and put them on the plaza. Works list with views, likes, favorites and sharing to Threads / X / LINE / IG / Discord; idea submissions with reference images; a public idea wall with voting; name-only accounts; avatars, bios and shareable author pages; an admin panel. Plain HTML/CSS/JS front end, a small Python (standard library only) back end storing JSON files. I can't code; it was vibe coded. Since v1.1 the UI comes in Traditional Chinese, Simplified Chinese, English, Japanese and Korean (`i18n.js` + dictionaries in `site/ideas/lang/`; translation tools in `i18n/`, using OpenCC and DeepSeek).

v1.2 adds a free toolbox (13 small tools that run entirely in the browser, nothing is uploaded) and two new works: Zaohua (artificial life that evolves on its own) and a Winter Solstice tangyuan mini-game.

v1.5 rewrites the plaza search (typo-tolerant, works in all five languages, also available from the toolbar on every work page; queries with no result are counted on the server as "term + count" only, with no IP or device id), adds two tools (PDF merge / split / to images, a monthly budget sheet), lets the compress tool pack finished photos, videos and audio into one ZIP, and adds a new work: Isekai Life Restart Simulator.

v1.6 renames the studio to 無界創意工作室 ("creative" instead of "startup") with new share images, and adds Wishwell (an online wishing well), Claim Your Share (a satire piece), Today I'm the AI (front end only), the Life Fulfillment tool and a small shared library in `site/ideas/lib/`. Bigger works have their own repos: [isekai-life-restart](https://github.com/peter322930-wq/isekai-life-restart), [long-short-runner](https://github.com/peter322930-wq/long-short-runner), [image-motion-studio](https://github.com/peter322930-wq/image-motion-studio), [between-the-lines](https://github.com/peter322930-wq/between-the-lines).

v1.7 adds two new works, Say It Straight (a duck holds a press conference in official-speak, then reporters drag the truth out of it) and Nonsense Wrapper (wraps one honest sentence in a page of nonsense and unwraps it line by line, plus a quiz); both are in Chinese only for now. It also adds an about page, a mini-games overview, light and dark backgrounds, an "add to home screen" button on phones, a new logo, a real screenshot cover and share image for every work, and price-per-unit conversion in the unit converter. "Museum of Everything" in the works list is online only; its code is not in this repo.

v1.8 adds a new game, Conservation of Luck (split 100 points of luck between career, wealth, love, family, health and freedom, then watch the year play out; 76 events, 12 endings, five languages). The top of the home page is rearranged, finishing a game now suggests another one (`wjEnd()` in `works/bar.js`), the server counts simple events (work, action, number of devices; device ids are stored as hashes and kept for 60 days), and the shared library gains `lib/wj-juice.js` for game feel.

License: [PolyForm Noncommercial 1.0.0](LICENSE). Personal, educational and non-profit use is fine; commercial use is not allowed without asking me first (open an issue). The demos in `site/ideas/works/lab/` are MIT; the third-party libraries in `site/ideas/tools/lib/` keep their own licenses (see the README.txt there).
