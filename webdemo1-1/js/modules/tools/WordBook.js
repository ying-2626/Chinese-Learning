// 单词本：选一本 HSK 单词书，每天学新词、按间隔复习、做测验；“单词本”页按类别查看单词。词表见 data/hsk。
class WordBookTool {
    static GOALS = [10, 20, 30, 50];
    // 第 n 级记住后隔几天再复习；忘了回到第 1 级（明天再复习）。
    static INTERVALS = [0, 1, 2, 4, 7, 15, 30];
    static QUIZ_SIZE = 10;
    static LISTS = [
        { id: 'all', name: '全部单词', icon: 'ph-list-bullets' },
        { id: 'learned', name: '已学词', icon: 'ph-check-square' },
        { id: 'wrong', name: '生词 / 错词本', icon: 'ph-x-square' },
        { id: 'saved', name: '收藏夹', icon: 'ph-star' },
        { id: 'known', name: '认识（简单词）', icon: 'ph-seal-check' }
    ];
    static PAGE = 100;
    static books = new Map();

    static day(offset = 0, from = new Date()) {
        const date = new Date(from.getFullYear(), from.getMonth(), from.getDate() + offset);
        return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    }

    static keyOf(row) {
        return row.word + '|' + row.pinyin;
    }

    // 复习结果：记得升一级并按间隔推后，忘了回到第 1 级并记一次错。
    static review(entry, remembered, now = new Date()) {
        const last = WordBookTool.INTERVALS.length - 1;
        const box = remembered ? Math.min((entry.box || 0) + 1, last) : 1;
        return { ...entry, known: false, box, due: WordBookTool.day(WordBookTool.INTERVALS[box], now), miss: (entry.miss || 0) + (remembered ? 0 : 1) };
    }

    static isLearned(entry) {
        return entry.known || entry.box >= 1;
    }

    static isWrong(entry) {
        return !entry.known && entry.miss > 0 && entry.box < WordBookTool.INTERVALS.length - 1;
    }

    static loadBook(id) {
        if (!WordBookTool.books.has(id)) {
            const request = fetch(`data/hsk/hsk-${id}.json`).then(response => {
                if (!response.ok) throw new Error('词表加载失败，请刷新后重试');
                return response.json();
            }).then(rows => rows.map(([word, pinyin, meaning]) => ({ word, pinyin, meaning, book: id })));
            request.catch(() => WordBookTool.books.delete(id));
            WordBookTool.books.set(id, request);
        }
        return WordBookTool.books.get(id);
    }

    constructor(root) {
        this.root = root;
        this.session = null;
        root.innerHTML = `
            <div class="tl-tabs" role="tablist">
                <button type="button" role="tab" data-tab="study">背单词</button>
                <button type="button" role="tab" data-tab="lists">单词本</button>
            </div>
            <div class="tl-panel wb-stage" data-pane="study"></div>
            <div class="wb-lists" data-pane="lists" hidden></div>
            <p class="wb-credit">词表：HSK 3.0 大纲；英文释义来自 CC-CEDICT</p>`;
        this.stage = root.querySelector('.wb-stage');
        this.listsEl = root.querySelector('.wb-lists');
        root.querySelectorAll('[role="tab"]').forEach(tab => tab.addEventListener('click', () => this.switchTab(tab.dataset.tab)));
        // 列表概览里的数量随收藏变化；正在看某个列表时不打断。
        document.addEventListener('wordbook:change', () => { if (this.tab === 'lists' && !this.listView) this.renderLists(); });
        this.switchTab('study');
    }

    onShow() {
        if (!this.session) this.switchTab(this.tab);
    }

    // ---- 进度存储 ----

    load() {
        try {
            const state = JSON.parse(localStorage.getItem(ToolKit.userKey('sdl.wordplan')) || 'null');
            if (state && typeof state.words === 'object') return state;
        } catch (_) { /* 损坏的数据当作没有进度 */ }
        return { book: '1', goal: 10, words: {}, day: '', learnedToday: 0 };
    }

    save(state) {
        localStorage.setItem(ToolKit.userKey('sdl.wordplan'), JSON.stringify(state));
    }

    learnedToday(state) {
        return state.day === WordBookTool.day() ? state.learnedToday : 0;
    }

    // ---- 页面切换 ----

