// 语法家常用语法点，按 HSK 3.0 等级存放（等级参考《国际中文教育中文水平等级标准》语法等级大纲，供组员核对）。
// 条目格式：{ name, pattern, explain, examples: [{ zh, pinyin, en }], mistake: { wrong, right, note } }
window.GRAMMAR_POINTS = {
  "1": [
    {
      name: "是字句",
      pattern: "A + 是 + B",
      explain: "“是”连接两个名词，说明A是什么或是谁。",
      examples: [
        { zh: "我是学生。", pinyin: "Wǒ shì xuésheng.", en: "I am a student." },
        { zh: "她是我的老师。", pinyin: "Tā shì wǒ de lǎoshī.", en: "She is my teacher." }
      ],
      mistake: { wrong: "我是很忙。", right: "我很忙。", note: "形容词前一般不用“是”，用“很”。" }
    },
    {
      name: "吗疑问句",
      pattern: "陈述句 + 吗？",
      explain: "在句子后面加“吗”，就变成问“是不是”的问句。",
      examples: [
        { zh: "你是中国人吗？", pinyin: "Nǐ shì Zhōngguó rén ma?", en: "Are you Chinese?" },
        { zh: "你喜欢喝茶吗？", pinyin: "Nǐ xǐhuan hē chá ma?", en: "Do you like tea?" }
      ],
      mistake: { wrong: "你去哪儿吗？", right: "你去哪儿？", note: "有“哪儿、什么”等疑问词时，不用“吗”。" }
    },
    {
      name: "呢疑问句",
      pattern: "名词/代词 + 呢？",
      explain: "问对方同样的问题，或者问人、东西在哪儿。",
      examples: [
        { zh: "我很好，你呢？", pinyin: "Wǒ hěn hǎo, nǐ ne?", en: "I'm fine, and you?" },
        { zh: "我的手机呢？", pinyin: "Wǒ de shǒujī ne?", en: "Where's my phone?" }
      ],
      mistake: { wrong: "我是学生，你吗？", right: "我是学生，你呢？", note: "反问对方同样的问题，用“你呢”。" }
    },
    {
      name: "的（定语）",
      pattern: "名词/代词/形容词 + 的 + 名词",
      explain: "“的”放在名词前面，说明是谁的或什么样的。",
      examples: [
        { zh: "这是我的书。", pinyin: "Zhè shì wǒ de shū.", en: "This is my book." },
        { zh: "我喜欢红色的衣服。", pinyin: "Wǒ xǐhuan hóngsè de yīfu.", en: "I like red clothes." }
      ],
      mistake: { wrong: "这是我书。", right: "这是我的书。", note: "说东西是谁的，要用“的”。" }
    },
    {
      name: "了（动作完成）",
      pattern: "S + V + 了 + 数量 + O",
      explain: "“了”放在动词后面，表示动作已经完成。",
      examples: [
        { zh: "我买了一本书。", pinyin: "Wǒ mǎi le yì běn shū.", en: "I bought a book." },
        { zh: "他喝了两杯咖啡。", pinyin: "Tā hē le liǎng bēi kāfēi.", en: "He drank two cups of coffee." }
      ],
      mistake: { wrong: "我没去了学校。", right: "我没去学校。", note: "用“没”否定时，不再用“了”。" }
    },
    {
      name: "在 + 地方",
      pattern: "S + 在 + 地方 (+ V + O)",
      explain: "“在”加地方，说明人或东西在哪儿，或在哪儿做事。",
      examples: [
        { zh: "我在家。", pinyin: "Wǒ zài jiā.", en: "I'm at home." },
        { zh: "他在学校学习汉语。", pinyin: "Tā zài xuéxiào xuéxí Hànyǔ.", en: "He studies Chinese at school." }
      ],
      mistake: { wrong: "我学习汉语在学校。", right: "我在学校学习汉语。", note: "“在+地方”要放在动词前面。" }
    },
    {
      name: "不 / 没 否定",
      pattern: "不 + V/Adj；没 + V",
      explain: "“不”否定现在、将来和习惯；“没”否定过去发生的事。",
      examples: [
        { zh: "我不喝咖啡。", pinyin: "Wǒ bù hē kāfēi.", en: "I don't drink coffee." },
        { zh: "他昨天没来。", pinyin: "Tā zuótiān méi lái.", en: "He didn't come yesterday." }
      ],
      mistake: { wrong: "我昨天不去学校。", right: "我昨天没去学校。", note: "过去没发生的事，用“没”。" }
    },
    {
      name: "量词 个 / 本",
      pattern: "数词/这/那 + 量词 + 名词",
      explain: "数字和名词中间要加量词，比如“个、本”。",
      examples: [
        { zh: "我有三个朋友。", pinyin: "Wǒ yǒu sān ge péngyou.", en: "I have three friends." },
        { zh: "这本书很好看。", pinyin: "Zhè běn shū hěn hǎokàn.", en: "This book is really good." }
      ],
      mistake: { wrong: "我有两书。", right: "我有两本书。", note: "数字和名词中间不能少量词。" }
    },
    {
      name: "想 / 会 / 能",
      pattern: "S + 想/会/能 + V",
      explain: "“想”表示希望，“会”表示学会的本领，“能”表示有能力或条件。",
      examples: [
        { zh: "我想去中国。", pinyin: "Wǒ xiǎng qù Zhōngguó.", en: "I want to go to China." },
        { zh: "我会说一点儿汉语。", pinyin: "Wǒ huì shuō yìdiǎnr Hànyǔ.", en: "I can speak a little Chinese." }
      ],
      mistake: { wrong: "他会游一千米。", right: "他能游一千米。", note: "说能力达到什么程度，用“能”。" }
    },
    {
      name: "疑问代词问句",
      pattern: "用 什么/谁/哪儿/几 提问",
      explain: "把想问的部分换成“什么、谁、哪儿、几”，句子顺序不变。",
      examples: [
        { zh: "你叫什么名字？", pinyin: "Nǐ jiào shénme míngzi?", en: "What's your name?" },
        { zh: "你去哪儿？", pinyin: "Nǐ qù nǎr?", en: "Where are you going?" }
      ],
      mistake: { wrong: "什么你喜欢吃？", right: "你喜欢吃什么？", note: "疑问词放在回答所在的位置。" }
    },
    {
      name: "有字句",
      pattern: "S + 有 + O",
      explain: "“有”表示拥有，或某个地方有什么。否定用“没有”。",
      examples: [
        { zh: "我有一个哥哥。", pinyin: "Wǒ yǒu yí ge gēge.", en: "I have an older brother." },
        { zh: "教室里有很多学生。", pinyin: "Jiàoshì li yǒu hěn duō xuésheng.", en: "There are many students in the classroom." }
      ],
      mistake: { wrong: "我不有钱。", right: "我没有钱。", note: "“有”的否定是“没有”，不说“不有”。" }
    },
    {
      name: "太…了",
      pattern: "太 + Adj + 了",
      explain: "表示程度很高，常用来表达感叹。",
      examples: [
        { zh: "今天太热了！", pinyin: "Jīntiān tài rè le!", en: "It's so hot today!" },
        { zh: "这个菜太好吃了！", pinyin: "Zhège cài tài hǎochī le!", en: "This dish is so delicious!" }
      ],
      mistake: { wrong: "这个菜太好吃！", right: "这个菜太好吃了！", note: "表示感叹时，“太”后面常加“了”。" }
    }
  ],

  "2": [
    {
      name: "过（经历）",
      pattern: "S + V + 过 + O",
      explain: "“过”表示以前有过这个经历。否定用“没 + V + 过”。",
      examples: [
        { zh: "我去过北京。", pinyin: "Wǒ qù guo Běijīng.", en: "I've been to Beijing." },
        { zh: "你吃过饺子吗？", pinyin: "Nǐ chī guo jiǎozi ma?", en: "Have you ever eaten dumplings?" }
      ],
      mistake: { wrong: "我不去过上海。", right: "我没去过上海。", note: "“过”的否定用“没”，不用“不”。" }
    },
    {
      name: "着（持续）",
      pattern: "V + 着",
      explain: "“着”表示动作或状态在持续。",
      examples: [
        { zh: "门开着。", pinyin: "Mén kāi zhe.", en: "The door is open." },
        { zh: "他穿着一件白衬衫。", pinyin: "Tā chuān zhe yí jiàn bái chènshān.", en: "He is wearing a white shirt." }
      ],
      mistake: { wrong: "他坐着在椅子上。", right: "他在椅子上坐着。", note: "“在+地方”放在动词前，“着”紧跟动词。" }
    },
    {
      name: "比字句",
      pattern: "A + 比 + B + Adj (+ 数量)",
      explain: "用“比”比较两个人或东西，形容词放在后面。",
      examples: [
        { zh: "哥哥比我高。", pinyin: "Gēge bǐ wǒ gāo.", en: "My older brother is taller than me." },
        { zh: "今天比昨天冷一点儿。", pinyin: "Jīntiān bǐ zuótiān lěng yìdiǎnr.", en: "Today is a little colder than yesterday." }
      ],
      mistake: { wrong: "他比我很高。", right: "他比我高很多。", note: "比字句里形容词前不能用“很”。" }
    },
    {
      name: "正在…呢",
      pattern: "S + 正在 + V + O + 呢",
      explain: "表示动作正在进行。",
      examples: [
        { zh: "我正在吃饭呢。", pinyin: "Wǒ zhèngzài chī fàn ne.", en: "I'm eating right now." },
        { zh: "妈妈正在打电话呢。", pinyin: "Māma zhèngzài dǎ diànhuà ne.", en: "Mom is on the phone." }
      ],
      mistake: { wrong: "他正在睡觉了。", right: "他正在睡觉呢。", note: "表示正在进行，句尾用“呢”，不用“了”。" }
    },
    {
      name: "快要…了",
      pattern: "快要/快/就要 + V/Adj + 了",
      explain: "表示事情马上就要发生。",
      examples: [
        { zh: "火车快要开了。", pinyin: "Huǒchē kuàiyào kāi le.", en: "The train is about to leave." },
        { zh: "快要下雨了。", pinyin: "Kuàiyào xià yǔ le.", en: "It's about to rain." }
      ],
      mistake: { wrong: "明天快要考试了。", right: "明天就要考试了。", note: "有具体时间时用“就要…了”，不用“快要”。" }
    },
    {
      name: "是…的",
      pattern: "S + 是 + 时间/地点/方式 + V + 的",
      explain: "强调已经发生的事是什么时候、在哪儿或怎么做的。",
      examples: [
        { zh: "我是昨天到的。", pinyin: "Wǒ shì zuótiān dào de.", en: "I arrived yesterday." },
        { zh: "他是坐飞机来的。", pinyin: "Tā shì zuò fēijī lái de.", en: "He came by plane." }
      ],
      mistake: { wrong: "我是去年来了中国。", right: "我是去年来中国的。", note: "强调时间、方式用“是…的”，不用“了”。" }
    },
    {
      name: "因为…所以…",
      pattern: "因为 + 原因，所以 + 结果",
      explain: "前面说原因，后面说结果。",
      examples: [
        { zh: "因为下雨，所以我没出去。", pinyin: "Yīnwèi xià yǔ, suǒyǐ wǒ méi chūqu.", en: "It was raining, so I didn't go out." },
        { zh: "因为他病了，所以没来上课。", pinyin: "Yīnwèi tā bìng le, suǒyǐ méi lái shàng kè.", en: "He didn't come to class because he was sick." }
      ],
      mistake: { wrong: "所以我很累，因为昨天睡得晚。", right: "因为昨天睡得晚，所以我很累。", note: "“因为”说原因，在前；“所以”说结果，在后。" }
    },
    {
      name: "虽然…但是…",
      pattern: "虽然 A，但是 B",
      explain: "先承认一个事实，后面说出相反或意外的情况。",
      examples: [
        { zh: "虽然汉语很难，但是很有意思。", pinyin: "Suīrán Hànyǔ hěn nán, dànshì hěn yǒu yìsi.", en: "Chinese is hard, but it's very interesting." },
        { zh: "虽然他很累，但是还在工作。", pinyin: "Suīrán tā hěn lèi, dànshì hái zài gōngzuò.", en: "Although he's tired, he's still working." }
      ],
      mistake: { wrong: "虽然天气不好，所以我们去了公园。", right: "虽然天气不好，但是我们还是去了公园。", note: "“虽然”后面要用“但是”，不用“所以”。" }
    },
    {
      name: "动词重叠",
      pattern: "V + V / V + 一 + V / ABAB",
      explain: "动词重叠表示时间短、动作轻，语气比较客气。",
      examples: [
        { zh: "你看看这本书。", pinyin: "Nǐ kànkan zhè běn shū.", en: "Take a look at this book." },
        { zh: "我们休息休息吧。", pinyin: "Wǒmen xiūxi xiūxi ba.", en: "Let's take a little rest." }
      ],
      mistake: { wrong: "我们讨讨论论吧。", right: "我们讨论讨论吧。", note: "双音节动词按ABAB重叠，不是AABB。" }
    },
    {
      name: "结果补语",
      pattern: "V + 完/好/到/懂 + O",
      explain: "动词后面加“完、好、到、懂”等，说明动作的结果。",
      examples: [
        { zh: "我做完作业了。", pinyin: "Wǒ zuòwán zuòyè le.", en: "I've finished my homework." },
        { zh: "你听懂了吗？", pinyin: "Nǐ tīngdǒng le ma?", en: "Did you understand?" }
      ],
      mistake: { wrong: "我没看完了这本书。", right: "我没看完这本书。", note: "用“没”否定结果补语时，不加“了”。" }
    },
    {
      name: "趋向补语（来/去）",
      pattern: "V + (地方) + 来/去",
      explain: "“来”表示向说话人的方向，“去”表示离开说话人的方向。",
      examples: [
        { zh: "你快上来吧！", pinyin: "Nǐ kuài shànglai ba!", en: "Come on up!" },
        { zh: "他回家去了。", pinyin: "Tā huí jiā qu le.", en: "He went back home." }
      ],
      mistake: { wrong: "他回去家了。", right: "他回家去了。", note: "有地方词时，地方放在“来/去”前面。" }
    },
    {
      name: "状态补语（V得）",
      pattern: "S + (V + O) + V + 得 + Adj",
      explain: "用“得”说明动作做得怎么样。",
      examples: [
        { zh: "他跑得很快。", pinyin: "Tā pǎo de hěn kuài.", en: "He runs fast." },
        { zh: "她说汉语说得很好。", pinyin: "Tā shuō Hànyǔ shuō de hěn hǎo.", en: "She speaks Chinese very well." }
      ],
      mistake: { wrong: "他说汉语得很好。", right: "他说汉语说得很好。", note: "有宾语时要重复动词，再加“得”。" }
    }
  ],

  "3": [
    {
      name: "把字句",
      pattern: "S + 把 + O + V + 其他",
      explain: "用“把”把宾语放到动词前，说明怎么处理它、结果怎样。",
      examples: [
        { zh: "我把书放在桌子上了。", pinyin: "Wǒ bǎ shū fàng zài zhuōzi shang le.", en: "I put the book on the table." },
        { zh: "请把门关上。", pinyin: "Qǐng bǎ mén guānshang.", en: "Please close the door." }
      ],
      mistake: { wrong: "我把作业做。", right: "我把作业做完了。", note: "把字句的动词后面要有结果等其他成分。" }
    },
    {
      name: "被字句",
      pattern: "O + 被 + (施事) + V + 其他",
      explain: "“被”表示主语受到某个动作的影响，常是不好的事。",
      examples: [
        { zh: "我的手机被弟弟摔坏了。", pinyin: "Wǒ de shǒujī bèi dìdi shuāihuài le.", en: "My little brother broke my phone." },
        { zh: "蛋糕被吃完了。", pinyin: "Dàngāo bèi chīwán le.", en: "The cake has been eaten up." }
      ],
      mistake: { wrong: "我的钱包被偷。", right: "我的钱包被偷了。", note: "被字句的动词后面一般要有“了”或补语。" }
    },
    {
      name: "越来越",
      pattern: "S + 越来越 + Adj/心理动词",
      explain: "表示程度随着时间不断变化。",
      examples: [
        { zh: "天气越来越冷了。", pinyin: "Tiānqì yuè lái yuè lěng le.", en: "The weather is getting colder and colder." },
        { zh: "我越来越喜欢中国菜。", pinyin: "Wǒ yuè lái yuè xǐhuan Zhōngguó cài.", en: "I like Chinese food more and more." }
      ],
      mistake: { wrong: "他越来越很胖。", right: "他越来越胖了。", note: "“越来越”后面不能再加“很、非常”。" }
    },
    {
      name: "一边…一边…",
      pattern: "S + 一边 + V1 + 一边 + V2",
      explain: "表示两个动作同时进行。",
      examples: [
        { zh: "他一边吃饭一边看电视。", pinyin: "Tā yìbiān chī fàn yìbiān kàn diànshì.", en: "He watches TV while eating." },
        { zh: "我喜欢一边听音乐一边跑步。", pinyin: "Wǒ xǐhuan yìbiān tīng yīnyuè yìbiān pǎobù.", en: "I like listening to music while I run." }
      ],
      mistake: { wrong: "他一边高一边瘦。", right: "他又高又瘦。", note: "“一边…一边”后面接动作，不接形容词。" }
    },
    {
      name: "复合趋向补语",
      pattern: "V + 上/下/进/出/回/过/起 + 来/去",
      explain: "说明动作的方向，比如“走进来、拿出去”。",
      examples: [
        { zh: "老师走进教室来了。", pinyin: "Lǎoshī zǒujìn jiàoshì lai le.", en: "The teacher walked into the classroom." },
        { zh: "他从包里拿出来一本书。", pinyin: "Tā cóng bāo li ná chūlai yì běn shū.", en: "He took a book out of his bag." }
      ],
      mistake: { wrong: "他走进来教室。", right: "他走进教室来。", note: "地方词要放在“进/出”和“来/去”中间。" }
    },
    {
      name: "可能补语",
      pattern: "V + 得/不 + 结果/趋向补语",
      explain: "表示能不能达到某个结果。",
      examples: [
        { zh: "黑板上的字你看得清楚吗？", pinyin: "Hēibǎn shang de zì nǐ kàn de qīngchu ma?", en: "Can you see the words on the board clearly?" },
        { zh: "这么多菜，我吃不完。", pinyin: "Zhème duō cài, wǒ chī bu wán.", en: "I can't finish this much food." }
      ],
      mistake: { wrong: "我不能听懂他的话。", right: "我听不懂他的话。", note: "说做不到某个结果，常用“V不+补语”。" }
    },
    {
      name: "一…就…",
      pattern: "S + 一 + V1，就 + V2",
      explain: "表示一件事发生后，另一件事马上发生。",
      examples: [
        { zh: "我一到家就给你打电话。", pinyin: "Wǒ yí dào jiā jiù gěi nǐ dǎ diànhuà.", en: "I'll call you as soon as I get home." },
        { zh: "他一喝酒就脸红。", pinyin: "Tā yì hē jiǔ jiù liǎn hóng.", en: "His face turns red as soon as he drinks." }
      ],
      mistake: { wrong: "一我下课，就去吃饭。", right: "我一下课就去吃饭。", note: "“一”和“就”都放在主语后面。" }
    },
    {
      name: "如果…就…",
      pattern: "如果 + 条件，(S) + 就 + 结果",
      explain: "前面说一个假设的条件，后面说结果。",
      examples: [
        { zh: "如果明天下雨，我们就不去了。", pinyin: "Rúguǒ míngtiān xià yǔ, wǒmen jiù bú qù le.", en: "If it rains tomorrow, we won't go." },
        { zh: "如果你有问题，就问我。", pinyin: "Rúguǒ nǐ yǒu wèntí, jiù wèn wǒ.", en: "If you have any questions, just ask me." }
      ],
      mistake: { wrong: "如果你明天有时间，就我们去看电影。", right: "如果你明天有时间，我们就去看电影。", note: "“就”要放在主语后面、动词前面。" }
    },
    {
      name: "除了…以外",
      pattern: "除了 A (以外)，还/也/都 + …",
      explain: "用“还、也”表示加上A；用“都”表示A不算在内。",
      examples: [
        { zh: "除了汉语以外，我还学日语。", pinyin: "Chúle Hànyǔ yǐwài, wǒ hái xué Rìyǔ.", en: "Besides Chinese, I also study Japanese." },
        { zh: "除了小王，大家都来了。", pinyin: "Chúle Xiǎo Wáng, dàjiā dōu lái le.", en: "Everyone came except Xiao Wang." }
      ],
      mistake: { wrong: "除了咖啡以外，我喜欢茶。", right: "除了咖啡以外，我还喜欢茶。", note: "后面要用“还、也、都”和“除了”配合。" }
    },
    {
      name: "不但…而且…",
      pattern: "S + 不但 A，而且 B",
      explain: "表示除了A以外，还有更进一步的B。",
      examples: [
        { zh: "她不但会唱歌，而且唱得很好。", pinyin: "Tā búdàn huì chàng gē, érqiě chàng de hěn hǎo.", en: "Not only can she sing, she sings really well." },
        { zh: "这家饭馆不但便宜，而且好吃。", pinyin: "Zhè jiā fànguǎn búdàn piányi, érqiě hǎochī.", en: "This restaurant is not only cheap but also tasty." }
      ],
      mistake: { wrong: "不但他会说汉语，而且会说日语。", right: "他不但会说汉语，而且会说日语。", note: "前后主语相同时，“不但”放在主语后面。" }
    },
    {
      name: "又…又…",
      pattern: "又 + Adj/V + 又 + Adj/V",
      explain: "表示同时有两种情况或特点。",
      examples: [
        { zh: "这个苹果又大又甜。", pinyin: "Zhège píngguǒ yòu dà yòu tián.", en: "This apple is big and sweet." },
        { zh: "孩子们又唱又跳。", pinyin: "Háizimen yòu chàng yòu tiào.", en: "The children sang and danced." }
      ],
      mistake: { wrong: "这个房间又大又不干净。", right: "这个房间又小又不干净。", note: "“又…又…”前后两个特点要同为好或同为坏。" }
    },
    {
      name: "先…再…",
      pattern: "先 + V1，(然后) 再 + V2",
      explain: "说明做事的先后顺序。",
      examples: [
        { zh: "我们先吃饭，再去看电影。", pinyin: "Wǒmen xiān chī fàn, zài qù kàn diànyǐng.", en: "Let's eat first, then go to the movie." },
        { zh: "你先休息一下，然后再工作。", pinyin: "Nǐ xiān xiūxi yíxià, ránhòu zài gōngzuò.", en: "Rest a bit first, then get back to work." }
      ],
      mistake: { wrong: "我先洗手，又吃饭。", right: "我先洗手，再吃饭。", note: "说还没做的下一步，用“再”，不用“又”。" }
    }
  ],

  "4": [
    {
      name: "连…都/也",
      pattern: "连 + A + 都/也 + V",
      explain: "用最极端的例子来强调，意思是连A都这样，别的更不用说。",
      examples: [
        { zh: "他连饭都没吃就走了。", pinyin: "Tā lián fàn dōu méi chī jiù zǒu le.", en: "He left without even eating." },
        { zh: "这个字连老师也不认识。", pinyin: "Zhège zì lián lǎoshī yě bú rènshi.", en: "Even the teacher doesn't know this character." }
      ],
      mistake: { wrong: "连他不知道这件事。", right: "连他都不知道这件事。", note: "“连”后面一定要用“都”或“也”配合。" }
    },
    {
      name: "即使…也…",
      pattern: "即使 + 假设，(S) + 也 + 结果",
      explain: "假设出现某种情况，结果也不会改变。",
      examples: [
        { zh: "即使下雨，我也要去。", pinyin: "Jíshǐ xià yǔ, wǒ yě yào qù.", en: "Even if it rains, I'm still going." },
        { zh: "即使很忙，他也每天运动。", pinyin: "Jíshǐ hěn máng, tā yě měi tiān yùndòng.", en: "Even when he's busy, he exercises every day." }
      ],
      mistake: { wrong: "即使明天下雨，我们就去爬山。", right: "即使明天下雨，我们也去爬山。", note: "“即使”要和“也”搭配，不用“就”。" }
    },
    {
      name: "只有…才…",
      pattern: "只有 + 唯一条件，(S) + 才 + 结果",
      explain: "表示只有满足这个条件，才会有这个结果。",
      examples: [
        { zh: "只有多练习，才能说好汉语。", pinyin: "Zhǐyǒu duō liànxí, cái néng shuōhǎo Hànyǔ.", en: "Only by practicing a lot can you speak Chinese well." },
        { zh: "只有周末他才有时间。", pinyin: "Zhǐyǒu zhōumò tā cái yǒu shíjiān.", en: "He only has time on weekends." }
      ],
      mistake: { wrong: "只有努力，就能成功。", right: "只有努力，才能成功。", note: "“只有”配“才”，“只要”配“就”。" }
    },
    {
      name: "只要…就…",
      pattern: "只要 + 条件，(S) + 就 + 结果",
      explain: "表示有了这个条件，就一定会有这个结果。",
      examples: [
        { zh: "只要你努力，就一定能学好。", pinyin: "Zhǐyào nǐ nǔlì, jiù yídìng néng xuéhǎo.", en: "As long as you work hard, you'll learn it well." },
        { zh: "只要有时间，我就去游泳。", pinyin: "Zhǐyào yǒu shíjiān, wǒ jiù qù yóuyǒng.", en: "Whenever I have time, I go swimming." }
      ],
      mistake: { wrong: "只要你去，我才去。", right: "只要你去，我就去。", note: "“只要”和“就”搭配，不和“才”搭配。" }
    },
    {
      name: "无论…都…",
      pattern: "无论/不管 + 疑问形式，(S) + 都/也 + 结果",
      explain: "在任何条件下，结果都不变。“无论”后常用疑问词或“A还是B”。",
      examples: [
        { zh: "无论多忙，他都坚持锻炼。", pinyin: "Wúlùn duō máng, tā dōu jiānchí duànliàn.", en: "No matter how busy he is, he keeps exercising." },
        { zh: "不管你去不去，我都要去。", pinyin: "Bùguǎn nǐ qù bu qù, wǒ dōu yào qù.", en: "Whether you go or not, I'm going." }
      ],
      mistake: { wrong: "无论天气很冷，他都去跑步。", right: "无论天气多冷，他都去跑步。", note: "“无论”后面要用“多、什么”等疑问形式。" }
    },
    {
      name: "既然…就…",
      pattern: "既然 + 已知事实，(S) + 就 + 推论",
      explain: "先说已经知道的事实，再根据它得出结论或建议。",
      examples: [
        { zh: "既然你不舒服，就早点儿回家吧。", pinyin: "Jìrán nǐ bù shūfu, jiù zǎo diǎnr huí jiā ba.", en: "Since you're not feeling well, go home early." },
        { zh: "既然决定了，就别后悔。", pinyin: "Jìrán juédìng le, jiù bié hòuhuǐ.", en: "Now that you've decided, don't regret it." }
      ],
      mistake: { wrong: "既然你不来，所以我也不去了。", right: "既然你不来，我就不去了。", note: "“既然”常和“就”搭配，不和“所以”搭配。" }
    },
    {
      name: "疑问代词任指",
      pattern: "谁/什么/哪儿 + 都/也 + V",
      explain: "疑问词加“都/也”，表示任何人、任何东西或任何地方。",
      examples: [
        { zh: "我什么都想吃。", pinyin: "Wǒ shénme dōu xiǎng chī.", en: "I want to eat everything." },
        { zh: "他谁也不认识。", pinyin: "Tā shéi yě bú rènshi.", en: "He doesn't know anyone." }
      ],
      mistake: { wrong: "我都什么不想吃。", right: "我什么都不想吃。", note: "疑问代词要放在“都/也”前面。" }
    },
    {
      name: "不是…吗（反问）",
      pattern: "不是 + …… + 吗？",
      explain: "用问句的形式表示肯定，常带有惊讶或提醒的语气。",
      examples: [
        { zh: "你不是去过北京吗？", pinyin: "Nǐ bú shì qù guo Běijīng ma?", en: "Haven't you been to Beijing?" },
        { zh: "这不是你的书吗？", pinyin: "Zhè bú shì nǐ de shū ma?", en: "Isn't this your book?" }
      ],
      mistake: { wrong: "你是不是去过北京吗？", right: "你不是去过北京吗？", note: "“是不是”问句不加“吗”；反问用“不是…吗”。" }
    },
    {
      name: "使 / 让（使令）",
      pattern: "A + 使/让 + B + V/Adj",
      explain: "表示A让B做某事或产生某种变化。“使”多用于书面。",
      examples: [
        { zh: "这个消息使大家很高兴。", pinyin: "Zhège xiāoxi shǐ dàjiā hěn gāoxìng.", en: "The news made everyone very happy." },
        { zh: "老师让我们读课文。", pinyin: "Lǎoshī ràng wǒmen dú kèwén.", en: "The teacher had us read the text." }
      ],
      mistake: { wrong: "通过这次旅行，使我了解了中国。", right: "这次旅行使我了解了中国。", note: "“通过…”后再用“使”，句子就没有主语了。" }
    },
    {
      name: "对…来说",
      pattern: "对 + 人 + 来说，……",
      explain: "从某人的角度看问题或作判断。",
      examples: [
        { zh: "对我来说，汉字最难。", pinyin: "Duì wǒ lái shuō, Hànzì zuì nán.", en: "For me, Chinese characters are the hardest." },
        { zh: "对孩子来说，玩儿很重要。", pinyin: "Duì háizi lái shuō, wánr hěn zhòngyào.", en: "For children, play is very important." }
      ],
      mistake: { wrong: "对我说，这个问题不难。", right: "对我来说，这个问题不难。", note: "表示“从…角度看”，要说“对…来说”。" }
    },
    {
      name: "V起来（评价）",
      pattern: "V + 起来 + Adj",
      explain: "“看起来、听起来”等表示从某方面去感觉、估计或评价。",
      examples: [
        { zh: "这个菜看起来很好吃。", pinyin: "Zhège cài kàn qilai hěn hǎochī.", en: "This dish looks delicious." },
        { zh: "你的办法听起来不错。", pinyin: "Nǐ de bànfǎ tīng qilai búcuò.", en: "Your idea sounds good." }
      ],
      mistake: { wrong: "这件衣服穿很舒服。", right: "这件衣服穿起来很舒服。", note: "评价做某事的感觉时，动词后加“起来”。" }
    }
  ],

  "5": [
    {
      name: "尽管…还是/却",
      pattern: "尽管 A，(但是) S + 还是/却 + B",
      explain: "承认A是事实，但B不受它影响。比“虽然”更书面。",
      examples: [
        { zh: "尽管很累，他还是坚持写完了报告。", pinyin: "Jǐnguǎn hěn lèi, tā háishi jiānchí xiěwán le bàogào.", en: "Tired as he was, he still finished the report." },
        { zh: "尽管下着大雨，比赛却没有停。", pinyin: "Jǐnguǎn xià zhe dà yǔ, bǐsài què méiyǒu tíng.", en: "Despite the heavy rain, the match didn't stop." }
      ],
      mistake: { wrong: "尽管天气怎么样，我都去。", right: "不管天气怎么样，我都去。", note: "“尽管”后接事实，不接“怎么样”等疑问形式。" }
    },
    {
      name: "难道…吗",
      pattern: "难道 + …… + 吗？",
      explain: "反问句，加强语气，意思是“当然不是”或“当然是”。",
      examples: [
        { zh: "难道你忘了吗？", pinyin: "Nándào nǐ wàng le ma?", en: "Don't tell me you forgot?" },
        { zh: "这么简单的问题，难道你不会吗？", pinyin: "Zhème jiǎndān de wèntí, nándào nǐ bú huì ma?", en: "Surely you can answer such a simple question?" }
      ],
      mistake: { wrong: "难道你不知道这件事呢？", right: "难道你不知道这件事吗？", note: "“难道”反问句的句尾用“吗”，不用“呢”。" }
    },
    {
      name: "不是…而是…",
      pattern: "不是 A，而是 B",
      explain: "否定A，肯定B，用来纠正或说明真正的情况。",
      examples: [
        { zh: "他不是不想来，而是太忙了。", pinyin: "Tā bú shì bù xiǎng lái, ér shì tài máng le.", en: "It's not that he doesn't want to come; he's just too busy." },
        { zh: "问题不是钱，而是时间。", pinyin: "Wèntí bú shì qián, ér shì shíjiān.", en: "The problem isn't money, it's time." }
      ],
      mistake: { wrong: "他不是中国人，但是日本人。", right: "他不是中国人，而是日本人。", note: "纠正说法时用“而是”，不用“但是”。" }
    },
    {
      name: "一旦…就…",
      pattern: "一旦 + 条件，(S) + 就 + 结果",
      explain: "表示某种情况如果发生了，就会产生某种结果。",
      examples: [
        { zh: "一旦养成习惯，就很难改了。", pinyin: "Yídàn yǎngchéng xíguàn, jiù hěn nán gǎi le.", en: "Once a habit forms, it's hard to change." },
        { zh: "一旦有消息，我就通知你。", pinyin: "Yídàn yǒu xiāoxi, wǒ jiù tōngzhī nǐ.", en: "As soon as there's news, I'll let you know." }
      ],
      mistake: { wrong: "一旦下雨，我们才回家。", right: "一旦下雨，我们就回家。", note: "“一旦”常和“就”搭配，不和“才”搭配。" }
    },
    {
      name: "否则",
      pattern: "A，否则 B",
      explain: "意思是“如果不这样”，后面说不这样的后果。",
      examples: [
        { zh: "快点儿走，否则要迟到了。", pinyin: "Kuài diǎnr zǒu, fǒuzé yào chídào le.", en: "Hurry up, or we'll be late." },
        { zh: "你得多穿点儿，否则会感冒。", pinyin: "Nǐ děi duō chuān diǎnr, fǒuzé huì gǎnmào.", en: "You should wear more, or you'll catch a cold." }
      ],
      mistake: { wrong: "否则你努力，会考不上。", right: "你要努力，否则会考不上。", note: "“否则”放在后一句开头，说不这样的后果。" }
    },
    {
      name: "何况",
      pattern: "A 都……，何况 B (呢)？",
      explain: "用反问说明B更是这样；也可以补充更进一步的理由。",
      examples: [
        { zh: "这个问题老师都不会，何况我呢？", pinyin: "Zhège wèntí lǎoshī dōu bú huì, hékuàng wǒ ne?", en: "Even the teacher can't solve this, let alone me." },
        { zh: "天这么晚了，何况还下着雨，你就别走了。", pinyin: "Tiān zhème wǎn le, hékuàng hái xià zhe yǔ, nǐ jiù bié zǒu le.", en: "It's so late, and it's raining too. Just stay." }
      ],
      mistake: { wrong: "大人都搬不动，何况孩子能搬动。", right: "大人都搬不动，何况孩子呢？", note: "“何况”后面常用反问语气，不直接陈述。" }
    },
    {
      name: "再…也…",
      pattern: "再 + Adj/V，(S) + 也 + ……",
      explain: "表示程度再高，结果也不会改变。",
      examples: [
        { zh: "再忙也要吃早饭。", pinyin: "Zài máng yě yào chī zǎofàn.", en: "No matter how busy you are, eat breakfast." },
        { zh: "这件衣服再便宜我也不买。", pinyin: "Zhè jiàn yīfu zài piányi wǒ yě bù mǎi.", en: "However cheap this is, I won't buy it." }
      ],
      mistake: { wrong: "天气再很冷，他也去跑步。", right: "天气再冷，他也去跑步。", note: "“再”后面直接加形容词，不加“很”。" }
    },
    {
      name: "非…不可",
      pattern: "非 + V/N + 不可",
      explain: "表示一定要这样做，或者一定会这样。",
      examples: [
        { zh: "这个电影我非看不可。", pinyin: "Zhège diànyǐng wǒ fēi kàn bùkě.", en: "I absolutely have to see this movie." },
        { zh: "不带伞，你非淋湿不可。", pinyin: "Bú dài sǎn, nǐ fēi línshī bùkě.", en: "Without an umbrella, you're bound to get soaked." }
      ],
      mistake: { wrong: "我非要去不。", right: "我非去不可。", note: "“非”要和“不可”配合使用。" }
    },
    {
      name: "并不 / 并没",
      pattern: "并 + 不/没(有) + V/Adj",
      explain: "加强否定，说明事实和别人想的不一样。",
      examples: [
        { zh: "汉语并不像你想的那么难。", pinyin: "Hànyǔ bìng bú xiàng nǐ xiǎng de nàme nán.", en: "Chinese isn't as hard as you think." },
        { zh: "我并没有生你的气。", pinyin: "Wǒ bìng méiyǒu shēng nǐ de qì.", en: "I'm not angry with you at all." }
      ],
      mistake: { wrong: "这个问题并很简单。", right: "这个问题并不简单。", note: "“并”只用在否定词“不、没”前面。" }
    },
    {
      name: "哪怕…也…",
      pattern: "哪怕 + 假设，(S) + 也 + ……",
      explain: "意思和“即使”差不多，多用于口语，语气更强。",
      examples: [
        { zh: "哪怕只有一天，我也想去看看。", pinyin: "Nǎpà zhǐ yǒu yì tiān, wǒ yě xiǎng qù kànkan.", en: "Even if it's just one day, I want to go see it." },
        { zh: "哪怕再难，我们也不放弃。", pinyin: "Nǎpà zài nán, wǒmen yě bú fàngqì.", en: "However hard it gets, we won't give up." }
      ],
      mistake: { wrong: "哪怕下雪，但是他会来。", right: "哪怕下雪，他也会来。", note: "“哪怕”和“也”搭配，不和“但是”搭配。" }
    },
    {
      name: "以便",
      pattern: "A，以便 B",
      explain: "表示做A是为了让B更容易实现。多用于书面。",
      examples: [
        { zh: "请留下电话，以便我们联系你。", pinyin: "Qǐng liúxià diànhuà, yǐbiàn wǒmen liánxì nǐ.", en: "Please leave your number so that we can contact you." },
        { zh: "他把生词写在卡片上，以便随时复习。", pinyin: "Tā bǎ shēngcí xiě zài kǎpiàn shang, yǐbiàn suíshí fùxí.", en: "He writes new words on cards so he can review them anytime." }
      ],
      mistake: { wrong: "以便学好汉语，他每天练习。", right: "为了学好汉语，他每天练习。", note: "“以便”放在后一句；目的在前时用“为了”。" }
    }
  ],

  "6": [
    {
      name: "与其…不如…",
      pattern: "与其 A，不如 B",
      explain: "比较两种做法后，认为B比A好。",
      examples: [
        { zh: "与其在家睡觉，不如出去走走。", pinyin: "Yǔqí zài jiā shuì jiào, bùrú chūqu zǒuzou.", en: "Rather than sleep at home, we'd better go out for a walk." },
        { zh: "与其等别人帮忙，不如自己想办法。", pinyin: "Yǔqí děng biérén bāng máng, bùrú zìjǐ xiǎng bànfǎ.", en: "Rather than wait for help, find a way yourself." }
      ],
      mistake: { wrong: "不如坐车，与其走路。", right: "与其走路，不如坐车。", note: "“与其”接放弃的做法在前，“不如”接选择的在后。" }
    },
    {
      name: "之所以…是因为…",
      pattern: "S + 之所以 + 结果，是因为 + 原因",
      explain: "先说结果，再强调原因。多用于书面或正式场合。",
      examples: [
        { zh: "他之所以成功，是因为一直很努力。", pinyin: "Tā zhīsuǒyǐ chénggōng, shì yīnwèi yìzhí hěn nǔlì.", en: "The reason he succeeded is that he always worked hard." },
        { zh: "我之所以学汉语，是因为对中国文化感兴趣。", pinyin: "Wǒ zhīsuǒyǐ xué Hànyǔ, shì yīnwèi duì Zhōngguó wénhuà gǎn xìngqù.", en: "I study Chinese because I'm interested in Chinese culture." }
      ],
      mistake: { wrong: "他之所以没来，因为他病了。", right: "他之所以没来，是因为他病了。", note: "“之所以”后面要用“是因为”，“是”不能少。" }
    },
    {
      name: "宁可…也不…",
      pattern: "宁可 A，也不 B",
      explain: "两种都不太好，说话人宁愿选A，也不愿意B。",
      examples: [
        { zh: "我宁可走路，也不坐他的车。", pinyin: "Wǒ nìngkě zǒu lù, yě bú zuò tā de chē.", en: "I'd rather walk than ride in his car." },
        { zh: "她宁可少赚点儿钱，也不愿意天天加班。", pinyin: "Tā nìngkě shǎo zhuàn diǎnr qián, yě bú yuànyì tiāntiān jiā bān.", en: "She'd rather earn less than work overtime every day." }
      ],
      mistake: { wrong: "我宁可饿着，就不吃这种东西。", right: "我宁可饿着，也不吃这种东西。", note: "“宁可”后面用“也不”，不用“就不”。" }
    },
    {
      name: "免得",
      pattern: "A，免得 B",
      explain: "做A是为了避免发生B这种不好的事。",
      examples: [
        { zh: "多穿点儿衣服，免得感冒。", pinyin: "Duō chuān diǎnr yīfu, miǎnde gǎnmào.", en: "Put on more clothes so you don't catch a cold." },
        { zh: "到了给我发个消息，免得我担心。", pinyin: "Dào le gěi wǒ fā ge xiāoxi, miǎnde wǒ dānxīn.", en: "Text me when you arrive so I won't worry." }
      ],
      mistake: { wrong: "早点儿出发，免得不迟到。", right: "早点儿出发，免得迟到。", note: "“免得”本身有否定意思，后面不再加“不”。" }
    },
    {
      name: "固然…但…",
      pattern: "A 固然……，但/可是 B ……",
      explain: "先承认A的一面，再转到更重要的B。",
      examples: [
        { zh: "钱固然重要，但健康更重要。", pinyin: "Qián gùrán zhòngyào, dàn jiànkāng gèng zhòngyào.", en: "Money matters, of course, but health matters more." },
        { zh: "这个办法固然好，可是太花时间了。", pinyin: "Zhège bànfǎ gùrán hǎo, kěshì tài huā shíjiān le.", en: "This method is good, but it takes too much time." }
      ],
      mistake: { wrong: "这个办法固然好，所以我们要用。", right: "这个办法固然好，但是太贵了。", note: "“固然”后面要转折，常配“但是、可是”。" }
    },
    {
      name: "以至于",
      pattern: "A，以至于 B",
      explain: "由于A的程度很深，产生了B这样的结果。",
      examples: [
        { zh: "他看书看得太入迷，以至于忘了吃饭。", pinyin: "Tā kàn shū kàn de tài rùmí, yǐzhìyú wàng le chī fàn.", en: "He was so absorbed in his book that he forgot to eat." },
        { zh: "雨下得很大，以至于很多航班都取消了。", pinyin: "Yǔ xià de hěn dà, yǐzhìyú hěn duō hángbān dōu qǔxiāo le.", en: "It rained so hard that many flights were canceled." }
      ],
      mistake: { wrong: "以至于他太累了，上课睡着了。", right: "他太累了，以至于上课睡着了。", note: "“以至于”放在后一句开头，引出结果。" }
    },
    {
      name: "未免",
      pattern: "未免 + 太/有点儿 + Adj",
      explain: "委婉地表示“有点儿过分”，带有不赞同的语气。",
      examples: [
        { zh: "这个价格未免太贵了。", pinyin: "Zhège jiàgé wèimiǎn tài guì le.", en: "This price is a bit too high." },
        { zh: "你这样说未免有点儿不公平。", pinyin: "Nǐ zhèyàng shuō wèimiǎn yǒudiǎnr bù gōngpíng.", en: "Putting it that way is a little unfair." }
      ],
      mistake: { wrong: "你的汉语未免太好了！", right: "你的汉语真是太好了！", note: "“未免”带批评语气，不能用来夸奖别人。" }
    },
    {
      name: "难免",
      pattern: "(S) + 难免 + (会) + V/Adj",
      explain: "表示某种情况很难避免，很自然会发生。",
      examples: [
        { zh: "刚开始学习，难免会犯错误。", pinyin: "Gāng kāishǐ xuéxí, nánmiǎn huì fàn cuòwù.", en: "Mistakes are unavoidable when you're just starting out." },
        { zh: "第一次上台，难免有点儿紧张。", pinyin: "Dì-yī cì shàng tái, nánmiǎn yǒudiǎnr jǐnzhāng.", en: "It's natural to be a bit nervous on stage the first time." }
      ],
      mistake: { wrong: "他难免明天去北京。", right: "他明天可能去北京。", note: "“难免”说自然会有的情况，不表示一般猜测。" }
    },
    {
      name: "恨不得",
      pattern: "S + 恨不得 + V",
      explain: "非常想做某事，但往往做不到，语气很强。",
      examples: [
        { zh: "我恨不得马上飞回家。", pinyin: "Wǒ hènbude mǎshàng fēi huí jiā.", en: "I wish I could fly home right now." },
        { zh: "他恨不得一天就学会汉语。", pinyin: "Tā hènbude yì tiān jiù xuéhuì Hànyǔ.", en: "He wishes he could learn Chinese in a single day." }
      ],
      mistake: { wrong: "我恨不得吃一个苹果。", right: "我想吃一个苹果。", note: "“恨不得”用于非常急切的愿望，一般愿望用“想”。" }
    },
    {
      name: "不至于",
      pattern: "S + (还) 不至于 + V/Adj",
      explain: "表示情况还没有严重到某种程度。",
      examples: [
        { zh: "他只是有点儿感冒，不至于住院。", pinyin: "Tā zhǐshì yǒudiǎnr gǎnmào, bú zhìyú zhù yuàn.", en: "He just has a cold; it's not serious enough for the hospital." },
        { zh: "考试虽然难，但我还不至于不及格。", pinyin: "Kǎoshì suīrán nán, dàn wǒ hái bú zhìyú bù jígé.", en: "The exam was hard, but not so hard that I'd fail." }
      ],
      mistake: { wrong: "这点儿小事，不至于他生气。", right: "这点儿小事，他不至于生气。", note: "“不至于”放在主语后面、动词前面。" }
    },
    {
      name: "毕竟",
      pattern: "S + 毕竟 + ……",
      explain: "强调事实或根本原因，意思是“说到底、到底还是”。",
      examples: [
        { zh: "别怪他了，他毕竟还是个孩子。", pinyin: "Bié guài tā le, tā bìjìng hái shì ge háizi.", en: "Don't blame him. He's still just a kid, after all." },
        { zh: "毕竟是第一次，紧张很正常。", pinyin: "Bìjìng shì dì-yī cì, jǐnzhāng hěn zhèngcháng.", en: "It's the first time, after all, so being nervous is normal." }
      ],
      mistake: { wrong: "我找了很久，毕竟找到了。", right: "我找了很久，终于找到了。", note: "经过努力有了结果用“终于”，不用“毕竟”。" }
    }
  ],

  "7-9": [
    {
      name: "以…为…",
      pattern: "以 + A + 为 + B",
      explain: "书面语，意思是“把A当作B”。",
      examples: [
        { zh: "这家公司以客户为中心。", pinyin: "Zhè jiā gōngsī yǐ kèhù wéi zhōngxīn.", en: "This company puts its customers first." },
        { zh: "他以帮助别人为快乐。", pinyin: "Tā yǐ bāngzhù biérén wéi kuàilè.", en: "He finds joy in helping others." }
      ],
      mistake: { wrong: "我们以学生是中心。", right: "我们以学生为中心。", note: "“以”要和“为”搭配，不能换成“是”。" }
    },
    {
      name: "鉴于",
      pattern: "鉴于 + 情况，……",
      explain: "书面语，表示考虑到前面的情况，作出后面的决定。",
      examples: [
        { zh: "鉴于天气原因，比赛推迟举行。", pinyin: "Jiànyú tiānqì yuányīn, bǐsài tuīchí jǔxíng.", en: "Due to the weather, the match has been postponed." },
        { zh: "鉴于他的表现，公司决定给他升职。", pinyin: "Jiànyú tā de biǎoxiàn, gōngsī juédìng gěi tā shēng zhí.", en: "In view of his performance, the company decided to promote him." }
      ],
      mistake: { wrong: "鉴于我饿了，我吃了个面包。", right: "因为饿了，我吃了个面包。", note: "“鉴于”用于正式决定，日常小事用“因为”。" }
    },
    {
      name: "一经…便/就…",
      pattern: "一经 + V，便/就 + 结果",
      explain: "书面语，表示只要经过某个动作，就会有某种结果。",
      examples: [
        { zh: "新产品一经推出，便受到欢迎。", pinyin: "Xīn chǎnpǐn yìjīng tuīchū, biàn shòudào huānyíng.", en: "The new product was a hit as soon as it launched." },
        { zh: "合同一经签订，就不能随意更改。", pinyin: "Hétong yìjīng qiāndìng, jiù bù néng suíyì gēnggǎi.", en: "Once the contract is signed, it can't be changed at will." }
      ],
      mistake: { wrong: "他一经回家，就睡觉了。", right: "他一回家就睡觉了。", note: "“一经”用于正式书面，日常动作用“一…就…”。" }
    },
    {
      name: "非但…反而…",
      pattern: "非但 不/没 A，反而 B",
      explain: "前面否定应有的情况，后面说出相反的结果。",
      examples: [
        { zh: "他非但没生气，反而笑了。", pinyin: "Tā fēidàn méi shēng qì, fǎn'ér xiào le.", en: "Far from getting angry, he laughed." },
        { zh: "吃了药，病非但没好，反而更重了。", pinyin: "Chī le yào, bìng fēidàn méi hǎo, fǎn'ér gèng zhòng le.", en: "After the medicine, the illness didn't improve. It got worse." }
      ],
      mistake: { wrong: "他非但没生气，而且笑了。", right: "他非但没生气，反而笑了。", note: "前后意思相反时用“反而”，不用“而且”。" }
    },
    {
      name: "何尝",
      pattern: "何尝 + (不/没) + V",
      explain: "书面反问。“何尝不…”意思是“其实也…”，“何尝…”意思是“其实没有…”。",
      examples: [
        { zh: "我何尝不想去，只是没时间。", pinyin: "Wǒ hécháng bù xiǎng qù, zhǐshì méi shíjiān.", en: "It's not that I don't want to go. I just don't have time." },
        { zh: "他何尝说过这样的话？", pinyin: "Tā hécháng shuō guo zhèyàng de huà?", en: "When did he ever say such a thing?" }
      ],
      mistake: { wrong: "我何尝不想去吗？", right: "我何尝不想去？", note: "“何尝”本身是反问，句尾不再加“吗”。" }
    },
    {
      name: "不无",
      pattern: "不无 + 双音节词",
      explain: "书面双重否定，意思是“多少有一些”，语气委婉。",
      examples: [
        { zh: "他的意见不无道理。", pinyin: "Tā de yìjiàn bùwú dàolǐ.", en: "His view is not without merit." },
        { zh: "这次失败对他来说不无好处。", pinyin: "Zhè cì shībài duì tā lái shuō bùwú hǎochu.", en: "This failure was not without benefits for him." }
      ],
      mistake: { wrong: "他的话不无没有道理。", right: "他的话不无道理。", note: "“不无”已是双重否定，后面不再加“没有”。" }
    },
    {
      name: "姑且",
      pattern: "姑且 + V",
      explain: "表示暂时这样做，以后再说。",
      examples: [
        { zh: "这个问题我们姑且不谈。", pinyin: "Zhège wèntí wǒmen gūqiě bù tán.", en: "Let's set this question aside for now." },
        { zh: "你的说法我姑且相信一次。", pinyin: "Nǐ de shuōfǎ wǒ gūqiě xiāngxìn yí cì.", en: "I'll take your word for it this once." }
      ],
      mistake: { wrong: "我姑且永远不说。", right: "我姑且不说。", note: "“姑且”表示暂时，不能和“永远”一起用。" }
    },
    {
      name: "乃至",
      pattern: "A(、B)，乃至 C",
      explain: "书面语，表示范围扩大到更大或更重要的C。",
      examples: [
        { zh: "这项技术影响了中国乃至全世界。", pinyin: "Zhè xiàng jìshù yǐngxiǎng le Zhōngguó nǎizhì quán shìjiè.", en: "This technology has influenced China and even the whole world." },
        { zh: "这件事关系到个人、家庭乃至社会。", pinyin: "Zhè jiàn shì guānxi dào gèrén, jiātíng nǎizhì shèhuì.", en: "This matters to individuals, families, and even society." }
      ],
      mistake: { wrong: "他影响了全世界乃至中国。", right: "他影响了中国乃至全世界。", note: "“乃至”后面是范围更大或程度更深的事物。" }
    }
  ]
};
