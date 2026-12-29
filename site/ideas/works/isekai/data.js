/* 異世界人生重開模擬器｜資料（全部原創）
 * 事件：{id, text, age:[幾歲,幾歲], w 權重, prio 優先層, rep 可重複, grp 同組只發生一個, if/not 條件, eff 效果, grade 0~3,
 *        job 轉職成…, req 轉職門檻（潛能每 5 點放寬 1）, branch:[[條件, 事件或死法編號 或 直接寫一個結果事件], …]（由上往下第一個成立的）}
 * 死法：kind = nat 壽終／acc 意外（每年機率抽）／br 只由事件分支進入／force 條件成立就發生
 * 詞條：pool = common 通用（開局選）／職業編號（轉職時選）
 */
(function (root, factory) {
  const d = factory();
  if (typeof module === 'object' && module.exports) module.exports = d;
  else root.IsekaiData = d;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const stats = {
    MAG: '魔力', STR: '力量', INT: '智力', LUK: '幸運', MNY: '財富', CHR: '容顏', HLT: '健康', AGI: '敏捷', CRE: '創造力', POT: '潛能', WIL: '意志',
    FTH: '信仰', KRM: '善惡', SAN: '精神狀態', LSP: '壽命', REP: '聲望',
  };

  const jobs = [
    { id: 'none', name: '平民' },
    { id: 'warrior', name: '戰士' }, { id: 'mage', name: '魔法師' }, { id: 'healer', name: '治療師' },
    { id: 'thief', name: '盜賊' }, { id: 'astrologer', name: '占星術師' }, { id: 'alchemist', name: '鍊金術師' },
  ];

  // ---------- 開場：前世是怎麼死的 ----------
  const origins = [
    { id: 'o_overtime', name: '我先瞇一下', text: '加班第 36 小時，你對螢幕說「我先瞇一下」。' },
    { id: 'o_dog', name: '狗自己閃開了', text: '你衝出去救一隻快被車撞的狗。狗自己閃開了。' },
    { id: 'o_gacha', name: '差一抽保底', text: '抽卡離保底只差一抽，心臟先停了。' },
    { id: 'o_truck', name: '經典款', text: '一輛卡車。經典款。' },
    { id: 'o_pudding', name: '最後一個布丁', text: '為了搶超商最後一個布丁，你跑得比紅燈快。' },
    { id: 'o_phone', name: '低頭族', text: '你邊走邊滑手機，走進了施工中的人孔。' },
    { id: 'o_mochi', name: '過年的麻糬', text: '過年的麻糬卡在喉嚨。家人以為你在表演。' },
    { id: 'o_bath', name: '泡澡', text: '你泡澡泡到睡著。水很舒服。' },
    { id: 'o_vending', name: '販賣機', text: '飲料卡住了。你搖了販賣機，販賣機搖了回來。' },
    { id: 'o_cat', name: '貓沒事', text: '半夜起來倒水踩到貓。貓沒事，你有事。' },
    { id: 'o_selfie', name: '再退一步', text: '你為了自拍往後退了一步。後面是懸崖。' },
    { id: 'o_spicy', name: '地獄辣', text: '你挑戰地獄辣拉麵。店家牆上多了一張你的照片，黑白的。' },
    { id: 'o_god', name: '神明手滑', text: '神明處理文件時手滑，把你的名字劃掉了。祂說很抱歉，會補償。', eff: { LUK: 2 }, grade: 1, w: 0.5 },
    { id: 'o_drama', name: '再看一集', text: '你說再看一集就睡，連續說了四十集。' },
    { id: 'o_banana', name: '香蕉皮', text: '你踩到香蕉皮。你一直以為那只會出現在漫畫裡。' },
  ];

  // ---------- 詞條 ----------
  const traits = [
    // 通用（開局十選三）
    { id: 'tc_memory', pool: 'common', grade: 1, name: '前世記憶', desc: '記得前世學過的東西。智力 +2', eff: { INT: 2 } },
    { id: 'tc_cheat', pool: 'common', grade: 2, name: '轉生特典', desc: '神給的補償。全部能力 +1', eff: { ALL: 1 } },
    { id: 'tc_lucky', pool: 'common', grade: 1, name: '強運', desc: '走路會撿到錢。幸運 +3', eff: { LUK: 3 } },
    { id: 'tc_glutton', pool: 'common', grade: 0, name: '大胃王', desc: '吃很多。健康 +2、財富 −1', eff: { HLT: 2, MNY: -1 } },
    { id: 'tc_pretty', pool: 'common', grade: 0, name: '天生麗質', desc: '容顏 +2', eff: { CHR: 2 } },
    { id: 'tc_stubborn', pool: 'common', grade: 0, name: '死腦筋', desc: '認定的事不會改。意志 +3、智力 −1', eff: { WIL: 3, INT: -1 } },
    { id: 'tc_mana', pool: 'common', grade: 1, name: '魔力體質', desc: '打噴嚏會冒火花。魔力 +3', eff: { MAG: 3 } },
    { id: 'tc_poor', pool: 'common', grade: 0, name: '家徒四壁', desc: '窮，但很能撐。財富 −3、意志 +2', eff: { MNY: -3, WIL: 2 } },
    { id: 'tc_sickly', pool: 'common', grade: 0, name: '體弱多病', desc: '躺在床上的時間都拿來想事情。健康 −3、智力 +2、創造力 +1', eff: { HLT: -3, INT: 2, CRE: 1 } },
    { id: 'tc_goddess', pool: 'common', grade: 2, name: '女神的關注', desc: '有人在上面看著你。信仰 +15、幸運 +1', eff: { FTH: 15, LUK: 1 } },
    { id: 'tc_long', pool: 'common', grade: 1, name: '長壽血統', desc: '祖先混了一點精靈。壽命 +10', eff: { LSP: 10 } },
    { id: 'tc_blank', pool: 'common', grade: 0, name: '白紙', desc: '什麼都還沒定型。潛能 +3', eff: { POT: 3 } },
    { id: 'tc_animal', pool: 'common', grade: 0, name: '動物緣', desc: '貓狗和史萊姆都喜歡你。精神狀態 +10', eff: { SAN: 10 } },
    { id: 'tc_jinx', pool: 'common', grade: 1, name: '衰神附身', desc: '壞事都找你，但你越挫越勇。幸運 −4、潛能 +4', eff: { LUK: -4, POT: 4 } },
    // 戰士
    { id: 'tw_iron', pool: 'warrior', grade: 0, name: '鐵壁', desc: '被打也不太痛。健康 +3', eff: { HLT: 3 } },
    { id: 'tw_hot', pool: 'warrior', grade: 0, name: '熱血', desc: '先衝再說。力量 +3、智力 −1', eff: { STR: 3, INT: -1 } },
    { id: 'tw_vet', pool: 'warrior', grade: 1, name: '老兵直覺', desc: '覺得不對就先蹲下。幸運 +2、敏捷 +1', eff: { LUK: 2, AGI: 1 } },
    { id: 'tw_eater', pool: 'warrior', grade: 0, name: '伙食費殺手', desc: '力量 +2、財富 −1', eff: { STR: 2, MNY: -1 } },
    // 魔法師
    { id: 'tm_silent', pool: 'mage', grade: 2, name: '無詠唱', desc: '懶得唸咒，就不唸了。魔力 +4', eff: { MAG: 4 } },
    { id: 'tm_book', pool: 'mage', grade: 0, name: '書蟲', desc: '智力 +3', eff: { INT: 3 } },
    { id: 'tm_fire', pool: 'mage', grade: 0, name: '火系偏科', desc: '只會火球，但火球很大。魔力 +2、創造力 +1', eff: { MAG: 2, CRE: 1 } },
    { id: 'tm_cat', pool: 'mage', grade: 0, name: '使魔是貓', desc: '牠不幫忙，但很療癒。精神狀態 +8', eff: { SAN: 8 } },
    // 治療師
    { id: 'th_saint', pool: 'healer', grade: 2, name: '聖人體質', desc: '祈禱比較容易被聽到。信仰 +15、意志 +1', eff: { FTH: 15, WIL: 1 } },
    { id: 'th_warm', pool: 'healer', grade: 0, name: '手很暖', desc: '容顏 +2、善惡 +5', eff: { CHR: 2, KRM: 5 } },
    { id: 'th_night', pool: 'healer', grade: 0, name: '夜班體質', desc: '意志 +3', eff: { WIL: 3 } },
    { id: 'th_herb', pool: 'healer', grade: 0, name: '懂藥草', desc: '智力 +1、健康 +2', eff: { INT: 1, HLT: 2 } },
    // 盜賊
    { id: 'tt_shadow', pool: 'thief', grade: 0, name: '影子腳步', desc: '敏捷 +3', eff: { AGI: 3 } },
    { id: 'tt_robin', pool: 'thief', grade: 0, name: '義賊', desc: '只偷壞人，大部分的時候。善惡 +10、幸運 +1', eff: { KRM: 10, LUK: 1 } },
    { id: 'tt_itchy', pool: 'thief', grade: 0, name: '手癢', desc: '看到口袋就想伸手。財富 +3、善惡 −5', eff: { MNY: 3, KRM: -5 } },
    { id: 'tt_escape', pool: 'thief', grade: 1, name: '逃跑專家', desc: '敏捷 +2、幸運 +2', eff: { AGI: 2, LUK: 2 } },
    // 占星術師
    { id: 'ta_eye', pool: 'astrologer', grade: 1, name: '星之眼', desc: '幸運 +3', eff: { LUK: 3 } },
    { id: 'ta_talk', pool: 'astrologer', grade: 0, name: '話術', desc: '壞消息也能講得很好聽。智力 +2、容顏 +1', eff: { INT: 2, CHR: 1 } },
    { id: 'ta_crow', pool: 'astrologer', grade: 0, name: '烏鴉嘴', desc: '說壞的特別準。幸運 −2、魔力 +3', eff: { LUK: -2, MAG: 3 } },
    { id: 'ta_date', pool: 'astrologer', grade: 0, name: '看日子專家', desc: '婚喪喜慶都找你。財富 +2、幸運 +1', eff: { MNY: 2, LUK: 1 } },
    // 鍊金術師
    { id: 'tl_nose', pool: 'alchemist', grade: 0, name: '聞得出配方', desc: '創造力 +3', eff: { CRE: 3 } },
    { id: 'tl_boom', pool: 'alchemist', grade: 0, name: '爆炸耐性', desc: '炸習慣了。健康 +3', eff: { HLT: 3 } },
    { id: 'tl_sell', pool: 'alchemist', grade: 0, name: '很會賣', desc: '財富 +3', eff: { MNY: 3 } },
    { id: 'tl_mad', pool: 'alchemist', grade: 2, name: '瘋狂科學家', desc: '創造力 +4、精神狀態 −10', eff: { CRE: 4, SAN: -10 } },
  ];

  // ---------- 死法 ----------
  const deaths = [
    // 壽終
    { id: 'd_old', kind: 'nat', name: '壽終正寢', text: '你在睡夢中離開。最後一個夢，是前世沒吃完的那碗麵。' },
    { id: 'd_old_w', kind: 'nat', w: 3, if: 'JOB?[warrior]', name: '當年勇', text: '你在搖椅上跟孫子吹噓當年勇，吹到一半睡著，沒有再醒來。' },
    { id: 'd_old_m', kind: 'nat', w: 3, if: 'JOB?[mage]', name: '書山', text: '你在書堆裡睡著了。書倒下來的時候，你已經不在了。' },
    { id: 'd_old_h', kind: 'nat', w: 3, if: 'JOB?[healer]', name: '這次不用了', text: '你治了一輩子別人。最後你跟神說：「這次不用了。」' },
    { id: 'd_old_t', kind: 'nat', w: 3, if: 'JOB?[thief]', name: '被時間偷走', text: '你偷了一輩子，最後被時間偷走。牠沒有留下任何線索。' },
    { id: 'd_old_a', kind: 'nat', w: 3, if: 'JOB?[astrologer]', name: '算好了', text: '你算出自己今天會走，提早把被子摺好。' },
    { id: 'd_old_l', kind: 'nat', w: 3, if: 'JOB?[alchemist]', name: '很好喝的果汁', text: '你喝下自己做的長生藥。它只是一瓶很好喝的果汁。' },
    // 特殊
    { id: 'd_insane', kind: 'force', if: 'SAN<=0', name: '我是一隻雞', text: '你開始相信自己是一隻雞。某天，你從屋頂上試飛。', grade: 2 },
    // 意外：通用
    { id: 'd_meteor', kind: 'acc', w: 4, if: 'LUK<6', name: '隕石', text: '你被隕石砸中。整片大陸今年只掉了這一顆。', grade: 1 },
    { id: 'd_mushroom', kind: 'acc', w: 3, if: 'INT<10', name: '只能吃一次的菇', text: '你終於吃了那種只能吃一次的菇。' },
    { id: 'd_slime', kind: 'acc', w: 3, if: 'STR<8', name: '輸給史萊姆', text: '你被史萊姆打敗了。家屬要求墓碑上不准寫死因。', grade: 1 },
    { id: 'd_stairs', kind: 'acc', name: '一百零八階', text: '你在神殿階梯上踩到自己的袍子。一共一百零八階，你全部用到了。' },
    { id: 'd_duel', kind: 'acc', w: 4, age: [16, 50], if: 'CHR>=18', name: '長太好看', text: '兩位貴族為了你決鬥。他們都沒事，流彈打中了你。', grade: 1 },
    { id: 'd_gold', kind: 'acc', w: 4, if: 'MNY>=20', name: '金幣不是水', text: '你在自己的金庫裡跳水。金幣不是水。', grade: 1 },
    { id: 'd_laugh', kind: 'acc', age: [15, 99], if: 'SAN>=60', name: '笑死', text: '酒館的笑話太好笑。你是字面上的笑死。' },
    { id: 'd_chicken', kind: 'acc', w: 0.6, name: '那隻雞', text: '{home}那隻脾氣很差的雞，終於得手了。', grade: 1 },
    { id: 'd_truck', kind: 'acc', w: 0.6, name: '異世界也有卡車', text: '某個召喚師召喚出一輛卡車。你覺得牠很眼熟。', grade: 2 },
    { id: 'd_bear', kind: 'acc', w: 3, if: 'EVT?[f_a6]', name: '溫泉的熊', text: '你又去泡溫泉。那隻熊這次沒有裝沒看到。' },
    { id: 'd_well', kind: 'acc', name: '許願井', text: '你往許願井丟硬幣，探頭探得太深。願望沒有實現。' },
    { id: 'd_hero', kind: 'acc', age: [10, 99], name: '勇者的大招', text: '勇者在你家門口放了大招。目標是你身後的史萊姆。' },
    { id: 'd_sneeze', kind: 'acc', w: 0.8, name: '龍打噴嚏', text: '一頭龍飛過{town}上空，打了個噴嚏。' },
    { id: 'd_ring', kind: 'acc', w: 2, if: 'LUK<10', name: '不可退貨', text: '你撿到一枚戒指戴上。戒指內側有一行小字：不可退貨。' },
    { id: 'd_food', kind: 'acc', w: 3, if: 'HLT<8', name: '不明肉串', text: '你吃了路邊攤的烤不明肉串。它果然很不明。' },
    { id: 'd_work', kind: 'acc', w: 3, age: [18, 70], if: 'WIL>=18', name: '沒學到教訓', text: '你連續工作四十天沒有休息。你前世也是這樣走的。' },
    { id: 'd_called', kind: 'acc', w: 4, if: 'FTH>=40', name: '神想當面聊', text: '神說想當面跟你聊聊。', grade: 2 },
    { id: 'd_karma', kind: 'acc', w: 5, if: 'KRM<=-15', name: '報應排隊', text: '你做過的壞事排隊來找你。隊伍很長。', grade: 2 },
    { id: 'd_kind', kind: 'acc', w: 4, if: 'KRM>=25', name: '好人', text: '你把最後一瓶解毒藥讓給別人。對方其實只是宿醉。', grade: 2 },
    // 意外：職業
    { id: 'd_w_armor', kind: 'acc', w: 3, if: 'JOB?[warrior]', name: '橋有意見', text: '你穿著全身鎧甲過吊橋。橋有意見。' },
    { id: 'd_w_brag', kind: 'acc', w: 3, if: 'JOB?[warrior]', name: '隔壁桌', text: '你喝醉後說要單挑巨龍。巨龍剛好坐在隔壁桌。', grade: 1 },
    { id: 'd_m_wall', kind: 'acc', w: 3, if: 'JOB?[mage]', name: '牆裡面', text: '你的傳送術很成功，只是座標在牆裡面。', grade: 1 },
    { id: 'd_m_fire', kind: 'acc', w: 3, if: 'JOB?[mage]', name: '室內火球', text: '你在室內試新的火球術。' },
    { id: 'd_h_heart', kind: 'acc', w: 3, if: 'JOB?[healer]', name: '兩顆心', text: '你對自己放了太多治癒術，長出第二顆心臟。兩顆吵了起來。', grade: 1 },
    { id: 'd_h_patient', kind: 'acc', w: 3, if: 'JOB?[healer]', name: '醫療糾紛', text: '你治好了一位病人。追殺他的人對此很不滿意。' },
    { id: 'd_t_trap', kind: 'acc', w: 3, if: 'JOB?[thief]', name: '自己裝的', text: '你忘了那個陷阱是自己裝的。' },
    { id: 'd_t_rope', kind: 'acc', w: 3, if: 'JOB?[thief]', name: '偷來的繩子', text: '你從屋頂垂降。繩子是偷來的，品質也是。' },
    { id: 'd_a_star', kind: 'acc', w: 3, if: 'JOB?[astrologer]', name: '觀測對象', text: '你觀測的那顆星朝你掉下來。你算得很準，只是沒有躲。', grade: 1 },
    { id: 'd_a_home', kind: 'acc', w: 3, if: 'JOB?[astrologer]', name: '血光之災', text: '你算出今天有血光之災，決定整天不出門。屋頂塌了。', grade: 1 },
    { id: 'd_l_taste', kind: 'acc', w: 3, if: 'JOB?[alchemist]', name: '試喝', text: '你習慣試喝每一瓶新藥水。這一瓶是強酸。' },
    { id: 'd_l_gold', kind: 'acc', w: 3, if: 'JOB?[alchemist]', name: '點石成金', text: '你的點金術終於成功了。對象是你自己。', grade: 2 },
    // 只由事件分支進入
    { id: 'd_ogre', kind: 'br', name: '有點柴', text: '你沒打贏。食人魔吃完說你有點柴。' },
    { id: 'd_forbidden', kind: 'br', name: '很漂亮的光', text: '禁咒唸錯一個音。你變成一道很漂亮的光。', grade: 1 },
    { id: 'd_hoard', kind: 'br', name: '龍數了三遍', text: '龍發現少了一枚金幣。牠數學很好。', grade: 1 },
    { id: 'd_king', kind: 'br', name: '伴君如伴虎', text: '卦象大凶，你照實說了。國王很不高興，你被砍了。', grade: 1 },
    { id: 'd_boom', kind: 'br', name: '工房沒了', text: '賢者之石沒做出來。工房、你、還有半條街也沒了。', grade: 1 },
    { id: 'd_army', kind: 'br', name: '發呆', text: '你站在路中間發呆的時候，魔王軍路過了。' },
    { id: 'd_mimic', kind: 'br', name: '寶箱怪', text: '你打開寶箱。寶箱也打開了你。' },
    { id: 'd_plague_h', kind: 'br', name: '累倒', text: '你把最後一點力氣用在最後一個病人身上。整條街都活了下來，除了你。', grade: 2 },
  ];

  // ---------- 事件 ----------
  const J = id => 'JOB?[' + id + ']';
  const events = [
    // 出生（同組只發生一個）
    { id: 'b_farm', age: [0, 0], prio: 1, grp: 'birth', w: 3, text: '你出生在邊境的農家。第一聲哭把雞嚇到三天不下蛋。' },
    { id: 'b_noble', age: [0, 0], prio: 1, grp: 'birth', w: 4, place: 'city', if: 'MNY>=15', text: '你出生在沒落貴族家。家徽還在，家產不太在了。', grade: 1 },
    { id: 'b_wagon', age: [0, 0], prio: 1, grp: 'birth', w: 2, if: 'MNY>=6', text: '你出生在行商的馬車上。出生地那一欄只能填「路上」。' },
    { id: 'b_slum', age: [0, 0], prio: 1, grp: 'birth', w: 4, place: 'city', if: 'MNY<6', text: '你出生在王都的下城區。屋頂會漏水，也會漏鄰居的八卦。' },
    { id: 'b_temple', age: [0, 0], prio: 1, grp: 'birth', w: 1, place: 'city', text: '你被放在神殿門口。籃子裡附了一張紙條：「很乖，吃很多。」', eff: { FTH: 5 } },

    // 幼年
    { id: 'c_word', age: [1, 2], w: 3, text: '你開口說的第一個詞是前世的髒話。幸好沒人聽得懂。' },
    { id: 'c_mana', age: [1, 5], w: 3, if: 'MAG>=14', text: '你打了個噴嚏，搖籃著火了。', eff: { MAG: 1 }, grade: 1 },
    { id: 'c_strong', age: [1, 5], w: 3, if: 'STR>=14', text: '你捏壞了第三個木頭玩具。爸媽改給你石頭。', eff: { STR: 1 }, grade: 1 },
    { id: 'c_pretty', age: [1, 5], w: 3, if: 'CHR>=14', text: '鄰居排隊來捏你的臉。你開始收費。', eff: { MNY: 1 }, grade: 1 },
    { id: 'c_sick', age: [1, 6], w: 3, if: 'HLT<6', text: '你發了一場高燒。{home}的藥師說多喝熱水。', eff: { LSP: -2 } },
    { id: 'c_arts', age: [3, 7], w: 2, if: 'INT<8', text: '你想用前世的知識發明東西，但你前世是文組。' },
    { id: 'c_soap', age: [4, 9], w: 3, if: 'CRE>=12', text: '你用前世的知識做出了肥皂。{all}第一次覺得你不是怪小孩。', eff: { CRE: 1, MNY: 1 }, grade: 1 },
    { id: 'c_coin', age: [3, 10], w: 2, if: 'LUK>=14', text: '你在路上撿到一枚金幣。隔天又撿到一枚。', eff: { MNY: 1 }, grade: 1 },
    { id: 'c_run', age: [2, 6], w: 2, if: 'AGI>=14', text: '你還不太會走路，就已經會跑了。爸媽追不上。', eff: { AGI: 1 }, grade: 1 },
    { id: 'f_c1', age: [1, 9], rep: true, text: ['你追著雞跑了一整年。', '今年換雞追著你跑。'] },
    { id: 'f_c2', age: [3, 11], text: '你學會分辨能吃的菇，和只能吃一次的菇。' },
    { id: 'f_c3', age: [2, 11], rep: true, text: ['{home}來了吟遊詩人。你把他的歌詞全記錯了。', '吟遊詩人又來了。他開始唱你記錯的那個版本。'] },
    { id: 'f_c4', age: [4, 11], rep: true, text: ['你和鄰居小孩玩「勇者與魔王」。你演被拯救的村民。', '你們又玩「勇者與魔王」。你升級了，演魔王坐的椅子。'] },
    { id: 'f_c5', age: [1, 11], rep: true, text: ['今年收成不錯。你胖了一點。', '今年收成普通。你還是胖了一點。'] },

    // 少年
    { id: 'y_school', age: [6, 8], prio: 1, text: '{home}的學堂開了。老師只有一位，科目只有「全部」。', eff: { INT: 1 } },
    { id: 'y_bully', age: [7, 13], w: 2, text: '學堂的孩子王找你麻煩。', branch: [
      ['STR>=12', { id: 'y_bully_win', text: '你一拳把他打進水溝。從此你是孩子王。', eff: { WIL: 1, KRM: -2 } }],
      ['', { id: 'y_bully_lose', text: '你被打進水溝。水溝意外地涼快。', eff: { SAN: -3 } }]] },
    { id: 'y_book', age: [8, 15], w: 2, if: 'INT>=10', text: '你在閣樓找到一本魔導書，裡面夾著前屋主的購物清單。', eff: { MAG: 1, INT: 1 } },
    { id: 'y_apple', age: [7, 14], w: 2, text: '你偷了攤販的蘋果。', branch: [
      ['AGI>=12', { text: '沒人看見。蘋果很甜。', eff: { KRM: -3 } }],
      ['', { text: '你被抓到，罰洗一個月的攤子。', eff: { WIL: 1, KRM: -1 } }]] },
    { id: 'y_pray', age: [6, 15], w: 2, text: '你第一次進神殿。神像好像對你眨了一下眼。', eff: { FTH: 5 } },
    { id: 'y_star', age: [8, 15], w: 2, if: 'LUK>=10|INT>=12', text: '你躺在屋頂看星星，發現有一顆在瞪你。', eff: { LUK: 1 } },
    { id: 'y_mix', age: [7, 14], w: 2, if: 'CRE>=10', text: '你把廚房所有調味料混在一起。它開始發光。', eff: { CRE: 1 } },
    { id: 'y_granny', age: [8, 15], w: 2, text: '你扶老婆婆過馬車道。她其實是退休的 S 級冒險者，只是走得慢。', eff: { KRM: 5 } },
    { id: 'y_goblin', age: [9, 15], w: 2, text: '哥布林襲擊{town}。', branch: [
      ['STR>=14', { text: '你拿鋤頭打跑了一隻。{chief}送你一把真的劍。', eff: { STR: 1 }, grade: 1 }],
      ['AGI>=12', { text: '你跑得比哥布林快，也比其他人快。', eff: { AGI: 1 } }],
      ['', { text: '你躲進醃菜桶。之後三個月，你身上都是醃菜味。', eff: { SAN: -2 } }]] },
    { id: 'y_rite', age: [12, 12], prio: 2, text: '十二歲，神殿舉行鑑定儀式。', branch: [
      ['POT>=16', { text: '水晶球裂了。神官說這個要賠。', eff: { MNY: -1, POT: 1 }, grade: 2 }],
      ['', { text: '水晶球亮了一下又暗了。神官說：「還行。」' }]] },
    { id: 'f_y1', age: [9, 16], rep: true, text: ['你幫家裡顧攤，算錯錢三次。', '你幫家裡顧攤。這次只算錯一次，但那一次少收了一頭牛。'] },
    { id: 'f_y2', age: [10, 17], rep: true, text: ['你長高了。去年的褲子變成七分褲。', '你又長高了。七分褲變成五分褲。'] },
    { id: 'f_y3', age: [8, 16], text: '你迷上收集奇怪的石頭。其中一顆會在半夜嘆氣。' },
    { id: 'f_y4', age: [8, 17], rep: true, text: ['{home}辦節慶，你吃到走不動。', '{home}又辦節慶。攤販看到你來，先把招牌菜收起來。'] },
    { id: 'f_y5', age: [9, 16], text: '你練習揮木劍，打破了自己家的窗戶。' },

    // 轉職
    { id: 'j_warrior', age: [15, 45], w: 5, job: 'warrior', req: { STR: 14 }, text: '你加入傭兵團。入團測驗是把團長的行李扛上山。' },
    { id: 'j_mage', age: [15, 45], w: 5, job: 'mage', req: { MAG: 14, INT: 8 }, text: '魔法學院寄來錄取通知。送信的貓頭鷹順便吃掉你家的晚餐。' },
    { id: 'j_healer', age: [15, 45], w: 5, job: 'healer', req: { WIL: 13 }, text: '神殿收你當見習治療師。第一課是「不要對傷口吹氣說不痛」。' },
    { id: 'j_thief', age: [15, 45], w: 5, job: 'thief', req: { AGI: 14 }, text: '盜賊公會發現你偷了他們的錢包。他們很欣賞。' },
    { id: 'j_astro', age: [15, 45], w: 5, job: 'astrologer', req: { LUK: 12, INT: 10 }, text: '宮廷占星塔缺人。面試題目是「猜我在想什麼」，你猜對了。' },
    { id: 'j_alch', age: [15, 45], w: 5, job: 'alchemist', req: { CRE: 14 }, text: '老鍊金術師收你當學徒。主要工作是在爆炸之後掃地。' },
    { id: 'j_none', age: [20, 20], prio: 1, if: J('none'), text: '沒有任何公會錄取你。你開始種田。種田其實不錯。', eff: { HLT: 1 } },

    // 戰士
    { id: 'w1', age: [15, 60], w: 3, if: J('warrior'), text: '你的第一個任務是護送商隊。路上最危險的是廚子煮的湯。', eff: { MNY: 1, SAN: -1 } },
    { id: 'w2', age: [16, 60], w: 3, if: J('warrior'), text: '你在酒館比腕力連贏十二場。第十三場的對手是矮人。', branch: [
      ['STR>=20', { text: '你贏了。矮人請全場喝酒。', eff: { MNY: 1, STR: 1 }, grade: 1 }],
      ['', { text: '你的手三天舉不起來。' }]] },
    { id: 'w3', age: [16, 50], w: 3, if: J('warrior'), text: '團長教你一招必殺技。名字太長，你記不住。', eff: { STR: 2 } },
    { id: 'w4', age: [20, 55], w: 3, if: J('warrior'), text: '你單挑食人魔。', branch: [
      ['STR>=18', { text: '你贏了。食人魔哭著回家。', eff: { STR: 1, MNY: 2 }, grade: 1 }],
      ['LUK>=10', { text: '你裝死。食人魔對不新鮮的沒興趣。' }],
      ['RND<50', 'd_ogre'],
      ['', { text: '你輸了。食人魔嫌你太瘦，叫你吃胖一點再來。', eff: { SAN: -3 } }]] },
    { id: 'w5', age: [16, 60], w: 3, if: J('warrior'), text: '你買了一把號稱能屠龍的劍。它連屠雞都很勉強。', eff: { MNY: -2 } },
    { id: 'w6', age: [40, 75], w: 3, if: J('warrior'), text: '年輕傭兵叫你前輩。你的膝蓋也這麼覺得。' },
    // 魔法師
    { id: 'm1', age: [15, 40], w: 3, if: J('mage'), text: '第一堂課，你把教授的鬍子點著了。教授給你加分。', eff: { MAG: 1 } },
    { id: 'm2', age: [15, 50], w: 3, if: J('mage'), text: '你熬夜背咒文，早上醒來發現自己浮在天花板。', eff: { MAG: 1, SAN: -2 } },
    { id: 'm3', age: [16, 60], w: 3, if: J('mage') + '&CRE>=10', text: '你研究出讓麵包自動塗奶油的魔法。學院頒給你年度實用獎。', eff: { CRE: 1, MNY: 1 }, grade: 1 },
    { id: 'm4', age: [20, 60], w: 3, if: J('mage'), text: '你翻開了禁咒的那一頁。', branch: [
      ['MAG>=22', { text: '成功了。窗外多了一顆月亮，你假裝不知道。', eff: { MAG: 3, KRM: -3 }, grade: 2 }],
      ['WIL>=12', { text: '你唸到最後一行停下來，把書闔上。', eff: { WIL: 1 } }],
      ['RND<50', 'd_forbidden'],
      ['', { text: '唸到一半你打了個噴嚏。你的頭髮從此是綠色的。', eff: { CHR: -1 } }]] },
    { id: 'm5', age: [16, 70], w: 3, if: J('mage'), text: '你的使魔是一隻貓。牠認為你才是牠的使魔。', eff: { SAN: 3 } },
    { id: 'm6', age: [40, 75], w: 3, if: J('mage') + '&MAG>=18', text: '你當上教授。第一堂課，學生把你的鬍子點著了。你給他加分。', eff: { MNY: 2 }, grade: 1 },
    // 治療師
    { id: 'h1', age: [15, 70], w: 3, if: J('healer'), text: '你治好了{chief}的腰。{chief}的腰不知道感恩，隔天又壞了。', eff: { KRM: 2 } },
    { id: 'h2', age: [15, 90], w: 8, if: J('healer') + '&WLD?[plague]', text: '灰咳病人擠滿了神殿。你三天沒有睡。', branch: [
      ['WIL>=16', { text: '你撐住了。整條街都活了下來。', eff: { KRM: 8, FTH: 5 }, grade: 2 }],
      ['HLT>=8', { text: '你累倒了。醒來的時候，瘟疫已經結束。', eff: { SAN: -5, KRM: 3 } }],
      ['RND<50', 'd_plague_h'],
      ['', { text: '你也被傳染了，躺在病床上被自己的學徒治好。', eff: { LSP: -2 } }]] },
    { id: 'h3', age: [16, 70], w: 3, if: J('healer'), text: '有人加錢請你「順便」治他的禿頭。這超出了神的權能。', eff: { MNY: 1 } },
    { id: 'h4', age: [16, 70], w: 3, if: J('healer'), text: '你向神祈禱。神回了一句「收到」。', eff: { FTH: 8 }, grade: 1 },
    { id: 'h5', age: [18, 60], w: 3, if: J('healer'), text: '你偷偷治療了一位受傷的魔族。', eff: { KRM: 3 }, branch: [
      ['FTH>=20', { text: '神殿叫你去寫悔過書。你寫了三千字，沒有一句後悔。', eff: { FTH: -5, WIL: 1 } }]] },
    { id: 'h6', age: [25, 70], w: 3, if: J('healer'), text: '你的治癒術熟練到可以邊吃飯邊放。', eff: { WIL: 1, MAG: 1 } },
    // 盜賊
    { id: 't1', age: [15, 60], w: 3, if: J('thief'), text: '你偷了一個錢包，裡面只有一張欠條。那筆債現在好像是你的了。', eff: { MNY: -1, KRM: -2 } },
    { id: 't2', age: [16, 55], w: 3, if: J('thief'), text: '你潛入貴族的宅邸。', branch: [
      ['AGI>=18', { text: '你搬空了酒窖。', eff: { MNY: 3, KRM: -5 }, grade: 1 }],
      ['LUK>=12', { text: '警衛剛好在打瞌睡。你原路溜了出去。' }],
      ['', { text: '你被抓去關了兩年。牢飯意外地準時。', eff: { SAN: -5, WIL: 1 }, skip: 2 }]] },
    { id: 't3', age: [16, 60], w: 3, if: J('thief'), text: '你劫富濟貧。貧的是你自己。', eff: { MNY: 2, KRM: -3 } },
    { id: 't4', age: [18, 70], w: 3, if: J('thief') + '&MNY>=5', text: '你把偷來的錢送去孤兒院。院長問錢哪來的，你說撿的。', eff: { KRM: 8, MNY: -2 } },
    { id: 't5', age: [20, 55], w: 3, if: J('thief'), text: '你去偷龍的寶藏。', branch: [
      ['AGI>=22', { text: '你抱走一顆寶石。龍數了三遍，覺得是自己記錯。', eff: { MNY: 5 }, grade: 2 }],
      ['TRT?[tt_escape]', { text: '龍醒了。你跑得比牠的火還快。', eff: { AGI: 1 } }],
      ['RND<50', 'd_hoard'],
      ['', { text: '龍還在睡。你太緊張，什麼都沒拿就出來了。' }]] },
    { id: 't6', age: [30, 70], w: 3, if: J('thief'), text: '盜賊公會選你當幹部。會費反而變貴了。', eff: { MNY: -1 } },
    // 占星術師
    { id: 'a1', age: [15, 70], w: 3, if: J('astrologer'), text: '你預言明天會下雨。隔天下了青蛙。大家說也算準。', eff: { LUK: 1 } },
    { id: 'a2', age: [20, 65], w: 3, if: J('astrologer'), text: '國王召你進宮，占卜國運。', branch: [
      ['LUK>=16', { text: '卦象大吉。國王賞你一袋金幣。', eff: { MNY: 3 }, grade: 1 }],
      ['INT>=14|TRT?[ta_talk]', { text: '卦象很糟，但你把「亡國」講成「轉型」。國王聽得很高興。', eff: { INT: 1 } }],
      ['RND<60', 'd_king'],
      ['', { text: '卦象大凶，你照實說了。國王剛好在打瞌睡，沒聽到。' }]] },
    { id: 'a3', age: [16, 70], w: 3, if: J('astrologer'), text: '你幫客人看手相，發現對方沒有生命線。對方是亡靈。', eff: { SAN: -2 } },
    { id: 'a4', age: [16, 45], w: 3, if: J('astrologer'), text: '你算出自己的桃花運在東方。你往東走，走進一片桃樹林。' },
    { id: 'a5', age: [20, 70], w: 3, if: J('astrologer'), text: '星星告訴你一個天大的祕密。你聽完決定當作沒聽到。', eff: { INT: 2, SAN: -3 }, grade: 1 },
    { id: 'a6', age: [25, 70], w: 3, if: J('astrologer') + '&LUK>=18', text: '你的預言準到沒有人敢找你算。生意變差了。', eff: { MNY: -1 } },
    // 鍊金術師
    { id: 'l1', age: [15, 50], w: 3, if: J('alchemist'), text: '師父的工房又炸了。你掃地的技術突飛猛進。', eff: { AGI: 1 } },
    { id: 'l2', age: [16, 70], w: 3, if: J('alchemist'), text: '你煉出一瓶生髮藥水。副作用是頭髮會唱歌。', eff: { CRE: 1, MNY: 1 }, grade: 1 },
    { id: 'l3', age: [22, 65], w: 3, if: J('alchemist'), text: '你嘗試煉製賢者之石。', branch: [
      ['CRE>=22', { text: '你做出來了。它看起來像一顆普通的石頭，脾氣很差。', eff: { CRE: 3, LSP: 15 }, grade: 3 }],
      ['INT>=12', { text: '失敗了，但你得到一鍋很好喝的湯。', eff: { HLT: 1 } }],
      ['RND<50', 'd_boom'],
      ['', { text: '什麼都沒發生。這比爆炸更讓你不安。', eff: { SAN: -3 } }]] },
    { id: 'l4', age: [16, 70], w: 3, if: J('alchemist'), text: '你把鉛變成了金，然後不小心變了回去。' },
    { id: 'l5', age: [16, 70], w: 3, if: J('alchemist'), text: '你試喝自己調的新藥水。', branch: [
      ['LUK>=10', { text: '你長高了三公分。', eff: { CHR: 1 } }],
      ['', { text: '你整整一個月只能倒著走路。', eff: { SAN: -2 } }]] },
    { id: 'l6', age: [25, 70], w: 3, if: J('alchemist') + '&CRE>=16', text: '王都的貴婦搶購你的美容藥水。', eff: { MNY: 3 }, grade: 1 },

    // 成年：通用
    { id: 'g_marry', age: [18, 45], w: 6, if: 'EVT?[g_date]', text: '你結婚了。證婚的神官喝醉，把誓詞唸成了驅魔文。', eff: { SAN: 5 }, grade: 1 },
    { id: 'g_child', age: [20, 45], w: 5, if: 'EVT?[g_marry]', text: '你有了孩子。孩子第一個學會的詞是「不要」。', eff: { SAN: 3, MNY: -1 } },
    { id: 'g_tax', age: [18, 65], w: 2, text: '王國加稅。', branch: [
      ['MNY>=14', { text: '你繳得出來，只是心很痛。', eff: { MNY: -2 } }],
      ['', { text: '你繳不出來，被派去修城牆。', eff: { STR: 1, SAN: -2 } }]] },
    { id: 'g_hero', age: [16, 70], w: 2, text: '勇者一行人路過。他們闖進你家翻了衣櫃，拿走一瓶藥水。', eff: { MNY: -1, SAN: -1 } },
    { id: 'g_army', age: [12, 90], prio: 1, if: 'WLD?[war]', text: '魔王軍打到你住的地方了。', branch: [
      ['STR>=16|MAG>=16', { text: '你參加防衛戰，活著回來，還多了一道很帥的疤。', eff: { CHR: 1, KRM: 3 }, grade: 1 }],
      ['AGI<7&LUK<8&RND<40', 'd_army'],
      ['AGI>=10', { text: '你逃得很快。' }],
      ['', { text: '魔王軍在你家門口迷路了。' }]] },
    { id: 'g_dungeon', age: [16, 50], w: 2, text: '你去地下城碰運氣。', branch: [
      ['LUK>=14', { text: '寶箱是真的。', eff: { MNY: 3 }, grade: 1 }],
      ['TAG?[slime]&LUK<7', { text: '寶箱咬住了你。史萊姆把寶箱消化了。', grade: 1 }],
      ['LUK<7&RND<15', 'd_mimic'],
      ['', { text: '你空手而回。至少手腳都還在。' }]] },
    { id: 'g_gamble', age: [18, 60], w: 2, if: 'MNY>=6', text: '你在賭場壓上全部家當。', branch: [
      ['LUK>=18', { text: '你贏了。賭場老闆親自送你出門，請你不要再來。', eff: { MNY: 6 }, grade: 2 }],
      ['', { text: '你輸到只剩一條褲子。那條褲子是借的。', eff: { MNY: -5, SAN: -5 } }]] },
    { id: 'g_donate', age: [16, 75], w: 2, if: 'MNY>=8', text: '你捐錢給神殿。神官說神很感動，但沒有收據。', eff: { FTH: 6, MNY: -1, KRM: 2 } },
    { id: 'g_shrine', age: [12, 70], w: 2, text: '你不小心踢翻了路邊的小神龕。', eff: { FTH: -5, LUK: -1 } },
    { id: 'g_dog', age: [14, 40], w: 0.7, text: '你撿了一隻流浪小狗。牠長大後有三顆頭。', eff: { SAN: 5 }, tag: ['dog'] },
    { id: 'g_plague', age: [8, 90], w: 5, if: 'WLD?[plague]', text: '灰咳病傳到你住的那條街。', branch: [
      ['HLT>=12', { text: '你一點事都沒有，還被叫去幫忙搬病人。', eff: { KRM: 2 } }],
      ['', { text: '你躺了半年。', eff: { LSP: -3 } }]] },
    { id: 'g_rent', age: [35, 50], w: 2, text: '你突然想知道，前世的房租有沒有人幫你繳。', eff: { SAN: -3 } },
    { id: 'g_knee', age: [50, 80], w: 2, text: '你的膝蓋開始能預報天氣，比占星塔還準。' },
    { id: 'g_inherit', age: [30, 55], w: 1, if: 'LUK>=12', text: '一位你沒聽過的遠房親戚留給你一筆遺產，和一隻很吵的鸚鵡。', eff: { MNY: 3 }, grade: 1 },
    { id: 'g_book', age: [25, 70], w: 1, if: 'INT>=14', text: '你把前世的童話寫成書。這裡的人覺得情節太離奇。', eff: { MNY: 1, CRE: 1 } },
    { id: 'f_a1', age: [16, 60], not: 'WLD?[war]', rep: true, text: ['平靜的一年。物價漲了一點。', '平靜的一年。物價又漲了一點。', '平靜的一年。你已經不想知道物價了。'] },
    { id: 'f_a2', age: [18, 70], rep: true, text: ['你換了一張新床。背不痛了。', '新床也變舊了。背又開始痛。'] },
    { id: 'f_a3', age: [16, 70], rep: true, text: ['鄰居家的雞又跑進你家。你已經分不清哪些是你的。', '鄰居說你家的雞跑去他家了。你們決定乾脆合養。'] },
    { id: 'f_a4', age: [16, 70], rep: true, text: ['你學會一道新菜。吃過的人都說很有特色。', '你又學會一道新菜。這次沒有人願意試吃。'] },
    { id: 'f_a5', age: [16, 80], rep: true, text: ['今年冬天特別冷。你胖了一點。', '今年夏天特別熱。你沒有瘦。'] },
    { id: 'f_a6', age: [18, 75], not: 'WLD?[war]', cd: 8, rep: true, text: ['你去泡溫泉，遇到一隻也在泡的熊。你們互相裝沒看到。', '你又在溫泉遇到那隻熊。這次你們互相點了頭。', '溫泉的熊幫你留了位置。你帶了一條毛巾給牠。'] },
    { id: 'f_a7', age: [16, 60], not: 'WLD?[war]', rep: true, text: ['王都辦慶典。你喝到不記得自己叫什麼。', '王都又辦慶典。這次你記得自己叫什麼，但不記得住哪。'] },
    { id: 'f_o1', age: [60, 999], rep: true, text: ['年輕人請你講當年的故事。你講到一半忘了結局。', '年輕人又來聽故事。你把結局改得比較帥。'] },
    { id: 'f_o2', age: [55, 999], rep: true, text: ['你坐在門口曬太陽。今年的太陽不錯。', '你坐在門口曬太陽。隔壁的老人也在曬，你們比誰先睡著。'] },
    { id: 'f_o3', age: [60, 999], rep: true, text: ['你開始分不清楚哪些是前世的事、哪些是這輩子的事。', '你跟年輕人說你以前坐過會飛的鐵鳥。他們覺得你老糊塗了。'] },
    { id: 'f_o4', age: [55, 999], rep: true, text: ['你在院子裡種了一棵樹。它長得比你快。', '那棵樹結果了。果子很酸，你吃得很高興。'] },
  ];


  // ================= 第二批（12-23）：因果鏈、世界大事、晚年 =================
  // 世界大事：start＝可能在玩家幾歲發生、dur＝持續幾年、chance＝這輩子會不會發生、danger＝期間意外機率倍數
  const world = [
    { id: 'war', name: '魔王軍入侵', start: [18, 50], dur: [4, 7], chance: 0.8, danger: 1.8, text: '魔王軍越過了北方山脈。王國進入戰時。', end: '勇者打倒了魔王。也有人說，魔王只是搬家了。' },
    { id: 'plague', name: '灰咳病', start: [8, 65], dur: [2, 3], chance: 0.65, danger: 1.4, text: '一種叫「灰咳」的怪病開始流行。', end: '灰咳病退了。賣藥草的商人賺到可以退休。' },
    { id: 'crown', name: '王位之爭', start: [14, 70], dur: [3, 5], chance: 0.7, danger: 1.2, text: '老國王駕崩。三位王子同時宣布自己是唯一的繼承人。', end: '新王登基。是誰都沒押的第四個人。' },
  ];

  deaths.push(
    { id: 'd_war', kind: 'acc', w: 8, if: 'WLD?[war]', name: '不是我射的', text: '一顆火球落在你家。事後雙方都發表聲明，說不是自己射的。' },
    { id: 'd_plague', kind: 'acc', w: 10, if: 'WLD?[plague]&HLT<10', name: '多喝熱水', text: '你染上灰咳病。藥師說多喝熱水。這次沒有用。' },
    { id: 'd_crown', kind: 'acc', w: 5, if: 'WLD?[crown]', name: '站錯邊', text: '你在酒館說了某位王子的壞話。隔壁三桌都是他的人。' },
    { id: 'd_front', kind: 'br', name: '衝錯邊', text: '你衝在最前面。回頭才發現大家是往另一邊衝。', grade: 1 },
    { id: 'd_prince', kind: 'br', name: '說實話', text: '你跟大王子說他不會贏。他決定至少要贏你。', grade: 1 },
    { id: 'd_old_slime', kind: 'nat', w: 4, if: 'TAG?[slime_evo]', name: '牠還在等', text: '你走了以後，小史每天都到墓前趴著。牠活得比這個王國還久。', grade: 2 },
    { id: 'd_old_dog', kind: 'nat', w: 4, if: 'TAG?[hell_dog]', name: '熟門熟路', text: '你走的那天，三頭犬親自帶你過冥河。牠沒有讓你排隊。', grade: 2 },
    { id: 'd_old_none', kind: 'nat', w: 3, if: 'JOB?[none]', name: '種了一輩子田', text: '你種了一輩子的田。葬禮那天，{all}的雞都很安靜。' }
  );

  events.push(
    // ---- 鏈：一隻史萊姆的一生 ----
    { id: 'sl1', age: [3, 7], w: 1, text: '你收養了一隻史萊姆。牠把你的鞋子消化了。', eff: { SAN: 3 }, tag: ['slime'] },
    { id: 'sl2', age: [9, 14], w: 5, if: 'TAG?[slime]', text: '史萊姆誤食了一塊魔力水晶。牠現在會發光，打嗝還會冒火。', eff: { MAG: 1 } },
    { id: 'sl3', age: [16, 30], w: 5, if: 'EVT?[sl2]', text: '你在地下城被魔物包圍。史萊姆把牠們全部消化了，包括你的背包。', eff: { LUK: 1 }, grade: 1 },
    { id: 'sl4', age: [28, 44], w: 5, if: 'EVT?[sl3]', text: '一個神祕組織出高價要買你的史萊姆。', branch: [
      ['MNY<5', { text: '你賣了。當天晚上牠自己回來，還帶著對方金庫的鑰匙。', eff: { MNY: 4, KRM: -2 }, grade: 1 }],
      ['', { text: '你拒絕了。史萊姆抖了一下，像是在笑。', eff: { SAN: 3 } }]] },
    { id: 'sl5', age: [45, 62], w: 6, if: 'EVT?[sl4]', text: '史萊姆進化成一種從未被記錄過的生物。學者來問牠叫什麼，你說叫小史。', eff: { REP: 8 }, grade: 2, tag: ['slime_evo'] },
    { id: 'sl6', age: [60, 95], w: 5, if: 'TAG?[slime_evo]', text: '小史現在比你的房子還大。牠還是堅持要睡你的床。', eff: { SAN: 5 } },
    // ---- 鏈：退休的 S 級老婆婆 ----
    { id: 'gr2', age: [14, 19], w: 6, if: 'EVT?[y_granny]', text: '那位老婆婆每天早上來敲門，叫你陪她「散步」。散步的地點是龍巢。', eff: { STR: 1, AGI: 1, WIL: 1 }, tag: ['pupil'] },
    { id: 'gr3', age: [19, 30], w: 5, if: 'TAG?[pupil]', text: '老婆婆把她的舊劍送給你。劍上刻著「不要拿來切菜」。', eff: { STR: 2 }, grade: 1 },
    { id: 'gr4', age: [30, 46], w: 5, if: 'EVT?[gr3]', text: '老婆婆過世了。葬禮上來了三位國王和一頭龍，沒有人敢大聲說話。', eff: { SAN: -5, REP: 5 }, grade: 2 },
    { id: 'gr5', age: [34, 60], w: 5, if: 'EVT?[gr4]', text: '你整理老婆婆的遺物，找到一張地圖。標題是「我沒打完的」。' },
    { id: 'gr6', age: [38, 70], w: 5, if: 'EVT?[gr5]', text: '你照著地圖走到最後一個標記。那裡有一頭很老的龍，牠問你老婆婆過得好不好。', branch: [
      ['STR>=20|MAG>=20', { text: '你們打了一場。牠說你打得跟她年輕時一樣爛。牠看起來很高興。', eff: { REP: 10 }, grade: 3 }],
      ['', { text: '你們喝了一下午的茶。牠把她的事全部講了一遍。', eff: { SAN: 8 }, grade: 2 }]] },
    // ---- 鏈：三頭犬 ----
    { id: 'dog2', age: [18, 65], w: 4, if: 'TAG?[dog]', text: '三頭犬的三顆頭為了誰先吃飯吵架。你買了三個碗。', eff: { MNY: -1 } },
    { id: 'dog3', age: [22, 70], w: 4, if: 'EVT?[dog2]', text: '小偷闖進你家。三頭犬的三顆頭分別負責咬、叫、和搖尾巴。' },
    { id: 'dog4', age: [38, 80], w: 5, if: 'EVT?[dog3]', text: '一個穿黑袍的人來敲門，說牠是冥界走失的看門犬。', branch: [
      ['KRM<=-10', { text: '他看了你一眼，說乾脆連你一起帶走也行。你把門關上了。', eff: { FTH: -3 } }],
      ['', { text: '你們談好了：牠平日回冥界上班，假日回家。', eff: { REP: 3 }, grade: 2, tag: ['hell_dog'] }]] },
    // ---- 鏈：家人 ----
    { id: 'fam3', age: [28, 55], w: 4, if: 'EVT?[g_child]', text: '你的孩子說長大要當勇者。你默默把家裡的衣櫃上了鎖。' },
    { id: 'fam4', age: [40, 66], w: 4, if: 'EVT?[fam3]', text: '你的孩子離家去冒險。他寄回來的第一封信只有三個字：「寄錢來。」', eff: { MNY: -1 } },
    { id: 'fam5', age: [50, 80], w: 4, if: 'EVT?[fam4]', text: '你當上祖父母了。', branch: [
      ['EVT?[c_word]', { text: '孫子開口的第一個詞，是你當年那句前世的髒話。', eff: { SAN: 5 }, grade: 1 }],
      ['', { text: '孫子開口的第一個詞是「還要」。', eff: { SAN: 5 } }]] },
    { id: 'fam_day', age: [45, 80], w: 3, if: 'EVT?[g_marry]', text: '結婚紀念日。你們兩個都忘了，所以沒有人生氣。', eff: { SAN: 3 } },
    // ---- 鏈：孩子王 ----
    { id: 'rv2', age: [15, 24], w: 5, if: 'EVT?[y_bully_lose]', text: '當年的孩子王當上了王都衛兵。他看到你，假裝在看天空。' },
    { id: 'rv3', age: [25, 46], w: 5, if: 'EVT?[rv2]', text: '孩子王來找你借錢。他說是為了女兒的學費。', tag: ['rival_friend'], branch: [
      ['MNY>=8', { text: '你借了。之後每年過節，他都送一隻雞來。', eff: { KRM: 5, MNY: -1 } }],
      ['', { text: '你也沒有錢。你們一起喝了一整晚的悶酒。', eff: { SAN: 2 } }]] },
    { id: 'rv4', age: [38, 72], w: 5, if: 'TAG?[rival_friend]', text: '你被魔物圍住的時候，那個孩子王帶著衛兵隊衝了進來。他說這樣就扯平了。', eff: { LUK: 1 }, grade: 2 },
    { id: 'bw2', age: [15, 26], w: 5, if: 'EVT?[y_bully_win]', text: '當年被你打進水溝的孩子王，現在是你的頭號跟班。', eff: { REP: 2 } },
    { id: 'bw3', age: [30, 52], w: 4, if: 'EVT?[bw2]', text: '跟班用你的名字開了一間道館。你完全不知情，直到有人來踢館。', eff: { MNY: 1, REP: 3 } },

    // ---- 魔王軍入侵期間 ----
    { id: 'war_tax', age: [16, 90], w: 3, if: 'WLD?[war]', text: '戰時加稅。連嘆氣都要報備。', eff: { MNY: -1 } },
    { id: 'war_refugee', age: [16, 90], w: 3, if: 'WLD?[war]', text: '逃難的人湧進城裡。你家多住了六個人和一頭羊。', eff: { KRM: 3, MNY: -1 } },
    { id: 'war_night', age: [10, 99], w: 2, cd: 2, if: 'WLD?[war]', rep: true, text: ['夜裡能看見北方的火光。', '北方的火光變近了。你把行李打包好，放在門邊。', '火光變遠了。你還是沒有把行李拆開。'] },
    { id: 'war_w', age: [15, 70], w: 8, if: J('warrior') + '&WLD?[war]', text: '傭兵團被徵召上前線。', branch: [
      ['STR>=18', { text: '你砍倒一名魔王軍幹部。王國頒給你一枚勳章，上面的名字拼錯了。', eff: { REP: 10 }, grade: 2, tag: ['war_hero'] }],
      ['RND<25', 'd_front'],
      ['', { text: '你在前線煮了三年的飯。敵我雙方都怕你的湯。', eff: { REP: 2 } }]] },
    { id: 'war_m', age: [15, 80], w: 8, if: J('mage') + '&WLD?[war]', text: '魔法學院被改成兵工廠。你負責幫火球術做品管。', eff: { MAG: 1 }, branch: [
      ['MAG>=22', { text: '你一個人擋住一整支飛龍隊。事後你說只是剛好在試新咒文。', eff: { REP: 10 }, grade: 2, tag: ['war_hero'] }]] },
    { id: 'war_h', age: [15, 80], w: 8, if: J('healer') + '&WLD?[war]', text: '野戰醫院缺人。你每天治一百個傷兵，其中三個是同一個人。', eff: { KRM: 5, WIL: 1, SAN: -5, REP: 3 } },
    { id: 'war_t', age: [15, 70], w: 8, if: J('thief') + '&WLD?[war]', text: '你趁亂摸進魔王軍的補給營。', branch: [
      ['AGI>=18', { text: '你偷走魔王軍整個月的薪水。隔天對面有一半的人罷工。', eff: { MNY: 3, REP: 8 }, grade: 2, tag: ['war_hero'] }],
      ['', { text: '你偷到一桶魔族的醃菜。味道意外地不錯。' }]] },
    { id: 'war_a', age: [15, 80], w: 8, if: J('astrologer') + '&WLD?[war]', text: '國王每天問你戰況吉凶。你開始把卦象寫得很模糊。', eff: { INT: 1, SAN: -3 } },
    { id: 'war_l', age: [15, 80], w: 8, if: J('alchemist') + '&WLD?[war]', text: '軍方訂了一千瓶治療藥水。你交了一千瓶，其中一瓶是生髮水。', eff: { MNY: 3, REP: 2 } },
    { id: 'war_after', age: [16, 99], w: 5, if: 'WLDH?[war]&WLD![war]', text: '戰後第一個慶典。大家喝得比戰前還兇。', eff: { SAN: 5 } },
    { id: 'war_medal', age: [20, 95], w: 4, if: 'TAG?[war_hero]&WLD![war]', text: '有個小孩拿著你那枚勳章的仿製品來要簽名。上面還是拼錯的那個名字。', eff: { REP: 3 }, grade: 1 },
    { id: 'war_statue', age: [45, 99], w: 3, if: 'EVT?[war_medal]', text: '王都替你立了一座雕像。雕得比你本人高，也比你本人瘦。', eff: { REP: 8 }, grade: 2 },
    // ---- 灰咳病期間 ----
    { id: 'pl_mask', age: [8, 99], w: 3, if: 'WLD?[plague]', text: '大家開始戴鳥嘴面具。你戴反了，沒有人敢跟你說。' },
    { id: 'pl_alch', age: [15, 90], w: 8, if: J('alchemist') + '&WLD?[plague]', text: '你試著調配灰咳病的解藥。', branch: [
      ['CRE>=18', { text: '你做出來了。配方的最後一味是洋蔥，你一開始不願意相信。', eff: { REP: 12, KRM: 8 }, grade: 3, tag: ['plague_cure'] }],
      ['', { text: '你做出一種讓人咳得更有節奏的藥水。' }]] },
    { id: 'pl_astro', age: [15, 90], w: 8, if: J('astrologer') + '&WLD?[plague]', text: '大家問你這場病什麼時候結束。你說「快了」，一連說了三年。', eff: { SAN: -2 } },
    // ---- 王位之爭期間 ----
    { id: 'cr_side', age: [14, 99], w: 4, if: 'WLD?[crown]', text: '街上到處有人問你支持哪位王子。', branch: [
      ['INT>=12', { text: '你說「我支持國王」。每一邊都覺得你是自己人。', eff: { REP: 2 } }],
      ['', { text: '你隨口說了一個名字。隔天那位王子就失勢了。', eff: { LUK: -1 } }]] },
    { id: 'cr_tax', age: [16, 99], w: 3, if: 'WLD?[crown]', text: '三位王子各自派人來收稅。你繳了三次。', eff: { MNY: -2 } },
    { id: 'cr_astro', age: [15, 90], w: 8, if: J('astrologer') + '&WLD?[crown]', text: '三位王子都偷偷來找你，占卜誰會贏。', branch: [
      ['INT>=14|TRT?[ta_talk]', { text: '你跟每一位都說「星象站在您這邊」。你收了三份謝禮。', eff: { MNY: 4, KRM: -3 }, grade: 1 }],
      ['RND<35', 'd_prince'],
      ['', { text: '你說了實話：卦象顯示會是第四個人。沒有人相信你。', tag: ['fourth'] }]] },
    { id: 'cr_fourth', age: [15, 99], w: 8, if: 'TAG?[fourth]&WLD![crown]', text: '新王登基後的第一件事，是把那位「說中的占星師」請去當國師。', eff: { REP: 15, MNY: 3 }, grade: 3 },
    { id: 'cr_thief', age: [15, 80], w: 8, if: J('thief') + '&WLD?[crown]', text: '有人出高價，請你去偷王冠。', branch: [
      ['AGI>=20', { text: '你偷到了。三位王子吵了一個月，才發現王冠不見了。', eff: { MNY: 5, REP: 5, KRM: -5 }, grade: 2, tag: ['crown_thief'] }],
      ['', { text: '王冠有七道魔法鎖。你開到第三道，覺得不值得。' }]] },
    { id: 'cr_pot', age: [15, 99], w: 6, if: 'TAG?[crown_thief]&WLD![crown]', text: '加冕典禮延後了，官方說法是「王冠送洗」。你在家裡把它當花盆。', eff: { SAN: 5 }, grade: 2 },

    // ---- 晚年：各職業 ----
    { id: 'wl1', age: [50, 85], w: 4, if: J('warrior'), text: '你開了一間劍術道場。學生最常問的問題是幾點下課。', eff: { MNY: 1, REP: 3 } },
    { id: 'wl2', age: [58, 95], w: 4, if: J('warrior') + '&STR>=20', text: '一頭老龍來找你單挑，說想在老死前打一場像樣的。你們打了三天，然後一起去泡溫泉。', eff: { REP: 8 }, grade: 2 },
    { id: 'ml1', age: [50, 90], w: 4, if: J('mage'), text: '你開始研究永生。第一步是戒宵夜。你失敗了。' },
    { id: 'ml2', age: [58, 99], w: 4, if: J('mage') + '&MAG>=24', text: '你把自己的塔搬到月亮上。通勤時間變長了。', eff: { REP: 8, LSP: 6 }, grade: 3 },
    { id: 'hl1', age: [50, 90], w: 4, if: J('healer'), text: '你治過的人太多，走在路上一直有人跟你鞠躬。你回禮回到腰不太好。', eff: { REP: 5 } },
    { id: 'hl2', age: [55, 95], w: 4, if: J('healer') + '&FTH>=25', text: '神殿想把你列為聖人。你說等死了再說。他們說那樣確實比較方便。', eff: { REP: 8 }, grade: 2 },
    { id: 'tl1', age: [50, 90], w: 4, if: J('thief'), text: '你金盆洗手。隔天，金盆被偷了。' },
    { id: 'tl2', age: [55, 95], w: 4, if: J('thief'), text: '你寫了一本回憶錄。衛兵隊買了五百本當教材。', eff: { MNY: 2, REP: 5 }, grade: 1 },
    { id: 'al1', age: [50, 90], w: 4, if: J('astrologer'), text: '你預言了自己的退休日。那天下大雨，你決定延後。' },
    { id: 'al2', age: [55, 95], w: 4, if: J('astrologer') + '&LUK>=18', text: '你終於看懂整片星空在寫什麼。那是一份很長的待辦清單，沒有一項是給你的。', eff: { INT: 2, SAN: -5 }, grade: 2 },
    { id: 'll1', age: [50, 90], w: 4, if: J('alchemist'), text: '你的工房第一百次爆炸。街坊替你辦了慶祝會。', eff: { REP: 3 } },
    { id: 'll2', age: [55, 95], w: 4, if: J('alchemist') + '&CRE>=20', text: '你發明了不會爆炸的鍋爐。整個王都開始冒蒸汽。', eff: { REP: 10, MNY: 3 }, grade: 3, tag: ['inventor'] },
    { id: 'nl1', age: [40, 85], w: 4, if: J('none'), text: '你種的南瓜在農產比賽拿到第一名。評審說它長得很有自信。', eff: { REP: 3, MNY: 1 }, grade: 1 },
    { id: 'nl2', age: [50, 95], w: 4, if: J('none') + '&EVT?[nl1]', text: '{home}的人選你當{chief}。主要的工作是調解雞的歸屬問題。', eff: { REP: 5 } },
    { id: 'g_edge', age: [60, 99], w: 3, if: 'WIL>=14', text: '你突然決定去看看世界的盡頭。你走到了。那裡有一間賣紀念品的小店。', eff: { REP: 3, SAN: 5 }, grade: 2 }
  );

  // ================= 第三批（12-23）：相識過程、重大選擇 =================
  // 依出生地換說法：文字裡寫 {home} {all} {chief} {town}
  const vars = {
    home: { village: '村裡', city: '城裡' }, all: { village: '全村', city: '整條街' },
    chief: { village: '村長', city: '里長' }, town: { village: '村子', city: '這一區' },
  };

  deaths.push(
    { id: 'd_traitor', kind: 'acc', w: 30, if: 'TAG?[traitor]&WLD![war]', name: '戰後清算', text: '戰爭結束了。大家開始算帳，你的名字排在第一頁。', grade: 2 },
    { id: 'd_swamp', kind: 'br', name: '帶路', text: '你把魔王軍帶進了沼澤。你走在最前面。', grade: 2 },
    { id: 'd_favor', kind: 'nat', w: 30, if: 'TAG?[death_favor]', name: '人情', text: '死神來接你的時候鞠了一個躬，還幫你提行李。牠說這樣就不欠了。', grade: 3 },
    { id: 'd_book', kind: 'br', name: '連本帶利', text: '那本書來收帳了。利息是你。', grade: 2 }
  );

  events.push(
    // ---- 相識 → 交往 → 結婚（g_marry 現在要先走過這兩步）----
    { id: 'g_meet', age: [16, 36], w: 3, text: '你在市場跟人搶最後一顆高麗菜。你們吵了一架，約好明天再吵。' },
    { id: 'g_date', age: [17, 40], w: 6, if: 'EVT?[g_meet]|TAG?[met]', text: '你們已經連續吵了一年。旁邊的人說，這個叫交往。', eff: { SAN: 3 } },

    // ---- 重大選擇（choose：[[按鈕上的字, 結果事件], …]；一輩子最多 4 次）----
    { id: 'ch_book', age: [15, 32], w: 1.5, grade: 2, text: '你在地下城深處撿到一本會說話的魔導書。它說可以給你力量，條件之後再談。', choose: [
      ['簽了再說', { text: '你簽了名。書很滿意，你的影子從此比別人黑一點。', eff: { MAG: 6, KRM: -10, SAN: -10 }, tag: ['pact'], grade: 2 }],
      ['交給魔法學院', { text: '學院把它鎖進地下書庫，發給你一張感謝狀和一點獎金。', eff: { REP: 5, MNY: 2, KRM: 3 } }],
      ['拿回家墊桌腳', { text: '桌子不晃了。書罵了你一整晚。', eff: { SAN: 3 }, tag: ['table_book'] }]] },
    { id: 'ch_book2', age: [30, 70], w: 6, if: 'TAG?[pact]', grade: 2, text: '那本魔導書回來了。它說，該談條件了。', branch: [
      ['WIL>=16', { text: '你跟它講了三天三夜的道理。它受不了，自己把合約撕了。', eff: { WIL: 2, REP: 5 }, grade: 3, untag: ['pact'] }],
      ['RND<45', 'd_book'],
      ['', { text: '它拿走了你十年的壽命，還開了收據。', eff: { LSP: -10 }, untag: ['pact'] }]] },
    { id: 'ch_book3', age: [30, 80], w: 4, if: 'TAG?[table_book]', text: '你家的桌子開始會說話。它的意見比那本書還多。', eff: { INT: 1, SAN: -2 }, grade: 1 },

    { id: 'ch_envoy', age: [16, 80], w: 5, if: 'WLD?[war]', grade: 2, text: '魔王軍的使者半夜來敲門，開了一個很高的價，請你替他們帶路。', choose: [
      ['收錢帶路', { text: '你帶了路。金幣很重，你睡得不太好。', eff: { MNY: 8, KRM: -20, SAN: -8 }, tag: ['traitor'], grade: 2 }],
      ['拒絕他', { text: '你把門關上。使者很有禮貌地說了聲打擾了。', eff: { KRM: 5, WIL: 1 } }],
      ['答應，然後帶去沼澤', { text: '你走在最前面，往沼澤的方向。', branch: [
        ['INT>=12|LUK>=12', { text: '整支部隊陷了進去，你踩著他們的頭盔走回來。王國給你一枚勳章。', eff: { REP: 12, KRM: 5 }, grade: 3, tag: ['war_hero'] }],
        ['RND<40', 'd_swamp'],
        ['', { text: '他們半路發現不對，把你丟進泥裡就走了。你洗了三天澡。', eff: { SAN: -3, REP: 3 } }]] }]] },

    { id: 'ch_east', age: [22, 45], w: 2, grade: 1, text: '一位路過的大商人說你很有天分，問你要不要跟他的船隊去東方大陸。', choose: [
      ['上船', { text: '你去了五年。回來的時候多了一身曬痕、一箱香料，和一種沒有人聽得懂的口頭禪。', eff: { MNY: 4, CRE: 2, AGI: 1, SAN: -4 }, tag: ['traveler'], skip: 5, grade: 1 }],
      ['留下來', { text: '你說家裡的雞沒人餵。商人點點頭，說這是他聽過最好的理由。', eff: { SAN: 4 } }]] },
    { id: 'ch_east2', age: [35, 80], w: 4, if: 'TAG?[traveler]', text: '有人拿東方大陸的地圖來請教你。你指的那條路，其實是你當年迷路走出來的。', eff: { REP: 4 }, grade: 1 },

    { id: 'ch_reaper', age: [55, 78], w: 0.6, grade: 3, text: '死神提早來了。牠翻了翻名冊，說是排錯日期，作為補償，你可以選一樣。', choose: [
      ['多活十年', { text: '死神在名冊上改了一個數字。牠的字很醜。', eff: { LSP: 10 }, grade: 2 }],
      ['一袋金幣', { text: '死神掏了很久，掏出一袋陪葬用的金幣。上面還有土。', eff: { MNY: 8 }, grade: 2 }],
      ['讓牠欠你一個人情', { text: '死神愣了一下，說從來沒有人這樣選。牠把這件事記在名冊的空白處。', tag: ['death_favor'], grade: 3 }]] }
  );

  // 沒有任何事件可抽的年份，輪流用這些（不會連續重複）
  const quiet = [
    '這一年沒發生什麼事。在異世界，這算是好消息。',
    '你平安地又過了一年。沒有龍，沒有魔王，也沒有勇者來翻衣櫃。',
    '今年唯一的大事，是你家門口的路終於鋪好了。',
    '你認真地過了一年普通的日子。',
    '這一年過得很快。你只記得吃了很多次飯。',
    '今年的大事都發生在別人身上。',
    '你想不起今年做了什麼。應該是沒做什麼。',
    '風調雨順。你有點不習慣。',
    '今年你最大的成就，是把屋頂的洞補好了。',
    '你數了一下，這是你在這個世界過的又一年。',
  ];

  return { stats, jobs, origins, traits, deaths, events, world, quiet, vars };
});