    switchTab(name) {
        this.tab = name;
        this.session = null;
        this.root.querySelectorAll('[role="tab"]').forEach(tab => tab.setAttribute('aria-selected', String(tab.dataset.tab === name)));
        this.root.querySelectorAll('[data-pane]').forEach(pane => { pane.hidden = pane.dataset.pane !== name; });
        if (name === 'study') this.renderHome();
        else this.renderLists();
    }

    status(message) {
        const status = this.root.querySelector(`[data-pane="${this.tab}"] .tl-status`);
        if (status) ToolKit.showError(status, new Error(message));
    }

    async renderHome() {
        const state = this.load();
        let rows;
        try {
            rows = await WordBookTool.loadBook(state.book);
        } catch (error) {
            this.stage.innerHTML = '<p class="tl-status" role="status"></p>';
            ToolKit.showError(this.stage.querySelector('.tl-status'), error);
            return;
        }
        if (this.tab !== 'study' || this.session) return;
        const entries = rows.map(row => state.words[WordBookTool.keyOf(row)]).filter(Boolean);
        const learned = entries.filter(WordBookTool.isLearned).length;
        const remaining = rows.length - learned;
        const todo = Math.min(Math.max(state.goal - this.learnedToday(state), 0), remaining);
        const due = this.dueQueue(state).length;
        this.stage.innerHTML = `
            <div class="wb-book">
                <span><small>当前单词书</small><b></b></span>
                <button type="button" class="tl-ghost" data-act="books">换书</button>
            </div>
            <div class="wb-today"><b>${todo}</b><span>今日待学</span></div>
            <dl class="wb-stats">
                <div><dt>累计学词</dt><dd>${learned}<small> / ${rows.length}</small></dd></div>
                <div><dt>待复习</dt><dd>${due}</dd></div>
                <div><dt>剩余天数</dt><dd>${Math.ceil(remaining / state.goal)}</dd></div>
            </dl>
            <div class="wb-goal"><span>每天学</span><div class="tl-chips"></div></div>
            <div class="wb-start">
                <button type="button" class="tl-primary" data-act="learn">${todo ? '开始学新词' : remaining ? '再学一组' : '这本已学完'}</button>
                <button type="button" class="tl-ghost" data-act="review">复习${due ? ' ' + due : ''}</button>
                <button type="button" class="tl-ghost" data-act="quiz">测验</button>
            </div>
            <p class="tl-status" role="status"></p>`;
        this.stage.querySelector('.wb-book b').textContent = `${ToolKit.levelLabel(state.book)} · ${rows.length} 词`;
        ToolKit.chips(this.stage.querySelector('.wb-goal .tl-chips'), WordBookTool.GOALS.map(goal => ({ value: goal, label: goal + ' 个' })), state.goal, goal => {
            this.save({ ...this.load(), goal });
            this.renderHome();
        });
        this.stage.querySelector('[data-act="learn"]').disabled = !remaining;
        this.stage.querySelector('[data-act="books"]').addEventListener('click', () => this.renderBooks());
        this.stage.querySelector('[data-act="learn"]').addEventListener('click', () => this.startLearn(rows, todo || Math.min(state.goal, remaining)));
        this.stage.querySelector('[data-act="review"]').addEventListener('click', () => this.startReview());
        this.stage.querySelector('[data-act="quiz"]').addEventListener('click', () => this.startQuiz(rows));
    }

    renderBooks() {
        const state = this.load();
        const learnedIn = id => Object.values(state.words).filter(entry => entry.book === id && WordBookTool.isLearned(entry)).length;
        this.stage.innerHTML = '<div class="wb-session-head"><b>选择单词书</b><button type="button" class="tl-ghost" data-act="back">返回</button></div><div class="wb-books"></div>';
        const list = this.stage.querySelector('.wb-books');
        ToolKit.LEVELS.forEach(level => {
            const button = document.createElement('button');
            button.type = 'button';
            button.setAttribute('aria-pressed', String(level.id === state.book));
            button.innerHTML = '<strong></strong><small></small>';
            button.querySelector('strong').textContent = level.label;
            const learned = learnedIn(level.id);
            button.querySelector('small').textContent = learned ? `已学 ${learned} 词` : '未开始';
            button.addEventListener('click', () => {
                this.save({ ...this.load(), book: level.id });
                this.renderHome();
            });
            list.append(button);
        });
        this.stage.querySelector('[data-act="back"]').addEventListener('click', () => this.renderHome());
    }

