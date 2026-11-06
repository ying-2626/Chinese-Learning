// 阅读家: pick an HSK level, then read a library article or an AI-generated one in the same reader.
class ReadingTool {
    // Target body length per level, in Chinese characters.
    static LENGTH = { '1': 80, '2': 150, '3': 250, '4': 400, '5': 600, '6': 800, '7-9': 1000 };

    constructor(root) {
        this.level = '3';
        this.topic = ToolKit.TOPICS[0];
        this.request = 0;
        this.article = null;
        root.innerHTML = `
            <div class="rd-layout">
                <nav class="tl-panel rd-levels" aria-label="难度"></nav>
                <div class="rd-main">
                    <div class="tl-panel rd-pick">
                        <div class="tl-chips rd-topics"></div>
                        <button type="button" class="tl-primary rd-go">生成短文</button>
                    </div>
                    <div class="rd-library"></div>
                    <article class="tl-panel rd-reader">
                        <div class="sp-empty rd-empty"><img src="SVG/阅读.svg" alt=""></div>
                        <div class="rd-doc" hidden>
                            <p class="rd-meta"></p>
                            <h3 class="rd-title"></h3>
                            <div class="rd-body"></div>
                            <section class="rd-words" hidden><h4>生词</h4><ul></ul></section>
                            <section class="rd-questions" hidden><h4>想一想</h4><ol></ol></section>
                        </div>
                        <div class="tl-actions">
                            <span class="tl-status" role="status"></span>
                            <button type="button" class="tl-ghost rd-practice" hidden>练朗读</button>
                        </div>
                    </article>
                </div>
            </div>`;
        const $ = selector => root.querySelector(selector);
        this.root = root;
        this.levelsEl = $('.rd-levels');
        this.libraryEl = $('.rd-library');
        this.goBtn = $('.rd-go');
        this.status = $('.tl-status');
        this.practiceBtn = $('.rd-practice');

        ToolKit.LEVELS.forEach(level => {
            const button = document.createElement('button');
            button.type = 'button';
            button.dataset.level = level.id;
            button.innerHTML = '<strong></strong><small></small>';
            button.querySelector('strong').textContent = level.label;
            button.querySelector('small').textContent = `累计 ${level.words} 词`;
            button.addEventListener('click', () => this.selectLevel(level.id));
            this.levelsEl.append(button);
        });
        ToolKit.chips($('.rd-topics'), ToolKit.TOPICS.map(topic => ({ value: topic, label: topic })), this.topic, value => { this.topic = value; });
        this.goBtn.addEventListener('click', () => this.generate());
        this.practiceBtn.addEventListener('click', () => ToolKit.practice(this.article.body.join('\n')));
        document.addEventListener('wordbook:change', () => this.syncSaved());
        this.selectLevel(this.level);
    }

    selectLevel(id) {
        this.level = id;
        this.levelsEl.querySelectorAll('button').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.level === id)));
        this.renderLibrary();
    }

    renderLibrary() {
        const items = window.READING_LIBRARY?.[this.level] || [];
        this.libraryEl.replaceChildren();
        this.libraryEl.hidden = !items.length;
        items.forEach(item => {
            const card = document.createElement('button');
            card.type = 'button';
            card.className = 'rd-item';
            card.innerHTML = '<strong></strong><small></small>';
            card.querySelector('strong').textContent = item.title;
            card.querySelector('small').textContent = item.topic || '';
            card.addEventListener('click', () => this.show({ ...item, level: this.level }));
            this.libraryEl.append(card);
        });
    }

    buildPrompt() {
        const level = ToolKit.levelLabel(this.level);
        return `请为正在学中文的外国学生写一篇原创中文短文。\n难度：${level}，只使用 ${level} 及以下的词汇和语法\n` +
            `主题：${this.topic}\n正文长度：约 ${ReadingTool.LENGTH[this.level]} 字\n` +
            '严格按以下格式输出，不要使用 markdown 符号，不要输出其他内容：\n' +
            '标题：（标题）\n正文：\n（正文，每段一行）\n生词：\n（选 4 到 8 个本文中稍难的词，每行一个，格式：词语|带声调拼音|英文释义）\n' +
            '问题：\n（2 到 3 个阅读理解问题，每行一个，不写答案）';
    }

    parse(answer) {
        const sections = { 标题: [], 正文: [], 生词: [], 问题: [] };
        let current = '正文';
        answer.split('\n').forEach(raw => {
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
            questions: sections.问题.map(line => line.replace(/^\d+[.、)]\s*/, '')),
            topic: this.topic,
            level: this.level
        };
    }

    async generate() {
        const request = ++this.request;
        this.status.textContent = '';
        try {
            const answer = await ToolKit.setBusy(this.goBtn, '生成中…', () => ToolKit.ask(this.buildPrompt()));
            if (request !== this.request) return;
            const article = this.parse(answer);
            if (!article.body.length) throw new Error('短文格式异常，请重试');
            this.show(article);
        } catch (error) {
            if (request === this.request) ToolKit.showError(this.status, error);
        }
    }

    show(article) {
        this.article = article;
        const $ = selector => this.root.querySelector(selector);
        const count = article.body.join('').replace(/\s/g, '').length;
        $('.rd-meta').textContent = [ToolKit.levelLabel(article.level), article.topic, `${count} 字`].filter(Boolean).join(' · ');
        $('.rd-title').textContent = article.title;
        $('.rd-body').replaceChildren(...article.body.map(text => Object.assign(document.createElement('p'), { textContent: text })));
        // 正文里点词或划选即可查词、收藏到单词本。
        this.picker ||= new WordPicker($('.rd-body'), '阅读家');
        this.picker.wrap($('.rd-body').querySelectorAll('p'));

        const list = $('.rd-words ul');
        list.replaceChildren(...(article.words || []).map(entry => {
            const item = document.createElement('li');
            item.innerHTML = '<span class="rd-word"><b></b><i></i></span><span class="rd-mean"></span><button type="button" class="tl-save"></button>';
            item.querySelector('b').textContent = entry.word;
            item.querySelector('i').textContent = entry.pinyin || '';
            item.querySelector('.rd-mean').textContent = entry.meaning || '';
            const save = item.querySelector('button');
            save.dataset.word = entry.word;
            save.addEventListener('click', () => ToolKit.toggleWord({ ...entry, level: article.level, source: '阅读家' }));
            return item;
        }));
        $('.rd-words').hidden = !list.children.length;
        $('.rd-questions ol').replaceChildren(...(article.questions || []).map(text => Object.assign(document.createElement('li'), { textContent: text })));
        $('.rd-questions').hidden = !(article.questions || []).length;

        $('.rd-doc').hidden = false;
        $('.rd-empty').hidden = true;
        this.practiceBtn.hidden = false;
        this.syncSaved();
    }

    syncSaved() {
        this.root.querySelectorAll('.tl-save').forEach(button => {
            const saved = ToolKit.hasWord(button.dataset.word);
            button.textContent = saved ? '已收藏' : '收藏';
            button.setAttribute('aria-pressed', String(saved));
        });
    }
}

if (typeof window !== 'undefined') window.ReadingTool = ReadingTool;
