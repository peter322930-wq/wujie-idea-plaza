/* 異世界人生重開模擬器｜資料第九批（12-25）：世界線與八大系列（點子來自主人轉來的 GPT 清單，文字由 Claude 重寫）
 * 主人：「沒和原本重複的都加，職業那些也是；這遊戲不太需要管平衡，做來大家好玩的」。
 * 內容：提示詞術士（生成式AI解鎖的新職業）＋水晶紀元；八個新的世界大事（文明革命、神明罷工、宇宙異常）；
 * 社會亂象、哲學思想實驗、宇宙異常、神明、生態演化、溫馨、細思極恐各系列事件。
 * 要在 data_late.js 之後載入。只能往後加、不要改編號（存檔記編號）。 */
(function (root) {
  'use strict';
  const D = typeof module === 'object' && module.exports ? require('./data.js') : root.IsekaiData;

  // ---------- 新職業：提示詞術士（生成式AI問世後才轉得到） ----------
  D.jobs.push({ id: 'prompter', name: '提示詞術士', tier: 2 });
  [
    ['禮貌咒語', '每句話開頭都加「請」。智力 +2、容顏 +1', { INT: 2, CHR: 1 }, 0],
    ['一次說清楚', '把問題寫成三頁。智力 +3', { INT: 3 }, 0],
    ['懂得懷疑', '水晶說的每句話都先查證。意志 +3', { WIL: 3 }, 1],
    ['開課天賦', '什麼都能包裝成課程。財富 +4、善惡 -3', { MNY: 4, KRM: -3 }, 1],
    ['跟水晶吵架', '吵贏過一次。創造力 +3、精神狀態 -3', { CRE: 3, SAN: -3 }, 2],
  ].forEach((t, i) => D.traits.push({ id: 'prompter_t' + i, pool: 'prompter', name: t[0], desc: t[1], eff: t[2], grade: t[3] }));

  // ---------- 新職業：料理大師（讀《廚神秘笈》才會當上） ----------
  D.jobs.push({ id: 'chef', name: '料理大師', tier: 2 });
  [
    ['絕對味覺', '吃一口就知道放了什麼。創造力 +2、健康 +1', { CRE: 2, HLT: 1 }, 0],
    ['火候掌控', '連魔物都能煮得剛剛好。力量 +2、魔力 +1', { STR: 2, MAG: 1 }, 0],
    ['媽媽的味道', '每道菜都讓人想家。善惡 +4、精神狀態 +3', { KRM: 4, SAN: 3 }, 1],
    ['料理系統滿級', '系統面板只剩一個按鈕：「開飯」。創造力 +5', { CRE: 5 }, 2],
  ].forEach((t, i) => D.traits.push({ id: 'chef_t' + i, pool: 'chef', name: t[0], desc: t[1], eff: t[2], grade: t[3] }));

  // ---------- 世界大事 ----------
  D.world.push(
    { id: 'crystal_era', name: '水晶紀元', dur: [30, 60], text: '王國宣布進入「水晶紀元」。所有文件、法律和情書，從此都由水晶撰寫，再由另一顆水晶閱讀。', eff: { INT: 1 }, end: '水晶紀元結束了。原因是最後一個會自己寫字的人，寫了一本書叫《我們到底在幹嘛》。' },
    { id: 'steam', name: '魔力蒸汽機革命', start: [12, 70], dur: [6, 10], chance: 0.3, text: '一位鐵匠發明了魔力蒸汽機：只要燒煤，就能放出跟大魔導師一樣強的火球。全國的魔法師一夜之間面臨失業。', eff: { MNY: 1 }, end: '蒸汽機普及了。魔法師們轉行去當「蒸汽機的祈福師」，因為機器偶爾會爆炸。' },
    { id: 'immortal', name: '永生技術', start: [20, 80], dur: [10, 20], chance: 0.25, text: '王立研究院宣布：永生技術完成了，但很貴。貴族們排隊接受手術，從此不再死亡。', eff: { SAN: -1 }, end: '永生技術被廢止了。理由是貴族們活太久，已經沒有人記得當初為什麼要讓他們永生。' },
    { id: 'memory', name: '記憶交易所', start: [14, 70], dur: [6, 12], chance: 0.25, text: '王都開了一間「記憶交易所」。人們可以把自己的記憶裝進瓶子出售，童年的回憶特別值錢。', end: '記憶交易所倒閉了。老闆把最後一瓶記憶喝掉，忘了自己開過交易所。' },
    { id: 'telepathy', name: '思想通訊網', start: [16, 70], dur: [4, 8], chance: 0.22, text: '一種新的魔法讓全國人民能直接讀取彼此的想法。第一個月，王國離婚率創下歷史新高。', eff: { SAN: -3 }, end: '思想通訊網關閉了。全國投票的結果是：大家寧可不知道。' },
    { id: 'stars', name: '星際文明降臨', start: [10, 80], dur: [5, 10], chance: 0.2, text: '一支外星艦隊停在王國上空。他們調查了三個月，宣布把傳說中的巨龍列為「未受保護的瀕危物種」。', end: '外星艦隊離開了，留下一塊告示牌：「請勿餵食巨龍。」' },
    { id: 'godstrike', name: '神明罷工', start: [12, 75], dur: [2, 4], chance: 0.25, danger: 1.3, text: '眾神宣布罷工。全國的治癒魔法停止運作，教會緊急與神明展開勞資協商。', eff: { FTH: -5 }, end: '勞資協商成功了。神明爭取到每週休息一天，那一天叫做「星期日」。' },
    { id: 'sun2', name: '第二顆太陽', start: [8, 80], dur: [3, 6], chance: 0.2, danger: 1.2, text: '某天早上，天上出現了第二顆太陽。學者們吵了一個月是不是神蹟，農民們只關心曬衣服變快了。', eff: { HLT: -1 }, end: '第二顆太陽不見了。後來才知道，那是一頭很會發光的龍在曬太陽。' },
    { id: 'border', name: '世界邊界縮小', start: [15, 80], dur: [5, 9], chance: 0.15, danger: 1.3, text: '探險隊回報：世界的邊界每年往內縮一點。地圖師公會每年都要重畫一次地圖，非常開心。', eff: { SAN: -3 }, end: '邊界停止縮小了。據說是有人去盡頭貼了一張「施工中，請繞道」。' }
  );

  D.deaths.push(
    { id: 'd_wl_halluc', kind: 'br', name: '水晶說可以', text: '你問水晶這座吊橋安不安全。水晶非常有自信地說安全，還附上了三個出處。三個出處都是它自己寫的。', grade: 1 },
    { id: 'd_wl_steam', kind: 'br', name: '過熱', text: '你為了證明魔法比機器強，跟蒸汽機比賽連發火球。你贏了。蒸汽機沒有爆炸，你有。', grade: 1 },
    { id: 'd_wl_bliss', kind: 'br', name: '幸福', text: '你走進了幸福水晶，再也沒有出來。看守的人說，你臉上的表情，是他這輩子看過最好看的。', grade: 2 },
    { id: 'd_wl_heir', kind: 'br', name: '等繼承', text: '你等著繼承爵位等了一輩子。你的父親在你的葬禮上致詞，說你是個很有耐心的孩子。', grade: 1 },
    { id: 'd_wl_gravity', kind: 'br', name: '往上掉', text: '重力反轉的那一天，你剛好在戶外。後來的人說，你是王國史上第一個「掉到天上」的人。', grade: 1 },
    { id: 'd_wl_mirror', kind: 'br', name: '換你了', text: '某天晚上，鏡子裡的你沒有跟著動。它笑了一下，說：「換你了。」隔天早上，家裡的人覺得你氣色變好了。', grade: 2 }
  );

  D.events.push(
    // ===== 料理大師的另一條路（不靠秘笈） =====
    { id: 'j_chef', age: [16, 70], w: 1, job: 'chef', req: { CRE: 15, HLT: 12 }, text: '你在{town}開了一間只有四個座位的小館子。第一個月只來了三個客人，第二個月門口排了一條街。', grade: 1 },
    // ===== 提示詞術士：世界線職業 =====
    { id: 'j_prompter', age: [14, 80], w: 3, job: 'prompter', free: true, if: 'WLD?[genai]|WLDH?[genai]', req: { INT: 10 }, text: '你發現跟水晶說話是一門學問。你在{town}掛出招牌：「提示詞術士，問什麼都問得出來。」', grade: 1 },
    { id: 'k_prompter1', age: [15, 90], w: 3, if: 'JOB=prompter', text: '客人要你問水晶「怎麼讓我的伴侶回心轉意」。水晶寫了一首很長的詩。伴侶看完說：「這不是你寫的吧。」', eff: { MNY: 2, CRE: 1 } },
    { id: 'k_prompter2', age: [15, 90], w: 3, if: 'JOB=prompter', text: '你接到國王的委託：問水晶王國的未來。你問了三百次，每次答案都不一樣，你挑了國王最愛聽的那個交上去。', eff: { MNY: 3, REP: 2, KRM: -2 } },
    { id: 'k_prompter3', age: [15, 90], w: 2, if: 'JOB=prompter', text: '你被叫去作證：一顆水晶被指控抄襲。你問它有沒有抄，它說沒有。你問它確定嗎，它說對不起，有。', eff: { INT: 1, REP: 1 }, branch: [['RND<12', 'd_wl_halluc']] },
    { id: 'k_prompter_big', age: [20, 95], w: 6, old: true, grp: 'wl_prompt_big', if: 'JOB?[prompter]|JOBS?[prompter]', text: '你研究水晶這麼多年，終於找到了一個連天外工匠都不知道的祕密：讓水晶自己長出新水晶的方法。', grade: 2, choose: [
      ['帶領文明前往新紀元', { text: '你把方法公開給全世界。三年內，水晶開始幫人蓋房子、種田、治病，連史萊姆都學會了用水晶。', eff: { REP: 15, KRM: 10, INT: 3 }, wld: ['crystal_era', 40], grade: 3 }],
      ['開線上課程賺大錢', { text: '你把方法拆成九十九堂課，每堂一枚金幣，買滿九十九堂送「大師認證」。全世界的人都買了。你成了世界首富，財富暴漲一百倍。', eff: { MNY: 5, KRM: -15, REP: 5 }, mul: { MNY: 100 }, tag: ['wl_richest'], grade: 3 }],
      ['把方法燒掉', { text: '你看了一眼窗外排隊問水晶問題的人，把筆記丟進了壁爐。這是你這輩子做過最不像提示詞術士的事。', eff: { KRM: 8, WIL: 4, SAN: 5 }, grade: 2 }]] },
    { id: 'k_prompter_rich2', age: [25, 120], w: 5, if: 'TAG?[wl_richest]', text: '你的課程出了第二版、第三版、終極版。買過終極版的人收到通知：「終極版 2.0 上市了。」', eff: { MNY: 10, KRM: -3 }, untag: ['wl_richest'], tag: ['wl_richest2'] },
    { id: 'k_prompter_rich3', age: [30, 130], w: 5, if: 'TAG?[wl_richest2]', text: '國王來跟你借錢。你借了，然後開了一堂新課：「如何借錢給國王」。', eff: { MNY: 5, REP: 3 }, untag: ['wl_richest2'], grade: 1 },
    { id: 'wl_era_1', age: [6, 150], w: 6, if: 'WLD?[crystal_era]', text: '水晶紀元第十年。學校不再教寫字，改教「如何判斷一段文字是不是人寫的」。考試題目是水晶出的。', eff: { INT: -1, SAN: 1 } },
    { id: 'wl_era_2', age: [6, 150], w: 6, if: 'WLD?[crystal_era]', text: '水晶開始幫史萊姆寫履歷。史萊姆的就業率首次超過了人類。', eff: { SAN: -1 } },

    // ===== 文明科技革命（世界大事期間） =====
    { id: 'wl_steam1', age: [14, 90], w: 6, if: 'WLD?[steam]', text: '一位老魔法師在廣場抗議，舉著「火球要用心放」的牌子。路過的蒸汽機噴了他一臉煙。', eff: { SAN: -1 } },
    { id: 'wl_steam2', age: [14, 90], w: 5, if: 'WLD?[steam]&MAG>=14', text: '魔法公會發起「魔法與機器大對決」，選中了你當代表。', grade: 1, branch: [
      ['MAG>=20|RND<40', { text: '你贏了，大家歡呼。三個月後蒸汽機出了第二代，大家又不歡呼了。', eff: { REP: 5, MAG: 1 } }],
      ['RND<30', 'd_wl_steam'],
      ['', { text: '你輸了。你決定轉行去修蒸汽機，薪水比當魔法師高。', eff: { MNY: 3, SAN: -2 } }]] },
    { id: 'wl_immortal1', age: [16, 120], w: 6, if: 'WLD?[immortal]', text: '一位兩百歲的伯爵還在等他四百歲的父親把爵位傳給他。他說他已經不急了，他的兒子比較急。', eff: { SAN: 1 } },
    { id: 'wl_immortal2', age: [16, 80], w: 4, if: 'WLD?[immortal]&MNY>=18', text: '研究院派人來問你要不要接受永生手術，費用是你全部的財產。', grade: 2, branch: [
      ['WIL>=15', { text: '你拒絕了，說你還有很多事要趁死前做完。隔年你就做完了一半。', eff: { WIL: 2, SAN: 3 } }],
      ['', { text: '你做了手術。醫生說「理論上」你不會死了。你開始非常小心地過馬路。', eff: { MNY: -15, LSP: 40, SAN: -3 }, grade: 2 }]] },
    { id: 'wl_heir', age: [30, 90], w: 3, if: 'WLDH?[immortal]&MNY>=15', text: '你是貴族家的長子，你的父親接受了永生手術。你開始思考人生的意義。', branch: [['RND<15', 'd_wl_heir'], ['', { text: '你決定不等了，離家出走去當冒險者。父親寄信祝福你，信上說他會一直等你回來，反正他有的是時間。', eff: { WIL: 2, AGI: 1 } }]] },
    { id: 'wl_richest', age: [20, 120], w: 4, if: 'WLDH?[immortal]', text: '王國首富排行榜公布了。第一名已經連續八百年是同一個人，他的祕訣是「不要死」。', eff: { SAN: -1 } },
    { id: 'wl_memory1', age: [10, 120], w: 6, if: 'WLD?[memory]', text: '{town}有個人靠不斷賣自己的童年致富。他現在很有錢，但完全不記得自己為什麼想要有錢。', eff: { SAN: -1 } },
    { id: 'wl_memory2', age: [14, 100], w: 5, if: 'WLD?[memory]', text: '記憶交易所的人說，你的某一段記憶值一大筆錢。', grade: 2, choose: [
      ['賣掉初戀的回憶', { text: '你賣了。你拿到一大筆錢，和一種說不出來的空虛。偶爾看到某種顏色的花，你會不知道為什麼停下來。', eff: { MNY: 8, SAN: -5 } }],
      ['賣掉最丟臉的回憶', { text: '你賣了。交易所的人說這段記憶很受歡迎，因為大家都想笑。你走在路上，常常有陌生人看著你偷笑。', eff: { MNY: 4, SAN: 3, REP: -1 } }],
      ['一段都不賣', { text: '你拒絕了。你說你的記憶就算再丟臉，也是你的。這句話被別人記住，拿去交易所賣了。', eff: { WIL: 3, KRM: 2 } }]] },
    { id: 'wl_tele1', age: [12, 100], w: 6, if: 'WLD?[telepathy]', text: '思想通訊網開通後，{all}終於知道你一直以來在想什麼。你在想晚餐。一直都是晚餐。', eff: { SAN: 2, REP: 1 } },
    { id: 'wl_tele2', age: [16, 90], w: 5, if: 'WLD?[telepathy]', text: '你在會議上聽到所有人心裡都在想「快點結束」。你站起來說：「那就結束吧。」全場鼓掌，這是王國史上最短的會議。', eff: { REP: 3, CHR: 1 } },
    { id: 'wl_stars1', age: [10, 120], w: 6, if: 'WLD?[stars]', text: '外星人在{town}設了一個「人類觀察站」。他們最感興趣的是人類為什麼要排隊。', eff: { SAN: 1, INT: 1 } },
    { id: 'wl_stars2', age: [14, 100], w: 5, if: 'WLD?[stars]', text: '外星人頒布了巨龍保護法。屠龍勇者們集體失業，改行當「巨龍導覽員」。', eff: { MNY: 1 } },

    // ===== 社會與經濟亂象 =====
    { id: 'wl_so_master', age: [16, 45], w: 0.8, text: '冒險者公會公告：自下個月起，討伐史萊姆需要魔法學院的碩士學位。你看了看手上的木棍，去報名了學院。', eff: { INT: 2, MNY: -3 } },
    { id: 'wl_so_heroes', age: [16, 70], w: 0.8, text: '今年王國召喚了十萬名勇者，但全世界只有一位魔王。勇者們開始抽籤，抽到號碼的才能去打。魔王的城堡外面排了三條街。', eff: { SAN: 1 }, grade: 1 },
    { id: 'wl_so_premium', age: [10, 90], w: 0.8, text: '教會推出了新的祈禱方案：免費版祈禱會有廣告，高級會員版可以直達女神本人。你試了免費版，女神的回覆前面是一段賣藥水的廣告。', eff: { FTH: -2, SAN: -1 }, grade: 1 },
    { id: 'wl_so_pass', age: [14, 70], w: 0.8, text: '地下城被一家公司收購了。現在寶箱要先買「開箱通行證」才能開，通行證有季票和年票。', eff: { MNY: -2 }, branch: [
      ['AGI>=16|LUK>=18', { text: '你找到一個沒鎖的寶箱，裡面是一張通行證的折價券。', eff: { LUK: 1 } }]] },
    { id: 'wl_so_paper', age: [20, 90], w: 0.7, text: '某位大魔法師發表了三百篇論文，被稱為王國最偉大的學者。某天有人請他示範火球術，他說他「主要負責理論」。', eff: { INT: 1, SAN: 1 } },

    // ===== 哲學思想實驗 =====
    { id: 'wl_ph_theseus', age: [25, 80], w: 0.6, text: '你在戰鬥中失去了一隻手，換上了魔法義肢。它比原本的手好用。', eff: { STR: 2 }, tag: ['wl_theseus'] },
    { id: 'wl_ph_theseus2', age: [35, 100], w: 4, if: 'TAG?[wl_theseus]', text: '這些年你陸續換掉了雙腳、眼睛、心臟，和一部分的腦。有天你看著舊照片想：照片裡那個人，跟現在的我，還是同一個人嗎？', grade: 2, choose: [
      ['是同一個人', { text: '你決定是。你說，記得昨天的事、在乎同一群人，就是同一個人。你的魔法義肢發出了贊同的嗡嗡聲。', eff: { WIL: 3, SAN: 3 } }],
      ['已經不是了', { text: '你決定不是。你幫以前的自己辦了一場告別式，然後以一個新的人的身分，重新認識了你的家人。', eff: { SAN: -2, CRE: 3, KRM: 2 } }],
      ['把舊零件拼回來', { text: '你把收藏的舊手舊腳拼成了另一個人。現在家裡有兩個你，你們每天都在吵誰才是本來的那個。', eff: { SAN: -4, CRE: 2 }, grade: 1 }]], untag: ['wl_theseus'] },
    { id: 'wl_ph_bliss', age: [20, 100], w: 0.5, old: true, text: '你在遺跡深處找到一顆「完美幸福水晶」。走進去，你會永遠活在最幸福的夢裡，只是再也回不來了。', grade: 2, choose: [
      ['走進去', { text: '你走了進去。', branch: [['RND<50', 'd_wl_bliss'], ['', { text: '你在夢裡過了一百年，夢裡的你決定回來看看。你醒來的時候，只過了一個下午。你從此對什麼都很溫柔。', eff: { SAN: 10, KRM: 5 }, grade: 2 }]] }],
      ['不進去', { text: '你沒進去。回家路上下著雨，你淋得一身濕，覺得這種不完美的感覺也還不錯。', eff: { WIL: 3, SAN: 2 } }],
      ['把它賣給貴族', { text: '你把水晶賣給了一位不快樂的貴族。後來聽說他進去了，再也沒出來，他的家人覺得這樣也好。', eff: { MNY: 6, KRM: -4 } }]] },
    { id: 'wl_ph_fate', age: [16, 80], w: 0.5, old: true, text: '一本《命運之書》出現在你家門口，上面寫著你接下來的人生。讀過的部分，就再也改不了了。', grade: 2, choose: [
      ['讀到最後一頁', { text: '你讀完了。你知道了自己會怎麼死、在哪裡死，但書上寫的那一天，你決定照常過。', eff: { WIL: 4, SAN: -5, INT: 2 } }],
      ['只讀明天', { text: '你只讀了明天：「會下雨，記得帶傘。」你帶了傘。這是你這輩子最安心的一天。', eff: { SAN: 4, LUK: 1 } }],
      ['不讀，燒掉', { text: '你把書燒了。灰燼裡浮出一行字：「果然如此。」', eff: { WIL: 3, KRM: 1 } }]] },
    { id: 'wl_ph_clone', age: [20, 90], w: 0.5, text: '一個擁有你全部記憶的人出現在{town}。你們都覺得自己才是本體，吵了三天，最後決定輪流去上班。', eff: { SAN: -2, MNY: 2 }, grade: 1, branch: [
      ['RND<30', { text: '後來另一個你結了婚，搬去別的城市。逢年過節他會寄信來，問你最近過得好不好。他寫字的習慣跟你一模一樣。', eff: { SAN: 3 } }]] },
    { id: 'wl_ph_omni', age: [25, 90], w: 0.4, old: true, if: 'INT>=14', text: '一位智者說他可以把世上所有的知識給你，代價是你從此不會再對任何事好奇。', grade: 2, choose: [
      ['接受', { text: '你知道了一切。你知道明天的天氣、你朋友的祕密、宇宙的盡頭。你再也沒有問過任何問題，也再也沒有笑過。', eff: { INT: 15, SAN: -10, CRE: -5 }, grade: 2 }],
      ['拒絕', { text: '你拒絕了。智者很驚訝，問你為什麼。你說：「我想知道你為什麼這麼驚訝。」', eff: { CRE: 3, SAN: 3 } }]] },
    { id: 'wl_ph_will', age: [40, 120], w: 0.4, text: '你在一座古老的圖書館裡發現一本書，記錄著你人生中每一個重要的決定，連日期都對。最後一頁寫著：「他會在這裡讀到這一頁。」', eff: { SAN: -5, WIL: 2 }, grade: 2 },

    // ===== 宇宙與異常時空 =====
    { id: 'wl_sp_gravity', age: [8, 100], w: 0.4, text: '有一天，全世界的重力反轉了一整天。大家都抓著屋頂過了一天，第二天王國頒布了「天花板要裝扶手」的法律。', eff: { AGI: 1, SAN: -2 }, grade: 1, branch: [['RND<8', 'd_wl_gravity']] },
    { id: 'wl_sp_reverse', age: [50, 110], w: 0.4, text: '王國的人突然開始逆向老化。你一年比一年年輕，你的孫子一年比一年老。過年的時候，你們不知道該誰給誰紅包。', eff: { LSP: 10, HLT: 2, SAN: -2 }, grade: 2 },
    { id: 'wl_sp_fastcity', age: [16, 80], w: 0.4, text: '你去了一座時間流速是外面一百倍的城市，待了一個下午。回來之後，你已經在那裡過完了整個學院課程，外面才過了三分鐘。', eff: { INT: 3, SAN: -1 }, grade: 1 },
    { id: 'wl_sp_letters', age: [10, 100], w: 0.4, text: '天上的星星開始排列成文字。全國的學者花了一年解讀，內容是：「測試，測試，這樣看得到嗎？」', eff: { SAN: -1, FTH: 2 }, grade: 1 },
    { id: 'wl_sp_future', age: [15, 90], w: 0.4, text: '你收到一封一萬年後的自己寄來的信。信上只寫了一句：「不要在第三個路口右轉。」你一直不知道是哪一天的第三個路口。', eff: { SAN: -2, LUK: 2 }, grade: 1 },
    { id: 'wl_sp_parallel', age: [16, 90], w: 0.4, text: '世界裂出了另一條平行的時間線。你從裂縫裡看見另一個你，那個你當上了勇者。你們隔著裂縫互相揮手，然後同時嘆了一口氣。', eff: { SAN: 1, WIL: 1 }, grade: 1 },
    { id: 'wl_sp_creature', age: [30, 120], w: 0.3, if: 'INT>=16', text: '學者們發表了驚人的發現：整個宇宙其實在一隻巨大生物的體內。你算了一下，王國的位置大概在牠的胃。這解釋了為什麼最近一直地震。', eff: { INT: 2, SAN: -3 }, grade: 2 },
    { id: 'wl_sp_border2', age: [15, 100], w: 6, if: 'WLD?[border]', text: '你去世界的邊緣看了一眼。那裡有一片很乾淨的白色，和一個正在打包行李的守衛。他說他要搬到內陸一點的地方。', eff: { SAN: -1, INT: 1 } },
    { id: 'wl_sp_sun2', age: [8, 100], w: 6, if: 'WLD?[sun2]', text: '有了兩顆太陽，{home}的人開始吵：午睡要睡兩次嗎？最後決定，睡。', eff: { SAN: 2, HLT: 1 } },

    // ===== 神明與宗教 =====
    { id: 'wl_god_strike', age: [10, 100], w: 6, if: 'WLD?[godstrike]', text: '神明罷工期間，治療師只能用「多喝水、多休息」治療所有病人。病人好得比以前還快。', eff: { HLT: 1, FTH: -1 } },
    { id: 'wl_god_vote', age: [30, 100], w: 0.5, if: 'REP>=10', text: '天界宣布舉辦神明選舉，凡人也可以參選下一任神明。{all}推你出來選。', grade: 2, choose: [
      ['認真參選', { text: '你發傳單、拜票、在廣場演講，政見是「每天多一個小時的晴天」。', branch: [
        ['REP>=25|(CHR>=18&RND<50)', { text: '你當選了。天界派來的使者看著你，一臉「怎麼會是你」的表情。', eff: { FTH: 20, REP: 10 }, job: 'god', grade: 3 }],
        ['', { text: '你落選了，輸給一隻很受歡迎的貓。你覺得輸得心服口服。', eff: { REP: 4, SAN: 2 } }]] }],
      ['推薦別人', { text: '你推薦了隔壁的麵包師傅。他當選了。現在全國的麵包都很好吃，但雨下得很亂。', eff: { KRM: 5, REP: 2 } }],
      ['拒絕', { text: '你說你連自己都管不好。這句話成了這次選舉最有名的一句話，最後當選的人也拿去當座右銘。', eff: { WIL: 2, SAN: 2 } }]] },
    { id: 'wl_god_fiction', age: [14, 90], w: 0.5, text: '{town}的人太喜歡一本小說裡的角色，每天向他祈禱。某天早上，他真的成了神，第一個神蹟是要求作者改結局。', eff: { FTH: 3, CRE: 1 }, grade: 1 },
    { id: 'wl_god_bakery', age: [14, 90], w: 0.5, text: '{town}新開了一間麵包店，老闆娘長得很像你轉生時見過的女神。你問她，她說她什麼都不記得了，只記得麵包要烤到金黃色。', eff: { FTH: 3, SAN: 3, HLT: 1 }, grade: 1, tag: ['wl_bakery'] },
    { id: 'wl_god_bakery2', age: [20, 120], w: 4, if: 'TAG?[wl_bakery]', text: '你每天都去那間麵包店。某天老闆娘看著你，突然說：「啊，你是那個……被貨車……」然後她搖搖頭，說她想不起來了，送你一個可頌。', eff: { LUK: 3, FTH: 5, SAN: 2 }, untag: ['wl_bakery'], grade: 2 },
    { id: 'wl_god_bankrupt', age: [20, 100], w: 0.5, text: '天界因為維護成本太高宣布破產，開始出售天堂的土地。廣告上寫著：「雲端豪宅，近神明，限量一百戶。」', grade: 1, branch: [
      ['MNY>=20', { text: '你買了一戶。交屋的時候才發現，那塊雲每到下午就會飄走。', eff: { MNY: -10, FTH: 8, SAN: 2 } }],
      ['', { text: '你買不起，但你去參觀了樣品屋。樣品屋的雲很軟，你在上面睡了一個下午。', eff: { SAN: 3 } }]] },
    { id: 'wl_god_experiment', age: [30, 120], w: 0.3, text: '眾神召開記者會，正式公布：人類文明是一場持續了一萬年的實驗。記者問實驗結果如何，眾神說「還在跑」。', eff: { FTH: -5, SAN: -3 }, grade: 2 },

    // ===== 生態與物種演化 =====
    { id: 'wl_eco_slime', age: [10, 90], w: 0.6, text: '{town}外面的史萊姆突然演化出了集體智慧。牠們第一件事是開會，第二件事是選出代表，第三件事是吵架。', eff: { SAN: 1, INT: 1 } },
    { id: 'wl_eco_goblin', age: [14, 90], w: 0.6, text: '哥布林們宣布成立「哥布林民主共和國」，第一屆選舉的投票率是百分之百，因為不投票的會被吃掉。', eff: { SAN: 1 }, grade: 1 },
    { id: 'wl_eco_dragon', age: [10, 90], w: 0.5, text: '一群巨龍宣布人類是瀕危物種，開始保護人類。牠們會把人類叼回巢裡餵食，很難拒絕。', eff: { HLT: 1, SAN: -1 }, grade: 1 },
    { id: 'wl_eco_guild', age: [16, 80], w: 0.5, text: '魔物們成立了自己的冒險者公會，專門接討伐人類的委託。你的名字出現在他們的懸賞單上，賞金是三顆蘋果。', eff: { REP: 2, SAN: -2 }, grade: 1 },
    { id: 'wl_eco_plant', age: [12, 80], w: 0.5, text: '樵夫們回報，森林裡的樹開始用治癒魔法替自己療傷。有棵老橡樹還治好了樵夫扭到的腳，樵夫哭著把斧頭丟了。', eff: { KRM: 2, FTH: 1 } },
    { id: 'wl_eco_union', age: [14, 90], w: 0.5, text: '地下城的骷髏們組了工會，要求提高待遇、每天工作八小時、被打碎要給工傷假。地下城主答應了，現在下午五點以後地下城是空的。', eff: { SAN: 2 }, grade: 1 },

    // ===== 溫馨與浪漫 =====
    { id: 'wl_w_pet', age: [5, 14], w: 0.8, text: '你在雨裡救了一隻翅膀受傷的小狐狸。牠沒有離開，從此跟著你到處跑。', eff: { KRM: 3, SAN: 3 }, tag: ['wl_fox'] },
    { id: 'wl_w_pet2', age: [30, 60], w: 3, if: 'TAG?[wl_fox]', text: '那隻小狐狸長大了，尾巴從一條變成三條。牠還是每天晚上睡在你腳邊，好像什麼都沒變。', eff: { SAN: 3 }, grade: 1 },
    { id: 'wl_w_pet3', age: [65, 150], w: 4, if: 'TAG?[wl_fox]', text: '你老了，狐狸的尾巴變成了九條。牠趴在你身邊，用尾巴把你包起來，像小時候你在雨裡把牠包起來那樣。', eff: { SAN: 6, LSP: 3 }, untag: ['wl_fox'], grade: 2 },
    { id: 'wl_w_elf', age: [18, 40], w: 0.6, text: '你和一位精靈相愛了。她說精靈的一生很長，人類的一生很短，所以她要把每一天都記得很清楚。', eff: { SAN: 5, CHR: 1 }, tag: ['wl_elf'] },
    { id: 'wl_w_elf2', age: [65, 150], w: 5, if: 'TAG?[wl_elf]', text: '你的頭髮白了，她還是你們初見時的樣子。某天晚上她坐在你床邊，一句一句念出她記下的每一天。念到第一天的時候，你睡著了。', eff: { SAN: 5 }, untag: ['wl_elf'], grade: 2 },
    { id: 'wl_w_student', age: [50, 120], w: 1.5, if: 'JOB!=hero&JOBS![hero]&(REP>=8|INT>=12)', text: '你這輩子都沒能成為勇者。但你教過的那個小孩，今年打倒了魔王。他在凱旋遊行上，第一個喊的是你的名字。', eff: { REP: 6, SAN: 6, KRM: 3 }, grade: 2 },
    { id: 'wl_w_letter', age: [10, 120], w: 1.2, rep: true, cd: 3, text: ['生日那天，你收到一封沒有署名的信：「生日快樂。今年也要好好吃飯。」', '又是生日，又是那封沒有署名的信，字跡有點抖了：「生日快樂。不要太常熬夜。」', '今年的生日信很短：「生日快樂。我一直都在看著你。」', '今年沒有收到信。隔天，有人送來一個盒子，裡面是幾十年份的信的草稿，署名是你小時候住在隔壁的那位老奶奶。'], eff: { SAN: 2 } },
    { id: 'wl_w_promise', age: [15, 60], w: 0.5, text: '你在市集裡聽見有人哼著一首歌，那是你前世在地球最喜歡的歌，這個世界不可能有人會唱。你回頭，那個人也在看你。', eff: { SAN: 6, LUK: 2 }, grade: 2, branch: [
      ['RND<50', { text: '你們同時開口：「你也是……？」那是你前世約好「下輩子再見」的人。這次，你們沒有再錯過。', eff: { SAN: 6, KRM: 3 }, grade: 2 }]] },

    // ===== 細思極恐 =====
    { id: 'wl_cr_sister', age: [8, 60], w: 0.3, text: '全村的人都說你有一個妹妹，連你的父母都記得她的生日。但你很確定，你從來沒有妹妹。今天晚餐的桌上，多擺了一副碗筷。', eff: { SAN: -6 }, grade: 2 },
    { id: 'wl_cr_mirror', age: [10, 90], w: 0.3, text: '你家的鏡子偶爾會比你早一步做出動作。一開始只差一點點，最近越來越多。', eff: { SAN: -4 }, grade: 2, tag: ['wl_mirror'] },
    { id: 'wl_cr_mirror2', age: [15, 100], w: 3, if: 'TAG?[wl_mirror]', text: '你把鏡子蓋起來了，但每天早上，布都會被掀開。', untag: ['wl_mirror'], branch: [['RND<35', 'd_wl_mirror'], ['', { text: '你把鏡子丟進了河裡。那天之後，河面的倒影都比別人慢一拍。', eff: { SAN: -3 } }]] },
    { id: 'wl_cr_nodeath', age: [20, 100], w: 0.3, text: '某天開始，所有人都忘記了死亡是什麼。墓地變成了公園，大家在墓碑上野餐，問你上面的名字是誰。你也想不起來了。', eff: { SAN: -5, LSP: 5 }, grade: 2 },
    { id: 'wl_cr_tomb', age: [15, 90], w: 0.3, text: '你在墓園深處發現一塊新的墓碑，刻著你的名字，和一個還沒到的日期。日期旁邊刻著一行小字：「他終於來看了。」', eff: { SAN: -6, WIL: 2 }, grade: 2 },
    { id: 'wl_cr_sleep', age: [20, 90], w: 0.2, text: '你發現一件事：每次你睡著，王國的人口就會少一個人。你已經三天沒有睡了。', eff: { SAN: -8, HLT: -3 }, grade: 3 },
    { id: 'wl_cr_history', age: [20, 120], w: 0.2, if: 'INT>=12', text: '你翻開王國圖書館裡的每一本歷史書，第一頁都寫著同一個日期。你查了很久才想起來，那是你出生的那一天。', eff: { SAN: -6, INT: 2 }, grade: 3 }
    ,
    // ===== 主人點名的兩本書（12-25）=====
    { id: 'wl_bk_chef', age: [10, 80], w: 0.6, text: '你在舊書攤的角落找到一本油膩膩的書，封面寫著《廚神秘笈》，翻開第一頁就聞到燉肉的香味。', grade: 2, choose: [
      ['閱讀', { text: '你讀完最後一頁，腦中響起一個聲音：「廚神系統已覺醒。」從此你看任何食材，眼前都會浮出它的最佳料理方式。', job: 'chef', tag: ['wl_chef'], eff: { CRE: 3, HLT: 2 }, grade: 2 }],
      ['賣給餐館老闆', { text: '你把秘笈賣給了{town}最難吃的那間餐館。半年後它變成全國最好吃的餐館，老闆每年都送你一桌菜當謝禮。', eff: { MNY: 4, HLT: 2, KRM: 1 }, grade: 1 }],
      ['拿來墊桌腳', { text: '你拿它墊了搖晃的桌腳。從此那張桌子上的菜都特別好吃，你一直以為是自己手藝變好了。', eff: { HLT: 2, SAN: 2, LUK: 1 } }]] },
    { id: 'wl_chef2', age: [15, 100], w: 5, if: 'TAG?[wl_chef]', text: '國王舉辦全國料理大賽，對手是一位用了三十年同一把菜刀的老師傅。', grade: 1, branch: [
      ['CRE>=15|RND<50', { text: '你做了一道「平凡的蛋炒飯」。評審吃了一口，全場安靜，國王哭了，說這是他小時候母親的味道。你成了宮廷首席料理長。', eff: { REP: 10, MNY: 6 }, grade: 2 }],
      ['', { text: '你輸了，因為廚神系統在決賽時跳出「系統更新中，請稍候」。老師傅拍拍你的肩膀，說他年輕時也被菜刀背叛過。', eff: { SAN: -2, WIL: 2, REP: 3 } }]], untag: ['wl_chef'], tag: ['wl_chef_b'] },
    { id: 'wl_chef3', age: [25, 120], w: 5, if: 'TAG?[wl_chef_b]', text: '魔王派使者來，說想吃你的料理。你做了一桌菜送去魔王城。隔週，魔王軍撤退了，附上一張紙條：「請問可以外送嗎？」', eff: { REP: 6, KRM: 5 }, untag: ['wl_chef_b'], grade: 2 },

    { id: 'wl_bk_law', age: [16, 80], w: 0.5, text: '你撿到一本手冊，封面寫著《精神障礙證明手冊》，副標題是「教你如何讓王國的律法拿你沒辦法」。翻開來，每一頁都蓋著假的治療師公會印章。', grade: 2, choose: [
      ['閱讀', { text: '你照著手冊弄到了一張證明。從此你在王國裡做什麼都不會被判刑，衛兵看到你都只是嘆氣。', tag: ['wl_lawless'], eff: { KRM: -5, SAN: 2 }, grade: 2 }],
      ['交給治療師公會', { text: '公會順著手冊查出了一整個偽造證明的集團。被他們冒用名義的病人終於不用再被當成騙子，公會頒給你一面錦旗。', eff: { KRM: 8, REP: 5 }, grade: 1 }],
      ['賣給貴族', { text: '一位貴族高價買走了手冊。三年後，全國有一半的貴族都拿著同一款證明，王國只好修法：「證明要每年重新檢查一次。」', eff: { MNY: 5, KRM: -4 }, tag: ['wl_lawsold'] }]] },
    { id: 'wl_lawless2', age: [17, 100], w: 5, if: 'TAG?[wl_lawless]', text: '你仗著那張證明，在{town}橫行了好幾年：吃霸王餐、插隊、在國王的雕像上畫鬍子。', grade: 1, branch: [
      ['RND<40', { text: '某天一位真正的治療師要幫你重新檢查。她看了你三秒，說：「你很正常，只是很討厭。」證明當場作廢，你補繳了所有的帳單。', eff: { MNY: -8, REP: -5, KRM: 3 }, untag: ['wl_lawless'] }],
      ['RND<40', { text: '你發現律法拿你沒辦法，但{all}拿你有辦法：沒有店願意賣東西給你，沒有人願意跟你說話。你第一次覺得，律法其實是在保護你。', eff: { SAN: -6, WIL: 2 }, untag: ['wl_lawless'] }],
      ['', { text: '你一路橫行到老。你的墓碑上沒有刻任何罪名，因為沒有人判過你；但也沒有刻任何人的名字，因為沒有人來送你。', eff: { SAN: -4, LSP: -3 }, untag: ['wl_lawless'], grade: 2 }]] },
    { id: 'wl_lawsold2', age: [20, 100], w: 4, if: 'TAG?[wl_lawsold]', text: '新法上路的第一天，王國的治療師公會門口排了三條街，排隊的人有一半穿著絲綢。你遠遠看著，覺得這筆錢賺得有點虧心。', eff: { KRM: -1, SAN: -1 }, untag: ['wl_lawsold'] }
  );
  // ---------- 偶爾冒出來的人生感悟（主人 12-25 指定的四句，低機率） ----------
  D.events.push(
    { id: 'wl_mus_rich', age: [35, 130], w: 0.5, if: '(TAG?[wl_richest]|MNY>=20)&RND<30', text: '你成為了世界上最富有的人，卻開始懷念童年那段一無所有的時光。', eff: { SAN: -1, WIL: 1 }, grade: 2 },
    { id: 'wl_mus_eternal', age: [50, 200], w: 0.6, if: '(WLDH?[immortal]|JOBS?[cultivator])&RND<35', text: '你苦苦追尋永生，最終卻發現自己真正想要的，只是和重要的人多相處一天。', eff: { SAN: 3 }, grade: 2 },
    { id: 'wl_mus_restart', age: [25, 130], w: 0.4, if: 'TMS>=8&RND<25', text: '你無數次重開人生，試圖尋找最完美的結局，卻忘記了每一世都有值得珍惜的事物。', eff: { SAN: 3 }, grade: 2 }
  );
  D.deaths.push(
    { id: 'd_wl_helped', kind: 'nat', w: 0.6, if: 'KRM>=12&HREP<15', name: '數百位來客', text: '你一生沒有完成任何偉大的事蹟，但在葬禮上，來了數百位曾經受過你幫助的人。', grade: 2 }
  );
  // <traits2> 第二批開場天賦（tools\gen_traits2.js 產生，不要手改）
  D.traits.push(
    { id: 'tc2_spirit', pool: 'common', grade: 2, name: "靈根天成", desc: "測靈石摸了一下就裂了。魔力 +4、潛能 +2", eff: {MAG: 4,POT: 2} },
    { id: 'tc2_waste', pool: 'common', grade: 1, name: "廢柴體質", desc: "家族測試拿了第一名，倒數的。潛能 +5、魔力 −2", eff: {POT: 5,MAG: -2} },
    { id: 'tc2_ring', pool: 'common', grade: 2, name: "戒指裡的老爺爺", desc: "你的戒指偶爾會嘆氣，還會指點你。智力 +2、魔力 +2、精神狀態 −5", eff: {INT: 2,MAG: 2,SAN: -5} },
    { id: 'tc2_regress', pool: 'common', grade: 3, name: "回歸者", desc: "你已經活過這一輩子一次了，只是細節記不太清楚。智力 +3、幸運 +3、意志 +2", eff: {INT: 3,LUK: 3,WIL: 2} },
    { id: 'tc2_tower', pool: 'common', grade: 1, name: "塔的邀請函", desc: "出生那天，床頭出現一張寫著你名字的邀請函。力量 +2、敏捷 +2、精神狀態 −5", eff: {STR: 2,AGI: 2,SAN: -5} },
    { id: 'tc2_villain', pool: 'common', grade: 0, name: "惡役臉", desc: "你一笑，大家就以為你在打壞主意。容顏 +3、善惡 −5", eff: {CHR: 3,KRM: -5} },
    { id: 'tc2_slow', pool: 'common', grade: 0, name: "慢活主義", desc: "你只想在鄉下種田。壽命 +8、財富 −1、精神狀態 +5", eff: {LSP: 8,MNY: -1,SAN: 5} },
    { id: 'tc2_merchant', pool: 'common', grade: 1, name: "商人之子", desc: "你會說的第一個字是「打折」。財富 +4、善惡 −2", eff: {MNY: 4,KRM: -2} },
    { id: 'tc2_noble', pool: 'common', grade: 0, name: "沒落貴族", desc: "家裡只剩家徽和債。容顏 +2、財富 −2、意志 +2", eff: {CHR: 2,MNY: -2,WIL: 2} },
    { id: 'tc2_bard', pool: 'common', grade: 0, name: "吟遊詩人的耳朵", desc: "聽過一次的歌就忘不了。創造力 +3", eff: {CRE: 3} },
    { id: 'tc2_iron', pool: 'common', grade: 0, name: "鐵胃", desc: "你吃過史萊姆，還想再吃。健康 +3、精神狀態 −3", eff: {HLT: 3,SAN: -3} },
    { id: 'tc2_owl', pool: 'common', grade: 0, name: "夜貓子", desc: "晚上效率特別好，白天特別差。智力 +2、創造力 +1、健康 −2", eff: {INT: 2,CRE: 1,HLT: -2} },
    { id: 'tc2_coward', pool: 'common', grade: 0, name: "膽小鬼", desc: "你跑得比誰都快，因為你比誰都怕。敏捷 +4、意志 −2", eff: {AGI: 4,WIL: -2} },
    { id: 'tc2_honest', pool: 'common', grade: 0, name: "說謊會打嗝", desc: "所以你從來不說謊。善惡 +10、財富 −1", eff: {KRM: 10,MNY: -1} },
    { id: 'tc2_glow', pool: 'common', grade: 1, name: "聖光體質", desc: "你身上會發一點點光，晚上很難睡。信仰 +10、健康 +1", eff: {FTH: 10,HLT: 1} },
    { id: 'tc2_cursed', pool: 'common', grade: 1, name: "被詛咒的血脈", desc: "祖先得罪了某個神。信仰 −5、魔力 +3、潛能 +2", eff: {FTH: -5,MAG: 3,POT: 2} },
    { id: 'tc2_dragon', pool: 'common', grade: 2, name: "龍之血", desc: "你的指甲比別人硬一點，脾氣也是。力量 +3、健康 +2、意志 +1", eff: {STR: 3,HLT: 2,WIL: 1} },
    { id: 'tc2_twin', pool: 'common', grade: 0, name: "雙胞胎", desc: "大家常把你們認錯，你們也常故意讓他們認錯。容顏 +1、精神狀態 +5、幸運 +1", eff: {CHR: 1,SAN: 5,LUK: 1} },
    { id: 'tc2_abacus', pool: 'common', grade: 1, name: "心算天才", desc: "你算錢從來不用算盤。智力 +2、財富 +2", eff: {INT: 2,MNY: 2} },
    { id: 'tc2_gacha', pool: 'common', grade: 1, name: "抽卡運", desc: "十連必出金，但只有十連。幸運 +5、財富 −2", eff: {LUK: 5,MNY: -2} },
    { id: 'tc2_coder', pool: 'common', grade: 1, name: "前世是工程師", desc: "你看到魔法陣就想除錯。智力 +3、魔力 +1、精神狀態 −3", eff: {INT: 3,MAG: 1,SAN: -3} },
    { id: 'tc2_streamer', pool: 'common', grade: 0, name: "前世是實況主", desc: "你習慣自言自語，好像有人在看。容顏 +2、創造力 +2、精神狀態 −3", eff: {CHR: 2,CRE: 2,SAN: -3} },
    { id: 'tc2_halo', pool: 'common', grade: 3, name: "主角光環", desc: "你走到哪裡，事情就發生到哪裡。全部能力 +2、幸運 +2", eff: {ALL: 2,LUK: 2} },
    { id: 'tc2_npc', pool: 'common', grade: 0, name: "村民 A", desc: "你這輩子的台詞只有一句：「歡迎來到這個村子。」壽命 +10、潛能 −1", eff: {LSP: 10,POT: -1} },
    { id: 'tc2_might', pool: 'common', grade: 1, name: "天生神力", desc: "你兩歲時把門把拔了下來。力量 +4、智力 −1", eff: {STR: 4,INT: -1} },
    { id: 'tc2_narc', pool: 'common', grade: 0, name: "照鏡子會笑", desc: "你非常喜歡自己。容顏 +1、精神狀態 +10、善惡 −1", eff: {CHR: 1,SAN: 10,KRM: -1} },
    { id: 'tc2_quiet', pool: 'common', grade: 0, name: "話少", desc: "你很少開口，但開口大家都會聽。意志 +2、聲望 +2", eff: {WIL: 2,REP: 2} },
    { id: 'tc2_cat', pool: 'common', grade: 1, name: "前世是貓", desc: "你還是喜歡曬太陽，而且總是四腳著地。敏捷 +3、幸運 +2、智力 −1", eff: {AGI: 3,LUK: 2,INT: -1} },
    { id: 'tc2_swordheart', pool: 'common', grade: 2, name: "劍心", desc: "你第一次拿起木棍，就站對了姿勢。力量 +2、敏捷 +2、意志 +2", eff: {STR: 2,AGI: 2,WIL: 2} },
    { id: 'tc2_nose', pool: 'common', grade: 0, name: "狗鼻子", desc: "你聞得出藥水有沒有過期。智力 +1、健康 +2", eff: {INT: 1,HLT: 2} },
    { id: 'tc2_debt', pool: 'common', grade: 0, name: "前世的債", desc: "連轉生都沒能逃掉。財富 −4、意志 +3、潛能 +1", eff: {MNY: -4,WIL: 3,POT: 1} },
    { id: 'tc2_hermit', pool: 'common', grade: 2, name: "隱世高人的徒弟", desc: "你小時候迷路，被山上的老人收留了三天。魔力 +2、意志 +2、潛能 +2", eff: {MAG: 2,WIL: 2,POT: 2} },
    { id: 'tc2_toopretty', pool: 'common', grade: 1, name: "美到困擾", desc: "你出門要戴面具。容顏 +5、精神狀態 −8", eff: {CHR: 5,SAN: -8} },
    { id: 'tc2_lag', pool: 'common', grade: 0, name: "時差", desc: "你永遠覺得現在是三年前。壽命 +5、智力 −1、精神狀態 +5", eff: {LSP: 5,INT: -1,SAN: 5} },
    { id: 'tc2_kind', pool: 'common', grade: 0, name: "好人", desc: "你會把迷路的史萊姆送回家。善惡 +15、財富 −1", eff: {KRM: 15,MNY: -1} },
    { id: 'tc2_reader', pool: 'common', grade: 1, name: "轉生小說讀者", desc: "你讀過一千本轉生小說，所以一點都不驚訝。精神狀態 +10、智力 +1", eff: {SAN: 10,INT: 1} }
  );
  // </traits2>

  // ================= 第 1 段（12-27）：開局心願＋墓誌銘＋家庭線 =================
  // 企劃 BOND_WISH_PLAN.md。心願的加權在 engine.js wishW()；判語和稱號在死的那一刻算好（engine die()）。
  // 編號：心願事件 wsh_、家庭事件 fm_、死法 d_wsh_，只能往後加。
  const T2 = D.jobs.filter(j => (j.tier || 1) >= 2).map(j => j.id), T3 = D.jobs.filter(j => (j.tier || 1) >= 3).map(j => j.id);
  // 跟魔王、勇者有關的事件（用中文原文找；這段在 ui.js 翻譯之前就跑完，所以換語言也一樣）
  const DEMON = D.events.filter(e => /魔王|勇者/.test(JSON.stringify(e))).map(e => e.id);
  const FAMILY = ['g_meet', 'g_date', 'g_marry', 'g_child', 'fam3', 'fam4', 'fam5', 'fam_day', 'm_a13', 'm_a14',
    'fm_meet2', 'fm_meet3', 'fm_new', 'fm_kid1', 'fm_kid2', 'fm_sick', 'fm_gold', 'fm_gold2', 'fm_kidback'];

  D.wishes = [
    { id: 'long', name: '活得久', desc: '想活到很老很老，老到女神都來催。', boost: { stat: 'LSP', w: 2.5, acc: 0.7 }, ok: 'AGE>=80', near: 'AGE>=65',
      say: [['你沒有活得很久。女神翻了翻你的資料，說：「至少你很努力地想活下去。」', '你才剛開始覺得人生有點意思，就結束了。女神說這叫做「留白」。'],
        ['你活得不算短，但離「很老很老」還差一點。女神說下次少吃一點宵夜。', '差一點就是長壽老人了。你的鄰居活得比你久，到現在還在講這件事。'],
        ['你活到大家都忘了你幾歲。心願達成了。女神說她本來想催，但不好意思。', '你活得夠久，久到看完了三任國王、兩次世界大事和一整排鄰居。心願達成了。']] },
    { id: 'rich', name: '發大財', desc: '想要很多很多錢，多到要請人幫忙數。', boost: { stat: 'MNY', w: 1.8 }, ok: 'HMNY>=32', near: 'HMNY>=20',
      say: [['你這輩子最多的時候，錢包裡有一點點錢。女神看了一眼，沒有說話。', '你的財產清單只有一行：「一條褲子（借的）」。'],
        ['你很有錢，但還沒有到「要請人幫忙數」的程度。你自己數得完。', '你差一點就是大富翁了。差的那一點，被你借給了朋友。'],
        ['你賺到的錢，夠買下你出生的那個{town}。心願達成了。', '你有錢到要請三個人幫忙數，其中一個偷偷多數了一點給自己。心願達成了。']] },
    { id: 'fame', name: '成名', desc: '想讓所有人都知道你的名字（最好不要拼錯）。', boost: { stat: 'REP', w: 1.8 }, ok: 'HREP>=30', near: 'HREP>=15',
      say: [['你死後的第三天，{home}的人才發現好像很久沒看到你了。', '你這輩子最有名的一次，是被吟遊詩人寫進歌裡，當「路人乙」。'],
        ['你在{home}很有名，出了{town}就沒有人認得你。', '很多人聽過你的名字，只是每個人念的都不一樣。'],
        ['你的名字被寫進了課本。拼錯了，但大家都知道是你。心願達成了。', '你走在王都的街上，連路邊的狗都認得你。心願達成了。']] },
    { id: 'demon', name: '打倒魔王', desc: '這輩子一定要打倒魔王。魔王知道了應該會很困擾。', boost: { ids: DEMON, idw: 2, rare: 1.5 }, ok: 'TAG?[demon_slayer]', near: 'JOBS?[hero]|TAG?[war_hero]|TAG?[dm_team]|WLDH?[war]',
      say: [['你這輩子連魔王的影子都沒看到。魔王應該也不知道你是誰。', '你最接近魔王的一次，是在市場買到「魔王最愛的醃菜」。'],
        ['你很努力了，魔王也還活著。你們都很努力。', '魔王被打倒了——被別人。你在凱旋遊行裡負責撒花。'],
        ['你打倒了魔王。心願達成了。至於打倒之後要幹嘛，這輩子沒想好也沒關係。', '你真的打倒了魔王。心願達成了。魔王的部下寄了一張謝卡給你，說終於可以放假了。']] },
    { id: 'family', name: '平凡地幸福', desc: '不用當勇者，只想有個家，平平凡凡地老去。', boost: { ids: FAMILY, idw: 3 },
      ok: 'EVT?[g_marry]&EVT?[g_child]&AGE>=60&JOBS![' + T3.join(',') + ']', near: 'EVT?[g_marry]',
      say: [['你這輩子很熱鬧，就是沒有一個家。女神說平凡其實是最難的願望。', '你一直在找那個能一起吵架的人，找到最後只跟自己吵。'],
        ['你有了一個家，只是還來不及平凡地老去。', '你很幸福，只是不太平凡。'],
        ['你有一個家、一個會頂嘴的孩子，和一個陪你吵到老的人。心願達成了。', '你這輩子沒有打倒任何人，也沒有被寫進任何書裡。你很幸福。心願達成了。']] },
    { id: 'legend', name: '成為傳說', desc: '想當上那種會被寫進傳說裡的職業。', boost: { rare: 2 }, ok: 'JOBS?[' + T2.join(',') + ']', near: 'JOBN>=2',
      say: [['你這輩子沒有成為傳說。不過你是傳說裡那個「村民 A」，戲份比你想的多。', '你的履歷很乾淨，乾淨到只有一行。'],
        ['你換過好幾個職業，就是沒有一個是傳說級的。公會說你是「傳說候補」。', '你離傳說只差一步。那一步後來被別人踩了。'],
        ['你成了會被寫進傳說的人。心願達成了。傳說裡的你比本人高。', '公會把你的名字掛在大廳。心願達成了。掛得有點歪，但沒有人敢去扶。']] },
    { id: 'death', name: '死得精彩', desc: '活得怎樣不重要，重點是要死得很精彩。', boost: { dgr: 2.5 }, ok: 'DGR>=2&DNEW=1', near: 'DGR>=2|DNEW=1',
      say: [['你死得很普通。女神很失望，在你的檔案上寫了「可以更好」。', '你的死法太平凡了，連死神都打了個哈欠。'],
        ['你死得還算有點看頭，但女神說她看過了。', '你的死法有一點創意，可惜是別人用過的。'],
        ['你的死法前所未見。女神看完鼓掌了三分鐘。心願達成了。', '你死得太精彩，死神回去寫了一篇心得。心願達成了。']] },
  ];

  // 墓誌銘稱號：p 越大越優先；同一級有好幾個符合就隨機挑一個。{job}＝最後的職業
  D.epitaphs = [
    // 3：很少見的經歷
    { p: 3, if: 'TAG?[demon_slayer]', t: '打倒魔王之後不知道要幹嘛的{job}' },
    { p: 3, if: 'JOBS?[demonlord]&KRM>=20', t: '比勇者還善良的魔王' },
    { p: 3, if: 'JOBS?[god]', t: '下班後也被拜的神明' },
    { p: 3, if: 'AGE<16', t: '還沒長大就領便當的孩子' },
    { p: 3, if: 'AGE>=100', t: '活到大家都忘了幾歲的{job}' },
    { p: 3, if: 'HMNY>=50&LMNY<=2', t: '從一條褲子到富可敵國的{job}' },
    { p: 3, if: 'TAG?[hell_dog]', t: '冥界看門犬的飼主' },
    { p: 3, if: 'TAG?[inventor]', t: '讓王都冒蒸汽的{job}' },
    { p: 3, if: 'TAG?[plague_cure]', t: '用洋蔥拯救王國的{job}' },
    { p: 3, if: 'TAG?[crown_thief]', t: '把王冠拿來種花的{job}' },
    { p: 3, if: 'TAG?[traitor]', t: '收了魔王軍錢的{job}' },
    { p: 3, if: 'EVT?[fm_gold]|EVT?[fm_gold2]', t: '吵了五十年架的{job}' },
    // 2：這輩子很突出的地方
    { p: 2, if: 'TAG?[war_hero]', t: '勳章上名字被拼錯的英雄' },
    { p: 2, if: 'HREP>=40', t: '名字被寫進課本的{job}' },
    { p: 2, if: 'HMNY>=40', t: '富可敵國的{job}' },
    { p: 2, if: 'KRM<=-50', t: '惡名昭彰的{job}' },
    { p: 2, if: 'KRM>=50', t: '好到有點可疑的{job}' },
    { p: 2, if: 'FTH>=60', t: '連神明都認得的{job}' },
    { p: 2, if: 'SAN<=8', t: '精神不太穩定的{job}' },
    { p: 2, if: 'JOBN>=4', t: '履歷長到要翻頁的{job}' },
    { p: 2, if: 'DGR>=3', t: '死法被傳頌的{job}' },
    { p: 2, if: 'AGE>=90', t: '長壽的{job}' },
    { p: 2, if: 'EVT?[fam5]', t: '當上祖父母的{job}' },
    { p: 2, if: 'WOK=2', t: '心願成真的{job}' },
    // 1：一般特徵
    { p: 1, if: 'HMNY<=3', t: '窮了一輩子的{job}' },
    { p: 1, if: 'HREP<=3', t: '沒什麼人記得的{job}' },
    { p: 1, if: 'HCHR>=22', t: '長得太好看的{job}' },
    { p: 1, if: 'HSTR>=24', t: '力氣大到會弄壞門把的{job}' },
    { p: 1, if: 'HINT>=24', t: '想太多的{job}' },
    { p: 1, if: 'LUK<=3', t: '運氣很差的{job}' },
    { p: 1, if: 'HLUK>=24', t: '運氣好到不講理的{job}' },
    { p: 1, if: 'AGE<30', t: '英年早逝的{job}' },
    { p: 1, if: 'EVT?[g_marry]', t: '有人等著回家的{job}' },
    { p: 1, if: 'DK=acc', t: '意外退場的{job}' },
    { p: 1, if: 'WOK=0', t: '心願落空的{job}' },
    { p: 1, if: 'HMAG>=24', t: '魔力多到會漏的{job}' },
    // 0：都沒有的時候
    { t: '平凡的{job}' }, { t: '在異世界待過一陣子的{job}' }, { t: '普普通通活過一輩子的{job}' },
  ];

  D.deaths.push(
    { id: 'd_wsh_flag', kind: 'br', name: '軍旗', text: '你衝在討伐隊最前面，高舉那面法國麵包軍旗。魔王的寵物龍很喜歡麵包。', grade: 2 },
    { id: 'd_wsh_tour', kind: 'br', name: '第十件事', text: '你完成了「異世界最危險的十件事」的第十件。導遊在很遠的地方替你鼓掌。', grade: 2 }
  );

  D.events.push(
    // ---- 心願專屬（WSH=心願才會遇到）----
    { id: 'wsh_long1', age: [25, 70], w: 3, if: 'WSH=long', text: '你為了長壽，每天早上喝一碗山羊奶。山羊看起來比你還累。', eff: { LSP: 2, HLT: 1 } },
    { id: 'wsh_long2', age: [45, 90], w: 3, if: 'WSH=long', text: '你聽說長壽村的祕訣是「不跟人吵架」。你跟告訴你這件事的人吵了一架。', branch: [
      ['WIL>=12', { text: '吵完你反省了一晚，決定從明天開始不吵。你做到了，整整三天。', eff: { LSP: 3, WIL: 1 } }],
      ['', { text: '你吵贏了。對方氣到少活了兩年，你多活了兩年。', eff: { LSP: 2, KRM: -2 } }]] },
    { id: 'wsh_long3', age: [68, 130], w: 4, if: 'WSH=long', text: '死神來敲門。你從門縫遞出一張字條：「本人不在」。', grade: 1, branch: [
      ['LUK>=12|RND<45', { text: '死神看了很久，說那他明年再來。他後來每年都來，你每年都不在。', eff: { LSP: 5 }, grade: 2 }],
      ['', { text: '死神說他看得到你的腳。你們尷尬地對看了一會兒，他說算了，下次吧。', eff: { LSP: 2, SAN: -2 } }]] },
    { id: 'wsh_rich1', age: [12, 40], w: 3, if: 'WSH=rich', text: '你在床底下藏了第一個存錢罐。後來發現床底下的老鼠也在存。', eff: { MNY: 2 } },
    { id: 'wsh_rich2', age: [22, 60], w: 3, if: 'WSH=rich', text: '你把全部積蓄投進了「龍蛋期貨」。', grade: 1, branch: [
      ['INT>=14|LUK>=16', { text: '你在最高點賣掉了。隔天龍蛋孵出來，是一隻雞。整個市場崩盤，只有你笑得出來。', eff: { MNY: 10, REP: 2 }, grade: 2 }],
      ['RND<35', { text: '你抱著龍蛋等它孵化。孵出來的是一隻雞。', eff: { MNY: -5, SAN: -4 } }],
      ['', { text: '期貨商捲款跑了，留給你一顆蛋。你孵了三個月，也是雞。至少有蛋吃了。', eff: { MNY: -2, HLT: 1 } }]] },
    { id: 'wsh_rich3', age: [40, 95], w: 3, if: 'WSH=rich&MNY>=15', text: '你數錢數到睡著。在夢裡你還在數，而且數錯了，嚇醒之後又從頭數一次。', eff: { MNY: 2, SAN: -1 } },
    { id: 'wsh_fame1', age: [14, 40], w: 3, if: 'WSH=fame', text: '你花錢請吟遊詩人寫一首關於你的歌。他收了錢，歌名叫〈某某人〉。', eff: { REP: 3, MNY: -1 } },
    { id: 'wsh_fame2', age: [18, 60], w: 3, if: 'WSH=fame', text: '你在王都廣場的告示板上貼了自己的畫像。隔天畫像上多了「通緝」兩個字，不過大家確實都認得你了。', eff: { REP: 6, KRM: -2 }, grade: 1 },
    { id: 'wsh_fame3', age: [25, 80], w: 3, if: 'WSH=fame', text: '王國舉辦「年度風雲人物」票選。', branch: [
      ['CHR>=16|REP>=20', { text: '你得了第一名。第二名是一匹會算數的馬，牠的粉絲到現在還在抗議。', eff: { REP: 12 }, grade: 2 }],
      ['', { text: '你得了第二名，輸給一匹會算數的馬。你去找牠理論，牠算給你看你輸了幾票。', eff: { REP: 4, SAN: -2 } }]] },
    { id: 'wsh_dm1', age: [8, 30], w: 3, if: 'WSH=demon', text: '你每天對著稻草人練習打魔王。稻草人越來越像隔壁的大叔，大叔最近都繞路走。', eff: { STR: 1, WIL: 1 } },
    { id: 'wsh_dm2', age: [14, 50], w: 6, if: 'WSH=demon', text: '你報名了「民間魔王討伐隊」。隊長是麵包店老闆，軍旗是一條法國麵包。', tag: ['dm_team'], grade: 1 },
    { id: 'wsh_dm3', age: [20, 75], w: 6, if: 'TAG?[dm_team]', text: '討伐隊終於走到了魔王城的大門口。', untag: ['dm_team'], grade: 2, branch: [
      ['STR>=18|MAG>=18', { text: '你們真的打贏了。魔王倒下前問隊長，那條麵包怎麼賣。', eff: { REP: 20 }, tag: ['demon_slayer'], grade: 3 }],
      ['CHR>=16|INT>=16', { text: '你們跟魔王談了一下午。他答應退休，你們把他介紹去麵包店當學徒。官方紀錄寫的是「魔王已被擊敗」。', eff: { REP: 12, KRM: 5 }, tag: ['demon_slayer'], grade: 3 }],
      ['RND<18', 'd_wsh_flag'],
      ['', { text: '魔王不在家。你們在門口野餐，回家的路上大家都說，這是最棒的一次遠征。', eff: { SAN: 6, REP: 2 } }]] },
    { id: 'wsh_fam1', age: [16, 34], w: 4, if: 'WSH=family&EVT![g_meet]&TAG![met]', text: '你跟媒婆說，你只想平凡地幸福。媒婆聽完，把你排進了候補名單的第一位。', tag: ['met'] },
    { id: 'wsh_fam2', age: [24, 60], w: 4, if: 'WSH=family&EVT?[g_marry]', text: '你們在後院種了一棵樹，說好等它長大，就在下面放一張長椅。', tag: ['yard_tree'] },
    { id: 'wsh_fam3', age: [60, 120], w: 6, if: 'TAG?[yard_tree]', text: '那棵樹長大了。長椅上坐著兩個老人，正在吵今天晚餐要吃什麼。', eff: { SAN: 8 }, grade: 2 },
    { id: 'wsh_leg1', age: [12, 40], w: 3, if: 'WSH=legend', text: '你在日記第一頁寫下「我要成為傳說」。第二頁開始是記帳。', eff: { WIL: 1 } },
    { id: 'wsh_leg2', age: [18, 60], w: 3, if: 'WSH=legend', text: '你偷偷模仿傳說人物的走路姿勢。路人以為你腳受傷了，送了你一根拐杖。', eff: { POT: 2 } },
    { id: 'wsh_leg3', age: [28, 85], w: 3, if: 'WSH=legend&JOBN>=2', text: '公會把你的名字刻上「資深冒險者」的牆。刻錯了一個字，你決定那就是你的藝名。', eff: { REP: 5 }, grade: 1 },
    { id: 'wsh_dth1', age: [12, 40], w: 3, if: 'WSH=death', text: '你開始寫遺書。第一版的標題是「關於我死得很精彩這件事」。', eff: { CRE: 1 } },
    { id: 'wsh_dth2', age: [20, 70], w: 3, if: 'WSH=death', text: '你去墓園挑位置。管理員問你想要什麼樣的墓碑，你說：「要有反轉。」', eff: { SAN: 2 } },
    { id: 'wsh_dth3', age: [25, 90], w: 3, if: 'WSH=death', text: '你報名了「異世界最危險的十件事」體驗團。導遊在第一站就辭職了。', grade: 1, branch: [
      ['RND<15', 'd_wsh_tour'],
      ['', { text: '你們只完成了九件。第十件是「回家」，大家都不太想去。', eff: { SAN: 4, LUK: 1 } }]] },

    // ---- 家庭線（每個人都會遇到；選「平凡地幸福」的人更常遇到）----
    { id: 'fm_meet2', age: [16, 38], w: 2, if: 'EVT![g_meet]&TAG![met]', text: '你跟一個人同時撕下公會委託板上的同一張單。你們決定一起去，然後一起迷路了。', tag: ['met'] },
    { id: 'fm_meet3', age: [16, 40], w: 2, if: 'EVT![g_meet]&TAG![met]', text: '你救了一個掉進井裡的人。對方說要報答你，第二天又掉進去一次，說這樣才有理由再見面。', tag: ['met'] },
    { id: 'fm_new', age: [19, 48], w: 4, if: 'EVT?[g_marry]', text: '新婚第一個月，你們為了誰倒垃圾擬了一份合約，寫得比王國憲法還長。', eff: { SAN: 2, INT: 1 } },
    { id: 'fm_kid1', age: [24, 58], w: 4, if: 'EVT?[g_child]', text: '你的孩子把鄰居家的雞染成了藍色。你去道歉的時候，發現雞好像很喜歡。', eff: { SAN: 1 } },
    { id: 'fm_kid2', age: [28, 62], w: 4, if: 'EVT?[g_child]', text: '孩子在學堂考了最後一名。你拿起考卷想教他，發現自己也不會。', eff: { SAN: -1 } },
    { id: 'fm_sick', age: [45, 90], w: 3, if: 'EVT?[g_marry]', text: '你的伴侶生了一場大病。你每天煮同一鍋湯，煮到病好了。伴侶說是被湯嚇好的。', eff: { KRM: 3, SAN: -2, WIL: 1 } },
    { id: 'fm_gold', age: [68, 120], w: 5, if: 'EVT?[g_marry]&EVT?[g_meet]', text: '結婚五十年。你們終於承認，當年市場上搶的那顆高麗菜其實早就爛了。', eff: { SAN: 6 }, grade: 2 },
    { id: 'fm_gold2', age: [68, 120], w: 5, if: 'EVT?[g_marry]&EVT![g_meet]', text: '結婚五十年。你們回到第一次見面的地方，那裡開了一間烤串店。你們點了兩串，跟當年一樣搶著不付錢。', eff: { SAN: 6 }, grade: 2 },
    { id: 'fm_kidback', age: [52, 95], w: 4, if: 'EVT?[fam4]', text: '離家冒險的孩子回來了，帶著一身傷和一個寶箱。寶箱裡是要送你的生日禮物，晚了二十年。', eff: { SAN: 8 }, grade: 2 }
  );

  // ================= 12-29 雷霆異世界 EP01（主人的動畫企劃〈關於我轉生到異世界，卻發現魔王正在申請勞退這件事〉的梗，文字照遊戲改寫） =================
  // 編號一律 th_ 開頭；只能往後加。「已讀不回」改成動畫版（開局抽得到的 SSR，會躲掉意外），神明原本那個改名「靜音通知」。
  D.origins.push({ id: 'o_th_elevator', name: '搭電梯上來的', text: '你躺在十三樓的床上說「好想去異世界」。一輛卡車撞破牆衝了進來。你問司機怎麼上來的，他說：「搭電梯啊。」' });

  // ---- 女神的技能表（開局通用詞條：看起來很強，其實很雷）----
  D.traits.push(
    { id: 'tc_th_mana', pool: 'common', grade: 2, name: '無限魔力', desc: '魔力永遠用不完，但一個法術都放不出來。魔力 +10、智力 -3', eff: { MAG: 10, INT: -3 } },
    { id: 'tc_th_undying', pool: 'common', grade: 1, name: '不死之身', desc: '死掉會在原地復活。原地是岩漿的話就很麻煩。健康 +2、精神狀態 -3', eff: { HLT: 2, SAN: -3 } },
    { id: 'tc_th_timestop', pool: 'common', grade: 1, name: '時間停止', desc: '可以停止時間——你自己的。其他人照常走。壽命 +5、敏捷 -3', eff: { LSP: 5, AGI: -3 } },
    { id: 'tc_th_guard', pool: 'common', grade: 0, name: '絕對防禦', desc: '你永遠不會被自己打到。意志 +2', eff: { WIL: 2 } },
    { id: 'tc_th_coin', pool: 'common', grade: 1, name: '無限金幣', desc: '每天得到一枚無限大的金幣。搬不動，也花不掉。力量 +1、財富 +1', eff: { STR: 1, MNY: 1 } },
    { id: 'tc_th_seen', pool: 'common', grade: 3, name: '已讀不回', desc: 'SSR 唯一技能。可以選擇不回應任何針對自己的攻擊。精神狀態 +10', eff: { SAN: 10 }, dodge: { p: 0.5, ev: 'th_seen_dodge' } }
  );
  const TH_GIFT = 'TRT?[tc_th_mana,tc_th_undying,tc_th_timestop,tc_th_guard,tc_th_coin,tc_th_seen]';

  D.deaths.push(
    { id: 'd_th_breath', kind: 'br', name: '毀滅龍息', text: '巨龍喊出「毀滅龍息」的時候，你下意識回了一句「收到」。這就是問題所在。', grade: 2 },
    { id: 'd_th_timestop', kind: 'acc', w: 2, if: 'TRT?[tc_th_timestop]', name: '忘記解除', text: '你又停止了自己的時間。這次忘了怎麼解除。大家等了你一百年，最後幫你辦了喪禮，你全程站得很挺。', grade: 2 },
    { id: 'd_th_pension', kind: 'nat', if: 'JOB?[demonlord]', name: '差三天繳滿', text: '退休金只差三天就繳滿一千年。你倒在辦公桌前，桌上還壓著一疊沒蓋章的特休單。', grade: 2 },
    { id: 'd_th_debt', kind: 'acc', w: 2, if: 'TAG?[th_debt]', name: '催收', text: '討債的人找上門。你選擇已讀不回，他們選擇了更直接的回應。', grade: 1 }
  );

  D.events.push(
    // 已讀不回躲掉意外的時候（隱藏事件，由詞條 dodge 觸發；第 3 次以後都用最後一句）
    { id: 'th_seen_dodge', hidden: true, rep: true, text: [
      '一場意外朝你衝過來。你點開、看完，沒有回。系統：「對方尚未回應。」意外自己走掉了。',
      '死神傳了訊息給你。你已讀不回。死神等了一整年，決定先去找別人。',
      '又有東西想要你的命。系統：「請勿重複發送相同內容。」'], eff: { SAN: -1 } },

    // ---- 轉生前的女神辦公室 ----
    { id: 'th_goddess', age: [0, 3], w: 30, prio: 1, if: TH_GIFT, text: '你想起轉生前的事：女神一邊吃泡麵一邊說你被選為勇者。你問能不能拒絕，她說當然可以。你拒絕了。系統：「困難模式已啟用。」', eff: { LUK: -1 }, branch: [
      ['TRT?[tc_th_seen]', { text: '你嫌技能太爛，按下了抽獎按鈕。神殿金光爆發。系統：「SSR 級唯一技能——已讀不回。」你大喊：「這什麼雷霆技能啊？！」女神一腳把你踢進了傳送門。', eff: { SAN: 3 }, grade: 3 }],
      ['', { text: '你問她這些技能合理嗎。女神說不喜歡可以抽獎，但抽獎按鈕今天在維修。她一腳把你踢進了傳送門。' }]] },

    // ---- 技能的「效果」----
    { id: 'th_mana1', age: [6, 30], w: 4, if: 'TRT?[tc_th_mana]', text: '魔法學院入學測驗，你把測魔力的水晶球撐爆了。考官很激動，叫你放一顆火球看看。什麼都沒發生。你被分進了「理論組」。', eff: { REP: 2, SAN: -2 } },
    { id: 'th_mana2', age: [15, 80], w: 3, if: 'TRT?[tc_th_mana]', text: '鄰居發現你的魔力用不完，每天拿魔導燈來找你充電。你開始收錢，一次兩枚銅幣。', eff: { MNY: 2 } },
    { id: 'th_undying1', age: [12, 70], w: 3, if: 'TRT?[tc_th_undying]', text: '你失足掉進火山口。你死了、復活、又死了、又復活。你在岩漿裡循環了三年，最後被一頭路過的龍叼了出來。', skip: 3, eff: { SAN: -10, WIL: 3 }, grade: 2 },
    { id: 'th_time1', age: [10, 80], w: 3, if: 'TRT?[tc_th_timestop]', text: '你在市集發動了時間停止。你停住了，其他人照常走。等你回過神來，市集早就收攤，你的攤位被當成無主物收走了。', eff: { MNY: -2 } },
    { id: 'th_guard1', age: [8, 60], w: 3, if: 'TRT?[tc_th_guard]', text: '你氣到想揍自己一拳。絕對防禦擋了下來。你更氣了。', eff: { SAN: -2, WIL: 1 } },
    { id: 'th_coin1', age: [2, 30], w: 3, if: 'TRT?[tc_th_coin]', text: '今天的無限金幣掉在你家門口，把門堵死了。你開始從窗戶出門。', eff: { AGI: 1 } },
    { id: 'th_coin2', age: [25, 90], w: 3, if: 'TRT?[tc_th_coin]&EVT?[th_coin1]', text: '院子裡已經堆了上萬枚搬不動的金幣。稅務官來了，說你名下的財產是無限大，所以稅金也是。', eff: { MNY: -5 }, tag: ['th_debt'], grade: 1 },

    // ---- 新手村的行政危機 ----
    { id: 'th_slime', age: [8, 22], w: 2, text: '你第一次出村，一腳踩扁了一隻史萊姆。系統：「擊敗史萊姆，獲得 1 經驗值。」系統：「傷害受保護野生動物，罰款 5000 金幣。」', eff: { POT: 1, MNY: -3 } },
    { id: 'th_permit', age: [15, 30], w: 2, text: '騎士攔住你：「請出示異世界居留證。」你說你是勇者。騎士說：「勇者也需要居留證。」你說你是來拯救世界的。騎士說：「那還需要一份工作許可。」', branch: [
      ['INT>=14', { text: '你三天就把四十份表格填完了。騎士很感動，又拿出四十份。', eff: { INT: 1, REP: 2 } }],
      ['', { text: '你被拖去公會填表，填了一整年。', skip: 1, eff: { SAN: -3, WIL: 1 } }]] },
    { id: 'th_exp', age: [16, 30], w: 5, if: 'JOB?[none]', text: '公會櫃檯問你有沒有冒險經驗。你說沒有。她說新人冒險者需要三年經驗。你問那要怎麼累積經驗，她說：「成為冒險者。」', eff: { SAN: -3 } },
    { id: 'th_temp', age: [16, 45], w: 4, if: 'EVT?[th_exp]', text: '一個肌肉冒險者介紹你一份工作：在地下城入口替魔物量體溫，時薪 2 金幣。下一位是一具骷髏。你大喊：「你根本沒有體溫啊！」', eff: { MNY: 1, SAN: -1 } },

    // ---- 想退休的魔王 ----
    { id: 'th_dl1', age: [20, 999], w: 5, if: 'JOB?[demonlord]', text: '四天王報告：勇者降臨了。你從王座上跳起來：「太好了！終於有人可以接班了！」你已經統治八百年，一天特休都沒放過。', eff: { SAN: 3 } },
    { id: 'th_dl2', age: [20, 999], w: 4, if: 'JOB?[demonlord]&EVT?[th_dl1]', text: '天王問你為什麼不乾脆退休。你說退休金要繳滿一千年。你氣得捶了王座一拳，城堡裂開一條縫。天王默默遞上一張城堡維修報價單。', eff: { MNY: -5, SAN: -3 } },
    { id: 'th_sss', age: [18, 70], w: 3, if: 'JOB?[hero,warrior,swordsman,paladin,dragoon]|JOBS?[hero]', text: '公會貼出 SSS 級委託：擊敗魔王。報酬：魔王城一棟、領地三十萬平方公里、五百萬金幣。備註：需承接前任魔王所有債務。', choose: [
      ['接下委託', { text: '你簽了名。櫃檯小姐蓋章的時候小聲說了一句「節哀」。', tag: ['th_debt'], eff: { REP: 5, MNY: 3 }, grade: 1 }],
      ['先看債務明細', { text: '明細有三百頁。你看到第十二頁就把委託單放回去了。', eff: { INT: 1, SAN: 1 } }]] },
    { id: 'th_license', age: [25, 80], w: 3, if: 'JOBS?[hero]', text: '為了討伐魔王，你得先考取「魔王討伐乙級技術士證照」。學科考了三次。術科的考官是魔王本人，他看起來很希望你通過。', eff: { INT: 1, SAN: -2 } },

    // ---- 遠古巨龍 ----
    { id: 'th_dragon', age: [16, 80], w: 3, if: 'TRT?[tc_th_seen]', text: '黃昏，你剛下班。一頭遠古巨龍落在你面前：「渺小的人類！接受死亡吧！」你喊：「我才剛下班啊！！」巨龍張嘴凝聚紅光：「毀滅龍息！！！」你喊：「已讀不回！！！」龍息停在你鼻尖前。系統：「您的攻擊已被對方讀取，對方尚未回應。」', grade: 3, branch: [
      ['', { text: '巨龍又噴了一次。系統：「請勿重複發送相同內容。」巨龍小聲問：「你為什麼不回我……是我哪裡做得不好嗎？」牠蹲到角落畫圈圈，哭成一道瀑布。系統：「恭喜您擊敗遠古巨龍，獲得唯一稱號——冷暴力大師。」', eff: { REP: 15, SAN: -3 }, tag: ['th_cold'], grade: 3 }]] },
    { id: 'th_dragon2', age: [16, 80], w: 0.2, if: 'TRT![tc_th_seen]', text: '一頭遠古巨龍落在你面前：「渺小的人類！接受死亡吧！」牠張開嘴，紅光越聚越亮：「毀滅龍息！！！」', grade: 1, branch: [
      ['AGI>=16', { text: '你一個翻滾躲到岩石後面。龍息把岩石燒成了玻璃，你的頭髮也是。', eff: { AGI: 1, CHR: -2 } }],
      ['LUK>=16|RND<45', { text: '巨龍噴到一半被嗆到，咳了很久。你趁牠咳嗽的時候走掉了。', eff: { LUK: 1 } }],
      ['', 'd_th_breath']] },
    { id: 'th_dragon3', age: [20, 90], w: 3, if: 'TAG?[th_cold]', text: '那頭巨龍每年都寄一封信給你，信裡只有一句：「你最近好嗎？」你一封都沒回。', eff: { SAN: 1 } },

    // ---- 王國的最高獎賞 ----
    { id: 'th_princess', age: [20, 50], w: 3, if: 'REP>=30', text: '國王為了表揚你的功績，決定把最珍貴的女兒嫁給你。宮殿大門打開，一隻戴著皇冠的史萊姆跳了進來：「噗嘰。」你問她不是人類嗎，國王說：「這個問題涉及王室隱私。」', grade: 2, choose: [
      ['娶了', { text: '婚後她每天把你的盔甲溶掉一點，說是愛的表現。你們過得還不錯。', tag: ['th_slime_wife'], eff: { SAN: 5, MNY: 5 }, grade: 2 }],
      ['婉拒', { text: '國王說婉拒王室婚約要繳違約金。你分期付款。', tag: ['th_debt'], eff: { MNY: -5 } }]] },
    { id: 'th_slimekid', age: [24, 70], w: 3, if: 'TAG?[th_slime_wife]', text: '你們的孩子出生了，是一團會說「爸爸」的果凍。全王國都來祝賀，沒有人敢問細節。', eff: { SAN: 4 }, grade: 1 },
    { id: 'th_loan', age: [25, 70], w: 4, if: 'TAG?[th_debt]', text: '系統通知——主線任務：拯救世界（0%）。支線任務：償還異世界助學貸款（0%）。剩餘債務：87,000,000 金幣。你跪在地上大喊：「女神！！！！」遠方的女神吃著泡麵，看了一眼訊息，按下靜音。', eff: { MNY: -8, SAN: -5 }, grade: 1 }
  );
  D.epitaphs.push(
    { p: 4, if: 'TAG?[th_cold]', t: '冷暴力大師' },
    { p: 3, if: 'TAG?[th_slime_wife]', t: '史萊姆公主的另一半' },
    { p: 3, if: 'TAG?[th_debt]&MNY<5', t: '欠了異世界八千七百萬的{job}' }
  );

  if (typeof module === 'object' && module.exports) module.exports = D;
})(typeof globalThis !== 'undefined' ? globalThis : this);
