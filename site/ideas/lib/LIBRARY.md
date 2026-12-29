# 無界共用庫（`wujie-site\ideas\lib\`）

> 創意廣場的作品、工具共用的程式。**做新作品前先看這份**：這裡有的不要自己再寫一次；作品裡寫出通用的東西，做完收回來這裡。
> 盤點與進度：`wujie-site\shared_lib\INVENTORY.md`、`PROGRESS.md`。這份 `.md` 和 `_demo\` 不會被上線。

## 怎麼用

要哪個載哪個，彼此不相依、順序隨便，全部掛在 `window.WJ` 底下。路徑一律寫絕對路徑（有短網址的頁面用相對路徑會 404）：

```html
<script src="/intro/ideas/lib/wj-base.js?v=1"></script>
<script src="/intro/ideas/lib/wj-canvas.js?v=2"></script>
<script src="/intro/ideas/lib/wj-sfx.js?v=1"></script>
<script src="/intro/ideas/lib/wj-rng.js?v=1"></script>
```

看得到、點得到的示範：`python -I ideas_i18n\devserver.py 8773` 後開 `/intro/ideas/lib/_demo/`。

## 有什麼

### `wj-base.js`：基礎包（v1）

| 用法 | 做什麼 |
|---|---|
| `WJ.toast('訊息', 毫秒)` | 畫面下方提示。樣式自己帶，不用另外的 CSS；邊框顏色跟頁面的 `--accent` |
| `await WJ.copy(文字, 不跳提示)` | 複製，回 true／false；成功會提示「已複製」 |
| `WJ.download(資料, '檔名', 類型)` | 資料可以是文字、Blob、ArrayBuffer、Uint8Array；回傳位元組數。CSV 要給 Excel 開，文字前面自己加 `'﻿'` |
| `WJ.downloadUrl(網址, '檔名')` | 已經有 blob:／data: 網址時用 |
| `await WJ.pickFile({ accept:'image/*', multiple:true })` | 跳選檔視窗，回 `File[]`（取消＝空陣列） |
| `WJ.onDrop(元素, files => …)` | 讓區塊可以拖檔案進來；拖在上面時元素有 class `wj-drag`（樣式自己寫）；回傳取消用的函式 |
| `WJ.esc(文字)` | 使用者輸入的字要放進 `innerHTML` 前**一定**過這個 |
| `const s = WJ.store('作品id')` → `s.get(k, 預設)`／`s.set(k, 值)`／`s.del(k)` | 本機小存檔（localStorage＋JSON），每個作品自己的前綴；無痕模式、空間滿了不會丟錯 |
| `WJ.T('第 {0} 關', n)`、`WJ.$('#id')`、`WJ.num(1234)` | 多語（有載 i18n.js 才翻）、選元素、千分位 |

### `wj-canvas.js`：畫布包（v2）

```js
const view = WJ.canvas.fit(cv, { w: 360, h: 640, maxW: 440, maxH: () => innerHeight - 150, onFit: () => 重畫背景快取() });
const lp = WJ.canvas.loop((dt) => { 更新(dt); view.apply(ctx); ctx.clearRect(0, 0, view.w, view.h); 畫(); });
cv.addEventListener('pointerdown', (e) => { const p = view.toWorld(e); /* p.x p.y 是遊戲座標 */ });
```

- `fit(畫布, 設定)`：畫布跟著容器寬度和螢幕解析度調。給 `w,h`＝固定比例的遊戲座標；不給＝填滿畫布自己的 CSS 大小（座標＝CSS 像素）。解析度倍率上限預設 2、總像素上限 400 萬（手機不發燙）。視窗變大小自動重調，大小沒變不會清空畫布。**手機（觸控裝置）＋固定比例時，只有寬度變了才自動重調**：網址列收起／彈出、鍵盤跳出只改高度，這時重調會讓畫面忽大忽小（夾湯圓踩過）；真的要跟高度就給 `heightRefit:true` 或自己呼叫 `view.refit()`。回傳 `view`：`w h cssW cssH dpr scale`、`apply(ctx)`、`toWorld(事件)`、`refit()`、`stop()`。
- `loop(step, 設定)`：`step(dt 秒, t 毫秒)`。限每秒 60 格（120／144Hz 螢幕不會跑兩倍；**畫面一直捲動的遊戲要給 `fps: 120`**，限 60 在 90Hz 手機上會變成 22／11 毫秒交替、看起來一頓一頓，多空跑酷 12-27 踩過；物理固定步長的話畫面要在兩步之間內插）、一步最多 0.05 秒、切到別的分頁自動停、回來接著跑不補時間。設定 `fps`、`maxDt`、`onPause`、`onResume`、`autostart:false`。回傳 `start()`、`stop()`、`pause(true|false)`、`running`。
- `layout(…)`、`ticker(…)`：上面兩個裡面的純計算，寫測試或要自己控制時用。

### `wj-sfx.js`：音效包（v2；v2 只多了給外掛用的 `WJ.sfx.output()`，舊頁面繼續載 `?v=1` 沒關係）

- `WJ.sfx.play('click'｜'pop'｜'ok'｜'bad'｜'coin'｜'hit'｜'win')`：現成的音。
- `WJ.sfx.beep(起始Hz, 結束Hz, 秒, 音量, 波形, 延遲秒)`、`WJ.sfx.noise(秒, 音量, 延遲秒)`：自己組。
- `WJ.sfx.define('名字', () => { … })`：加自己的音或蓋掉現成的。
- `WJ.sfx.setMuted(true)`／`.muted`：靜音，**全站共用並記住**（在一個作品關了，其他作品也是關的）。`setVolume(0～1)`。
- 使用者點過畫面才會有聲音（瀏覽器規定）；切到別的分頁自動停。沒有音訊功能的瀏覽器不會出錯。

### `wj-sfxr.js`：復古音效外掛（v1，12-27；要用的頁面才載，多 40 KB）

- 用 jsfxr（sfxr 的網頁版，Unlicense＝公有領域，原檔包一層放 `vendor\jsfxr.js`，只對外留 `window.jsfxr`、`window.RIFFWAVE`）現場合成 8-bit 音效，比 `beep` 好聽。順序：`wj-sfx.js?v=2` → `vendor/jsfxr.js?v=1` → `wj-sfxr.js?v=1`。
- `WJ.sfx.fx('jump')`：現成 `pickupCoin laserShoot explosion powerUp hitHurt jump blipSelect synth tone click random`（`WJ.sfx.fxPresets()`）。同一個名字第一次隨機調一個、之後固定用同一個；`{ fresh: true }` 換新的；`{ vol: 0～1, delay: 秒 }`。
- 想要固定、可重現的音：到 https://sfxr.me 調好，複製短碼（或 serialize 的 JSON），`WJ.sfx.fx('短碼')` 或先 `WJ.sfx.fxDefine('myJump', 短碼)` 再 `fx('myJump')`。正式作品建議用短碼，每個玩家聽到的才一樣。
- 跟 `WJ.sfx` 共用靜音、音量、切分頁暫停；短碼看不懂回傳 false、不會出錯。合成好的聲音會快取，不會每次重算。
- 免費素材（Kenney 圖片／音效、Poly Haven 環境光）在 `C:\AI\free_assets\`，看那裡的 `README.md`。

### `wj-rng.js`：亂數包（v1，**產生的，不要手改**）

跟引擎 `wujie_engine\wj\rng.js` 同一份邏輯，重產：`node wujie-site\shared_lib\build_rng.mjs`。

```js
const next = WJ.rng.makeRng(WJ.rng.seedOf('2026-12-23'));   // 同種子＝每次結果一樣（每日挑戰、分享種子）
next();                         // 0～1
WJ.rng.shuffle(next, 陣列);      // 洗牌
```

也有引擎那套「種子放在遊戲狀態裡」的寫法：`rnd(S)`、`rndInt(S, n)`、`rndPick(S, 陣列)`、`rndRange(S, a, b)`（`S.r` 是種子，跟存檔一起存）；純畫面特效用 `fx()`、`fxRange(a, b)`。

## 規則

1. **新作品、新工具先用庫**。庫裡沒有、又是別的作品也會用到的，先加進庫再用。
2. **已上線的舊作品不為了統一而重寫**；下次本來就要改它時才換成庫（換完該作品的測試、本機實測要重做）。
3. **改庫＝改全部用到它的頁面**：改完跑 `node wujie-site\shared_lib\test_lib.mjs`（要全過），再開 `_demo` 用瀏覽器看一次；改了行為要升檔案開頭的版本和所有引用處的 `?v=`。不相容的改動另開新函式，不要改舊函式的意思。
4. **每個函式都要有測試**（`test_lib.mjs`）和 `_demo` 裡點得到的示範。
5. 庫裡**不放**：只有一個作品用的東西、後端、要連網路的東西、第三方函式庫（那些放 `tools\lib\`，附授權檔）。
6. 庫裡給使用者看的中文字只有「已複製」「沒有內容可以複製」。作品要用 `WJ.copy` 又有多語：在 `ideas_i18n\extract.py` 該作品的 pack 加 `from_js("lib/wj-base.js")`，再跑字典四步。
7. 工具箱的 `tools\kit.js`（`WJK`）是比較早的版本，15 個工具還在用，**先不動**。新工具可以直接用 `WJ`（提示訊息樣式自己帶，不用靠 `tools.css` 的 `.toast`）。兩邊的 `store` 不一樣：`WJK.store` 存字串、前綴 `wjt_`；`WJ.store('id')` 存 JSON、前綴 `id:`，舊工具換過來時不要換 store，不然使用者的設定會不見。
8. Codex 做的作品不動。

## 誰在用（改庫後要重測這些頁面）

| 檔案 | 用到的頁面 |
|---|---|
| `wj-base.js` | 人生圓滿度 `tools\life\`（store、download、pickFile、copy、toast）；領取你的那一份 `works\myshare\`（T、num、copy、toast） |
| `wj-canvas.js` | 夾湯圓 `works\tangyuan\`（fit＋toWorld＋loop）；領取你的那一份 `works\myshare\`（彩帶） |
| `wj-sfx.js` | 夾湯圓 `works\tangyuan\`（beep） |
| `wj-rng.js` | 還沒有 |

新頁面用了庫就在這裡補一行。

## 還沒做（第二、三批）

畫面存成圖片分享、存檔碼／版本升級／防竄改（引擎 `save.js` 的瀏覽器版）、觸控拖曳、素材總表（圖示、分享圖、字型、音效＋授權）、技術實驗室 11 個示範跟庫互相連結。
