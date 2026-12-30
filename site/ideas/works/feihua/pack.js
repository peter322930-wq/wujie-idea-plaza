/* 講人話・廢話包裝機＋人話翻譯官：Grok 做的（2026-12-30），語料照原版；拿掉介面 emoji、加對照圖 */
'use strict';
(function(){
const $ = (id) => document.getElementById(id);
const pick = (a) => a[Math.floor(Math.random()*a.length)];
const shuffle = (a) => { a = a.slice(); for (let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };
// {a|b|c} 隨機挑；{X} 換成玩家的字（用 split/join，不走正則替換字串，避免 $ 之類的特殊字元）
function fill(tpl, x, picks) {
  let k = 0;
  let s = tpl.replace(/\{([^{}X][^{}]*)\}/g, (m, body) => { const opts = body.split('|'); const i = picks ? (picks[k] = picks[k] ?? Math.floor(Math.random()*opts.length)) : Math.floor(Math.random()*opts.length); k++; return opts[i]; });
  return s.split('{X}').join(x);
}
const copy = async (t) => WJ.toast(await WJ.copy(t, true) ? '複製好了，去貼給朋友' : '這台瀏覽器不給複製，截圖吧');

/* ====== 語料（全部自己寫）======
   每句 [包裝, 人話]。{X}＝玩家那句真話。 */
const SPICE = [
  ['正如古希臘哲學家蘇格拉底所說：「{X}。」','蘇格拉底沒說過這句，他也不會講中文。'],
  ['根據國外一項長達二十年的研究，這樣做能提升 {37|42|68|83}% 的幸福感。','沒有這項研究。數字是我覺得好看挑的。'],
  ['我們必須 align 一下整體的 big picture，確保每個 deliverable 都有 impact。','我也不知道我在講什麼，但聽起來很貴。'],
  ['換個角度想，「{X}」其實也是一種祝福。','不是。'],
  ['這不是結束，而是另一個開始。','還沒完，後面還有。'],
  ['說到這裡，讓我想起小時候外婆常說的一句話。','我外婆沒說過，我後面也沒有要接。'],
  ['讓我們用三個關鍵字總結：溫度、高度、態度。','只是押韻而已。'],
  ['以下用一張圖說明。（請參考附圖）','沒有附圖。'],
  ['這件事，我們要用「心」去感受，而不是用「腦」去理解。','不要想，想了會發現有問題。'],
  ['在這個瞬息萬變的時代，唯一不變的就是變。','這句放在哪一篇都可以。'],
  ['值得一提的是，這已經是業界的新常態。','大家都爛，所以不算爛。']
];
const SCENES = [
 { id:'boss', name:'公司公告', title:'內部公告', meta:'管理部　發文字號：管字第{1024|0401|0666}號', sign:'管理部 敬上',
   eg:['今年沒有年終','週六要來加班','冷氣壞了不修','下午茶取消','停車位要收錢'],
   open:[
    ['為因應整體環境變化，並落實永續經營之理念，經管理層審慎評估，自即日起：「{X}」。','{X}。'],
    ['在全體同仁共同努力下，公司正邁入嶄新階段，也因此：「{X}」。','{X}。跟你們有沒有努力沒關係。'],
    ['本公司一向重視每一位夥伴的感受，所以必須很遺憾地通知大家：「{X}」。','{X}。感受不重要。']],
   body:[
    ['此決定絕非輕易做出，而是經過多次會議反覆討論的結果。','老闆昨天晚上洗澡時想到的。'],
    ['我們深信，短期的陣痛，是為了長期的成長。','陣痛是你們的，成長是老闆的。'],
    ['公司始終把同仁視為最重要的資產。','資產會折舊。'],
    ['相關配套措施將陸續公布，請大家稍安勿躁。','沒有配套。'],
    ['若有任何疑問，歡迎隨時與主管進行雙向溝通。','你講，主管點頭，結果一樣。'],
    ['此調整亦為業界普遍作法，並非本公司獨有。','別家也很爛，你走也沒用。'],
    ['同仁們的辛勞，公司都看在眼裡。','看完了，就這樣。'],
    ['我們鼓勵大家以正向心態，一起擁抱改變。','不要去匿名論壇罵。'],
    ['待未來營運狀況好轉，公司將再行評估。','不會好轉。好轉了也不會評估。'],
    ['老闆本人也與大家同甘共苦，今年同樣共體時艱。','他換了一台比較小的進口車。'],
    ['我們是一個大家庭，家人之間本來就應該互相體諒。','家人不用付加班費。']],
   close:[
    ['感謝大家的體諒與支持，讓我們一起成為更好的團隊！💪','不准離職。'],
    ['特此公告。如有未盡事宜，另行通知。','還有更爛的，下次再講。']],
   sum:['{X}。','{X}，其他字都是為了讓你們不要罵。']},
 { id:'love', name:'跟另一半解釋', title:'給寶貝的一封信', meta:'凌晨 {1:47|2:13|3:08}　已讀', sign:'永遠愛你的我',
   eg:['我忘了你生日','我在打電動沒回你','我把你的布丁吃了','我又遲到了','我偷看了你的手機'],
   open:[
    ['寶貝，關於「{X}」這件事，我想了很久，決定好好跟你說。','對，{X}。'],
    ['我知道你現在不想聽我說話，但「{X}」這件事，我欠你一個解釋。','{X}，解釋我還在想。'],
    ['先說，「{X}」這件事，真的不是你想的那樣。','就是你想的那樣，{X}。']],
   body:[
    ['其實你一直都在我心裡最重要的位置。','在心裡，不在行事曆裡。'],
    ['這陣子工作真的很忙，壓力也很大。','我在打電動。'],
    ['我知道你很生氣，你的感受都是對的。','網路上說吵架要先講這句。'],
    ['我們之間的感情，不應該被一件小事定義。','拜託把這件事當小事。'],
    ['我願意用行動證明我的改變。','我先買雞排給你。'],
    ['你知道我不太會表達，但我真的很在乎你。','我不會解釋，你自己腦補。'],
    ['我有在反省，真的。','反省了大概五分鐘，還一邊滑手機。'],
    ['其實我原本有準備驚喜，只是還沒到時候。','現在才開始準備。'],
    ['我們可以把這件事，當作一起成長的機會。','你成長，然後原諒我。'],
    ['我發誓，這種事以後絕對不會再發生。','會，但我會藏好一點。'],
    ['而且我有問過我媽，她也覺得我不是故意的。','我搬救兵了。']],
   close:[
    ['愛你，不要生氣了好不好🥺','可以讓我回去打完那一場嗎？'],
    ['你想吃什麼都可以，我請。','預算一百五以內。']],
   sum:['{X}。對不起，可以了嗎？','{X}，然後我想被原諒，但不想改。']},
 { id:'ig', name:'網紅業配', title:'【不藏私】這次真的要誠實說了', meta:'贊助內容（字很小）　#合作 #愛用分享', sign:'愛你們的小編',
   eg:['這個保溫瓶很普通','這間餐廳很難吃','這面膜沒用','這堂線上課我沒上完','這台按摩槍很吵'],
   open:[
    ['最近好多寶貝私訊問我，到底「{X}」是不是真的？今天一次說清楚💕','{X}。沒有人私訊我。'],
    ['這次很幸運有機會搶先體驗！先說，「{X}」這件事我一定要誠實講⚠️','{X}，但錢已經收了。'],
    ['身為一個超級挑剔的人，關於「{X}」，我觀察了整整兩週才敢發文。','{X}，我用了一次，拍照拍了兩週。']],
   body:[
    ['質感真的沒話說，拿在手上就是不一樣✨','它很輕，所以應該很高級吧。'],
    ['而且包裝超用心，光是打開就是一種儀式感🎁','東西很普通，盒子很大。'],
    ['我是覺得 CP 值很高啦，但每個人狀況不同喔！','沒效不要來找我。'],
    ['用完之後整個人氣色都好起來了🌸','有開美肌。'],
    ['真心不藏私推薦，這不是業配，是愛用分享！','合約第三條規定要講這句。'],
    ['老實說，一開始我也半信半疑。','我現在也半信半疑。'],
    ['口感很有層次，每一口都是驚喜。','我也吃不出來那是什麼。'],
    ['我已經跟廠商爭取到粉絲專屬優惠了！','我有抽成。'],
    ['名額有限，手刀衝起來！🏃‍♀️','我這個月業績還沒到。'],
    ['我媽用了也說讚！','我媽沒用，她說太貴。']],
   close:[
    ['留言「+1」我私訊連結給你！','演算法需要你的留言。'],
    ['喜歡記得按讚、分享、追蹤我喔～','廠商是看數字付錢的。']],
   sum:['{X}，但我收錢了。','{X}。請用我的折扣碼。']},
 { id:'school', name:'期末報告', title:'期末專題報告：結論與心得', meta:'第 {3|5|7} 組　組員：（以下省略）', sign:'全體組員 敬上',
   eg:['我們前一天才開始','只有我一個人在做','我們全部抄網路的','我們根本沒讀','組長失蹤了'],
   open:[
    ['本組於本學期針對「{X}」進行深入探討，並獲得具體成果。','{X}。'],
    ['經過一學期的努力，本組必須誠實面對一個核心發現：「{X}」。','{X}，這是唯一的發現。']],
   body:[
    ['本組成員經過多次縝密的線上討論。','群組裡只有我在講話。'],
    ['研究方法採取質性與量化並行的混合設計。','上網搜尋了一下，而且裡面有數字。'],
    ['資料來源涵蓋大量國內外權威文獻。','某個百科網站的中文版跟英文版。'],
    ['我們發現，這個議題比想像中複雜得多。','我們看不懂。'],
    ['受限於研究時間，部分內容尚待後續研究補足。','昨天晚上十一點才開始。'],
    ['本組分工明確，每位組員皆有不可或缺的貢獻。','有一個人負責上台說「謝謝大家」。'],
    ['如投影片所示，數據呈現明顯的趨勢。','字太小，你們看不到，這樣很好。'],
    ['這也呼應了老師在課堂上一再強調的觀念。','老師，打分數的時候請記得這句。'],
    ['本研究具有高度的實務應用價值。','沒有人會再打開這個檔案。']],
   close:[
    ['以上是本組的報告，謝謝大家，有問題歡迎提問。','拜託不要提問。'],
    ['最後，感謝老師一學期以來的悉心指導。','求 60 分。']],
   sum:['{X}，但投影片很漂亮。','{X}。我們已經盡力了，大概三成力。']},
 { id:'ted', name:'人生導師演講', title:'改變我一生的一句話', meta:'主講人：某位成功人士　入場費 NT$3,999', sign:'（全場起立鼓掌）',
   eg:['我只是運氣好','我爸很有錢','我其實也不懂','我只是早起了一次','我在賣課'],
   open:[
    ['很多人問我成功的祕訣是什麼。今天，我要分享一個改變我一生的領悟：「{X}」。','{X}。'],
    ['十年前，我一無所有。十年後，我站在這裡，只想告訴你一件事：「{X}」。','{X}。十年前我也沒有一無所有。']],
   body:[
    ['那一年，我站在人生的十字路口，口袋裡只剩下勇氣。','還有我爸的副卡。'],
    ['我開始每天五點起床，跟自己對話。','對話內容是：再睡五分鐘。'],
    ['失敗不可怕，可怕的是不敢失敗。','我失敗都有人幫我買單。'],
    ['你今天的舒適圈，就是明天的天花板。','這句我在網路上看到的。'],
    ['我把每一次挫折，都當成宇宙給我的禮物。','禮物都是家人付的。'],
    ['真正的富足，從來不是金錢。','我有錢了才敢這樣講。'],
    ['不要問世界能給你什麼，要問你給了世界什麼。','我給了世界這場要收費的演講。'],
    ['我花了十年，才明白這個簡單的道理。','十年裡面有九年在玩。'],
    ['相信自己，你比你想像的更強大。','具體方法在下一堂進階課。']],
   close:[
    ['謝謝大家。我的新書在門口，今天有簽名特價。','重點是這句。'],
    ['現在，閉上眼睛，跟自己說：「我可以。」','我要趁你們閉眼的時候下台了。']],
   sum:['{X}。門票一張 3,999，謝謝。','{X}，但你可以買我的課。']}
];
const LEVELS = [
  {name:'客氣一下', body:2, spice:0},
  {name:'有點官腔', body:3, spice:1},
  {name:'開會等級', body:4, spice:1},
  {name:'新聞稿等級', body:5, spice:2},
  {name:'講了等於沒講', body:7, spice:3}
];

/* ====== 包裝機 ====== */
let scene = SCENES[0], cur = null, egIdx = 0;
const xIn = $('x');
function setScene(s){ scene = s; egIdx = 0; xIn.placeholder = '例：' + s.eg[0]; [...$('scenes').children].forEach((b)=>b.setAttribute('aria-pressed', b.dataset.id===s.id ? 'true':'false')); }
SCENES.forEach((s)=>{ const b=document.createElement('button'); b.type='button'; b.dataset.id=s.id; b.textContent=s.name; b.addEventListener('click',()=>{ const wasEg = !xIn.value || scene.eg.includes(xIn.value); setScene(s); if (wasEg) xIn.value = s.eg[0]; }); $('scenes').appendChild(b); });
const lv = $('lv');
const showLv = () => { $('lvname').textContent = LEVELS[lv.value-1].name; };
lv.addEventListener('input', showLv); showLv();
$('eg').addEventListener('click', ()=>{ egIdx = (egIdx+1) % scene.eg.length; xIn.value = scene.eg[egIdx]; });
setScene(SCENES[0]); xIn.value = SCENES[0].eg[0];

function clean(v){ return String(v||'').replace(/\s+/g,' ').trim().replace(/[。．.！!？?，,、]+$/,''); }

function build(){
  const x = clean(xIn.value) || scene.eg[0];
  const L = LEVELS[lv.value-1];
  const pairs = [];
  pairs.push(pick(scene.open));
  const body = shuffle(scene.body).slice(0, L.body);
  const spice = shuffle(SPICE).slice(0, L.spice);
  // 香料隨機插進內文
  spice.forEach((p)=>{ body.splice(1+Math.floor(Math.random()*body.length), 0, p); });
  pairs.push(...body);
  if (L.body >= 7) pairs.push(['綜上所述，回到我們最初的那個問題，答案其實一直都在我們心中。','我繞了一大圈，什麼都沒說。']);
  pairs.push(pick(scene.close));
  cur = { x, scene, lines: pairs.map((p)=>{ const picks=[]; return [fill(p[0], x, picks), fill(p[1], x, picks)]; }), sum: fill(pick(scene.sum), x), shown:0 };
  render();
}
function render(){
  $('doc').hidden = false; $('end').hidden = true; $('end').classList.remove('play'); $('hint').hidden=false; $('all').hidden=false;
  $('dTitle').textContent = cur.scene.title;
  $('dMeta').textContent = fill(cur.scene.meta, cur.x);
  $('dSign').textContent = cur.scene.sign;
  const box = $('lines'); box.replaceChildren();
  cur.lines.forEach((l)=>{
    const b = document.createElement('button'); b.type='button'; b.className='s';
    const o = document.createElement('span'); o.className='o'; o.textContent = l[0];
    const t = document.createElement('span'); t.className='t';
    const tag = document.createElement('i'); tag.textContent='人話'; const tb=document.createElement('b'); tb.textContent=l[1];
    t.append(tag, tb); b.append(o, t);
    b.addEventListener('click', ()=>{ if (b.classList.contains('on')) return; b.classList.add('on'); b.setAttribute('aria-expanded','true'); cur.shown++; if (cur.shown >= cur.lines.length) finish(); });
    b.setAttribute('aria-expanded','false');
    box.appendChild(b);
  });
}
function finish(){
  $('hint').hidden = true; $('all').hidden = true;
  const sumEl = $('sum'); sumEl.replaceChildren(); const bb=document.createElement('b'); bb.textContent = cur.sum; sumEl.appendChild(bb);
  const total = cur.lines.reduce((n,l)=>n+[...l[0]].length,0);
  const real = [...cur.x].length;
  const pct = Math.min(99.9, Math.max(50, (1 - real/total)*100));
  $('pct').textContent = pct.toFixed(1)+'%';
  $('count').textContent = '全文 ' + total + ' 個字，真正有在講事情的只有「' + cur.x + '」這 ' + real + ' 個字。其他都是包裝紙。';
  if (window.wjUsed) wjUsed();
  $('end').hidden = false; void $('end').offsetWidth; $('end').classList.add('play');
}
$('form').addEventListener('submit', (e)=>{ e.preventDefault(); xIn.blur(); build(); $('doc').scrollIntoView({behavior:'smooth', block:'start'}); });
$('again').addEventListener('click', build);
$('all').addEventListener('click', ()=>{ [...$('lines').children].forEach((b,i)=>setTimeout(()=>b.click(), i*110)); });
$('copyB').addEventListener('click', ()=>{ if(!cur) return; copy(cur.scene.title+'\n\n'+cur.lines.map((l)=>l[0]).join('\n')+'\n\n'+cur.scene.sign); });
$('copyT').addEventListener('click', ()=>{ if(!cur) return; copy('【'+cur.scene.title+'】翻成人話\n\n'+cur.lines.map((l)=>'「'+l[0]+'」\n→ '+l[1]).join('\n\n')+'\n\n一句話總結：'+cur.sum+'\n\n（廢話包裝機｜無界創意工作室）'); });

/* ====== 人話翻譯官（測驗）======
   [誰說的, 原文, 正解, 錯1, 錯2, 補刀] */
const Q = [
 ['房東','房子有點年紀，但是很有味道喔～','會漏水，味道是壁癌的味道','是古蹟等級的老宅','房東剛噴過香水','租屋界的「有味道」是字面意思。'],
 ['房仲','鬧中取靜，生活機能極佳。','樓下是熱炒店，凌晨兩點最熱鬧','附近有公園和圖書館','可以聽到鳥叫聲','「取靜」要靠你自己戴耳塞。'],
 ['房仲','格局方正，空間運用很靈活。','床放下去就只剩站的地方','可以隨意改成兩房','有挑高夾層','「靈活」的意思是你要自己想辦法。'],
 ['房仲','採光非常好，冬暖夏涼。','西曬，夏天可以在地上煎蛋','有落地窗跟陽台','冷氣是變頻的','夏涼的部分請自備冷氣。'],
 ['主管','這個案子很適合你練功。','沒人要接，而且沒有加班費','主管很看好你','做完就升你','練功是沒有經驗值的。'],
 ['主管','我們是一個大家庭。','所以加班不用錢，薪水也不要問','中秋節會一起烤肉','大家感情都很好','家人之間不談錢，你懂的。'],
 ['主管','你有什麼想法，都可以提出來喔。','可以提，但最後照我的','歡迎大家自由發揮','主管想學新東西','提完的想法會變成主管的想法。'],
 ['同事','我晚點看一下。','不會看','下午就會回你','他正在忙別的','「晚點」是一個沒有終點的時間單位。'],
 ['面試官','我們會再通知您。','不會通知','三天內會打電話','你很有希望','這句話的通知期限是永遠。'],
 ['朋友','改天約！','這輩子大概不會約了','下禮拜就約','他很想見你','台灣人一生中說過的「改天約」大概只兌現 3%。（數字我亂講的）'],
 ['交友軟體','喜歡旅行、看電影、享受生活。','去過一次大阪，其他時間都躺著','每個月出國一次','是電影系的','「享受生活」通常是指「享受床」。'],
 ['交友軟體','個性隨和，吃什麼都可以。','說都可以，然後否決你所有提議','真的什麼都吃','很好相處','「都可以」是世界上最難的題目。'],
 ['相親阿姨','他人很老實啦！','沒有其他優點可以講了','是個好人','長得很帥','阿姨講完「老實」就沒有下一句了。'],
 ['網紅','這次很幸運有機會搶先體驗！','廠商匯款了','抽獎抽中的','自己花錢買的','「幸運」指的是收到款項。'],
 ['網紅','口感很特別，第一次吃到這種味道。','難吃','好吃到哭','很有創意','真的好吃的話，會直接說好吃。'],
 ['媽媽','你自己看著辦。','你敢的話就試試看','你已經長大了，自己決定','媽媽相信你','這句沒有選項，只有後果。'],
 ['客服','您的寶貴意見，我們會轉達給相關單位。','掛掉電話就沒了','明天就會改善','會給你補償','「相關單位」是一個不存在的部門。'],
 ['公司公告','為提升營運效率，即日起調整部分福利。','下午茶沒了','福利變更好','多放一天假','「調整」從來不是往上調。'],
 ['老師','這題很簡單，大家應該都會吧。','會考，而且沒人會','不會考','送分題','老師說簡單的時候，就是要準備重修了。'],
 ['前任','你值得更好的人。','那個人不是我，而且我已經找到別人了','你真的很好','我配不上你','他說「更好的人」的時候，心裡已經有人選了。'],
 ['工程師','在我電腦上是可以跑的啊。','是你的問題，不是我的','我馬上修','我等一下看看','全世界只有他那台電腦是正常的。'],
 ['工程師','這個小改一下就好。','下禮拜見','五分鐘搞定','已經改好了','「小改」跟「小吃」一樣，通常吃不飽。'],
 ['客戶','感覺再大氣一點。','我也不知道我要什麼，但不是這個','字再放大一點','換成金色','設計師聽到「大氣」都會先深呼吸。'],
 ['客戶','預算不多，但是很好的曝光機會！','沒錢','錢很多','會幫你介紹客戶','曝光不能拿去繳房租。'],
 ['外送平台','您的餐點已在路上！','店家還沒開始做','五分鐘後到','外送員在你家樓下','「在路上」是一種心靈狀態。'],
 ['網拍賣家','實品可能因螢幕不同而有色差。','收到時你會嚇一跳','顏色會更漂亮','完全一樣','螢幕不同，人生也不同。'],
 ['健身房業務','先體驗看看，完全沒有壓力喔！','接下來兩小時會一直推銷到你簽約','體驗完就可以走','免費送你一個月','「沒有壓力」是業務的開場白，不是保證。'],
 ['履歷','抗壓性高，能接受挑戰。','被罵不會在公司哭，會回家哭','從來沒被罵過','很愛加班','抗壓性高＝哭的地點有選擇。'],
 ['公關','此為個人行為，與本公司無關。','被抓到了，先切割','公司真的不知道','是誤會一場','上一次這樣說的公司，也是這樣說的。'],
 ['餐廳評論','份量很適合女生。','很少','剛剛好','很健康','「適合女生」是餐飲界的「很少」。'],
 ['長輩','你最近是不是胖了？','你胖了','你看起來很有福氣','你最近氣色很好','例外：長輩永遠講人話，從來不包裝。']
];
const TITLES = [
  [0,'天真寶寶','你還相信這個世界說的每一句話。請保持，但不要簽任何合約。'],
  [3,'實習翻譯官','你開始聽得懂一點了。再上班一年就會全懂。'],
  [5,'社會化完成','恭喜，你已經可以在台灣正常生存。'],
  [7,'職場老油條','你聽到「我們是一個大家庭」會直接開始找工作。'],
  [8,'人話十段','你已經聽不懂真心話了。有人說「謝謝」你都會想他要幹嘛。']
];
const ROUND = 8;
let qs = [], qi = 0, score = 0;
function startQuiz(){ qs = shuffle(Q).slice(0, ROUND); qi = 0; score = 0; showQ(); }
function el(tag, cls, text){ const e=document.createElement(tag); if(cls) e.className=cls; if(text!=null) e.textContent=text; return e; }
function showQ(){
  const box = $('qBox'); box.replaceChildren();
  const q = qs[qi];
  const head = el('div','qhead'); head.append(el('span',null,'第 '+(qi+1)+' / '+ROUND+' 題'), el('span',null,'答對 '+score));
  const bar = el('div','bar'); const bi=el('i'); bi.style.width=(qi/ROUND*100)+'%'; bar.appendChild(bi);
  const who = el('div','who', q[0]+' 說：');
  const bub = el('div','bubble', '「'+q[1]+'」');
  const ask = el('div','ask','翻成人話是？');
  box.append(head, bar, who, bub, ask);
  const opts = shuffle([0,1,2]);
  const btns = [];
  opts.forEach((k)=>{
    const b = el('button','opt', q[2+k]); b.type='button'; btns.push([b,k]);
    b.addEventListener('click', ()=>{
      btns.forEach(([bb,kk])=>{ bb.disabled=true; if(kk===0) bb.classList.add('right'); });
      if (k===0) { score++; } else { b.classList.add('wrong'); }
      const quip = el('p','quip', (k===0?'正確。':'太天真了。') + q[5]);
      const next = el('button','go', qi+1<ROUND ? '下一題' : '看結果'); next.type='button';
      next.addEventListener('click', ()=>{ qi++; qi<ROUND ? showQ() : showResult(); });
      box.append(quip, next);
      head.lastChild.textContent = '答對 '+score;
      next.focus({preventScroll:true});
    });
    box.appendChild(b);
  });
}
function showResult(){
  if (window.wjUsed) wjUsed();
  const box = $('qBox'); box.replaceChildren();
  let t = TITLES[0]; TITLES.forEach((x)=>{ if (score>=x[0]) t=x; });
  const r = el('div','result');
  r.append(el('div','sub','你的人話理解力'), el('div','big', score+' / '+ROUND), el('div','title', t[1]), el('p',null,t[2]));
  const again = el('button','go','再來一輪（題目會換）'); again.type='button'; again.addEventListener('click', startQuiz);
  const share = el('button','wide','複製成績去炫耀'); share.type='button';
  share.addEventListener('click', ()=>copy('我在「人話翻譯官」拿到 '+score+'/'+ROUND+'，稱號：'+t[1]+'。\n'+t[2]+'\n你聽得懂房東、主管、房仲在講什麼嗎？'));
  box.append(r, again, share);
}

/* ====== 對照圖 ====== */
function poster(){
  const cv=document.createElement('canvas'), c=cv.getContext('2d'), W=1080, M=104, w=W-M*2, ink='#16171a', hl='#ffe14d';
  const SANS='"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif', SERIF='"Noto Serif TC","PMingLiU","Songti TC",serif';
  const wrap=(s,f,m)=>{ c.font=f; const out=[]; let l=''; for(const ch of s){ if(l && c.measureText(l+ch).width>m && !/[，。、！？」）：…%]/.test(ch)){ out.push(l); l=''; } l+=ch; } out.push(l); return out; };
  const FO='33px '+SERIF, FT='900 46px '+SANS, FS='900 56px '+SANS;
  // 太長的只放頭、尾和中間三句，圖才看得清楚
  const L=cur.lines, show=L.length<=5?L:[L[0],...L.slice(1,4),L[L.length-1]];
  const rows=show.map(([o,t])=>({o:wrap(o,FO,w),t:wrap(t,FT,w)})), sum=wrap(cur.sum,FS,w-240);
  const ph=150+rows.reduce((n,r)=>n+r.o.length*48+r.t.length*62+44,0)+Math.max(sum.length*76,190)+100, H=170+ph+110;
  cv.width=W; cv.height=H; const box=(x,y,a,b,f)=>{ c.fillStyle=f; c.fillRect(x,y,a,b); };
  const put=(s,x,y,f,col,al='left')=>{ c.font=f; c.textAlign=al; c.fillStyle=col; c.fillText(s,x,y); };
  c.textBaseline='middle'; box(0,0,W,H,'#14161c');
  c.font='900 76px '+SANS; const a=c.measureText('廢話').width; box(50+a,92,c.measureText('包裝機').width+12,40,hl); put('廢話',50,88,c.font,'#eceef2'); put('包裝機',56+a,88,c.font,'#eceef2');
  box(50,170,W-100,ph,'#fbfaf6'); put(cur.scene.title,W/2,238,'900 42px '+SANS,ink,'center'); let y=300;
  rows.forEach((r)=>{
    r.o.forEach((s)=>{ y+=48; put(s,M,y-22,FO,'#96999f'); box(M,y-22,c.measureText(s).width,2.5,'#ff5a4f'); });
    r.t.forEach((s)=>{ y+=62; c.font=FT; box(M-4,y-30,c.measureText(s).width+8,28,hl); put(s,M,y-30,FT,ink); });
    y+=22; box(M,y,w,2,'#dcd9cf'); y+=22;
  });
  put('整篇翻成人話',M,y+24,'900 26px '+SANS,'#8a8f98'); sum.forEach((s,i)=>put(s,M,y+82+i*76,FS,ink));
  c.save(); c.translate(W-M-92,y+112); c.rotate(-.2); c.strokeStyle='#ff5a4f'; c.lineWidth=7; c.beginPath(); c.arc(0,0,92,0,7); c.stroke(); c.lineWidth=2; c.beginPath(); c.arc(0,0,81,0,7); c.stroke();
  put('廢話濃度',0,-24,'900 27px '+SANS,'#ff5a4f','center'); put($('pct').textContent,0,22,'900 47px '+SANS,'#ff5a4f','center'); c.restore();
  put('搞笑用，不是正式文件｜無界創意工作室',W/2,H-54,'28px '+SANS,'#9aa1ae','center');
  return cv;
}
$('gSave').addEventListener('click', ()=>poster().toBlob((b)=>{ WJ.download(b,'廢話包裝機-對照圖.png','image/png'); WJ.toast('對照圖存好了'); },'image/png'));
window.RH_poster = poster;   // 測試用

/* ====== 分頁（網址加 #quiz 直接進翻譯官）====== */
function tab(quiz, push){
  $('gen').hidden = quiz; $('quiz').hidden = !quiz;
  $('tabGen').setAttribute('aria-pressed', String(!quiz)); $('tabQuiz').setAttribute('aria-pressed', String(quiz));
  if (quiz && !qs.length) startQuiz();
  if (push) history.replaceState(null, '', location.pathname + location.search + (quiz ? '#quiz' : ''));
}
$('tabGen').addEventListener('click', ()=>tab(false, true));
$('tabQuiz').addEventListener('click', ()=>tab(true, true));
tab(location.hash === '#quiz');
})();
