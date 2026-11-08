// 阅读家：和阅读家对话（要一篇短文、问生词、回答阅读题），短文以卡片形式出现在对话里。
// HSK 等级在右上角的小下拉里选；主题是输入框上方的推荐按钮；精选短文放在开场消息里，点一下就打开。
// 约定：回答里包含短文时，用【短文】标记开始，后面按“标题/正文/生词/问题”输出。
class ReadingTool {
    // 每个等级的正文目标长度（汉字数）。
    static LENGTH = { '1': 80, '2': 150, '3': 250, '4': 400, '5': 600, '6': 800, '7-9': 1000 };
    static MARK = '【短文】';

    // 按“标题/正文/生词/问题”分段，未标注的行归到上一段。
    static parse(text) {
        const sections = { 标题: [], 正文: [], 生词: [], 问题: [] };
        let current = '正文';
        String(text).split('\n').forEach(raw => {
            const line = raw.replace(/^[#*\s]+|\*+$/g, '').trim();
            if (!line) return;
            const head = line.match(/^(标题|正文|生词|问题)(?:[:：]\s*(.*))?$/);
            if (head) {
                current = head[1];
                if (head[2]) sections[current].push(head[2]);
            } else {
                sections[current].push(line);
            }
        });
        return {
            title: sections.标题[0] || sections.正文.shift() || '',
            body: sections.正文,
            words: ToolKit.parseWords(sections.生词.join('\n')),
            questions: sections.问题.map(line => line.replace(/^\d+[.、)]\s*/, ''))
        };
    }

    // 拆成对话里的回复和短文：{ text, article }。
    static split(answer) {
        const index = answer.indexOf(ReadingTool.MARK);
        if (index < 0) return { text: answer, article: null };
        const head = answer.slice(index + ReadingTool.MARK.length);
        const meta = head.match(/^\s*\[([^\]|]*)\|([^\]]*)\]/); // 精选短文带上 [等级|主题]
        const article = ReadingTool.parse(meta ? head.slice(meta[0].length) : head);
        if (meta) Object.assign(article, { level: meta[1], topic: meta[2] });
        return { text: answer.slice(0, index).trim(), article: article.body.length ? article : null };
    }

    // 精选短文写成和模型输出相同的格式，放进对话后刷新也能还原，模型也能看到原文。
    static libraryContent(item, level) {
        const words = (item.words || []).map(entry => [entry.word, entry.pinyin || '', entry.meaning || ''].join('|'));
        return `${ReadingTool.MARK}[${level}|${item.topic || ''}]\n标题：${item.title}\n正文：\n${item.body.join('\n')}\n` +
            (words.length ? `生词：\n${words.join('\n')}\n` : '') +
            ((item.questions || []).length ? `问题：\n${item.questions.join('\n')}` : '');
    }

    constructor(root) {
        this.level = '3';
        this.library = ToolKit.el('div', 'rd-library');
        root.innerHTML = '<section class="rd-chat"></section>';
        this.chat = new AgentChat(root.querySelector('.rd-chat'), {
            key: 'reading',
            name: '阅读家',
            greeting: '你好，我是阅读家。说一个主题，我按你的 HSK 等级写一篇短文；读完可以问我生词，或者把阅读题的答案发给我。也可以先读一篇精选短文：',
            greetingExtra: () => this.library,
            placeholder: '想读什么？比如：写一篇关于春节的短文',
            suggestions: this.suggestions(),
            system: () => this.system(),
            onReply: answer => this.receive(answer),
            marker: /【短文】/,
            markerLabel: () => '正在写短文…'
        });
        this.chat.tools.append(ToolKit.levelSelect('我的水平', this.level, value => { this.level = value; this.renderLibrary(); }));
        this.renderLibrary();
        document.addEventListener('wordbook:change', () => this.syncSaved());
    }

    onShow() { this.chat.resize(); this.chat.input.focus(); }

    suggestions() {
        return [
            ...['日常生活', '旅行出行', '美食', '节日文化'].map(topic => ({ label: topic, prompt: `请写一篇关于「${topic}」的短文。` })),
            { label: '随便来一篇', prompt: '请随便选一个有意思的主题，写一篇短文。' },
            { label: '解释难词', prompt: '请把上一篇短文里最难的三个词讲给我听，每个词给一个例句。' }
        ];
    }

    system() {
        const level = ToolKit.levelLabel(this.level);
        return `你是「声达聆」的阅读家，给 ${level} 水平的外国学生写中文短文、讲解阅读。用简单的简体中文交流，词汇和句式控制在 ${level} 及以下。\n` +
            '回答格式约定（不要使用 markdown 符号）：\n' +
            `1. 写短文时：先用一句话回复学生，然后另起一行写【短文】，再按“标题：”“正文：（正文约 ${ReadingTool.LENGTH[this.level]} 字，每段一行）”` +
            '“生词：（选 4 到 8 个文中稍难的词，每行一个，格式：词语|带声调拼音|英文释义）”“问题：（2 到 3 个阅读理解问题，每行一个，不写答案）”输出。\n' +
            '2. 学生回答阅读题、问生词或句子时：正常回答，先肯定再纠正，必要时给拼音和例句，不要出现【短文】。\n' +
            '学生要求换主题、改难度或改长短时，写一篇完整的新短文。';
    }

    renderLibrary() {
        const items = window.READING_LIBRARY?.[this.level] || [];
        this.library.replaceChildren(...items.map(item => {
            const chip = ToolKit.el('button', 'rd-pick');
            chip.type = 'button';
            chip.append(ToolKit.el('strong', '', item.title), ToolKit.el('small', '', item.topic || ''));
            chip.addEventListener('click', () => this.chat.post(ReadingTool.libraryContent(item, this.level), { label: `短文：${item.title}` }));
            return chip;
        }));
        this.library.hidden = !items.length;
    }

    receive(answer) {
        const { text, article } = ReadingTool.split(answer);
        if (!article) return { text: answer };
        return { text, extra: this.card({ level: this.level, ...article }) };
    }

    card(article) {
        const count = article.body.join('').replace(/\s/g, '').length;
        const body = ToolKit.el('div', 'ag-doc-body rd-body');
        body.replaceChildren(...article.body.map(line => ToolKit.el('p', 'ag-readable', line)));
        const parts = [
            ToolKit.el('p', 'ag-card-kind', ['短文', ToolKit.levelLabel(article.level), article.topic, `${count} 字`].filter(Boolean).join(' · ')),
            ToolKit.el('h3', 'ag-doc-title', article.title || '短文'),
            body
        ];
        if (article.words.length) {
            const list = ToolKit.el('ul', 'rd-words');
            list.replaceChildren(...article.words.map(entry => {
                const item = document.createElement('li');
                const word = ToolKit.el('span', 'rd-word');
                word.append(ToolKit.el('b', '', entry.word), ToolKit.el('i', '', entry.pinyin || ''));
                const save = ToolKit.el('button', 'tl-save rd-save');
                save.type = 'button';
                save.dataset.word = entry.word;
                save.addEventListener('click', () => ToolKit.toggleWord({ ...entry, level: article.level, source: '阅读家' }));
                item.append(word, ToolKit.el('span', 'rd-mean', entry.meaning || ''), save);
                return item;
            }));
            parts.push(ToolKit.el('h4', '', '生词'), list);
        }
        if (article.questions.length) {
            const list = ToolKit.el('ol', 'rd-questions');
            list.replaceChildren(...article.questions.map(question => ToolKit.el('li', '', question)));
            parts.push(ToolKit.el('h4', '', '想一想'), list);
        }
        const text = article.body.join('\n');
        const card = ToolKit.card('rd-card', parts, [
            { label: '朗读', onClick: button => ToolKit.readAloud(`${article.title}。\n${text}`, button) },
            { label: '练朗读', onClick: () => ToolKit.practice(text) },
            { label: '复制', onClick: button => ToolKit.copy(`${article.title}\n\n${text}`, button) },
            ...(article.questions.length ? [{ label: '我来回答问题', onClick: () => { this.chat.input.value = '我的答案：\n1. '; this.chat.fit(); this.chat.input.focus(); } }] : [])
        ]);
        this.syncSaved(card);
        return card;
    }

    syncSaved(scope = this.chat?.log) {
        scope?.querySelectorAll('.rd-save').forEach(button => {
            const saved = ToolKit.hasWord(button.dataset.word);
            button.textContent = saved ? '已收藏' : '收藏';
            button.setAttribute('aria-pressed', String(saved));
        });
    }
}

if (typeof window !== 'undefined') window.ReadingTool = ReadingTool;
if (typeof module !== 'undefined' && module.exports) module.exports = ReadingTool;
