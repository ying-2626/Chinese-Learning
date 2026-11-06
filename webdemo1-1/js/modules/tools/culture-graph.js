// 文化家知识图谱：参考国际中文教育知识图谱的思路自建，内容供组员审核。
// categories: [{ id, name }]
// nodes: [{ id, name, pinyin, category, summary, detail, words: [{ word, pinyin, meaning }], ask }]
// links: [{ source, target, relation }]
window.CULTURE_GRAPH = {
  categories: [
    { id: 'festival', name: '传统节日' },
    { id: 'food', name: '饮食' },
    { id: 'hanzi', name: '汉字与书法' },
    { id: 'idiom', name: '成语故事' },
    { id: 'art', name: '艺术与生活' },
    { id: 'place', name: '名胜与地理' }
  ],

  nodes: [
    // ===== 传统节日 =====
    {
      id: 'festival', name: '传统节日', pinyin: 'chuántǒng jiérì', category: 'festival',
      summary: '中国的传统节日大多按农历计算，每个节日都有自己的习俗。',
      detail: '中国的传统节日很多，比如春节、元宵节、清明节、端午节、七夕、中秋节和重阳节。这些节日大多按照农历来计算。过节的时候，人们会和家人团聚，吃特别的食物，参加有意思的活动。了解节日，也是了解中国人生活的好办法。',
      words: [
        { word: '节日', pinyin: 'jiérì', meaning: 'festival' },
        { word: '农历', pinyin: 'nónglì', meaning: 'lunar calendar' },
        { word: '习俗', pinyin: 'xísú', meaning: 'custom' },
        { word: '团聚', pinyin: 'tuánjù', meaning: 'to get together' }
      ],
      ask: '中国最重要的节日是哪个？'
    },
    {
      id: 'chunjie', name: '春节', pinyin: 'Chūnjié', category: 'festival',
      summary: '春节是农历新年，是中国人最重要的节日。',
      detail: '春节是农历正月初一，也叫“过年”。春节前一天晚上叫除夕，一家人会一起吃年夜饭。春节期间，人们贴春联、放鞭炮、拜年，长辈还会给孩子红包。不管离家多远，很多人都会回家过年，所以春节前后交通特别忙。',
      words: [
        { word: '过年', pinyin: 'guònián', meaning: 'to celebrate the New Year' },
        { word: '除夕', pinyin: 'chúxī', meaning: "New Year's Eve" },
        { word: '红包', pinyin: 'hóngbāo', meaning: 'red envelope with money' },
        { word: '拜年', pinyin: 'bàinián', meaning: 'to pay a New Year visit' }
      ],
      ask: '春节的时候大家都做什么？'
    },
    {
      id: 'yuanxiao', name: '元宵节', pinyin: 'Yuánxiāojié', category: 'festival',
      summary: '元宵节在农历正月十五，人们看花灯、猜灯谜、吃元宵。',
      detail: '元宵节是农历正月十五，是新年后第一个月圆的晚上。这一天，很多地方会挂起漂亮的花灯，人们一边看灯，一边猜灯谜。北方人吃元宵，南方人吃汤圆，圆圆的样子表示团圆。过了元宵节，春节的热闹才慢慢结束。',
      words: [
        { word: '花灯', pinyin: 'huādēng', meaning: 'festive lantern' },
        { word: '灯谜', pinyin: 'dēngmí', meaning: 'lantern riddle' },
        { word: '元宵', pinyin: 'yuánxiāo', meaning: 'sweet rice ball' }
      ],
      ask: '元宵和汤圆有什么不一样？'
    },
    {
      id: 'qingming', name: '清明节', pinyin: 'Qīngmíngjié', category: 'festival',
      summary: '清明节在每年四月初，人们怀念先人，也去郊外踏青。',
      detail: '清明既是二十四节气之一，也是传统节日，一般在公历四月四日到六日之间。这时天气变暖，草木变绿。人们会去扫墓，怀念去世的亲人；也会到郊外踏青、放风筝，感受春天。江南一些地方还有吃青团的习惯。',
      words: [
        { word: '扫墓', pinyin: 'sǎomù', meaning: "to tend ancestors' graves" },
        { word: '踏青', pinyin: 'tàqīng', meaning: 'spring outing' },
        { word: '节气', pinyin: 'jiéqì', meaning: 'solar term' }
      ],
      ask: '清明节为什么叫“清明”？'
    },
    {
      id: 'duanwu', name: '端午节', pinyin: 'Duānwǔjié', category: 'festival',
      summary: '端午节在农历五月初五，人们吃粽子、看龙舟比赛。',
      detail: '端午节是农历五月初五。传说古代诗人屈原在这一天投江，人们划船去救他，还把食物投进江里，后来就有了赛龙舟和吃粽子的习俗。今天，很多城市都会举行龙舟比赛，大家一起加油，非常热闹。',
      words: [
        { word: '龙舟', pinyin: 'lóngzhōu', meaning: 'dragon boat' },
        { word: '诗人', pinyin: 'shīrén', meaning: 'poet' },
        { word: '比赛', pinyin: 'bǐsài', meaning: 'competition' }
      ],
      ask: '端午节和屈原有什么关系？'
    },
    {
      id: 'qixi', name: '七夕', pinyin: 'Qīxī', category: 'festival',
      summary: '七夕在农历七月初七，和牛郎织女的爱情传说有关。',
      detail: '七夕是农历七月初七。传说天上的织女和人间的牛郎相爱，却被银河分开，只有在七夕这天，喜鹊会搭成一座桥，让他们见面。因为这个美丽的故事，现在很多年轻人把七夕叫作“中国的情人节”。',
      words: [
        { word: '传说', pinyin: 'chuánshuō', meaning: 'legend' },
        { word: '银河', pinyin: 'yínhé', meaning: 'the Milky Way' },
        { word: '情人节', pinyin: 'qíngrénjié', meaning: "Valentine's Day" }
      ],
      ask: '七夕为什么叫中国情人节？'
    },
    {
      id: 'zhongqiu', name: '中秋节', pinyin: 'Zhōngqiūjié', category: 'festival',
      summary: '中秋节在农历八月十五，家人一起赏月、吃月饼。',
      detail: '中秋节是农历八月十五，这天晚上的月亮又大又圆。圆月代表团圆，所以中秋节是家人团聚的节日。人们一起赏月、吃月饼、聊天。关于中秋，还有“嫦娥奔月”的美丽传说。不在家的人看到月亮，也会想念家乡和亲人。',
      words: [
        { word: '赏月', pinyin: 'shǎngyuè', meaning: 'to admire the moon' },
        { word: '团圆', pinyin: 'tuányuán', meaning: 'family reunion' },
        { word: '想念', pinyin: 'xiǎngniàn', meaning: 'to miss' }
      ],
      ask: '中秋节为什么要吃月饼？'
    },
    {
      id: 'chongyang', name: '重阳节', pinyin: 'Chóngyángjié', category: 'festival',
      summary: '重阳节在农历九月初九，人们登高、赏菊，也关心老人。',
      detail: '重阳节是农历九月初九。古人认为“九”是阳数，两个九放在一起，所以叫“重阳”。这时正是秋高气爽的季节，人们喜欢爬山登高、欣赏菊花。因为“九九”听起来像“久久”，有长久的意思，现在重阳节也是敬老的日子。',
      words: [
        { word: '登高', pinyin: 'dēnggāo', meaning: 'to climb a height' },
        { word: '菊花', pinyin: 'júhuā', meaning: 'chrysanthemum' },
        { word: '敬老', pinyin: 'jìnglǎo', meaning: 'to respect the elderly' }
      ],
      ask: '重阳节为什么叫“重阳”？'
    },
    {
      id: 'change', name: '嫦娥奔月', pinyin: 'Cháng’é bēn yuè', category: 'festival',
      summary: '嫦娥奔月是和中秋有关的古老传说，讲嫦娥飞到月亮上的故事。',
      detail: '传说古时候，后羿得到了一种神奇的仙药，吃了就能飞上天。他的妻子嫦娥吃下仙药，身体变得很轻，一直飞到了月亮上，住在广寒宫里，身边只有一只玉兔。这个传说让中秋的月亮多了一份浪漫。中国的探月工程也用“嫦娥”来命名。',
      words: [
        { word: '月亮', pinyin: 'yuèliang', meaning: 'the moon' },
        { word: '玉兔', pinyin: 'yùtù', meaning: 'Jade Rabbit' },
        { word: '神话', pinyin: 'shénhuà', meaning: 'myth' }
      ],
      ask: '嫦娥为什么会飞到月亮上？'
    },
    {
      id: 'niulang', name: '牛郎织女', pinyin: 'Niúláng Zhīnǚ', category: 'festival',
      summary: '牛郎织女是七夕的爱情传说，两人每年只能见一次面。',
      detail: '传说织女是天上会织布的仙女，牛郎是人间放牛的年轻人。他们相爱结婚，过着幸福的生活，后来却被王母娘娘用银河分开。他们的爱情感动了喜鹊，每年七月初七，喜鹊搭成鹊桥，让他们在桥上相会。',
      words: [
        { word: '织布', pinyin: 'zhībù', meaning: 'to weave cloth' },
        { word: '喜鹊', pinyin: 'xǐquè', meaning: 'magpie' },
        { word: '相会', pinyin: 'xiānghuì', meaning: 'to meet each other' }
      ],
      ask: '牛郎和织女为什么只能七夕见面？'
    },
    {
      id: 'chunlian', name: '春联', pinyin: 'chūnlián', category: 'festival',
      summary: '春联是贴在门两边的红纸对联，写着新年的好祝愿。',
      detail: '过春节时，很多家庭会在门的两边贴上春联。春联一般写在红纸上，分为上联、下联和横批。上下联字数相同，意思相对，读起来很有节奏。春联的内容多是对新年的祝福，比如身体健康、生活幸福。红红的春联让家里一下子有了过年的气氛。',
      words: [
        { word: '对联', pinyin: 'duìlián', meaning: 'couplet' },
        { word: '祝福', pinyin: 'zhùfú', meaning: 'blessing; good wishes' },
        { word: '气氛', pinyin: 'qìfēn', meaning: 'atmosphere' }
      ],
      ask: '春联的上联和下联怎么分？'
    },

    // ===== 饮食 =====
    {
      id: 'food', name: '饮食', pinyin: 'yǐnshí', category: 'food',
      summary: '中国饮食种类丰富，不同地方、不同节日都有自己的美食。',
      detail: '中国地方大，各地的饮食习惯不一样。人们常说“南米北面”，意思是南方人多吃米饭，北方人多吃面食。很多传统食物和节日关系很深，比如春节吃饺子，端午吃粽子，中秋吃月饼。吃饭时，中国人习惯用筷子，也喜欢一家人围着桌子一起吃。',
      words: [
        { word: '美食', pinyin: 'měishí', meaning: 'delicious food' },
        { word: '口味', pinyin: 'kǒuwèi', meaning: 'taste; flavor' },
        { word: '面食', pinyin: 'miànshí', meaning: 'wheat-based food' }
      ],
      ask: '中国南方和北方吃的有什么不同？'
    },
    {
      id: 'yuebing', name: '月饼', pinyin: 'yuèbǐng', category: 'food',
      summary: '月饼是中秋节的传统食物，圆圆的，象征团圆。',
      detail: '月饼是中秋节最有代表性的食物。它的样子圆圆的，像天上的满月，代表家人团圆。月饼的馅儿有很多种，比如莲蓉、豆沙、五仁、蛋黄，不同地方还有广式、苏式等不同风味。中秋节前，人们常常买月饼送给亲戚朋友。',
      words: [
        { word: '月饼', pinyin: 'yuèbǐng', meaning: 'mooncake' },
        { word: '馅儿', pinyin: 'xiànr', meaning: 'filling' },
        { word: '送礼', pinyin: 'sònglǐ', meaning: 'to give gifts' }
      ],
      ask: '月饼里面一般有什么馅儿？'
    },
    {
      id: 'jiaozi', name: '饺子', pinyin: 'jiǎozi', category: 'food',
      summary: '饺子是用面皮包馅儿做成的食物，北方人过年常吃。',
      detail: '饺子是一种用面皮包着肉或菜做成的食物，可以煮，也可以蒸或煎。在中国北方，除夕晚上全家人一起包饺子、吃饺子，是很重要的过年习俗。饺子的样子像古代的元宝，所以人们觉得吃饺子能带来好运。',
      words: [
        { word: '面皮', pinyin: 'miànpí', meaning: 'dough wrapper' },
        { word: '元宝', pinyin: 'yuánbǎo', meaning: 'ancient gold ingot' },
        { word: '煮', pinyin: 'zhǔ', meaning: 'to boil' }
      ],
      ask: '为什么过年要吃饺子？'
    },
    {
      id: 'zongzi', name: '粽子', pinyin: 'zòngzi', category: 'food',
      summary: '粽子是用叶子包糯米做成的，是端午节的传统食物。',
      detail: '粽子是端午节的传统食物。人们用粽叶把糯米包起来，用绳子绑好，再放进锅里煮熟。粽子的形状有三角形的，也有长方形的。北方人多吃甜粽子，里面放红枣或豆沙；南方人更喜欢咸粽子，里面常有肉和蛋黄。',
      words: [
        { word: '糯米', pinyin: 'nuòmǐ', meaning: 'glutinous rice' },
        { word: '粽叶', pinyin: 'zòngyè', meaning: 'leaves for wrapping zongzi' },
        { word: '咸', pinyin: 'xián', meaning: 'salty' },
        { word: '甜', pinyin: 'tián', meaning: 'sweet' }
      ],
      ask: '粽子是甜的还是咸的？'
    },
    {
      id: 'tangyuan', name: '汤圆', pinyin: 'tāngyuán', category: 'food',
      summary: '汤圆是糯米做的小圆球，元宵节吃，表示团圆。',
      detail: '汤圆用糯米粉做成，里面常包着黑芝麻、花生或豆沙，煮好后又软又甜。它圆圆的样子让人想到“团圆”，所以人们在元宵节吃汤圆，希望一家人团团圆圆。北方的元宵和南方的汤圆做法不同：元宵是“滚”出来的，汤圆是“包”出来的。',
      words: [
        { word: '糯米粉', pinyin: 'nuòmǐfěn', meaning: 'glutinous rice flour' },
        { word: '芝麻', pinyin: 'zhīma', meaning: 'sesame' },
        { word: '软', pinyin: 'ruǎn', meaning: 'soft' }
      ],
      ask: '汤圆一般是什么味道的？'
    },
    {
      id: 'qingtuan', name: '青团', pinyin: 'qīngtuán', category: 'food',
      summary: '青团是绿色的糯米团子，是江南人清明前后爱吃的点心。',
      detail: '青团是江南地区清明前后的传统点心。人们把艾草等植物的汁和糯米粉混在一起，做成绿色的团子，里面常包着豆沙。青团吃起来软软的，有一股青草的清香。它的绿色让人想到春天，所以很受欢迎。',
      words: [
        { word: '点心', pinyin: 'diǎnxin', meaning: 'snack; pastry' },
        { word: '绿色', pinyin: 'lǜsè', meaning: 'green' },
        { word: '清香', pinyin: 'qīngxiāng', meaning: 'delicate fragrance' }
      ],
      ask: '青团为什么是绿色的？'
    },
    {
      id: 'niangao', name: '年糕', pinyin: 'niángāo', category: 'food',
      summary: '年糕是过年常吃的食物，名字有“年年高”的好意思。',
      detail: '年糕一般用糯米或大米做成，可以蒸、可以炒，也可以煮汤。因为“年糕”和“年高”读音一样，人们觉得吃年糕代表生活和工作一年比一年好。在中国南方，春节时吃年糕的习惯特别普遍，不同地方的年糕味道也不同。',
      words: [
        { word: '年糕', pinyin: 'niángāo', meaning: 'New Year rice cake' },
        { word: '蒸', pinyin: 'zhēng', meaning: 'to steam' },
        { word: '炒', pinyin: 'chǎo', meaning: 'to stir-fry' }
      ],
      ask: '为什么春节要吃年糕？'
    },
    {
      id: 'kuaizi', name: '筷子', pinyin: 'kuàizi', category: 'food',
      summary: '筷子是中国人吃饭最常用的餐具，已有几千年历史。',
      detail: '筷子是两根细长的小棍，用竹子、木头或金属做成。中国人使用筷子已经有几千年的历史。用筷子时要注意一些礼貌，比如不要把筷子竖着插在米饭里，也不要用筷子敲碗。学会用筷子，是很多外国朋友了解中国饮食的第一步。',
      words: [
        { word: '餐具', pinyin: 'cānjù', meaning: 'tableware' },
        { word: '礼貌', pinyin: 'lǐmào', meaning: 'manners' },
        { word: '碗', pinyin: 'wǎn', meaning: 'bowl' }
      ],
      ask: '用筷子吃饭有什么要注意的？'
    },
    {
      id: 'kaoya', name: '北京烤鸭', pinyin: 'Běijīng kǎoyā', category: 'food',
      summary: '北京烤鸭外皮又香又脆，是北京最有名的菜之一。',
      detail: '北京烤鸭是北京最有名的菜之一。烤好的鸭子颜色金黄，外皮香脆。吃的时候，师傅会把鸭肉切成薄片，人们用薄饼包上鸭肉、葱丝、黄瓜条，再蘸一点甜面酱。很多游客来北京，都想尝一尝正宗的烤鸭。',
      words: [
        { word: '烤鸭', pinyin: 'kǎoyā', meaning: 'roast duck' },
        { word: '脆', pinyin: 'cuì', meaning: 'crispy' },
        { word: '尝', pinyin: 'cháng', meaning: 'to taste' }
      ],
      ask: '北京烤鸭应该怎么吃？'
    },

    // ===== 汉字与书法 =====
    {
      id: 'hanzi', name: '汉字与书法', pinyin: 'Hànzì yǔ shūfǎ', category: 'hanzi',
      summary: '汉字已有三千多年历史，写得好看的汉字就是书法艺术。',
      detail: '汉字是记录汉语的文字，从甲骨文算起，已经有三千多年的历史。汉字有的像画，有的由表示意思和读音的部件组成。用毛笔把汉字写得好看，就成了书法艺术。认识汉字的结构和来历，能帮助我们更轻松地记住汉字。',
      words: [
        { word: '汉字', pinyin: 'Hànzì', meaning: 'Chinese character' },
        { word: '文字', pinyin: 'wénzì', meaning: 'writing system' },
        { word: '结构', pinyin: 'jiégòu', meaning: 'structure' }
      ],
      ask: '学汉字有什么好方法？'
    },
    {
      id: 'jiaguwen', name: '甲骨文', pinyin: 'jiǎgǔwén', category: 'hanzi',
      summary: '甲骨文是刻在龟甲和兽骨上的古老文字，已有三千多年。',
      detail: '甲骨文是商朝时期刻在龟甲和兽骨上的文字，距今三千多年，是目前发现的比较成熟的早期汉字。它在一百多年前才被人们重新发现。甲骨文里有很多像画一样的字，比如“日”像太阳，“人”像侧身站着的人。今天的很多汉字都是从甲骨文慢慢变化来的。',
      words: [
        { word: '古代', pinyin: 'gǔdài', meaning: 'ancient times' },
        { word: '龟甲', pinyin: 'guījiǎ', meaning: 'tortoise shell' },
        { word: '发现', pinyin: 'fāxiàn', meaning: 'to discover' }
      ],
      ask: '甲骨文是怎么被发现的？'
    },
    {
      id: 'xiangxing', name: '象形字', pinyin: 'xiàngxíngzì', category: 'hanzi',
      summary: '象形字是照着事物样子画出来的字，比如日、月、山、水。',
      detail: '象形是古人造字的一种方法，就是照着事物的样子画出来。比如“日”原来是一个圆圈中间加一点，“月”像弯弯的月亮，“山”像三座山峰。后来字形慢慢变得方正、简单，但很多字还能看出原来的样子。学几个象形字，会觉得汉字很有意思。',
      words: [
        { word: '象形', pinyin: 'xiàngxíng', meaning: 'pictographic' },
        { word: '形状', pinyin: 'xíngzhuàng', meaning: 'shape' },
        { word: '山', pinyin: 'shān', meaning: 'mountain' }
      ],
      ask: '哪些常用汉字是象形字？'
    },
    {
      id: 'pianpang', name: '汉字偏旁', pinyin: 'Hànzì piānpáng', category: 'hanzi',
      summary: '偏旁是汉字的组成部分，常常能提示字的意思或读音。',
      detail: '很多汉字由两个或更多部分组成，这些部分叫偏旁。有的偏旁表示意思，比如“氵”和水有关，所以“河、海、湖”都有它；“木”和树有关，比如“林、树、桥”。有的偏旁表示读音，比如“妈、吗、骂”的读音都和“马”相近。掌握常见偏旁，能帮助我们猜字、记字。',
      words: [
        { word: '偏旁', pinyin: 'piānpáng', meaning: 'radical; character component' },
        { word: '意思', pinyin: 'yìsi', meaning: 'meaning' },
        { word: '读音', pinyin: 'dúyīn', meaning: 'pronunciation' }
      ],
      ask: '三点水的字都和水有关吗？'
    },
    {
      id: 'bihua', name: '笔画', pinyin: 'bǐhuà', category: 'hanzi',
      summary: '笔画是写汉字的基本线条，比如横、竖、撇、点、折。',
      detail: '写汉字时，从下笔到抬笔写成的一条线叫一个笔画。基本笔画有横、竖、撇、点、折等。写字要按照笔顺，比如“先横后竖”“从上到下”“从左到右”。按正确的笔顺写字，不但写得快，字也更好看。练书法的人常用“永”字来练习基本笔画。',
      words: [
        { word: '笔画', pinyin: 'bǐhuà', meaning: 'stroke' },
        { word: '笔顺', pinyin: 'bǐshùn', meaning: 'stroke order' },
        { word: '练习', pinyin: 'liànxí', meaning: 'to practice' }
      ],
      ask: '写汉字为什么要注意笔顺？'
    },
    {
      id: 'shufa', name: '书法', pinyin: 'shūfǎ', category: 'hanzi',
      summary: '书法是用毛笔写汉字的艺术，讲究线条和结构的美。',
      detail: '书法是中国传统的写字艺术。书法家用毛笔、墨和宣纸写字，通过笔画的粗细、快慢和字的结构，表现出不同的美。常见的字体有篆书、隶书、楷书、行书和草书。楷书端正清楚，适合初学；草书写得快，更自由。很多中国人把练书法当作一种爱好。',
      words: [
        { word: '书法', pinyin: 'shūfǎ', meaning: 'calligraphy' },
        { word: '楷书', pinyin: 'kǎishū', meaning: 'regular script' },
        { word: '艺术', pinyin: 'yìshù', meaning: 'art' },
        { word: '爱好', pinyin: 'àihào', meaning: 'hobby' }
      ],
      ask: '初学书法应该先练哪种字体？'
    },
    {
      id: 'maobi', name: '毛笔', pinyin: 'máobǐ', category: 'hanzi',
      summary: '毛笔是用动物毛做笔头的传统书写工具，也用来画画。',
      detail: '毛笔是中国传统的书写和绘画工具。笔杆多用竹子做成，笔头用羊毛、兔毛或黄鼠狼的毛等做成，软硬不同。用毛笔写字时要控制好力度，笔画才能有粗有细。毛笔和墨、纸、砚一起，被叫作“文房四宝”。',
      words: [
        { word: '毛笔', pinyin: 'máobǐ', meaning: 'writing brush' },
        { word: '工具', pinyin: 'gōngjù', meaning: 'tool' },
        { word: '绘画', pinyin: 'huìhuà', meaning: 'painting' }
      ],
      ask: '毛笔和钢笔有什么不同？'
    },
    {
      id: 'wenfang', name: '文房四宝', pinyin: 'wénfáng sìbǎo', category: 'hanzi',
      summary: '文房四宝指笔、墨、纸、砚，是古人读书写字的四种工具。',
      detail: '“文房”就是书房。文房四宝指的是笔、墨、纸、砚四种工具。笔是毛笔，墨用来磨出黑色的墨汁，纸常用宣纸，砚是用来磨墨的石头。古代读书人非常爱惜这些工具。浙江的湖笔、安徽的徽墨和宣纸、广东的端砚都很有名。',
      words: [
        { word: '墨', pinyin: 'mò', meaning: 'ink stick; ink' },
        { word: '宣纸', pinyin: 'xuānzhǐ', meaning: 'Xuan paper' },
        { word: '砚台', pinyin: 'yàntai', meaning: 'inkstone' }
      ],
      ask: '文房四宝是哪四样东西？'
    },
    {
      id: 'fuzi', name: '福字', pinyin: 'fúzì', category: 'hanzi',
      summary: '春节时人们在门上贴“福”字，希望新的一年有福气。',
      detail: '“福”的意思是幸福和好运。过春节时，很多人家会在门上或墙上贴一个红色的“福”字。有的人故意把“福”字倒着贴，因为“福倒了”听起来像“福到了”，表示好运来了。写福字、送福字，也是很多书法爱好者喜欢的春节活动。',
      words: [
        { word: '幸福', pinyin: 'xìngfú', meaning: 'happiness' },
        { word: '福气', pinyin: 'fúqi', meaning: 'good fortune' },
        { word: '倒', pinyin: 'dào', meaning: 'upside down' }
      ],
      ask: '为什么有人把福字倒着贴？'
    },

    // ===== 成语故事 =====
    {
      id: 'idiom', name: '成语故事', pinyin: 'chéngyǔ gùshi', category: 'idiom',
      summary: '成语多是四个字的固定说法，很多背后都有有趣的故事。',
      detail: '成语是汉语里长期使用、形式固定的短语，大多数是四个字。很多成语来自古代的寓言、历史故事或古书。一个成语常常用很短的话说出一个道理，比如“亡羊补牢”告诉我们犯了错要及时改正。了解成语故事，能让我们说中文更地道。',
      words: [
        { word: '成语', pinyin: 'chéngyǔ', meaning: 'idiom' },
        { word: '寓言', pinyin: 'yùyán', meaning: 'fable' },
        { word: '道理', pinyin: 'dàoli', meaning: 'lesson; reason' },
        { word: '地道', pinyin: 'dìdao', meaning: 'authentic; idiomatic' }
      ],
      ask: '学成语有什么好方法？'
    },
    {
      id: 'shouzhu', name: '守株待兔', pinyin: 'shǒu zhū dài tù', category: 'idiom',
      summary: '农夫天天守着树桩等兔子，比喻不努力、只想碰运气。',
      detail: '古时候宋国有个农夫，有一天看见一只兔子跑得太快，撞在树桩上死了。他白白得到一只兔子，心里很高兴。从那以后，他不再种地，天天坐在树桩旁边等兔子，结果再也没等到，地也荒了。这个成语比喻不主动努力，只想碰运气。',
      words: [
        { word: '农夫', pinyin: 'nóngfū', meaning: 'farmer' },
        { word: '运气', pinyin: 'yùnqi', meaning: 'luck' },
        { word: '努力', pinyin: 'nǔlì', meaning: 'to make an effort' }
      ],
      ask: '守株待兔是什么意思？'
    },
    {
      id: 'huashe', name: '画蛇添足', pinyin: 'huà shé tiān zú', category: 'idiom',
      summary: '给蛇画上脚反而输了，比喻做多余的事，反而把事情弄坏。',
      detail: '古时候楚国有几个人分一壶酒，酒不够大家喝，他们就比赛画蛇，谁先画好谁喝。一个人很快画完了，看别人还没画好，就得意地给蛇加上脚。这时另一个人画好了，说：“蛇本来没有脚，你画的不是蛇！”说完就把酒喝了。',
      words: [
        { word: '蛇', pinyin: 'shé', meaning: 'snake' },
        { word: '多余', pinyin: 'duōyú', meaning: 'unnecessary' },
        { word: '得意', pinyin: 'déyì', meaning: 'pleased with oneself' }
      ],
      ask: '画蛇添足能用在什么时候？'
    },
    {
      id: 'duiniu', name: '对牛弹琴', pinyin: 'duì niú tán qín', category: 'idiom',
      summary: '对着牛弹琴，牛听不懂，比喻说话不看对象。',
      detail: '传说古代有个音乐家叫公明仪，有一天他对着一头正在吃草的牛弹琴，弹的是很高雅的曲子，可是牛只顾低头吃草，一点儿反应也没有。后来人们用“对牛弹琴”比喻说话不看对象，也用来开玩笑说对方听不懂自己的话。',
      words: [
        { word: '弹琴', pinyin: 'tánqín', meaning: 'to play a stringed instrument' },
        { word: '对象', pinyin: 'duìxiàng', meaning: 'target audience' },
        { word: '反应', pinyin: 'fǎnyìng', meaning: 'reaction' }
      ],
      ask: '对牛弹琴是夸人还是批评人？'
    },
    {
      id: 'wangyang', name: '亡羊补牢', pinyin: 'wáng yáng bǔ láo', category: 'idiom',
      summary: '羊丢了再修羊圈还不晚，比喻出了问题要及时改正。',
      detail: '从前有个人养了几只羊。一天早上，他发现羊圈破了个洞，一只羊被狼叼走了。邻居劝他快修羊圈，他却说：“羊已经丢了，修有什么用？”第二天，羊又少了一只。他这才后悔，赶快把羊圈修好，以后羊再也没丢过。出了问题及时补救，还不算晚。',
      words: [
        { word: '羊圈', pinyin: 'yángjuàn', meaning: 'sheepfold' },
        { word: '后悔', pinyin: 'hòuhuǐ', meaning: 'to regret' },
        { word: '及时', pinyin: 'jíshí', meaning: 'in time' }
      ],
      ask: '亡羊补牢的“牢”是什么意思？'
    },
    {
      id: 'jingdi', name: '井底之蛙', pinyin: 'jǐng dǐ zhī wā', category: 'idiom',
      summary: '井里的青蛙只看到一小块天，比喻见识少的人。',
      detail: '一只青蛙住在一口浅井里，每天在井里跳来跳去，觉得自己的生活快乐极了。有一天，东海的大海龟来了，告诉它大海有多宽、多深。青蛙听了非常吃惊，才知道外面的世界那么大。这个成语比喻眼界很窄、见识不多的人。',
      words: [
        { word: '青蛙', pinyin: 'qīngwā', meaning: 'frog' },
        { word: '井', pinyin: 'jǐng', meaning: 'well' },
        { word: '见识', pinyin: 'jiànshi', meaning: 'knowledge and experience' }
      ],
      ask: '怎么用“井底之蛙”造句？'
    },
    {
      id: 'yugong', name: '愚公移山', pinyin: 'Yúgōng yí shān', category: 'idiom',
      summary: '愚公带着家人一点点挖山，比喻做事有决心、不怕困难。',
      detail: '传说古时候有位老人叫愚公，家门前有两座大山，出门很不方便。他决定带着家人把山挖走。有人笑他太老了，他说：“我死了还有儿子，儿子还有孙子，子子孙孙没有穷尽，山却不会再变高。”后来，他的决心感动了天上的神仙，两座山被搬走了。',
      words: [
        { word: '决心', pinyin: 'juéxīn', meaning: 'determination' },
        { word: '坚持', pinyin: 'jiānchí', meaning: 'to persist' },
        { word: '困难', pinyin: 'kùnnan', meaning: 'difficulty' }
      ],
      ask: '愚公为什么不搬家，非要移山？'
    },
    {
      id: 'kezhou', name: '刻舟求剑', pinyin: 'kè zhōu qiú jiàn', category: 'idiom',
      summary: '在船上刻记号找掉进水里的剑，比喻做事不懂变化。',
      detail: '楚国有个人坐船过江，他的剑不小心掉进了水里。他马上在船边刻了一个记号，说：“剑是从这里掉下去的。”船停下以后，他从刻记号的地方跳下水去找剑，当然找不到。船一直在走，剑却没有动。这个成语比喻做事死板，不知道情况已经变了。',
      words: [
        { word: '记号', pinyin: 'jìhao', meaning: 'mark' },
        { word: '剑', pinyin: 'jiàn', meaning: 'sword' },
        { word: '死板', pinyin: 'sǐbǎn', meaning: 'rigid; inflexible' }
      ],
      ask: '那个人为什么找不到剑？'
    },
    {
      id: 'bamiao', name: '拔苗助长', pinyin: 'bá miáo zhù zhǎng', category: 'idiom',
      summary: '把禾苗往上拔想让它快长，比喻做事太急反而坏事。',
      detail: '宋国有个农夫，总觉得自己田里的禾苗长得太慢。一天，他到田里把每棵禾苗都往上拔高一点，回家后高兴地说：“今天我帮禾苗长高了！”他的儿子赶紧跑去看，发现禾苗全都枯死了。这个成语告诉我们，做事要按规律来，不能太着急。',
      words: [
        { word: '禾苗', pinyin: 'hémiáo', meaning: 'seedling of grain' },
        { word: '着急', pinyin: 'zháojí', meaning: 'anxious; in a hurry' },
        { word: '规律', pinyin: 'guīlǜ', meaning: 'natural law; pattern' }
      ],
      ask: '拔苗助长和揠苗助长一样吗？'
    },
    {
      id: 'maodun', name: '自相矛盾', pinyin: 'zì xiāng máo dùn', category: 'idiom',
      summary: '卖矛又卖盾的人说话前后冲突，比喻言行前后不一致。',
      detail: '楚国有个人在街上卖矛和盾。他先举起盾说：“我的盾最结实，什么都刺不破！”又举起矛说：“我的矛最锋利，什么都能刺破！”有人问：“用你的矛刺你的盾，会怎么样？”他一句话也答不上来。后来人们用“自相矛盾”比喻说话或做事前后不一致。',
      words: [
        { word: '矛盾', pinyin: 'máodùn', meaning: 'contradiction' },
        { word: '结实', pinyin: 'jiēshi', meaning: 'sturdy' },
        { word: '锋利', pinyin: 'fēnglì', meaning: 'sharp' }
      ],
      ask: '“矛盾”这个词是怎么来的？'
    },

    // ===== 艺术与生活 =====
    {
      id: 'art', name: '艺术与生活', pinyin: 'yìshù yǔ shēnghuó', category: 'art',
      summary: '茶、京剧、剪纸、太极拳等传统，今天仍在中国人的生活里。',
      detail: '中国的传统艺术和日常生活联系得很紧密。人们喝茶聊天，在公园里打太极拳、拉二胡，节日里贴剪纸、挂中国结、放风筝。京剧、瓷器等也让世界认识了中国。这些传统不只在博物馆里，今天仍然是很多中国人生活的一部分。',
      words: [
        { word: '传统', pinyin: 'chuántǒng', meaning: 'tradition' },
        { word: '生活', pinyin: 'shēnghuó', meaning: 'life' },
        { word: '公园', pinyin: 'gōngyuán', meaning: 'park' }
      ],
      ask: '中国人平时有什么传统爱好？'
    },
    {
      id: 'cha', name: '茶', pinyin: 'chá', category: 'art',
      summary: '中国是茶的故乡，喝茶是中国人重要的生活习惯。',
      detail: '中国是最早种茶和喝茶的国家，已经有几千年的历史。中国茶的种类很多，常见的有绿茶、红茶、乌龙茶、白茶等。人们喜欢用茶招待客人，也常常一边喝茶一边聊天。泡茶时讲究水的温度和茶具，慢慢品茶，能让人心情放松。',
      words: [
        { word: '绿茶', pinyin: 'lǜchá', meaning: 'green tea' },
        { word: '茶具', pinyin: 'chájù', meaning: 'tea set' },
        { word: '品茶', pinyin: 'pǐnchá', meaning: 'to savor tea' },
        { word: '招待', pinyin: 'zhāodài', meaning: 'to entertain guests' }
      ],
      ask: '绿茶和红茶有什么区别？'
    },
    {
      id: 'jingju', name: '京剧', pinyin: 'jīngjù', category: 'art',
      summary: '京剧是很有代表性的中国戏曲，有唱、念、做、打和彩色脸谱。',
      detail: '京剧形成于两百多年前的北京，被很多人看作中国的“国粹”。京剧表演包括唱、念、做、打四种基本功。演员的服装很漂亮，有的角色脸上画着彩色脸谱，不同颜色代表不同性格，比如红色常表示忠诚勇敢。京剧已被列入人类非物质文化遗产代表作名录。',
      words: [
        { word: '戏曲', pinyin: 'xìqǔ', meaning: 'traditional Chinese opera' },
        { word: '脸谱', pinyin: 'liǎnpǔ', meaning: 'facial makeup' },
        { word: '演员', pinyin: 'yǎnyuán', meaning: 'performer' }
      ],
      ask: '京剧脸谱的颜色有什么意思？'
    },
    {
      id: 'jianzhi', name: '剪纸', pinyin: 'jiǎnzhǐ', category: 'art',
      summary: '剪纸是在纸上剪出图案的民间艺术，过年常贴窗花。',
      detail: '剪纸是中国很受欢迎的民间艺术。人们用剪刀或刻刀在纸上剪出花、鸟、动物、人物和汉字等图案。过春节时，很多家庭在窗户上贴红色的剪纸，叫“窗花”，让家里更有节日气氛。2009年，中国剪纸被列入人类非物质文化遗产代表作名录。',
      words: [
        { word: '剪刀', pinyin: 'jiǎndāo', meaning: 'scissors' },
        { word: '窗花', pinyin: 'chuānghuā', meaning: 'paper-cut for windows' },
        { word: '图案', pinyin: 'tú’àn', meaning: 'pattern; design' }
      ],
      ask: '窗花一般剪什么图案？'
    },
    {
      id: 'taiji', name: '太极拳', pinyin: 'tàijíquán', category: 'art',
      summary: '太极拳动作慢而柔和，是很多人喜欢的健身运动。',
      detail: '太极拳是中国传统武术之一，动作缓慢、连贯、柔和，讲究动静结合、以柔克刚。早上在中国的公园里，常常能看到很多人一起打太极拳。练太极拳可以锻炼身体，也能让心情平静。2020年，太极拳被列入人类非物质文化遗产代表作名录。',
      words: [
        { word: '武术', pinyin: 'wǔshù', meaning: 'martial arts' },
        { word: '锻炼', pinyin: 'duànliàn', meaning: 'to exercise' },
        { word: '柔和', pinyin: 'róuhé', meaning: 'gentle; soft' }
      ],
      ask: '打太极拳有什么好处？'
    },
    {
      id: 'zhongyi', name: '中医文化', pinyin: 'Zhōngyī wénhuà', category: 'art',
      summary: '中医是中国的传统医学文化，讲究人和自然的平衡。',
      detail: '中医是中国有几千年历史的传统医学，也是中国文化的一部分。中医看病讲究“望、闻、问、切”，也就是看、听和闻、问、摸脉。中医文化重视人和自然的关系，提倡按季节安排饮食和作息，比如早睡早起、吃应季的食物。',
      words: [
        { word: '中医', pinyin: 'Zhōngyī', meaning: 'traditional Chinese medicine' },
        { word: '平衡', pinyin: 'pínghéng', meaning: 'balance' },
        { word: '季节', pinyin: 'jìjié', meaning: 'season' }
      ],
      ask: '什么是“望闻问切”？'
    },
    {
      id: 'fengzheng', name: '风筝', pinyin: 'fēngzheng', category: 'art',
      summary: '风筝最早出现在中国，春天放风筝是一大乐趣。',
      detail: '风筝最早出现在中国，已经有两千多年的历史。传统风筝用竹子做骨架，再糊上纸或绢，画上燕子、蝴蝶、龙等图案。春天风大，清明前后很多人带着孩子去公园或郊外放风筝。山东潍坊被称为“世界风筝之都”，每年都会举办国际风筝节。',
      words: [
        { word: '风筝', pinyin: 'fēngzheng', meaning: 'kite' },
        { word: '竹子', pinyin: 'zhúzi', meaning: 'bamboo' },
        { word: '蝴蝶', pinyin: 'húdié', meaning: 'butterfly' }
      ],
      ask: '中国传统风筝是怎么做的？'
    },
    {
      id: 'ciqi', name: '瓷器', pinyin: 'cíqì', category: 'art',
      summary: '瓷器是中国古代的重要发明，英文china也有瓷器的意思。',
      detail: '瓷器是用特别的黏土做成形状，再放进窑里用高温烧成的。它表面光滑，敲起来声音清脆。中国很早就能烧出精美的瓷器，后来通过陆路和海路传到世界各地，所以英文里的“china”也有瓷器的意思。江西景德镇被称为“瓷都”，青花瓷特别有名。',
      words: [
        { word: '瓷器', pinyin: 'cíqì', meaning: 'porcelain' },
        { word: '光滑', pinyin: 'guānghuá', meaning: 'smooth' },
        { word: '青花瓷', pinyin: 'qīnghuācí', meaning: 'blue-and-white porcelain' }
      ],
      ask: '为什么英文china也指瓷器？'
    },
    {
      id: 'erhu', name: '二胡', pinyin: 'èrhú', category: 'art',
      summary: '二胡只有两根弦，声音优美，是中国常见的拉弦乐器。',
      detail: '二胡是中国传统的拉弦乐器，只有两根弦，演奏时用弓在两根弦之间拉。它的声音很像人在唱歌，可以表达开心，也可以表达伤心。在中国的公园里，常常能听到老人们拉二胡。有名的二胡曲子有《二泉映月》《赛马》等。',
      words: [
        { word: '乐器', pinyin: 'yuèqì', meaning: 'musical instrument' },
        { word: '弦', pinyin: 'xián', meaning: 'string' },
        { word: '曲子', pinyin: 'qǔzi', meaning: 'tune; piece of music' }
      ],
      ask: '二胡为什么只有两根弦？'
    },
    {
      id: 'zhongguojie', name: '中国结', pinyin: 'Zhōngguójié', category: 'art',
      summary: '中国结常用一根红绳编成，表示吉祥和团结。',
      detail: '中国结是一种传统手工艺品，通常用一根红色的绳子编成，从头到尾都是一根线，形状上下左右对称。“结”有团结、连接的意思，红色表示喜庆。过节、结婚或搬新家的时候，人们喜欢挂中国结，表达对生活的美好祝愿。',
      words: [
        { word: '绳子', pinyin: 'shéngzi', meaning: 'rope; cord' },
        { word: '吉祥', pinyin: 'jíxiáng', meaning: 'auspicious' },
        { word: '手工', pinyin: 'shǒugōng', meaning: 'handicraft' }
      ],
      ask: '中国结为什么常常是红色的？'
    },

    // ===== 名胜与地理 =====
    {
      id: 'place', name: '名胜与地理', pinyin: 'míngshèng yǔ dìlǐ', category: 'place',
      summary: '中国地方很大，有高山大河，也有很多世界有名的古迹。',
      detail: '中国面积很大，地形多样，西边高、东边低，有高山、高原、平原，也有长江、黄河这样的大河。中国还有很多名胜古迹，比如长城、故宫、兵马俑，以及西湖、黄山、桂林等美丽的风景，其中很多已经被列入世界遗产名录。',
      words: [
        { word: '名胜古迹', pinyin: 'míngshèng-gǔjì', meaning: 'places of interest' },
        { word: '风景', pinyin: 'fēngjǐng', meaning: 'scenery' },
        { word: '地理', pinyin: 'dìlǐ', meaning: 'geography' }
      ],
      ask: '第一次去中国应该去哪儿玩？'
    },
    {
      id: 'changcheng', name: '长城', pinyin: 'Chángchéng', category: 'place',
      summary: '长城是中国古代修建的城墙工程，非常长，世界闻名。',
      detail: '长城是中国古代为了防御修建的城墙，两千多年前就开始修建，后来很多朝代都继续修建。今天人们常去参观的大多是明长城，比如北京的八达岭和慕田峪。长城总长度两万多公里，1987年被列入世界遗产名录。中国有句话：“不到长城非好汉。”',
      words: [
        { word: '城墙', pinyin: 'chéngqiáng', meaning: 'city wall' },
        { word: '古迹', pinyin: 'gǔjì', meaning: 'historic site' },
        { word: '好汉', pinyin: 'hǎohàn', meaning: 'true hero' }
      ],
      ask: '“不到长城非好汉”是什么意思？'
    },
    {
      id: 'gugong', name: '故宫', pinyin: 'Gùgōng', category: 'place',
      summary: '故宫在北京，是明清两代的皇宫，现在是博物院。',
      detail: '故宫以前叫紫禁城，是明朝和清朝的皇宫，已经有六百多年的历史。它是世界上现存规模最大、保存最完整的古代木结构宫殿建筑群之一，到处是红墙黄瓦。现在这里是故宫博物院，收藏了大量珍贵文物，每年吸引很多游客来参观。',
      words: [
        { word: '皇宫', pinyin: 'huánggōng', meaning: 'imperial palace' },
        { word: '博物院', pinyin: 'bówùyuàn', meaning: 'museum' },
        { word: '宫殿', pinyin: 'gōngdiàn', meaning: 'palace hall' }
      ],
      ask: '故宫为什么以前叫紫禁城？'
    },
    {
      id: 'huanghe', name: '黄河', pinyin: 'Huáng Hé', category: 'place',
      summary: '黄河是中国第二长河，被称为中华民族的“母亲河”。',
      detail: '黄河全长约五千四百多公里，是中国第二长的河。它流经黄土高原，带走了大量的黄土，所以河水看起来是黄色的。黄河流域是中华文明重要的发源地之一，古代很多城市都建在黄河边上，所以人们把黄河叫作“母亲河”。',
      words: [
        { word: '河', pinyin: 'hé', meaning: 'river' },
        { word: '母亲', pinyin: 'mǔqīn', meaning: 'mother' },
        { word: '文明', pinyin: 'wénmíng', meaning: 'civilization' }
      ],
      ask: '黄河的水为什么是黄色的？'
    },
    {
      id: 'changjiang', name: '长江', pinyin: 'Cháng Jiāng', category: 'place',
      summary: '长江是中国最长的河，也是世界第三长河。',
      detail: '长江全长约六千三百公里，是中国最长的河，在世界上排第三。它从青藏高原出发，向东流过很多省市，最后在上海附近流进东海。长江流域气候温暖，水量丰富，是重要的农业和经济地区。有名的三峡也在长江上。',
      words: [
        { word: '流', pinyin: 'liú', meaning: 'to flow' },
        { word: '省', pinyin: 'shěng', meaning: 'province' },
        { word: '气候', pinyin: 'qìhòu', meaning: 'climate' }
      ],
      ask: '长江和黄河哪个更长？'
    },
    {
      id: 'xihu', name: '西湖', pinyin: 'Xī Hú', category: 'place',
      summary: '西湖在杭州，风景优美，是中国非常有名的湖。',
      detail: '西湖位于浙江省杭州市，三面环山，湖水清澈，一年四季都很美。湖上有苏堤、白堤，还有“断桥残雪”“平湖秋月”等有名的景点。很多古代诗人写过西湖，民间传说《白蛇传》的故事也发生在这里。西湖附近还出产有名的龙井茶。',
      words: [
        { word: '湖', pinyin: 'hú', meaning: 'lake' },
        { word: '景点', pinyin: 'jǐngdiǎn', meaning: 'scenic spot' },
        { word: '清澈', pinyin: 'qīngchè', meaning: 'clear (water)' }
      ],
      ask: '西湖有哪些有名的景点？'
    },
    {
      id: 'huangshan', name: '黄山', pinyin: 'Huáng Shān', category: 'place',
      summary: '黄山在安徽，以奇松、怪石、云海和温泉出名。',
      detail: '黄山位于安徽省南部，是中国最有名的山之一。黄山有“四绝”：奇松、怪石、云海和温泉。山上的迎客松像伸出手臂欢迎客人一样，非常有名。很多人爬上山顶看日出和云海。黄山附近还出产黄山毛峰茶。',
      words: [
        { word: '松树', pinyin: 'sōngshù', meaning: 'pine tree' },
        { word: '云海', pinyin: 'yúnhǎi', meaning: 'sea of clouds' },
        { word: '日出', pinyin: 'rìchū', meaning: 'sunrise' }
      ],
      ask: '爬黄山大概要多长时间？'
    },
    {
      id: 'bingmayong', name: '兵马俑', pinyin: 'Bīngmǎyǒng', category: 'place',
      summary: '兵马俑在西安附近，是秦始皇陵里的陶土士兵和战马。',
      detail: '兵马俑位于陕西省西安市附近，是秦始皇陵的一部分，已有两千两百多年的历史。1974年，当地农民打井时发现了它。坑里有几千个和真人差不多大的陶俑，每个人的脸和表情都不一样，十分生动。1987年，它随秦始皇陵一起被列入世界遗产名录。',
      words: [
        { word: '陶俑', pinyin: 'táoyǒng', meaning: 'pottery figure' },
        { word: '士兵', pinyin: 'shìbīng', meaning: 'soldier' },
        { word: '表情', pinyin: 'biǎoqíng', meaning: 'facial expression' }
      ],
      ask: '兵马俑是怎么被发现的？'
    },
    {
      id: 'guilin', name: '桂林山水', pinyin: 'Guìlín shānshuǐ', category: 'place',
      summary: '桂林在广西，山奇水清，人们说“桂林山水甲天下”。',
      detail: '桂林位于广西壮族自治区，这里有很多形状奇特的山，漓江的水又清又绿。坐船在漓江上游览，两边的山像一幅幅中国山水画。“桂林山水甲天下”的意思是桂林的风景是天下最好的。二十元人民币背面的图案，就是漓江的风景。',
      words: [
        { word: '山水', pinyin: 'shānshuǐ', meaning: 'landscape' },
        { word: '游览', pinyin: 'yóulǎn', meaning: 'to go sightseeing' },
        { word: '漓江', pinyin: 'Líjiāng', meaning: 'Li River' }
      ],
      ask: '“甲天下”是什么意思？'
    },
    {
      id: 'xiongmao', name: '熊猫', pinyin: 'xióngmāo', category: 'place',
      summary: '大熊猫是中国特有的动物，最爱吃竹子，样子非常可爱。',
      detail: '大熊猫主要生活在中国四川、陕西和甘肃的山区，那里有很多竹子。熊猫身体是黑白两色，眼睛周围有黑色的“眼圈”，看起来胖胖的，很可爱。熊猫每天要花很多时间吃竹子和睡觉。四川成都有大熊猫繁育研究基地，每年有很多游客去看熊猫。',
      words: [
        { word: '熊猫', pinyin: 'xióngmāo', meaning: 'panda' },
        { word: '竹子', pinyin: 'zhúzi', meaning: 'bamboo' },
        { word: '可爱', pinyin: 'kě’ài', meaning: 'cute' }
      ],
      ask: '熊猫为什么那么爱吃竹子？'
    }
  ],

  links: [
    // 中心节点之间
    { source: 'festival', target: 'food', relation: '节日美食' },
    { source: 'idiom', target: 'hanzi', relation: '用汉字书写' },
    { source: 'art', target: 'festival', relation: '节日装饰' },

    // 传统节日
    { source: 'festival', target: 'chunjie', relation: '节日' },
    { source: 'festival', target: 'yuanxiao', relation: '节日' },
    { source: 'festival', target: 'qingming', relation: '节日' },
    { source: 'festival', target: 'duanwu', relation: '节日' },
    { source: 'festival', target: 'qixi', relation: '节日' },
    { source: 'festival', target: 'zhongqiu', relation: '节日' },
    { source: 'festival', target: 'chongyang', relation: '节日' },
    { source: 'festival', target: 'change', relation: '节日传说' },
    { source: 'festival', target: 'niulang', relation: '节日传说' },
    { source: 'festival', target: 'chunlian', relation: '节日习俗' },

    // 饮食
    { source: 'food', target: 'yuebing', relation: '美食' },
    { source: 'food', target: 'jiaozi', relation: '美食' },
    { source: 'food', target: 'zongzi', relation: '美食' },
    { source: 'food', target: 'tangyuan', relation: '美食' },
    { source: 'food', target: 'qingtuan', relation: '美食' },
    { source: 'food', target: 'niangao', relation: '美食' },
    { source: 'food', target: 'kuaizi', relation: '餐具' },
    { source: 'food', target: 'kaoya', relation: '名菜' },

    // 汉字与书法
    { source: 'hanzi', target: 'jiaguwen', relation: '古文字' },
    { source: 'hanzi', target: 'xiangxing', relation: '造字方法' },
    { source: 'hanzi', target: 'pianpang', relation: '汉字结构' },
    { source: 'hanzi', target: 'bihua', relation: '书写基础' },
    { source: 'hanzi', target: 'shufa', relation: '书写艺术' },
    { source: 'hanzi', target: 'maobi', relation: '书写工具' },
    { source: 'hanzi', target: 'wenfang', relation: '书写工具' },
    { source: 'hanzi', target: 'fuzi', relation: '吉祥字' },

    // 成语故事
    { source: 'idiom', target: 'shouzhu', relation: '成语' },
    { source: 'idiom', target: 'huashe', relation: '成语' },
    { source: 'idiom', target: 'duiniu', relation: '成语' },
    { source: 'idiom', target: 'wangyang', relation: '成语' },
    { source: 'idiom', target: 'jingdi', relation: '成语' },
    { source: 'idiom', target: 'yugong', relation: '成语' },
    { source: 'idiom', target: 'kezhou', relation: '成语' },
    { source: 'idiom', target: 'bamiao', relation: '成语' },
    { source: 'idiom', target: 'maodun', relation: '成语' },

    // 艺术与生活
    { source: 'art', target: 'cha', relation: '生活艺术' },
    { source: 'art', target: 'jingju', relation: '戏曲' },
    { source: 'art', target: 'jianzhi', relation: '民间艺术' },
    { source: 'art', target: 'taiji', relation: '武术' },
    { source: 'art', target: 'zhongyi', relation: '传统文化' },
    { source: 'art', target: 'fengzheng', relation: '民间艺术' },
    { source: 'art', target: 'ciqi', relation: '工艺' },
    { source: 'art', target: 'erhu', relation: '乐器' },
    { source: 'art', target: 'zhongguojie', relation: '手工艺' },

    // 名胜与地理
    { source: 'place', target: 'changcheng', relation: '名胜' },
    { source: 'place', target: 'gugong', relation: '名胜' },
    { source: 'place', target: 'huanghe', relation: '大河' },
    { source: 'place', target: 'changjiang', relation: '大河' },
    { source: 'place', target: 'xihu', relation: '名胜' },
    { source: 'place', target: 'huangshan', relation: '名山' },
    { source: 'place', target: 'bingmayong', relation: '名胜' },
    { source: 'place', target: 'guilin', relation: '名胜' },
    { source: 'place', target: 'xiongmao', relation: '特有动物' },

    // 跨类关系
    { source: 'chunjie', target: 'jiaozi', relation: '习俗食物' },
    { source: 'chunjie', target: 'niangao', relation: '习俗食物' },
    { source: 'chunjie', target: 'chunlian', relation: '习俗' },
    { source: 'chunjie', target: 'fuzi', relation: '习俗' },
    { source: 'chunjie', target: 'jianzhi', relation: '窗花装饰' },
    { source: 'yuanxiao', target: 'chunjie', relation: '新年尾声' },
    { source: 'yuanxiao', target: 'tangyuan', relation: '习俗食物' },
    { source: 'qingming', target: 'qingtuan', relation: '习俗食物' },
    { source: 'qingming', target: 'fengzheng', relation: '习俗' },
    { source: 'duanwu', target: 'zongzi', relation: '习俗食物' },
    { source: 'qixi', target: 'niulang', relation: '传说' },
    { source: 'zhongqiu', target: 'yuebing', relation: '习俗食物' },
    { source: 'zhongqiu', target: 'change', relation: '传说' },
    { source: 'chunlian', target: 'shufa', relation: '书写' },
    { source: 'fuzi', target: 'shufa', relation: '书写' },
    { source: 'jiaguwen', target: 'pianpang', relation: '演变' },
    { source: 'jiaguwen', target: 'xiangxing', relation: '早期字形' },
    { source: 'xiangxing', target: 'pianpang', relation: '组成部件' },
    { source: 'bihua', target: 'shufa', relation: '基础' },
    { source: 'shufa', target: 'maobi', relation: '工具' },
    { source: 'shufa', target: 'wenfang', relation: '工具' },
    { source: 'wenfang', target: 'maobi', relation: '包含' },
    { source: 'jiaozi', target: 'kuaizi', relation: '用餐工具' },
    { source: 'cha', target: 'food', relation: '日常饮品' },
    { source: 'cha', target: 'ciqi', relation: '茶具' },
    { source: 'xihu', target: 'cha', relation: '名茶产地' },
    { source: 'huangshan', target: 'cha', relation: '名茶产地' },
    { source: 'taiji', target: 'zhongyi', relation: '养生观念' },
    { source: 'huanghe', target: 'changjiang', relation: '并称' },
    { source: 'changcheng', target: 'bingmayong', relation: '秦始皇时期' },
    { source: 'shouzhu', target: 'bamiao', relation: '宋人寓言' },
    { source: 'kezhou', target: 'maodun', relation: '楚人寓言' }
  ]
};