    // ---- 学新词 / 复习 / 测验 ----

    dueQueue(state) {
        const today = WordBookTool.day();
        const due = Object.values(state.words).filter(entry => !entry.known && entry.box >= 1 && entry.due <= today);
        // 阅读家、翻译等收藏但还没背过的词也一起复习。
        const tracked = new Set(Object.values(state.words).map(entry => entry.word));
        const saved = ToolKit.loadWords().filter(item => !tracked.has(item.word))
            .map(item => ({ word: item.word, pinyin: item.pinyin || '', meaning: item.meaning || '', book: item.level || '', box: 0, miss: 0 }));
        return [...due, ...saved];
    }

    startLearn(rows, count) {
        const state = this.load();
        const fresh = rows.filter(row => !state.words[WordBookTool.keyOf(row)]).slice(0, count);
        if (!fresh.length) return;
        this.session = { kind: 'learn', title: '学新词', queue: fresh, index: 0 };
        this.renderCard();
    }

    startReview() {
        const queue = this.dueQueue(this.load()).sort(() => Math.random() - 0.5);
        if (!queue.length) {
            this.status('今天没有要复习的词');
            return;
        }
        this.session = { kind: 'review', title: '复习', queue, index: 0 };
        this.renderCard();
    }

    startQuiz(rows) {
        const learned = Object.values(this.load().words).filter(entry => entry.book === rows[0]?.book && WordBookTool.isLearned(entry));
        if (learned.length < 4) {
            this.status('先学几个新词再来测验');
            return;
        }
        // 优先考还没完全掌握的词。
        const pool = learned.sort((a, b) => (a.known - b.known) || ((a.box || 0) - (b.box || 0)) || Math.random() - 0.5);
        const queue = pool.slice(0, WordBookTool.QUIZ_SIZE).sort(() => Math.random() - 0.5).map(entry => {
            const others = rows.filter(row => row.meaning !== entry.meaning).sort(() => Math.random() - 0.5).slice(0, 3);
            const options = [...others.map(row => row.meaning), entry.meaning].sort(() => Math.random() - 0.5);
            return { ...entry, options };
        });
        this.session = { kind: 'quiz', title: '测验', queue, index: 0, correct: 0 };
        this.renderCard();
    }

    update(entry, change) {
        const state = this.load();
        const key = WordBookTool.keyOf(entry);
        const base = { word: entry.word, pinyin: entry.pinyin, meaning: entry.meaning, book: entry.book, box: 0, miss: 0, ...state.words[key] };
        state.words[key] = change(base);
        if (this.session?.kind === 'learn' && !this.session.counted?.has(key)) {
            (this.session.counted ||= new Set()).add(key);
            state.learnedToday = this.learnedToday(state) + 1;
            state.day = WordBookTool.day();
        }
        this.save(state);
    }

    renderCard(answer = null) {
        const session = this.session;
        const entry = session.queue[session.index];
        if (!entry) return this.renderDone();
        this.stage.innerHTML = `
            <div class="wb-session-head">
                <b>${session.title}</b><span>${session.index + 1} / ${session.queue.length}</span>
                <button type="button" class="tl-ghost" data-act="end">结束</button>
            </div>
            <div class="wb-flash">
                <div class="wb-word-line"><b></b><button type="button" class="wb-say" aria-label="发音"><i class="ph ph-speaker-high" aria-hidden="true"></i></button></div>
                <div class="wb-back" ${answer ? '' : 'hidden'}><i></i><p class="wb-mean"></p></div>
                <div class="wb-options" ${session.kind === 'quiz' ? '' : 'hidden'}></div>
            </div>
            <div class="wb-flash-actions"></div>
            <p class="tl-status" role="status"></p>`;
        this.stage.querySelector('.wb-word-line b').textContent = entry.word;
        this.stage.querySelector('.wb-back i').textContent = entry.pinyin;
        this.stage.querySelector('.wb-back .wb-mean').textContent = entry.meaning;
        this.stage.querySelector('.wb-say').addEventListener('click', () => this.say(entry.word));
        this.stage.querySelector('[data-act="end"]').addEventListener('click', () => this.switchTab('study'));
        const actions = this.stage.querySelector('.wb-flash-actions');
        const button = (label, primary, onClick) => {
            const item = document.createElement('button');
            item.type = 'button';
            item.className = primary ? 'tl-primary' : 'tl-ghost';
            item.textContent = label;
            item.addEventListener('click', onClick);
            actions.append(item);
        };
        const next = () => { session.index++; this.renderCard(); };

        if (session.kind === 'quiz') return this.renderOptions(entry, answer, next);
        if (!answer) {
            const [no, yes] = session.kind === 'learn' ? ['不认识', '认识'] : ['忘了', '记得'];
            button(no, false, () => this.answer(entry, false));
            button(yes, true, () => this.answer(entry, true));
            return;
        }
        this.renderSaveToggle(entry);
        if (session.kind === 'learn' && answer === 'yes') {
            button('记错了', false, () => this.answer(entry, false));
        }
        button(session.index + 1 < session.queue.length ? '下一个' : '完成', true, next);
    }

