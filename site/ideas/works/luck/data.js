/* 《運氣守恆》文案：六個面向、事件、結局。全部原創；規則見 C:\AI\luck\SPEC_v1.0.md（日常、好笑、小倒霉要小，不寫死亡、重病、犯罪、破產，不恐嚇、不預測命運）。
   事件：good 順風（反轉值 +6～+12）｜bad_small 小倒霉（-8～-15）｜tradeoff 取捨（0～+5）｜calm 平靜（-4～-8）｜rebound 歸零的那一項觸底反彈｜reversal 大反轉（扣分由 core.js 算） */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.LuckData = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const ASPECTS = {
    career: { name: '事業', desc: '工作、學業、作品、成就感' },
    wealth: { name: '財富', desc: '收入、存款、意外之財' },
    love: { name: '感情', desc: '戀愛、友情、被理解' },
    family: { name: '家庭', desc: '家人關係、陪伴、安定感' },
    health: { name: '健康', desc: '身體、睡眠、精神狀態' },
    freedom: { name: '自由', desc: '時間、選擇權、說走就走' },
  };
  const e = (id, type, category, effects, reversalDelta, title, text) => ({ id, type, category, effects, reversalDelta, title, text });
  const EVENTS = [
    // ── 順風 18 ──
    e('career_viral', 'good', 'career', { career: 4 }, 9, '作品突然被看見', '你隨手發的東西突然很多人看。留言區第一次這麼熱鬧，還有人問你接不接案。'),
    e('career_praise', 'good', 'career', { career: 3 }, 7, '主管記得你的名字', '會議上，主管說「這個做得不錯」，而且看的是你。'),
    e('career_once', 'good', 'career', { career: 4 }, 10, '一次就過', '報告交出去，對方回「沒問題」。你等了一整天，真的沒有第二封信。'),
    e('wealth_refund', 'good', 'wealth', { wealth: 3 }, 7, '意外收到一筆錢', '一筆你早就忘記的退款入帳了。金額不大，但你看了三次。'),
    e('wealth_receipt', 'good', 'wealth', { wealth: 2 }, 6, '發票中了兩百塊', '你花了兩百五慶祝。'),
    e('wealth_price', 'good', 'wealth', { wealth: 5 }, 12, '開價沒有輸', '你報了一個自己都心虛的數字，對方說好。你開始後悔沒有報高一點。'),
    e('love_invite', 'good', 'love', { love: 4 }, 9, '有人主動約你', '不是團購，也不是找你搬家。就是單純想見你。'),
    e('love_understood', 'good', 'love', { love: 3 }, 8, '講到一半，對方懂了', '你話才說一半，對方就接了下一句。而且接對了。'),
    e('love_makeup', 'good', 'love', { love: 4 }, 10, '吵贏了，還和好了', '通常這兩件事只能選一個。'),
    e('family_treat', 'good', 'family', { family: 4 }, 8, '家人突然請你吃飯', '你一直在等對方宣布什麼事。結果真的只是吃飯。'),
    e('family_group', 'good', 'family', { family: 3 }, 6, '家庭群組很和平', '一整個月沒有人審判誰已讀不回。你甚至主動按了一個讚。'),
    e('family_decide', 'good', 'family', { family: 4 }, 9, '家人說「你決定就好」', '而且語氣是正常的那種。'),
    e('health_sleep', 'good', 'health', { health: 4 }, 8, '連續一週睡到自然醒', '鬧鐘還沒響你就醒了，而且不累。你懷疑自己還在作夢。'),
    e('health_check', 'good', 'health', { health: 3 }, 7, '健檢報告沒有紅字', '醫生看完只說了「不錯」。你走出診所，買了一份鹽酥雞。'),
    e('health_second', 'good', 'health', { health: 4 }, 9, '運動真的去了第二次', '第一次靠衝動。第二次靠你自己。'),
    e('freedom_cancel', 'good', 'freedom', { freedom: 4 }, 8, '會議臨時取消', '整個下午突然是你的。你什麼都沒做，做得很開心。'),
    e('freedom_trip', 'good', 'freedom', { freedom: 5 }, 12, '說走就走，真的走了', '沒做攻略，也沒有踩雷。這種事一年大概只有一次。'),
    e('freedom_refuse', 'good', 'freedom', { freedom: 3 }, 6, '推掉一個不想去的局', '你說「我那天有事」。你的事就是不去。'),
    // ── 小倒霉 14 ──
    e('career_unsaved', 'bad_small', 'career', { career: -2 }, -11, '檔案沒存到', '你重做了一次，比第一次好一點。這句話是拿來安慰自己的。'),
    e('career_wronggroup', 'bad_small', 'career', { career: -2 }, -13, '訊息傳錯群組', '抱怨主管的話，傳到了有主管的群組。你收回得很快，但沒有那麼快。'),
    e('wealth_screen', 'bad_small', 'wealth', { wealth: -2 }, -12, '手機螢幕裂了', '保護貼沒事。裂的是下面那片。'),
    e('wealth_sale', 'bad_small', 'wealth', { wealth: -1 }, -9, '買完隔天就特價', '你退貨重買，算上運費，剛好打平。'),
    e('love_sticker', 'bad_small', 'love', { love: -2 }, -10, '訊息被已讀三天', '第四天，對方回了一個貼圖。你研究了那個貼圖很久。'),
    e('love_restaurant', 'bad_small', 'love', { love: -2 }, -12, '記錯一起去過的餐廳', '對方說沒去過那間。空氣安靜了一下。'),
    e('family_when', 'bad_small', 'family', { family: -1 }, -9, '親戚問你「什麼時候」', '後面那幾個字，被你用夾菜擋掉了。'),
    e('family_callback', 'bad_small', 'family', { family: -2 }, -10, '忘記回家裡電話', '你想說晚點再回。晚點是三天後。'),
    e('health_neck', 'bad_small', 'health', { health: -2 }, -9, '落枕三天', '這三天你看誰都像在懷疑對方。'),
    e('health_toe', 'bad_small', 'health', { health: -1 }, -8, '小腳趾撞到桌腳', '桌子沒事。'),
    e('health_market', 'bad_small', 'health', { health: -2 }, -12, '吃到不太新鮮的那一攤', '你跟廁所相處了一個晚上，對彼此都有更深的認識。'),
    e('freedom_queue', 'bad_small', 'freedom', { freedom: -1 }, -10, '排隊排錯邊', '排了二十分鐘，輪到你的時候，店員指了指旁邊那一條。'),
    e('freedom_umbrella', 'bad_small', 'freedom', { freedom: -1 }, -8, '出門沒帶傘', '雨只下了十分鐘。就是你走路的那十分鐘。'),
    e('freedom_moving', 'bad_small', 'freedom', { freedom: -2 }, -13, '週末被叫去幫忙搬家', '說好兩個小時。對方講的是車程。'),
    // ── 取捨 14 ──
    e('trade_overbook', 'tradeoff', 'career', { career: 4, health: -3 }, 4, '案子接太多', '每一個單獨看都不多。問題是它們約在同一週。'),
    e('trade_bonus', 'tradeoff', 'wealth', { wealth: 4, freedom: -3 }, 3, '加班換獎金', '獎金入帳那天你很開心。你想找時間花，沒有時間。'),
    e('trade_promote', 'tradeoff', 'career', { career: 5, family: -2, freedom: -2 }, 5, '升職了', '頭銜多兩個字，訊息多兩百則。'),
    e('trade_together', 'tradeoff', 'love', { love: 4, freedom: -3 }, 4, '每天膩在一起', '你們一起做了所有事。包括你本來想自己做的那些。'),
    e('trade_mytreat', 'tradeoff', 'love', { love: 3, wealth: -3 }, 1, '你說「這餐我來」', '說的時候很帥。看到帳單的時候，也還算帥。'),
    e('trade_backhome', 'tradeoff', 'family', { family: 4, freedom: -3 }, 2, '回家住了一個月', '有人煮飯，有人洗衣服，也有人晚上十一點問你怎麼還不睡。'),
    e('trade_fridge', 'tradeoff', 'family', { family: 3, wealth: -3 }, 1, '幫家裡換冰箱', '「舊的那台其實還能用。」這句話你聽了一個月。'),
    e('trade_earlybed', 'tradeoff', 'health', { health: 4, love: -2 }, 2, '開始早睡', '身體好多了。十點以後才出現的朋友，少了三個。'),
    e('trade_course', 'tradeoff', 'career', { career: 3, wealth: -2 }, 2, '花錢買了線上課程', '你看完了前兩堂，而且第二堂真的有用。'),
    e('trade_weekend', 'tradeoff', 'freedom', { freedom: 4, career: -2 }, 3, '週末全部留給自己', '訊息你星期一才看。有些已經不用回了，有些來不及回了。'),
    e('trade_gym', 'tradeoff', 'health', { health: 3, wealth: -2 }, 2, '繳了健身房年費', '算下來一次六百塊。你最近決定多去幾次，把它變便宜。'),
    e('trade_honest', 'tradeoff', 'freedom', { freedom: 3, love: -2 }, 2, '你終於說了真話', '你說不喜歡那間店。以後不用再去了，這個月也沒有人約你。'),
    e('trade_sidejob', 'tradeoff', 'wealth', { wealth: 4, health: -2 }, 4, '副業有起色', '白天一份，晚上一份。黑眼圈也是兩份。'),
    e('trade_familytrip', 'tradeoff', 'family', { family: 4, career: -2 }, 3, '帶家人出去玩', '五天四夜，你回了四十封信。兩邊都覺得你不專心。'),
    // ── 平靜 12 ──
    e('calm_nothing', 'calm', 'any', {}, -6, '什麼都沒發生', '這個月什麼大事都沒有。你後來才發現，這樣很好。'),
    e('calm_dinner', 'calm', 'family', { family: 2 }, -4, '回家吃了一頓飯', '菜跟以前一樣鹹。你吃了兩碗。'),
    e('calm_rain', 'calm', 'health', { health: 1 }, -6, '下雨天，沒出門', '你聽了一下午的雨，泡麵還加了蛋。'),
    e('calm_tidy', 'calm', 'freedom', { freedom: 1 }, -5, '整理了房間', '找到三支原子筆，和一張已經過期的優惠券。'),
    e('calm_seat', 'calm', 'any', {}, -7, '早上的公車有位子', '而且靠窗。'),
    e('calm_chat', 'calm', 'love', { love: 1 }, -5, '跟朋友傳了一個月廢話', '沒有重點，也沒有人已讀不回。'),
    e('calm_bills', 'calm', 'wealth', { wealth: 1 }, -5, '帳單都繳了', '餘額不多，但是正的。'),
    e('calm_offwork', 'calm', 'freedom', { freedom: 1 }, -5, '準時離開', '走出來的時候天還亮著。你一時不知道要去哪裡。'),
    e('calm_plant', 'calm', 'any', {}, -8, '你養的植物還活著', '你沒做什麼。它也沒計較。'),
    e('calm_walk', 'calm', 'health', { health: 1 }, -7, '晚上去散步', '沒有目的地，也沒有看步數。'),
    e('calm_list', 'calm', 'career', { career: 1 }, -5, '做完清單上的一件小事', '沒有人鼓掌。你把它劃掉，劃得很用力。'),
    e('calm_lamp', 'calm', 'family', { family: 1 }, -6, '家裡那盞燈修好了', '壞了半年，修了五分鐘。'),
    // ── 觸底反彈 6（某一項歸零才會出現）──
    e('back_career', 'rebound', 'career', { career: 4 }, -4, '有人還記得你會做這個', '你以為沒有人在看了。結果有人傳訊息，問你最近有沒有空。'),
    e('back_wealth', 'rebound', 'wealth', { wealth: 4 }, -4, '外套口袋裡有五百塊', '去年的你，留給今年的你。'),
    e('back_love', 'rebound', 'love', { love: 4 }, -4, '很久沒聯絡的人傳來訊息', '不是推銷。'),
    e('back_family', 'rebound', 'family', { family: 4 }, -4, '家裡寄來一箱東西', '有水果、醬油，還有你三年前找不到的那條褲子。'),
    e('back_health', 'rebound', 'health', { health: 4 }, -4, '你喝了一整個月的水', '就這樣。身體很感動。'),
    e('back_freedom', 'rebound', 'freedom', { freedom: 4 }, -4, '突然放了半天假', '你坐在路邊，看了四十分鐘的車。'),
    // ── 大反轉 12（最高的那一項被打回原形）──
    e('rev_career_1', 'reversal', 'career', {}, 0, '你事業順太久了', '所有的案子約好了，在同一週截止。'),
    e('rev_career_2', 'reversal', 'career', {}, 0, '你太能幹了', '大家都說交給你最放心。所以現在什麼都是你的事。'),
    e('rev_wealth_1', 'reversal', 'wealth', {}, 0, '你錢來得太順了', '手機、冰箱、機車，決定在同一個月壞掉。'),
    e('rev_wealth_2', 'reversal', 'wealth', {}, 0, '你剛覺得自己很會買', '那個限量款，下個月變成常態販售。你買了三個。'),
    e('rev_love_1', 'reversal', 'love', {}, 0, '你感情太順利了', '對方看著你說：「我們來聊聊未來。」'),
    e('rev_love_2', 'reversal', 'love', {}, 0, '你們從來不吵架', '這個月把之前的份一起吵完了。起因是一雙襪子。'),
    e('rev_family_1', 'reversal', 'family', {}, 0, '你家氣氛太好了', '親戚都聽說了。這個暑假，他們決定都來住你家。'),
    e('rev_family_2', 'reversal', 'family', {}, 0, '你太會照顧大家了', '現在家裡的 Wi-Fi、報稅和蟑螂，全部歸你管。'),
    e('rev_health_1', 'reversal', 'health', {}, 0, '你身體太好了', '你一時高興，報名了馬拉松。現在下樓梯要倒著走。'),
    e('rev_health_2', 'reversal', 'health', {}, 0, '你說自己從來不感冒', '說完第三天，鼻子就塞住了。'),
    e('rev_freedom_1', 'reversal', 'freedom', {}, 0, '你自由過頭了', '大家都知道你有空。所以這個月，你沒有空。'),
    e('rev_freedom_2', 'reversal', 'freedom', {}, 0, '你的行程一直是空的', '系統幫你填滿了。沒有先問你。'),
  ];
  // 判定順序和條件在 core.js 的 ending()
  const ENDINGS = {
    slam: { title: '人生大滿貫，系統結算中', text: '你什麼都想要。系統只好親自來收尾。' },
    rest: { title: '躺平成功', text: '你沒贏過誰。但你睡得比誰都好。' },
    career: { title: '事業有成，身體抗議', text: '你把所有事都做完了。身體說：好，換我了。' },
    rich: { title: '有錢沒時間', text: '你買得起那張機票。你請不到那五天假。' },
    love: { title: '感情用事', text: '一百點運氣，你拿去愛人。其他的事，明天再說。' },
    family: { title: '家人是最後的避風港', text: '外面的事被系統結算了。家裡的燈還亮著。' },
    watched: { title: '被系統盯上的人', text: '你順到系統開始做筆記。目前寫了三頁。' },
    even: { title: '平均到無聊，但很穩', text: '沒有高潮，也沒有事故。這一年可以直接拿去當範本。' },
    want: { title: '什麼都想要，什麼都差一點', text: '六樣都有，六樣都差一口。你的一年很像商業午餐。' },
    small: { title: '小災不斷，平安落地', text: '你今年倒霉得很平均。所以大事都沒找上你。' },
    low: { title: '低空飛過', text: '分數不高，也沒有摔到。能降落的，都算好飛行。' },
    default: { title: '今年運氣守恆', text: '好事來了幾件，壞事也來了幾件。加起來，剛好是一年。' },
  };
  return { ASPECTS, EVENTS, ENDINGS };
});
