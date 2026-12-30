/* 講人話・發言鴨記者會：Codex 做的（2026-12-30），台詞和邏輯照原版 */
(() => {
'use strict';
// 每條是完整一場。兩段聲明、兩次問答綁在一起，前面埋的梗才接得回來。
const cases = [
['我不想加班', /不想加班|拒絕加班|準時下班|想下班|不加班|要下班|接小孩/, [
'今天六點，本人確實有接送小孩的需求。大人偶爾晚個半小時無妨，但我們不能每次都要孩子體諒大人的工作。|各位可以去窗邊看一下。那個小孩已經背好書包，站在打卡機旁邊，看別人一個一個被接走了。|可是你沒有小孩啊？|我媽有。她車停樓下，雙黃燈還閃著。|你都三十七歲了耶。|你下去跟她說我不是她小孩啊。',
'本人今晚已有一場跨部門的實體會議。與會成員分散全台，為了協調出這九十分鐘的共同時段，我們整整花了三個月。|有人特地從新竹趕上來。我現在說不去，另外三位就算人都到了，也沒辦法開始。|三個人不能先開會嗎？|可以啊，就少一個人。|少你一個有差這麼多？|不然你來。你坐東風，門口記得脫鞋。',
'六點以後屬於私人時間。為了讓同事安心，我已妥善安排代理人，所有來訊都會在第一時間收到回覆，連週末也不例外。|這位同仁的答覆經過本人逐字確認，語氣、用詞，以及對這份工作的熱忱，都跟我本人完全一致。|代理人怎麼每句都只回「收到」？|設成自動回覆了。|老闆剛說要把你換掉，你有看到嗎？|有。我很想反駁，但它已經幫我回「收到」。'
]],
['我快到了', /快到了|在路上|等我一下|會遲到|要遲到|出門了|馬上到|再五分鐘|停車位/, [
'本人已經抵達門口，甚至親自碰過門把。對於現場友人多次表示「門口沒人」，雙方在門口的認定上，確實存在落差。|也請店員先回座位，不要再出來找我了。這樣一直進進出出，我媽那邊會很不好意思。|你媽也在餐廳？|她要出去倒垃圾，我坐在門口綁鞋帶，擋到她了。|所以你還在家？|沒有了。我媽把我推出去了。',
'目前僅剩最後一個紅綠燈。這段期間本人完全遵守交通規則，即使後方已有多人按喇叭催促，我也沒有越過停止線。|請大家先點餐。為免造成各位困擾，我甚至已經把這個紅綠燈拍下來，傳到群組讓大家自行確認。|這張照片怎麼是從樓上往下拍的？|我家陽台視野比較好。|你剛剛不是說只差一個紅綠燈？|對啊，過了那個才上國道。',
'關於本人一再表示只剩五分鐘，這項估計確有依據。本人已親自輸入起點及終點，系統顯示的時間甚至比五分鐘更短。|我願意公開畫面。也請各位不要因為上面有一個小小的圖案，就全盤否定現代科技的計算能力。|那個小圖案是什麼？|一台車。|你有開車嗎？|沒有。我怕你們看到走路的時間會先結帳。'
]],
['我都可以', /都可以|隨便吃|吃什麼|吃啥|沒意見|你決定|吃哪|都行|隨便啦/, [
'今天聚餐地點的選擇權，百分之百交給各位。無論最後決定吃什麼，本人都會尊重，絕不干預表決。|至於部分與會者稍早收到一間泰式料理的地址、菜單，以及從公司走過去的逐步導航，那是我以朋友的身分私下提供的。|你剛私訊叫我提議吃泰式？|拜託，記得說是你想吃的。|誰提的有差嗎？|上次我挑的店倒三年了。他們經過那塊空地還會說「欸，你那間」。',
'本人從頭到尾都沒有指定餐廳。火鍋太熱、燒肉味道比較重、生魚片怕大家吃不飽，這些都是單純的風險提醒。|目前清單從三十二間縮小到一間，整個過程完全公開透明。我跟那間店沒有任何利益關係，歡迎大家查證。|剩下的剛好是你想吃的那間？|好巧喔。|那就去這間吧。|好。我剛剛抽到的號碼再兩組就到了。',
'過去我一個人決定去哪裡吃，其他人往往無法表達意見。今天起，本人願意退出決策過程，只保留最基本的知情權。|為了避免意見分歧，我也請各位直接提供完整店名，不需要說明理由。我會盡量用最短的篇幅回覆。|那吃麵？|蛤。|你不是說你都可以嗎？|對啊。你繼續講，講到我沒蛤的那間。'
]],
['我沒生氣', /沒(有)?生氣|我很好|沒怎樣|你開心就好|沒事啊|我沒事|你自己想|我很冷靜|氣死|我生氣/, [
'本人情緒十分穩定。之所以請對方自己想一想，是希望他在沒有任何提示的情況下，主動了解哪些行為可能讓人不舒服。|經過一晚的溝通，對方已明確指出日期、地點、涉及的人員，並為此鄭重道歉。在這裡，我要肯定他的誠實。|他真的想到了？|想到了。還自己把對話紀錄拿給我看。|那你怎麼更氣了？|他道歉那件，我本來不知道。',
'本人從未拒絕溝通。各位可以看到，對方剛才提出的六個問題，在不到一分鐘內便全數獲得答覆，沒有漏掉任何一則。|為避免純文字無法傳遞情緒，我還特別注意每一則訊息的結尾，這是我跟他交往四年來第一次這麼用心。|你六句都回「嗯」？|你再仔細看。|最後一句有加句號？|對。那顆是我特地切到全形打的。',
'我們雙方目前仍然住在一起，正常共進晚餐，生活作息毫無改變。稍早本人外出買鹹酥雞時，甚至還特地打電話問他要吃什麼。|網路流傳我只買自己的那一份，完全與事實不符。他要的甜不辣、四季豆和雞皮，通通都在袋子裡。|你連他愛吃的都買了？|對，還請老闆幫他剪小塊一點。|要多小？|我跟老闆說，剪到他用牙籤插不起來。'
]],
['改天再約', /改天|下次.*(約|吃|聚)|一定約|再約|有空.*約|好久不見|揪團/, [
'從大一到現在，這頓飯我們確實約了很久。但請大家不要只看過程，昨天中午，我和另外七位老同學都吃到了完全相同的餐點。|在此特別感謝其中一位同學的女兒。她甚至沒有加入群組，就順利解決了我們多年來無法克服的時間與地點問題。|是她女兒把你們約出來的？|對，還請我們吃飯。|她女兒幾歲了？|滿月。油飯直接寄來我家。',
'上次說「有機會一定要再聚」，本人隨即建立群組，邀請所有人填寫方便的日期。大家都非常踴躍，當晚就回覆完畢。|很抱歉讓各位等了兩年。好消息是，我們剛剛終於在同一個時間、同一個地點，全員到齊，沒有一個人請假。|最後約在哪裡？|巷口那間牙醫。|怎麼約的？|沒約。大家都掛同一個醫生的週六早診。',
'關於聚餐一事，我們已由過去的口頭邀約，正式進入訂位階段。考量大家都有家庭，這次的餐廳也特別設有兒童座椅。|這張訂位單目前在我手上。所有人都說可以，我也都確認過了，唯一有變動的只有人數。|原本訂幾個人？|八個。|後來幾個？|一個。店員說不用訂，叫我餓了直接來。'
]],
['我在忙', /在忙|很忙|忙到|好忙|沒空|沒回|忘了回|已讀|不想回|回訊息|晚點回/, [
'各位在對話框看到的「正在輸入」，並非系統異常。過去八分鐘，我的確有一隻手持續在鍵盤上操作，期間完全沒有離開。|至於訊息遲遲沒有送出，這跟文字長度沒有直接關係。坦白講，我是在努力避免一件更耗時間的事情發生。|你這八分鐘到底打了什麼？|空白鍵。讓他看到我正在打字，他才不會打來。|有效嗎？|他打來說「你要打那麼多，用講的比較快啦」。',
'我看到訊息的時候正在忙，忙完也確實有回。對方後來主動告訴我，他已充分感受到我的誠意，希望這件事可以到此為止。|本人在這裡公開向他致謝。如果不是靠他主動提醒，我可能真的會忘記自己還有這件事情沒處理。|他傳了幾次？|第一次問我可不可以幫個忙。第二次說沒關係，他弄好了。|你什麼時候回的？|「好了」的「了」還沒跳出來，我就回「好啊，要幫什麼？」',
'我並沒有刻意避開任何人。即使行程如此緊湊，對方每一則訊息我都親自讀過，而且不只一次，有些甚至可以整段背出來。|針對外界質疑我的手機還停留在未讀，我願意當場示範。也請大家先往後退一點，不要突然碰到我的手。|你為什麼一直按著那則訊息？|按著可以偷看，放開就沒了。|那你怎麼回？|完了。你麥克風剛剛撞到我，已讀了。'
]],
['明天再減肥', /減肥|減脂|宵夜|消夜|節食|吃太多|吃飽了|不餓|不吃了|戒糖|健身/, [
'從今天開始，本人絕對不碰晚上十點以後的宵夜。昨晚九點五十八分，我也確實在截止之前把手上的食物全部交給了家人。|網路上流傳十一點有人目擊我坐在客廳吃鹽酥雞，我理解畫面容易讓人誤會。請注意看，當時我兩隻手都放在膝蓋上。|所以你沒有碰那包鹽酥雞？|沒有，我妹一塊一塊餵的。|你妹怎麼可能這麼好？|她以為我在看她手機。我一張嘴，她就拿東西塞。',
'本人已經開始執行少量多餐。今天的便當只吃了三分之一，絕不因為老闆多給一塊排骨就擅自更動份量。|每次用餐結束，我都會把剩下的蓋好、綁回去，確實離開用餐區。關於這一點，辦公室的監視器都可以作證。|另外三分之二呢？|分成兩餐吃掉了。|三餐分別在幾點？|十二點、十二點零四分、十二點零七。中間還有走路。'
]],
['我沒錢', /沒錢|好窮|吃土|月光|窮死|薪水|月底|破產|沒預算|省錢|錢包|存錢/, [
'本人的財務狀況相當穩定。以帳戶現有的餘額來看，未來整整一個月，就算完全沒有收入，仍足以維持目前的生活水準。|至於家人是否在經濟上提供協助，這部分我要特別澄清，從上個月開始，我媽就沒有再匯過任何一筆錢給我。|那你現在一餐的預算多少？|不用錢。我媽煮什麼就吃什麼。|她要是沒煮呢？|有。我剛剛打去，她說有。',
'本人並無超支。這個月開始，我把每一天省下來的錢都放進一個信封，信封外面清楚寫著日期和金額，任何人都能查帳。|截至今天，三十一個信封已全部備妥。為了維護個人隱私，裡面的細節恕我不便公開，還請各位體諒。|你今天省了多少？|十二塊。|那信封裡怎麼只有一張紙？|那張是欠條。明天的我已經不肯借了。'
]],
['在嗎', /^(?:你|請問|哈囉)?在嗎|方便嗎|有空嗎|能幫|幫個忙|小忙|可以問|可以麻煩/, [
'在尚未確認對方是否方便之前，我刻意不透露任何細節。這是一個可以用「在」或「不在」回答的問題，沒有任何負擔。|網路上傳言我已經把一張雙人床墊搬到他家巷口，這裡我要鄭重更正。床墊目前還在車上，連塑膠套都還沒拆。|你為什麼不直接問他能不能幫你搬家？|他上次說，這種事要早點講。|所以你這次提早多久講？|我現在還在一樓。他住五樓。',
'本人向來尊重朋友的時間。昨晚先傳兩個字，是希望他有充分的機會決定是否加入對話，不必一開始就面對太多資訊。|目前雙方已經取得聯繫，他也親口給了非常明確的答覆。雖然內容跟我原先預期略有不同，我仍會尊重他的選擇。|他有回你？|有。他說他不在。|那你怎麼知道是他本人回的？|他按著語音講的。後面他老婆還補一句「你打字啦」。'
]],
['我先睡了', /先睡|睡了|想睡|睡覺|睡不著|要睡|早睡|晚安|熬夜|睡過頭|賴床/, [
'昨晚十一點，本人已依約關燈、上床，手機也確實放在床頭充電。整個過程符合一般社會大眾對於「就寢」的認知。|至於凌晨三點仍有帳號活動一事，我願意承認，入睡前手指確實有過幾次小幅度的上下滑動。但我連身都沒有翻。|你三點還傳影片給我。|那個很好笑，我怕早上找不到。|我三點零一分回你，怎麼沒讀？|拜託，我十一點就跟你說我要睡了。你讓我怎麼讀？',
'關燈以後，本人已將手機放到伸手拿不到的地方。這是經過多次實測才選定的距離，無論如何伸長手臂都碰不到螢幕。|很高興向大家報告，昨晚我確實沒有再把手機拿回床頭。所有充電設備的位置也都維持原狀，完全沒有移動。|有比平常早睡嗎？|沒有。|不是拿不到手機了？|後來我把枕頭拿到床尾，腳朝另一邊睡。'
]],
['隨便看看', /隨便看|先看看|看看而已|不買|又買|下單|包裹|購物|網購|剁手|買太多/, [
'我今天進店裡的目的從頭到尾都只有參觀。店員第一次靠近時，我便已清楚告知這項立場，雙方當下並無任何異議。|整個下午，我沒有向任何一位店員表示「我要買」。如果有完整錄音，大家可以確認，最後一句我說的甚至是「不用了」。|所以你真的沒買？|我真的說了不用。|店員前一句問什麼？|發票要不要印出來。',
'這次逛街本人嚴格遵守了出門前的承諾，沒有刷卡，沒有領錢，甚至連錢包都沒帶。以上三點我都願意接受檢驗。|至於為何手上有這麼多袋子，請不要忽略陪同逛街的朋友。過程中每一筆交易都由她親自處理，我從未經手。|你朋友送的？|她先幫我付。|什麼時候還她？|她剛剛傳了試算表給我。連下面的分頁都有我的名字。'
]],
['我想離職', /離職|辭職|不幹了|不想上班|工作好累|不做了|辭呈|想退休|上班好累/, [
'對於外界盛傳我有離開公司的打算，本人必須強調，我跟這間公司有非常深厚的感情。這段時間，我多次在下班後留在座位上，久久無法起身。|就在昨晚，我又打開那封信，從第一個字看到最後一個字。說真的，每次看到最後那個數字，我的眼淚就會掉下來。|你在看老闆寫的慰留信嗎？|房東寄來的續約通知。|所以你決定留下來了？|對。還順便問主管，禮拜六缺不缺人。',
'本人對於未來的規劃非常明確。該交接的資料已經整理完畢，每一份檔案都標註了日期與用途，接手的人可以立刻上手。|今天上午我終於鼓起勇氣走進主管辦公室。還沒等我開口，主管就握住我的手，說他一直在等這一天。|他早就知道你要走？|不知道。他說他也整理好了。|整理什麼？|他的交接清單。他先講的，所以我要接。'
]]
];

const soundbites = [
 ['我得準時走，六點要接小孩。','我有個會要開。四個人，缺一不可。','下班後有代理人，訊息一定會回。'],
 ['我人就在門口，拜託店員別再出來找了。','只差一個紅綠燈。不信我拍給你看。','地圖上真的寫五分鐘啊。'],
 ['吃哪間你們決定，我不干涉。','三十二間刪到剩一間，大家都有參與。','你們說店名，我只負責回應。'],
 ['我只叫他自己想想，哪裡惹我不開心。','他問六句，我就回六句。','我還特地打電話問他要吃什麼。'],
 ['我們從大一約吃飯，昨天終於吃到了。','隔了兩年，昨天終於全員到齊。','都訂好位了，只有人數變了一下。'],
 ['我剛才真的打了八分鐘的字。','我看到就想回了，只是剛好在忙。','我每一則訊息都有讀啊。'],
 ['昨晚十點過後，我雙手沒碰過任何食物。','我在少量多餐。便當只吃了三分之一。'],
 ['我的存款，再一個月不工作都夠用。','省下來的錢，我每天都裝進信封。'],
 ['我先問他在不在，是尊重他的時間。','我只問了兩個字，完全沒有給他壓力。'],
 ['我昨晚十一點就跟你說晚安了。','我把手機放在手伸不到的地方了。'],
 ['我跟店員說的最後一句就是「不用了」。','我出門沒帶錢，這些袋子是朋友提的。'],
 ['昨晚又看了一次那封信，看到哭。','我拿著交接清單去找主管，他超開心。']
];
// 沒有對應題材時，從「這句話被誰聽到」發展故事，避免替玩家亂猜意思。
const openMic = [
'請不要斷章取義，把前後兩句也放出來。|目前在群組裡流傳的截圖，只保留了中間最引人注目的那一句，完全忽略本人發言時的前因後果。|本人在此鄭重要求，請原始發文者把前面那句、後面那句，一字不漏地公開。大家聽完，自然就知道問題出在哪裡。|好，前一句是什麼？|我跟你講喔。|後一句呢？|你不要跟別人講喔。',
'那段錄音沒有取得我的同意。|關於這段長達四十七秒的錄音，本人完全不知情，更沒有授權任何人在大庭廣眾之下播放，尤其是最後那一小段。|請各位設身處地想一下，一個人以為自己在私底下跟朋友說話，結果每一個字都被清清楚楚錄下來，這合理嗎？|誰錄的？|我。我要傳語音給我朋友。|那怎麼會外流？|我按著講完，才發現群組名稱後面有個括號，裡面寫兩百八十六。',
'這絕對不是我會說的話。|為釐清真相，我連夜翻遍所有聊天紀錄，逐字比對過去三年來我跟朋友講話的習慣。事實證明，我絕對不可能用這種語氣發言。|尤其是結尾。認識我的人都知道，再嚴肅的事情，到了最後我都會習慣性地多補幾個字，還請媒體查證。|我們找到沒裁過的截圖了。|你看，是不是有少？|少了三個字，有差這麼多？|有啊。少了「哈哈哈」，我看起來像個人渣。',
'這句話本來就只是打給自己看的。|這是本人在手機上隨手記下的一點個人想法，原本只打算留給日後的自己參考，沒有邀請任何人參與討論的意思。|使用這個記事空間將近兩年，從買菜清單到工作上的不滿，都只有我一個人發言。直到今天早上，畫面突然出現一個我從沒看過的字。|什麼字？|「好」。|你不是傳給自己嗎？|我一直以為那個群組只剩我。剛剛我爸說他忍兩年了。',
'我已經第一時間收回，請大家放心。|這段文字在對話中只出現了短短兩秒。察覺狀況不對的當下，本人就採取行動，並且逐一確認螢幕上已找不到任何相關內容。|我知道在場各位都有截圖。請大家先不要急著公布，我現在有一個操作上的小問題，想先跟比較懂手機的朋友確認一下。|按完之後，畫面上寫什麼？|已刪除。|你按的是「刪除」還是「收回」？|你先不要講。拜託你先教我怎麼把它弄回來，我要收回。',
'這是我私底下跟最信任的人說的。|由於事涉個人隱私，當時我特別選在家中最安靜的角落，以極低的音量說出這句話。我也反覆提醒對方，這件事只能有我們兩個人知道。|對方聽完以後，非常肯定地表示不會轉述。基於彼此多年來的信任，這部分我到現在都沒有懷疑過。|對方是誰？|我媽。她真的沒有跟別人講。|那為什麼菜市場每一攤都知道？|她接電話按擴音。我那時候還聽到有人問我要不要蔥。',
'聲明是我自己寫的，沒有人在旁邊教。|我願意為自己說過的每一個字負責。外界不斷暗示有人在旁邊指導，對於一個有獨立思考能力的成年人而言，這是非常嚴重的指控。|今天站在這裡，我不看稿子，也沒有戴耳機。請各位直接問，我都會用自己的方式回答，完全不需要徵詢任何人的意見。|你確定沒人教你？|確定。|那你怎麼一直回頭看？|媽，這題妳剛剛沒有教。',
'我已經跟每一位聽到的人道過歉了。|事發後，本人立即向在場的每一位朋友致歉。為了不讓大家感受到任何壓力，我決定以不記名的方式，蒐集所有人最真實的回應。|截至目前，回收率達百分之百。所有人的意見都非常一致，這是我們這群朋友認識這麼多年以來，難得出現的共識。|大家都原諒你了？|他們每個人都回同一個字。|「好」嗎？|「蛤」。麥克風沒開。我剛剛鞠躬的時候才看到。'
];
const starts = [
 '關於「§」，本人在此澄清。',
 '關於外界熱烈討論的「§」，容我把話說清楚。',
 '今天召開記者會，主要是為了回應「§」這幾個字引發的誤會。',
 '有關「§」的種種傳言，我本來不想多談。但既然大家都來了，我就簡單講兩句。',
 '這兩天，很多朋友都在問我「§」的事。在回答之前，請容我先還原一下當時的狀況。'
];
const quips=[
 ['我長話短說，','先講兩小時。'],['我澄清一下，','事情更嚴重。'],['這題我會！','我會迴避！'],['請大家冷靜，','尤其是我。'],['容我說明。','我也剛知道。']
];

// 加長版按相同題材補上細節，題目仍以文字節點插入。
const minutes=[
 '首先要感謝公司一直以來把我們當成家人看待。正因為如此，當我的家人說今天要早點回家時，我希望另一邊的家人可以不要在五點五十九分，才拿著一張椅子滑到我旁邊。',
 '在此也要謝謝各位沿途傳來的位置資訊。尤其是那張桌菜的照片，每次放大來看，盤子裡的東西就會少一點。雖然我人還沒到，整頓飯吃下來，竟然也有一種參與感。',
 '有人說，不然大家各提兩間，最後再投票就好。這個做法去年尾牙試過一次。我記得當天中午十二點開始提名，下午兩點半，第一名休息了。',
 '至於我為何能精確地說出去年九月十七日晚上八點零三分發生過什麼事，純粹是因為記性好。跟我手機裡那本叫「以免你說沒有」的相簿，沒有直接關係。',
 '其實在這段期間我們有過很多共識。每次有人說「怎麼都約不出來」，不到三分鐘，八個人就會陸續回覆「真的」。單就出席率來看，那三分鐘是最適合聚餐的。',
 '很多人看到我還有時間在群組裡回貼圖，就以為我很閒。各位，貼圖只要按一下，回答「你現在有空嗎」卻有可能讓我接下來的整個下午都沒空。',
 '針對部分人士以體重計上的數字作為唯一依據，我認為並不公平。今天早上光是將同一台體重計移到浴室不同的磁磚上，本人就成功減掉一點八公斤。',
 '這段時間我也開始記帳。記帳最大的好處，就是以前每到月底都不知道錢跑去哪裡，現在我非常清楚。星期三晚上八點十六分，吃進去了。',
 '也有人認為我可以把事情一次講完。但這樣等於在對方還沒來得及回答之前，就先讓他知道回答的後果。這對我來說，坦白講，很不公平。',
 '有些人把睡前那段時間叫做今天，有些人認為過了十二點就算明天。本人一向採取比較嚴謹的標準，眼睛閉上再張開，而且中間做過一場夢，才算隔天。',
 '店員說，喜歡都可以拿起來看，不買沒關係。這句話對本人幫助很大。尤其是後半句，從我踏進店裡到我離開店裡，他總共對我說了十七次，最後一次聲音有點抖。',
 '另外，這幾天確實陸續有同事跑來跟我說「好羨慕你」。說完之後他們都會看一下四周，拿出私人手機，問我能不能把履歷的空白檔也寄一份給他。',
 '今天出席的朋友裡，有些人只看過截圖，有些人只聽過轉述。最讓我感動的是坐在第一排的阿姨，她到現在還不知道發生什麼事，單純是看到這邊有擺椅子。'
];
const addenda=[
 ['講到這裡，我想請大家再念一次「§」。請不要笑。後面穿白衣服那位先生，你笑完麻煩把麥克風傳給下一位。','眼看時間已經不早，最後我再補充一點。剛剛工作人員遞給我的紙條，上面寫的「還有兩分鐘」，是二十分鐘前寫的。'],
 ['會前我們曾將「§」幾個字印在紙上，發給現場所有人。回收的時候，有九成的人在背面寫了意見。剩下一成折成紙飛機，目前還有兩架在冷氣上面。','以上如果還有不清楚的地方，歡迎各位會後單獨來問。我們準備了一間隔音很好的小房間。我會先進去，門從裡面鎖。'],
 ['我知道，對許多人來說，「§」只是一句話。但為了向大家解釋這一句話，光是昨天晚上，我就跟三位朋友各通了一次電話。今天早上，三位不約而同把我設成靜音。','最後，麻煩各位把今天的重點帶回去。工作人員已將重點整理成一張紙。紙的背面是空白的，正面也是。希望各位能體諒他的難處。'],
 ['昨天晚上，我試著對鏡子說了幾次「§」。第一次講完，我覺得有必要再解釋。第二次講完，我覺得鏡子裡那個人看起來好像也沒有很相信。','以上發言如果前後有任何不一致的地方，請優先採用對我比較有利的那一段。有兩段以上對我有利的，麻煩都播，謝謝。']
];
const $ = id => document.getElementById(id);
const field = $('topic');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const bags = new Map();
let round, batch = 0, count = 0, toastTimer, extended = false;

// 第一次先播寫好的開場。抽完一輪再洗，連續兩場不重複。
function draw(key, size, first = false) {
  let bag = bags.get(key);
  if (!bag) {
    bag = { last: -1, picks: [] };
    bags.set(key, bag);
  }
  if (!bag.picks.length) {
    const list = Array.from({length:size}, (_,i) => i);
    for(let i = size - 1; i > 0; i--) {
      const j = Math.floor(Math.random()*(i+1));
      [list[i],list[j]] = [list[j],list[i]];
    }
    const k = first && bag.last === -1 ? list.indexOf(0) : list[0] === bag.last ? 1 : 0;
    [list[0],list[k]] = [list[k],list[0]];
    bag.picks = list;
  }
  return (bag.last = bag.picks.shift());
}
function write(topic) {
  const n = cases.findIndex(([name,test]) => name === topic || test.test(topic));
  let parts;
  if (n < 0) parts = openMic[draw('free',openMic.length,true)].split('|');
  else {
    const group=cases[n][2], i=draw(n,group.length,true);
    parts = [soundbites[n][i], ...group[i].split('|')];
  }
  const [clip,body,end,...qa]=parts;
  const [before,after]=starts[draw('start',starts.length,true)].split('§');
  const [padding,finish]=addenda[draw('extra',addenda.length)];
  const middle=n<0 ? minutes[minutes.length-1] : minutes[n];
  return {topic,before,after,body,end,lines:[clip,...qa],padding,middle,finish};
}
function node(tag, text, cls) {
  const el=document.createElement(tag);
  el.textContent=text;
  if(cls) el.className=cls;
  return el;
}
function tell(msg) {
  const toast=$('notice');
  clearTimeout(toastTimer);
  toast.textContent=msg;
  toast.hidden=false;
  toastTimer=setTimeout(()=>{toast.hidden=true},2050);
}
function refreshInput() {
  $('clear').hidden=!field.value;
  for (const el of $('samples').children) el.setAttribute('aria-pressed',String(el.textContent===field.value.trim()));
  $('submitText').textContent = count > 1 && field.value.trim()===round.topic ? '再掰一版' : '開始瞎掰';
}
function showExamples(){
  const list=$('samples');
  list.replaceChildren();
  for (const entry of cases.slice(6*batch,6*batch+6)) {
    const choice=node('button',entry[0]);
    choice.type='button';
    choice.addEventListener('click',()=>{ field.value=entry[0]; start(true); });
    list.append(choice);
  }
  refreshInput();
}
function fitNews(keyboard) {
  const card=$('news');
  if(keyboard) card.focus({preventScroll:true});
  const rect=card.getBoundingClientRect();
  if(rect.top<0 || rect.bottom>innerHeight-5) {
    card.scrollIntoView({block:'start',behavior:reduced.matches?'instant':'smooth'});
  }
}
const roles=['發言鴨','記者','發言鴨','記者','真心話'];
function showTruth(isTrue,move,keyboard=false) {
  $('reportTitle').textContent=isTrue?'翻成人話':'發言人聲明';
  $('copyText').textContent=isTrue?'複製對話':'複製聲明';
  $('truth').hidden=!isTrue;
  $('public').hidden=isTrue;
  if(isTrue) {
    $('headline').textContent='「'+round.topic+'」';
    $('dialogue').replaceChildren(...round.lines.map((text,i)=>{
      const row=node('div','','turn');
      row.append(node('span',roles[i],'speaker'),node('p',text));
      row.style.animationDelay=(i*125)+'ms';
      return row;
    }));
    $('quip1').textContent='這段可以';
    $('quip2').textContent='不要播嗎？';
  } else {
    [$('quip1').textContent,$('quip2').textContent]=round.quip;
  }
  $('status').textContent=(isTrue?'已翻成人話':'第 '+count+' 場聲明')+'，'+round.topic;
  if(move) fitNews(keyboard);
}
function renderArticle() {
  const {topic,before,after,body,end,padding,middle,finish}=round;
  const lead=node('p',before);
  lead.append(node('bdi',topic,'topic'),document.createTextNode(after));
  const paragraphs=[lead,node('p',body),node('p',end)];
  if(extended) {
    const [start,stop]=padding.split('§');
    const expansion=node('p',start);
    expansion.append(node('bdi',topic),document.createTextNode(stop));
    paragraphs.splice(2,0,node('p',middle));
    paragraphs.push(expansion,node('p',finish));
  }
  $('article').replaceChildren(...paragraphs);
}
$('length').onclick=()=>{
  extended=!extended;
  $('length').setAttribute('aria-checked',String(extended));
  renderArticle();
  if(!$('truth').hidden) showTruth(false,false);
  tell(extended?'已切換加長版，請自備便當。':'已切回短版聲明。');
};
function start(move,keyboard=false) {
  const topic = field.value.trim();
  if (!topic) {
    field.focus(); tell('先寫一句話，或挑個題目給我掰！'); return;
  }
  field.blur();
  count++;
  round=write(topic);
  round.quip=quips[draw('quip',quips.length,true)];
  const article=$('article');
  renderArticle();
  if(move && !reduced.matches && article.animate) article.animate([{opacity:.3,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:210});
  refreshInput();
  showTruth(false,move,keyboard);
}
$('form').addEventListener('submit',event=>{
  event.preventDefault();
  start(true, !!event.submitter && event.submitter.matches(':focus-visible'));
});
field.addEventListener('input',refreshInput);
$('clear').onclick=()=>{field.value='';refreshInput();field.focus()};
$('shuffle').onclick=()=>{batch=(batch+1)%(cases.length/6);showExamples()};
$('reveal').onclick=e=>showTruth(true,true,e.detail===0);
$('back').onclick=e=>showTruth(false,true,e.detail===0);
$('copy').onclick=async ()=>{
  const {topic,lines}=round;
  const plain=$('truth').hidden
    ? Array.from($('article').children,el=>el.textContent).join('\n\n')
    : ['「'+topic+'」',...lines.map((s,i)=>roles[i]+'：「'+s+'」')].join('\n');
  if(await WJ.copy(plain,true)) tell('已複製，麥克風也幫你關了。');
  else tell('瀏覽器擋下了複製，請長按文字選取。');
};

// 梗圖獨立排版。逐行量字，長字串、表情符號與手機上的不同字型都可自動換行。
const fontStack='"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';
function font(px,weight=800) {return weight+' '+px+'px '+fontStack}
const graphemes = typeof Intl.Segmenter==='function' ? new Intl.Segmenter('zh-Hant',{granularity:'grapheme'}) : null;
function wrap(ctx,txt,px,width,weight=800) {
  ctx.font=font(px,weight);
  const chars=graphemes?Array.from(graphemes.segment(txt),v=>v.segment):Array.from(txt);
  const lines=[]; let line='';
  for(const c of chars) {
    if(line && ctx.measureText(line+c).width>width) {
      let tail='';
      if(/[。！？；，」）…、：]/u.test(c) || /[「（]$/u.test(line)){
        const last=Array.from(line).pop();
        if(last && line.length>last.length) {tail=last;line=line.slice(0,-last.length)}
      }
      lines.push(line);line=tail;
    }
    line+=c;
  }
  if(line) lines.push(line);
  // 末行太短時，優先在逗點、句點附近換行。
  const last=lines.length-1;
  if(last>0 && ctx.measureText(lines[last]).width < width*.4) {
    const pair=lines[last-1]+lines[last];
    const units=graphemes?Array.from(graphemes.segment(pair),v=>v.segment):Array.from(pair);
    let best=Infinity;
    for(let i=1;i<units.length;i++) {
      const a=units.slice(0,i).join(''), b=units.slice(i).join('');
      if(/^[，。！？；」）…、：]/.test(b)||/[「（]$/.test(a))continue;
      const wa=ctx.measureText(a).width,wb=ctx.measureText(b).width;
      if(Math.max(wa,wb)>width)continue;
      const cost=Math.abs(wa-wb)+(/[，。！？；：]$/.test(a)?0:width*.32);
      if(cost<best){best=cost;lines[last-1]=a;lines[last]=b}
    }
  }
  return lines;
}
async function getArt(id,w,h) {
  const svg=$(id).cloneNode(true);
  svg.setAttribute('width',w);
  svg.setAttribute('height',h);
  if(id==='duck')svg.lastElementChild.remove();
  const pic=new Image();
  pic.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(svg));
  await pic.decode();
  return pic;
}
async function makePoster({topic,lines}) {
  const cv=document.createElement('canvas');
  const c=cv.getContext('2d');
  const ink='#191815',yellow='#ffda32',paper='#fffef7';
  const title=wrap(c,'「'+topic+'」',58,948,900);
  const rows=lines.map((s,i)=>wrap(c,s,i===4?50:43,735,i===4?900:700));
  const heights=rows.map((v,i)=>v.length*(i===4?68:60)+49);
  cv.width=1080;
  cv.height=350+title.length*78+heights.reduce((a,b)=>a+b,0)+112;
  const box=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
  const print=(t,x,y,size,color=ink,weight=800,align='left')=>{
    c.textAlign=align;c.textBaseline='middle';c.fillStyle=color;c.font=font(size,weight);c.fillText(t,x,y);
  };
  box(0,0,cv.width,cv.height,paper);
  box(0,0,1080,302,yellow);
  for(let y=9;y<302;y+=16) for(let x=0;x<1080;x+=16){
    c.fillStyle='#efae26';c.beginPath();c.arc(x+(y%32>16?8:0),y,3.2,0,Math.PI*2);c.fill();
  }
  const art=await Promise.all([getArt('wordmark',1100,403),getArt('duck',1220,648)]);
  c.save();c.beginPath();c.rect(0,0,1080,302);c.clip();
  c.drawImage(art[0],34,33,525,193);
  c.drawImage(art[1],515,6,580,308);c.restore();
  box(116,223,352,56,ink);print('記 者 會 精 華',292,251,34,'white',900,'center');
  box(0,299,1080,8,ink);
  let y=343;
  for(const t of title){print(t,540,y+30,58,ink,900,'center');y+=78}
  y+=9;
  rows.forEach((list,i)=>{
    const last=i===4, speak=i%2===0;
    if(last)box(8,y,1064,heights[i],'#ffeb95');
    else if(i){c.save();c.setLineDash([13,11]);c.strokeStyle='#b0a998';c.lineWidth=3;c.beginPath();c.moveTo(54,y);c.lineTo(1026,y);c.stroke();c.restore()}
    box(54,y+23,170,66,ink);
    box(59,y+28,160,56,last?'#e53c2d':speak?ink:yellow);
    print(roles[i],139,y+55,35,speak?'#fff':ink,900,'center');
    list.forEach((t,k)=>print(t,253,y+(last?59:55)+k*(last?68:60),last?50:43,last?'#b92419':ink,last?900:700));
    y+=heights[i];
  });
  box(0,cv.height-92,1080,92,ink);
  print('無界創意工作室',540,cv.height-47,32,'#fffdf3',700,'center');
  c.strokeStyle=ink;c.lineWidth=16;c.strokeRect(0,0,1080,cv.height);
  return cv.toDataURL('image/png');
}
const poster=$('poster');
let posterName='';
function openPoster(src,name,title){posterName=name;$('posterTitle').textContent=title;$('preview').src=src;$('preview').alt=title;if(poster.showModal)poster.showModal();else WJ.downloadUrl(src,name)}
$('save').onclick=async()=>{
  const captured=round;
  $('save').disabled=true;
  try{
    const src=await makePoster(captured);
    if(round!==captured || $('truth').hidden)return;
    openPoster(src,'講人話-記者會.png','記者會精華');
    if(window.wjUsed)wjUsed();
  }catch(e){tell('這個瀏覽器無法製圖，請複製對話或截圖。')}
  finally{$('save').disabled=false}
};
$('close').onclick=()=>poster.close();
poster.onclick=e=>{ if(e.target===poster && (e.clientX<poster.getBoundingClientRect().left||e.clientX>poster.getBoundingClientRect().right||e.clientY<poster.getBoundingClientRect().top||e.clientY>poster.getBoundingClientRect().bottom))poster.close() };
$('download').onclick=()=>WJ.downloadUrl($('preview').src,posterName);
start(false);
showExamples();

})();