    answer(entry, remembered) {
        if (this.session.kind === 'learn') {
            // 新词点“认识”算简单词，以后不再安排；不认识进入复习，明天再见。
            this.update(entry, base => remembered ? { ...base, known: true } : WordBookTool.review({ ...base, box: 0 }, false));
        } else {
            this.update(entry, base => WordBookTool.review(base, remembered));
        }
        this.renderCard(remembered ? 'yes' : 'no');
    }

    renderOptions(entry, answer, next) {
        const box = this.stage.querySelector('.wb-options');
        entry.options.forEach(option => {
            const item = document.createElement('button');
            item.type = 'button';
            item.textContent = option;
            if (answer) {
                item.disabled = true;
                if (option === entry.meaning) item.dataset.result = 'right';
                else if (option === answer) item.dataset.result = 'wrong';
            }
            item.addEventListener('click', () => {
                const right = option === entry.meaning;
                if (right) this.session.correct++;
                else this.update(entry, base => WordBookTool.review(base, false));
                this.renderCard(option);
            });
            box.append(item);
        });
        if (answer) {
            this.stage.querySelector('.wb-back').hidden = false;
            this.stage.querySelector('.wb-back .wb-mean').hidden = true;
            this.renderSaveToggle(entry);
            const go = document.createElement('button');
            go.type = 'button';
            go.className = 'tl-primary';
            go.textContent = this.session.index + 1 < this.session.queue.length ? '下一题' : '看结果';
            go.addEventListener('click', next);
            this.stage.querySelector('.wb-flash-actions').append(go);
        }
    }

    renderSaveToggle(entry) {
        const save = document.createElement('button');
        save.type = 'button';
        save.className = 'tl-save';
        const sync = () => {
            const saved = ToolKit.hasWord(entry.word);
            save.textContent = saved ? '已收藏' : '收藏';
            save.setAttribute('aria-pressed', String(saved));
        };
        sync();
        save.addEventListener('click', () => {
            ToolKit.toggleWord({ word: entry.word, pinyin: entry.pinyin, meaning: entry.meaning, level: entry.book, source: '单词本' });
            sync();
        });
        this.stage.querySelector('.wb-back').append(save);
    }

    renderDone() {
        const session = this.session;
        const message = session.kind === 'quiz'
            ? `答对 ${session.correct} / ${session.queue.length}`
            : session.kind === 'learn' ? `学完 ${session.queue.length} 个新词` : `复习了 ${session.queue.length} 个词`;
        this.stage.innerHTML = '<div class="wb-done"><p></p><button type="button" class="tl-primary">返回</button></div>';
        this.stage.querySelector('p').textContent = message;
        this.stage.querySelector('button').addEventListener('click', () => this.switchTab('study'));
        this.session = null;
    }

    async say(text) {
        try {
            await ToolKit.speak(text);
        } catch (error) {
            this.status(error.message);
        }
    }

    // ---- 单词本列表 ----

    async listRows(id) {
        const state = this.load();
        const entries = Object.values(state.words);
        if (id === 'all') return WordBookTool.loadBook(state.book);
        if (id === 'saved') return ToolKit.loadWords().map(item => ({ word: item.word, pinyin: item.pinyin || '', meaning: item.meaning || '', book: item.level || '' }));
        if (id === 'learned') return entries.filter(entry => !entry.known && entry.box >= 1);
        if (id === 'wrong') return entries.filter(WordBookTool.isWrong);
        return entries.filter(entry => entry.known);
    }

    async renderLists() {
        this.listView = null;
        const state = this.load();
        this.listsEl.innerHTML = '<div class="wb-list-cards"></div><p class="tl-status" role="status"></p>';
        const cards = this.listsEl.querySelector('.wb-list-cards');
        for (const list of WordBookTool.LISTS) {
            const card = document.createElement('button');
            card.type = 'button';
            card.className = 'wb-list-card';
            card.innerHTML = `<i class="ph ${list.icon}" aria-hidden="true"></i><strong></strong><small></small><i class="ph ph-caret-right" aria-hidden="true"></i>`;
            card.querySelector('strong').textContent = list.name;
            card.addEventListener('click', () => this.renderList(list));
            cards.append(card);
            this.listRows(list.id).then(rows => {
                card.querySelector('small').textContent = list.id === 'all' ? `${ToolKit.levelLabel(state.book)} · ${rows.length}` : String(rows.length);
            }).catch(() => {});
        }
    }

    async renderList(list) {
        let rows;
        try {
            rows = await this.listRows(list.id);
        } catch (error) {
            this.status(error.message);
            return;
        }
        this.listView = list;
        this.listsEl.innerHTML = `
            <div class="tl-panel">
                <div class="wb-session-head"><b></b><span class="wb-total"></span><button type="button" class="tl-ghost" data-act="back">返回</button></div>
                <input class="wb-search" type="search" placeholder="搜索汉字、拼音或释义" aria-label="搜索单词">
                <ul class="wb-rows"></ul>
                <button type="button" class="tl-ghost wb-more" hidden>加载更多</button>
                <p class="tl-status" role="status"></p>
            </div>`;
        this.listsEl.querySelector('.wb-session-head b').textContent = list.name;
        this.listsEl.querySelector('[data-act="back"]').addEventListener('click', () => this.renderLists());
        const search = this.listsEl.querySelector('.wb-search');
        const more = this.listsEl.querySelector('.wb-more');
        let shown = 0;
        let filtered = rows;
        const plain = text => text.normalize('NFD').replace(/[\u0300-\u036f\s]/g, '').toLowerCase();
        const draw = (reset) => {
            const ul = this.listsEl.querySelector('.wb-rows');
            if (reset) { ul.replaceChildren(); shown = 0; }
            const page = filtered.slice(shown, shown + WordBookTool.PAGE);
            shown += page.length;
            ul.append(...page.map(row => this.renderRow(row)));
            if (!filtered.length) ul.innerHTML = '<li class="wb-none">还没有单词</li>';
            this.listsEl.querySelector('.wb-total').textContent = String(filtered.length);
            more.hidden = shown >= filtered.length;
        };
        search.addEventListener('input', () => {
            const query = plain(search.value);
            filtered = query ? rows.filter(row => row.word.includes(search.value.trim()) || plain(row.pinyin).includes(query) || row.meaning.toLowerCase().includes(query)) : rows;
            draw(true);
        });
        more.addEventListener('click', () => draw(false));
        draw(true);
    }

    renderRow(row) {
        const item = document.createElement('li');
        item.innerHTML = '<span class="wb-word"><b></b><i></i></span><span class="wb-row-mean"></span><button type="button" class="wb-say" aria-label="发音"><i class="ph ph-speaker-high" aria-hidden="true"></i></button><button type="button" class="wb-star"><i class="ph ph-star" aria-hidden="true"></i></button>';
        item.querySelector('b').textContent = row.word;
        item.querySelector('.wb-word i').textContent = row.pinyin;
        item.querySelector('.wb-row-mean').textContent = row.meaning;
        item.querySelector('.wb-say').addEventListener('click', () => this.say(row.word));
        const star = item.querySelector('.wb-star');
        const sync = () => {
            const saved = ToolKit.hasWord(row.word);
            star.setAttribute('aria-pressed', String(saved));
            star.setAttribute('aria-label', saved ? '取消收藏' : '收藏');
        };
        sync();
        star.addEventListener('click', event => {
            event.stopPropagation();
            ToolKit.toggleWord({ word: row.word, pinyin: row.pinyin, meaning: row.meaning, level: row.book, source: '单词本' });
            sync();
        });
        return item;
    }
}

if (typeof window !== 'undefined') window.WordBookTool = WordBookTool;
if (typeof module !== 'undefined' && module.exports) module.exports = WordBookTool;
