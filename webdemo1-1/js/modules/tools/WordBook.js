// 单词本：参考多邻国的学习方式。选一本 HSK 单词书 → 每天一个「今日学习」：先复习到期的词，再学新词；
// 每个词都会以不同题型出现（看词选义、听音选词、看义选词、选拼音），答错的词在这一轮末尾再练一次。
// 首页有今日目标进度环、连续学习天数、本周打卡和单元路径；「单词本」页按类别查看单词和掌握程度。词表见 data/hsk。
class WordBookTool {
    static GOALS = [10, 20, 30, 50];
    // 第 n 级记住后隔几天再复习；忘了回到第 1 级（明天再复习）。
    static INTERVALS = [0, 1, 2, 4, 7, 15, 30];
    static QUIZ_SIZE = 10;
    static REVIEW_LIMIT = 30;   // 一次最多复习的词数，避免积压太多时一轮太长
    static UNIT = 20;           // 单元路径里每个单元的词数
    static LISTS = [
        { id: 'all', name: '全部单词', icon: 'ph-books', tone: 'blue' },
        { id: 'learned', name: '已学词', icon: 'ph-check-circle', tone: 'green' },
        { id: 'wrong', name: '生词 / 错词本', icon: 'ph-x-circle', tone: 'red' },
        { id: 'saved', name: '收藏夹', icon: 'ph-star', tone: 'amber' },
        { id: 'known', name: '认识（简单词）', icon: 'ph-seal-check', tone: 'violet' }
    ];
    static TYPES = ['meaning', 'listen', 'word', 'pinyin'];
    static PRAISE = ['答对了！', '太棒了！', '完全正确！', '很好！', '继续保持！'];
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

    // 掌握程度 0–4：简单词算满格；其余按复习等级。
    static strength(entry) {
        if (!entry) return 0;
        if (entry.known) return 4;
        return Math.min(4, Math.ceil((entry.box || 0) * 4 / (WordBookTool.INTERVALS.length - 1)));
    }

    // 连续学习天数：今天学过就算今天，昨天学过就接着算，断了从 1 开始。
    static streak(state, now = new Date()) {
        const today = WordBookTool.day(0, now), yesterday = WordBookTool.day(-1, now);
        const streak = state.streak || { count: 0, last: '' };
        if (streak.last === today) return streak;
        return { count: streak.last === yesterday ? streak.count + 1 : 1, last: today };
    }

    // 当前连续天数（展示用）：最后一次学习是今天或昨天才算连续。
    static streakCount(state, now = new Date()) {
        const last = state.streak?.last;
        return last === WordBookTool.day(0, now) || last === WordBookTool.day(-1, now) ? state.streak.count : 0;
    }

    static shuffle(list, random = Math.random) {
        const copy = [...list];
        for (let i = copy.length - 1; i > 0; i--) {
            const j = Math.floor(random() * (i + 1));
            [copy[i], copy[j]] = [copy[j], copy[i]];
        }
        return copy;
    }

    // 生成一道题：answer 是正确选项，options 是 4 个互不相同的选项（干扰项来自同一本书）。
    static exercise(entry, rows, type, random = Math.random) {
        const field = { meaning: 'meaning', listen: 'word', word: 'word', pinyin: 'pinyin' }[type];
        const answer = entry[field];
        const seen = new Set([answer]);
        const others = [];
        for (const row of WordBookTool.shuffle(rows, random)) {
            const value = row[field];
            if (!value || seen.has(value) || row.word === entry.word) continue;
            seen.add(value);
            others.push(value);
            if (others.length === 3) break;
        }
        return { type, entry, answer, options: WordBookTool.shuffle([answer, ...others], random) };
    }

    // 学完一组后跟读用：去重，按顺序拼成空格分隔的词串，总字数不超过 30（读汉字模式上限）。
    static speakingSet(words, limit = 30) {
        const picked = [];
        let count = 0;
        for (const word of new Set(words.filter(Boolean))) {
            const units = [...word].filter(ch => /[\u3400-\u9fff\uf900-\ufaff]/.test(ch)).length || 1;
            if (count + units > limit) break;
            picked.push(word);
            count += units;
        }
        return picked.join(' ');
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
            <div class="wb2">
                <div class="wb2-tabs" role="tablist">
                    <button type="button" role="tab" data-tab="study"><i class="ph ph-graduation-cap" aria-hidden="true"></i>背单词</button>
                    <button type="button" role="tab" data-tab="lists"><i class="ph ph-notebook" aria-hidden="true"></i>单词本</button>
                </div>
                <div class="wb2-pane" data-pane="study"></div>
                <div class="wb2-pane" data-pane="lists" hidden></div>
                <p class="wb-credit">词表：HSK 3.0 大纲；英文释义来自 CC-CEDICT（CC BY-SA 4.0）</p>
            </div>`;
        this.stage = root.querySelector('[data-pane="study"]');
        this.listsEl = root.querySelector('[data-pane="lists"]');
        root.querySelectorAll('[role="tab"]').forEach(tab => tab.addEventListener('click', () => this.switchTab(tab.dataset.tab)));
        // 列表概览里的数量随收藏变化；正在看某个列表时不打断。
        document.addEventListener('wordbook:change', () => { if (this.tab === 'lists' && !this.listView) this.renderLists(); });
        document.addEventListener('keydown', event => this.onKey(event));
        this.switchTab('study');
    }

    onShow() {
        if (!this.session) this.switchTab(this.tab);
    }

    // ---- 进度存储 ----

    load() {
        try {
            const state = JSON.parse(localStorage.getItem(ToolKit.userKey('sdl.wordplan')) || 'null');
            if (state && state.words && typeof state.words === 'object' && !Array.isArray(state.words)) {
                // 词书不存在（旧数据或数据损坏）时退回 HSK 1，不让首页卡在加载失败。
                if (!ToolKit.LEVELS.some(level => level.id === state.book)) state.book = '1';
                if (!WordBookTool.GOALS.includes(state.goal)) state.goal = 10;
                return state;
            }
        } catch (_) { /* 损坏的数据当作没有进度 */ }
        return { book: '1', goal: 10, words: {}, day: '', learnedToday: 0 };
    }

    save(state) {
        try {
            localStorage.setItem(ToolKit.userKey('sdl.wordplan'), JSON.stringify(state));
        } catch (_) {
            this.toast('本地存储已满，学习进度没有保存');
        }
    }

    learnedToday(state) {
        return state.day === WordBookTool.day() ? state.learnedToday : 0;
    }

    // ---- 页面切换 ----

    switchTab(name) {
        this.tab = name;
        this.session = null;
        this.root.querySelector('.wb2').classList.remove('wb2-in-lesson');
        this.root.querySelectorAll('[role="tab"]').forEach(tab => tab.setAttribute('aria-selected', String(tab.dataset.tab === name)));
        this.root.querySelectorAll('[data-pane]').forEach(pane => { pane.hidden = pane.dataset.pane !== name; });
        if (name === 'study') this.renderHome();
        else this.renderLists();
    }

    toast(message) {
        const toast = ToolKit.el('div', 'wb2-toast', message);
        this.root.querySelector('.wb2').append(toast);
        setTimeout(() => toast.remove(), 2600);
    }

    // ---- 首页 ----

    async renderHome() {
        const state = this.load();
        let rows;
        const slow = setTimeout(() => { if (!this.stage.childElementCount) this.stage.innerHTML = '<p class="wb-loading">正在加载词表…</p>'; }, 400);
        try {
            rows = await WordBookTool.loadBook(state.book);
        } catch (error) {
            clearTimeout(slow);
            this.stage.innerHTML = '<p class="tl-status" role="status"></p>';
            ToolKit.showError(this.stage.querySelector('.tl-status'), error);
            return;
        }
        clearTimeout(slow);
        if (this.tab !== 'study' || this.session) return;
        this.rows = rows;
        const entries = rows.map(row => state.words[WordBookTool.keyOf(row)]).filter(Boolean);
        const learned = entries.filter(WordBookTool.isLearned).length;
        const remaining = rows.length - learned;
        const doneToday = this.learnedToday(state);
        const todo = Math.min(Math.max(state.goal - doneToday, 0), remaining);
        const due = this.dueQueue(state).length;
        const wrong = Object.values(state.words).filter(WordBookTool.isWrong).length;
        const streak = WordBookTool.streakCount(state);
        const progress = Math.min(1, doneToday / state.goal);
        const ring = 2 * Math.PI * 52;

        this.stage.innerHTML = `
            <div class="wb2-top">
                <button type="button" class="wb2-book" data-act="books"><i class="ph ph-book-open-text" aria-hidden="true"></i><span><b></b><small></small></span><i class="ph ph-caret-down" aria-hidden="true"></i></button>
                <div class="wb2-badges">
                    <span class="wb2-badge wb2-streak${streak ? '' : ' wb2-off'}" title="连续学习天数"><i class="ph-fill ph-fire" aria-hidden="true"></i><b>${streak}</b><small>天</small></span>
                    <span class="wb2-badge" title="已学词数"><i class="ph-fill ph-book-bookmark" aria-hidden="true"></i><b>${learned}</b><small>词</small></span>
                </div>
            </div>
            <section class="wb2-hero">
                <div class="wb2-ring" role="img" aria-label="今日目标完成 ${doneToday} / ${state.goal}">
                    <svg viewBox="0 0 120 120" aria-hidden="true"><circle class="wb2-ring-bg" cx="60" cy="60" r="52"/><circle class="wb2-ring-fg" cx="60" cy="60" r="52" stroke-dasharray="${ring}" stroke-dashoffset="${ring * (1 - progress)}"/></svg>
                    <span><b>${doneToday}</b><small>/ ${state.goal}</small></span>
                </div>
                <div class="wb2-hero-text">
                    <h3>${progress >= 1 ? '今日目标完成 🎉' : doneToday ? '继续今天的学习' : '开始今天的学习'}</h3>
                    <p>${[due ? `${Math.min(due, WordBookTool.REVIEW_LIMIT)} 个词待复习` : '', todo ? `${todo} 个新词` : remaining ? '可以再学一组' : '这本书已经学完'].filter(Boolean).join(' · ')}<span class="wb2-eta"></span></p>
                    <div class="wb2-goal"><span>每天新学</span><div class="wb2-goal-chips"></div></div>
                </div>
                <button type="button" class="wb2-go" data-act="today"><span>${due || todo || remaining ? '开始学习' : '已完成'}</span><i class="ph ph-arrow-right" aria-hidden="true"></i></button>
            </section>
            <div class="wb2-actions">
                <button type="button" data-act="review"><i class="ph ph-arrows-clockwise" aria-hidden="true"></i><span><b>复习</b><small>${due ? `${due} 个到期` : '暂无到期'}</small></span></button>
                <button type="button" data-act="wrong"><i class="ph ph-target" aria-hidden="true"></i><span><b>错词练习</b><small>${wrong ? `${wrong} 个错词` : '暂无错词'}</small></span></button>
                <button type="button" data-act="quiz"><i class="ph ph-exam" aria-hidden="true"></i><span><b>测验</b><small>10 题综合</small></span></button>
                <button type="button" data-act="listen"><i class="ph ph-headphones" aria-hidden="true"></i><span><b>听音练习</b><small>只练听力</small></span></button>
            </div>
            <section class="wb2-week" aria-label="本周学习"></section>
            <section class="wb2-path">
                <div class="wb2-path-head"><h4>学习路径</h4><small>每单元 ${WordBookTool.UNIT} 个词，按常用程度排列</small></div>
                <div class="wb2-units"></div>
            </section>`;

        this.stage.querySelector('.wb2-book b').textContent = ToolKit.levelLabel(state.book);
        this.stage.querySelector('.wb2-book small').textContent = `${learned} / ${rows.length} 词`;
        const minutes = Math.max(1, Math.round((Math.min(due, WordBookTool.REVIEW_LIMIT) * 0.25) + todo * 0.6));
        if (due || todo) this.stage.querySelector('.wb2-eta').textContent = ` · 约 ${minutes} 分钟`;
        const chips = this.stage.querySelector('.wb2-goal-chips');
        WordBookTool.GOALS.forEach(goal => {
            const chip = ToolKit.el('button', '', String(goal));
            chip.type = 'button';
            chip.setAttribute('aria-pressed', String(goal === state.goal));
            chip.setAttribute('aria-label', `每天新学 ${goal} 个`);
            chip.addEventListener('click', () => { this.save({ ...this.load(), goal }); this.renderHome(); });
            chips.append(chip);
        });
        this.renderWeek(state);
        this.renderUnits(state, rows);

        const act = name => this.stage.querySelector(`[data-act="${name}"]`);
        act('books').addEventListener('click', () => this.renderBooks());
        act('today').disabled = !(due || todo || remaining);
        act('today').addEventListener('click', () => this.startToday(rows, todo || Math.min(state.goal, remaining)));
        act('review').addEventListener('click', () => this.startPractice('review', rows));
        act('wrong').addEventListener('click', () => this.startPractice('wrong', rows));
        act('quiz').addEventListener('click', () => this.startPractice('quiz', rows));
        act('listen').addEventListener('click', () => this.startPractice('listen', rows));
    }

    renderWeek(state) {
        const box = this.stage.querySelector('.wb2-week');
        const now = new Date();
        const monday = (now.getDay() + 6) % 7;
        const names = ['一', '二', '三', '四', '五', '六', '日'];
        const history = state.history || {};
        box.replaceChildren(...names.map((name, i) => {
            const day = WordBookTool.day(i - monday, now);
            const done = (history[day] || 0) > 0;
            const cell = ToolKit.el('div', 'wb2-day' + (done ? ' wb2-day-on' : '') + (i === monday ? ' wb2-today' : '') + (i > monday ? ' wb2-future' : ''));
            const dot = ToolKit.el('span', 'wb2-dot');
            dot.innerHTML = done ? '<i class="ph-bold ph-check" aria-hidden="true"></i>' : '';
            cell.append(dot, ToolKit.el('small', '', i === monday ? '今天' : name));
            cell.title = done ? `${day} 学了 ${history[day]} 个词` : day;
            return cell;
        }));
    }

    // 单元路径：每 UNIT 个词一个单元；已学完打勾、当前单元带进度、之后的单元也可以直接进去学。
    renderUnits(state, rows) {
        const box = this.stage.querySelector('.wb2-units');
        const units = [];
        for (let i = 0; i < rows.length; i += WordBookTool.UNIT) units.push(rows.slice(i, i + WordBookTool.UNIT));
        const learnedIn = unit => unit.filter(row => { const entry = state.words[WordBookTool.keyOf(row)]; return entry && WordBookTool.isLearned(entry); }).length;
        let currentIndex = units.findIndex(unit => learnedIn(unit) < unit.length);
        if (currentIndex < 0) currentIndex = units.length - 1;
        units.forEach((unit, index) => {
            const done = learnedIn(unit);
            const node = ToolKit.el('button', 'wb2-unit' + (done === unit.length ? ' wb2-complete' : '') + (index === currentIndex ? ' wb2-current' : ''));
            node.type = 'button';
            node.style.setProperty('--p', String(done / unit.length));
            const icon = done === unit.length ? '<i class="ph-bold ph-check" aria-hidden="true"></i>' : index === currentIndex ? '<i class="ph-fill ph-star" aria-hidden="true"></i>' : `<b>${index + 1}</b>`;
            node.innerHTML = `<span class="wb2-unit-dot">${icon}</span><span class="wb2-unit-text"><strong>单元 ${index + 1}</strong><small>${unit[0].word} … · ${done}/${unit.length}</small></span>`;
            node.title = unit.map(row => row.word).join('、');
            node.addEventListener('click', () => {
                const fresh = unit.filter(row => !state.words[WordBookTool.keyOf(row)]);
                if (fresh.length) this.startLesson({ kind: 'unit', title: `单元 ${index + 1}`, fresh, review: [] }, rows);
                else this.startLesson({ kind: 'practice', title: `单元 ${index + 1} 复习`, fresh: [], review: unit.map(row => ({ ...row, ...state.words[WordBookTool.keyOf(row)] })) }, rows);
            });
            box.append(node);
        });
        // 当前单元滚到可见位置。
        requestAnimationFrame(() => box.querySelector('.wb2-current')?.scrollIntoView?.({ block: 'nearest', inline: 'center' }));
    }

    renderBooks() {
        const state = this.load();
        const learnedIn = id => Object.values(state.words).filter(entry => entry.book === id && WordBookTool.isLearned(entry)).length;
        this.stage.innerHTML = '<div class="wb2-sub-head"><button type="button" class="wb2-back" data-act="back" aria-label="返回"><i class="ph ph-arrow-left" aria-hidden="true"></i></button><h3>选择单词书</h3></div><div class="wb2-books"></div>';
        const list = this.stage.querySelector('.wb2-books');
        ToolKit.LEVELS.forEach(level => {
            const learned = learnedIn(level.id);
            const button = ToolKit.el('button', 'wb2-book-card');
            button.type = 'button';
            button.setAttribute('aria-pressed', String(level.id === state.book));
            button.innerHTML = '<span class="wb2-book-cover"></span><strong></strong><small></small><span class="wb2-bar"><i></i></span>';
            button.querySelector('.wb2-book-cover').textContent = level.id;
            button.querySelector('strong').textContent = level.label;
            WordBookTool.loadBook(level.id).then(rows => {
                button.querySelector('small').textContent = learned ? `已学 ${learned} / ${rows.length} 词` : `${rows.length} 词 · 未开始`;
                button.querySelector('.wb2-bar i').style.width = `${Math.round(learned * 100 / rows.length)}%`;
            }).catch(() => { button.querySelector('small').textContent = '词表加载失败'; });
            button.addEventListener('click', () => { this.save({ ...this.load(), book: level.id }); this.renderHome(); });
            list.append(button);
        });
        this.stage.querySelector('[data-act="back"]').addEventListener('click', () => this.renderHome());
    }

    // ---- 学习一轮 ----

    dueQueue(state) {
        const today = WordBookTool.day();
        const due = Object.values(state.words).filter(entry => !entry.known && entry.box >= 1 && entry.due <= today);
        // 阅读家、翻译等收藏但还没背过的词也一起复习。
        const tracked = new Set(Object.values(state.words).map(entry => entry.word));
        const saved = ToolKit.loadWords().filter(item => !tracked.has(item.word))
            .map(item => ({ word: item.word, pinyin: item.pinyin || '', meaning: item.meaning || '', book: item.level || '', box: 0, miss: 0 }));
        return [...due, ...saved];
    }

    startToday(rows, count) {
        const state = this.load();
        const review = WordBookTool.shuffle(this.dueQueue(state)).slice(0, WordBookTool.REVIEW_LIMIT);
        const fresh = rows.filter(row => !state.words[WordBookTool.keyOf(row)]).slice(0, count);
        if (!review.length && !fresh.length) return this.toast('今天的任务都完成了');
        this.startLesson({ kind: 'today', title: '今日学习', fresh, review }, rows);
    }

    startPractice(kind, rows) {
        const state = this.load();
        const words = Object.values(state.words);
        let pool = [], title = '';
        if (kind === 'review') { pool = this.dueQueue(state); title = '复习'; }
        if (kind === 'wrong') { pool = words.filter(WordBookTool.isWrong); title = '错词练习'; }
        if (kind === 'quiz' || kind === 'listen') {
            pool = words.filter(entry => entry.book === rows[0]?.book && WordBookTool.isLearned(entry))
                .sort((a, b) => (a.known - b.known) || ((a.box || 0) - (b.box || 0)) || Math.random() - 0.5)
                .slice(0, WordBookTool.QUIZ_SIZE);
            title = kind === 'quiz' ? '测验' : '听音练习';
        }
        if (!pool.length) return this.toast(kind === 'review' ? '今天没有要复习的词' : kind === 'wrong' ? '还没有错词，继续保持！' : '先学几个新词再来练习');
        if ((kind === 'quiz' || kind === 'listen') && pool.length < 4) return this.toast('先学几个新词再来练习');
        this.startLesson({ kind, title, fresh: [], review: WordBookTool.shuffle(pool).slice(0, WordBookTool.REVIEW_LIMIT) }, rows);
    }

    // 把一轮学习排成步骤：新词先出“认识一下”卡，之后再出一道题；复习词直接出题；最后统一打乱一部分。
    startLesson({ kind, title, fresh, review }, rows) {
        const pick = (index, entry) => kind === 'listen' ? 'listen' : WordBookTool.TYPES[(index + entry.word.length) % WordBookTool.TYPES.length];
        const steps = [];
        fresh.forEach((entry, index) => {
            steps.push({ step: 'intro', entry });
            steps.push({ step: 'quiz', isNew: true, ...WordBookTool.exercise(entry, rows, index % 2 ? 'listen' : 'meaning') });
        });
        const reviews = review.map((entry, index) => ({ step: 'quiz', ...WordBookTool.exercise(entry, rows.length >= 4 ? rows : [...rows, ...review], pick(index, entry)) }));
        // 复习题穿插在新词之间，避免一口气全是新词或全是复习。
        const merged = [];
        while (reviews.length || steps.length) {
            if (reviews.length) merged.push(reviews.shift());
            if (steps.length) merged.push(steps.shift(), ...(steps[0]?.step === 'quiz' ? [steps.shift()] : []));
        }
        this.session = {
            kind, title, rows, steps: merged, index: 0, total: merged.length,
            correct: 0, answered: 0, combo: 0, best: 0, retried: new Set(),
            fresh: fresh.length, reviewed: review.length, started: Date.now(), answer: null
        };
        this.root.querySelector('.wb2').classList.add('wb2-in-lesson');
        this.renderStep();
    }

    update(entry, change) {
        const state = this.load();
        const key = WordBookTool.keyOf(entry);
        const base = { word: entry.word, pinyin: entry.pinyin, meaning: entry.meaning, book: entry.book, box: 0, miss: 0, ...state.words[key] };
        state.words[key] = change(base);
        this.save(state);
    }

    // 新词学会（第一次答对或答错后）计入今日新学。
    countNew(entry) {
        const session = this.session;
        const key = WordBookTool.keyOf(entry);
        if ((session.counted ||= new Set()).has(key)) return;
        session.counted.add(key);
        const state = this.load();
        state.learnedToday = this.learnedToday(state) + 1;
        state.day = WordBookTool.day();
        this.save(state);
    }

    renderStep() {
        const session = this.session;
        const step = session.steps[session.index];
        if (!step) return this.renderDone();
        session.answer = null;
        const progress = session.index / session.steps.length;
        this.stage.innerHTML = `
            <div class="wb2-lesson">
                <div class="wb2-lesson-top">
                    <button type="button" class="wb2-quit" aria-label="结束这一轮"><i class="ph ph-x" aria-hidden="true"></i></button>
                    <div class="wb2-progress" role="progressbar" aria-valuemin="0" aria-valuemax="${session.steps.length}" aria-valuenow="${session.index}"><i style="width:${(progress * 100).toFixed(1)}%"></i></div>
                    <span class="wb2-combo${session.combo >= 3 ? ' wb2-hot' : ''}" title="连续答对"><i class="ph-fill ph-lightning" aria-hidden="true"></i>${session.combo}</span>
                </div>
                <div class="wb2-card wb2-enter"></div>
                <div class="wb2-feedback" hidden></div>
            </div>`;
        this.stage.querySelector('.wb2-quit').addEventListener('click', () => this.quit());
        if (step.step === 'intro') this.renderIntro(step.entry);
        else this.renderQuiz(step);
    }

    // 中途退出：已经答过的题都已计入进度，直接回首页。
    quit() {
        this.switchTab('study');
    }

    // 新词卡：大字、拼音、释义，自动读一遍；可以标成“早就认识”跳过。
    renderIntro(entry) {
        const card = this.stage.querySelector('.wb2-card');
        card.classList.add('wb2-intro');
        card.innerHTML = `
            <p class="wb2-kicker"><i class="ph-fill ph-sparkle" aria-hidden="true"></i>新词</p>
            <div class="wb2-hanzi"><b></b><button type="button" class="wb2-say" aria-label="发音"><i class="ph-fill ph-speaker-high" aria-hidden="true"></i></button></div>
            <p class="wb2-pinyin"></p>
            <p class="wb2-meaning"></p>
            <div class="wb2-intro-actions">
                <button type="button" class="wb2-known">我早就认识</button>
                <button type="button" class="wb2-continue">记住了，继续<kbd>Enter</kbd></button>
            </div>`;
        card.querySelector('.wb2-hanzi b').textContent = entry.word;
        card.querySelector('.wb2-pinyin').textContent = entry.pinyin;
        card.querySelector('.wb2-meaning').textContent = entry.meaning;
        card.querySelector('.wb2-say').addEventListener('click', () => this.say(entry.word));
        card.querySelector('.wb2-continue').addEventListener('click', () => this.next());
        card.querySelector('.wb2-known').addEventListener('click', () => {
            // 认识的词记为简单词，以后不再安排；后面那道题也跳过。
            this.update(entry, base => ({ ...base, known: true }));
            this.countNew(entry);
            const following = this.session.steps[this.session.index + 1];
            if (following?.step === 'quiz' && following.entry === entry) this.session.steps.splice(this.session.index + 1, 1);
            this.next();
        });
        this.say(entry.word, true);
    }

    renderQuiz(step) {
        const card = this.stage.querySelector('.wb2-card');
        const prompts = {
            meaning: ['选出这个词的意思', `<div class="wb2-hanzi"><b></b><button type="button" class="wb2-say" aria-label="发音"><i class="ph-fill ph-speaker-high" aria-hidden="true"></i></button></div>`],
            listen: ['听一听，选出你听到的词', '<button type="button" class="wb2-listen" aria-label="再听一遍"><i class="ph-fill ph-speaker-high" aria-hidden="true"></i></button><small class="wb2-hint">按空格键再听一遍</small>'],
            word: ['哪个词是这个意思？', '<p class="wb2-prompt-meaning"></p>'],
            pinyin: ['选出正确的拼音', '<div class="wb2-hanzi"><b></b></div>']
        };
        const [title, body] = prompts[step.type];
        card.innerHTML = `<p class="wb2-kicker">${step.retry ? '<i class="ph-fill ph-arrow-counter-clockwise" aria-hidden="true"></i>再练一次 · ' : step.isNew ? '<i class="ph-fill ph-sparkle" aria-hidden="true"></i>新词 · ' : ''}${title}</p><div class="wb2-prompt">${body}</div><div class="wb2-options"></div>`;
        const hanzi = card.querySelector('.wb2-hanzi b');
        if (hanzi) hanzi.textContent = step.entry.word;
        const meaning = card.querySelector('.wb2-prompt-meaning');
        if (meaning) meaning.textContent = step.entry.meaning;
        card.querySelector('.wb2-say, .wb2-listen')?.addEventListener('click', () => this.say(step.entry.word));
        if (step.type === 'listen') this.say(step.entry.word, true);
        const options = card.querySelector('.wb2-options');
        options.classList.toggle('wb2-han-options', step.type === 'listen' || step.type === 'word');
        step.options.forEach((option, index) => {
            const button = ToolKit.el('button', 'wb2-option');
            button.type = 'button';
            button.dataset.value = option;
            button.append(ToolKit.el('kbd', '', String(index + 1)), ToolKit.el('span', '', option));
            button.addEventListener('click', () => this.choose(step, option));
            options.append(button);
        });
    }

    choose(step, option) {
        const session = this.session;
        if (session.answer) return;
        const right = option === step.answer;
        session.answer = { right, option };
        session.answered++;
        if (right) { session.correct++; session.combo++; session.best = Math.max(session.best, session.combo); }
        else session.combo = 0;
        // 记录到复习进度：新词第一次答对进入第 1 级（明天复习）；答错的词这一轮末尾再练一次，只有第一次作答计入进度。
        const key = WordBookTool.keyOf(step.entry);
        if (!step.retry) {
            if (step.isNew) {
                this.update(step.entry, base => WordBookTool.review({ ...base, box: 0 }, right));
                this.countNew(step.entry);
            } else {
                this.update(step.entry, base => WordBookTool.review(base, right));
            }
        }
        if (!right && !session.retried.has(key)) {
            session.retried.add(key);
            const type = step.type === 'listen' ? 'meaning' : step.type;
            session.steps.push({ step: 'quiz', retry: true, ...WordBookTool.exercise(step.entry, session.rows, type) });
        }
        this.stage.querySelectorAll('.wb2-option').forEach(button => {
            button.disabled = true;
            if (button.dataset.value === step.answer) button.dataset.result = 'right';
            else if (button.dataset.value === option) button.dataset.result = 'wrong';
        });
        const top = this.stage.querySelector('.wb2-combo');
        top.innerHTML = `<i class="ph-fill ph-lightning" aria-hidden="true"></i>${session.combo}`;
        top.classList.toggle('wb2-hot', session.combo >= 3);
        this.renderFeedback(step, right);
        if (right && step.type !== 'listen') this.say(step.entry.word, true);
    }

    renderFeedback(step, right) {
        const box = this.stage.querySelector('.wb2-feedback');
        box.hidden = false;
        box.className = 'wb2-feedback ' + (right ? 'wb2-right' : 'wb2-wrong');
        const praise = WordBookTool.PRAISE[(this.session.correct + this.session.index) % WordBookTool.PRAISE.length];
        box.innerHTML = `
            <div class="wb2-fb-icon"><i class="ph-bold ${right ? 'ph-check' : 'ph-x'}" aria-hidden="true"></i></div>
            <div class="wb2-fb-text">
                <strong>${right ? praise : '正确答案'}</strong>
                <p><b></b><i></i><span></span></p>
            </div>
            <button type="button" class="wb2-fb-save" aria-pressed="false"></button>
            <button type="button" class="wb2-continue">继续<kbd>Enter</kbd></button>`;
        box.querySelector('p b').textContent = step.entry.word;
        box.querySelector('p i').textContent = step.entry.pinyin;
        box.querySelector('p span').textContent = step.entry.meaning;
        const save = box.querySelector('.wb2-fb-save');
        const sync = () => {
            const saved = ToolKit.hasWord(step.entry.word);
            save.setAttribute('aria-pressed', String(saved));
            save.innerHTML = `<i class="${saved ? 'ph-fill' : 'ph'} ph-star" aria-hidden="true"></i>${saved ? '已收藏' : '收藏'}`;
        };
        sync();
        save.addEventListener('click', () => {
            ToolKit.toggleWord({ word: step.entry.word, pinyin: step.entry.pinyin, meaning: step.entry.meaning, level: step.entry.book, source: '单词本' });
            sync();
        });
        box.querySelector('.wb2-continue').addEventListener('click', () => this.next());
        box.querySelector('.wb2-continue').focus({ preventScroll: true });
    }

    next() {
        if (!this.session) return;
        this.session.index++;
        this.renderStep();
    }

    // 键盘：1–4 选答案，Enter 继续，空格再听一遍。
    onKey(event) {
        const session = this.session;
        if (!session || this.tab !== 'study' || !this.root.offsetParent) return;
        if (event.target.closest?.('input, textarea, select')) return;
        const step = session.steps[session.index];
        if (!step) return;
        if (event.key === 'Enter') {
            if (step.step === 'intro' || session.answer) { event.preventDefault(); this.next(); }
        } else if (/^[1-4]$/.test(event.key) && step.step === 'quiz' && !session.answer) {
            const option = step.options[Number(event.key) - 1];
            if (option) { event.preventDefault(); this.choose(step, option); }
        } else if (event.key === ' ' && (step.type === 'listen' || step.step === 'intro')) {
            event.preventDefault();
            this.say(step.entry.word);
        }
    }

    renderDone() {
        const session = this.session;
        const state = this.load();
        state.streak = WordBookTool.streak(state);
        const today = WordBookTool.day();
        state.history = Object.fromEntries(Object.entries(state.history || {}).filter(([day]) => day >= WordBookTool.day(-30)));
        state.history[today] = (state.history[today] || 0) + Math.max(1, session.fresh + session.reviewed);
        this.save(state);
        const accuracy = session.answered ? Math.round(session.correct * 100 / session.answered) : 100;
        const seconds = Math.round((Date.now() - session.started) / 1000);
        const time = seconds >= 60 ? `${Math.floor(seconds / 60)} 分 ${seconds % 60} 秒` : `${seconds} 秒`;
        const headline = accuracy >= 90 ? '太厉害了！' : accuracy >= 70 ? '做得不错！' : '坚持就是进步！';
        this.stage.innerHTML = `
            <div class="wb2-done">
                <div class="wb2-trophy"><i class="ph-fill ph-trophy" aria-hidden="true"></i></div>
                <h3></h3>
                <p class="wb2-done-sub"></p>
                <div class="wb2-done-stats">
                    <div><small>正确率</small><b>${accuracy}%</b></div>
                    <div><small>新学</small><b>${session.fresh}</b></div>
                    <div><small>复习</small><b>${session.reviewed}</b></div>
                    <div><small>用时</small><b>${time}</b></div>
                </div>
                <p class="wb2-done-streak"><i class="ph-fill ph-fire" aria-hidden="true"></i>连续学习 <b>${state.streak.count}</b> 天${session.best >= 5 ? ` · 最高连对 ${session.best}` : ''}</p>
                <div class="wb2-done-actions">
                    <button type="button" class="wb2-ghost" data-act="home">返回首页</button>
                    <button type="button" class="wb2-ghost" data-act="speak"><i class="ph ph-microphone" aria-hidden="true"></i> 跟读这组词</button>
                    <button type="button" class="wb2-continue" data-act="again">再来一组</button>
                </div>
            </div>`;
        this.stage.querySelector('h3').textContent = `${session.title}完成 · ${headline}`;
        this.stage.querySelector('.wb2-done-sub').textContent = session.fresh ? `今天累计新学 ${this.learnedToday(state)} 个词（目标 ${state.goal} 个）` : '复习能让记忆更牢固';
        const kind = session.kind, rows = session.rows;
        const spoken = WordBookTool.speakingSet((session.steps || []).map(step => step.entry?.word));
        this.session = null;
        this.root.querySelector('.wb2').classList.remove('wb2-in-lesson');
        this.stage.querySelector('[data-act="home"]').addEventListener('click', () => this.renderHome());
        // 学完直接去语音测评跟读这一组词（读汉字模式一次最多 30 个字）。
        const speak = this.stage.querySelector('[data-act="speak"]');
        speak.hidden = !spoken;
        speak.addEventListener('click', () => ToolKit.practice(spoken, { mode: '读汉字' }));
        this.stage.querySelector('[data-act="again"]').addEventListener('click', () => {
            if (kind === 'today' || kind === 'unit') this.startToday(rows, this.load().goal);
            else this.startPractice(kind === 'practice' ? 'review' : kind, rows);
        });
    }

    // 发音：先用示范音接口；失败时用浏览器自带的中文语音；auto 为 true 时失败不提示。
    async say(text, auto = false) {
        try {
            await ToolKit.speak(text);
        } catch (error) {
            const synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
            if (synth && typeof SpeechSynthesisUtterance !== 'undefined') {
                synth.cancel();
                const utterance = new SpeechSynthesisUtterance(text);
                utterance.lang = 'zh-CN';
                utterance.rate = 0.9;
                synth.speak(utterance);
            } else if (!auto) {
                this.toast(error.message);
            }
        }
    }

    // ---- 单词本列表 ----

    async listRows(id) {
        const state = this.load();
        const entries = Object.values(state.words);
        if (id === 'all') return (await WordBookTool.loadBook(state.book)).map(row => ({ ...row, ...state.words[WordBookTool.keyOf(row)] }));
        if (id === 'saved') return ToolKit.loadWords().map(item => ({ word: item.word, pinyin: item.pinyin || '', meaning: item.meaning || '', book: item.level || '', source: item.source, ...entries.find(entry => entry.word === item.word) }));
        if (id === 'learned') return entries.filter(entry => !entry.known && entry.box >= 1);
        if (id === 'wrong') return entries.filter(WordBookTool.isWrong);
        return entries.filter(entry => entry.known);
    }

    async renderLists() {
        this.listView = null;
        const state = this.load();
        this.listsEl.innerHTML = '<div class="wb2-list-cards"></div><p class="tl-status" role="status"></p>';
        const cards = this.listsEl.querySelector('.wb2-list-cards');
        for (const list of WordBookTool.LISTS) {
            const card = ToolKit.el('button', `wb2-list-card wb2-tone-${list.tone}`);
            card.type = 'button';
            card.innerHTML = `<span class="wb2-list-icon"><i class="ph-fill ${list.icon}" aria-hidden="true"></i></span><span class="wb2-list-text"><strong></strong><small></small></span><b class="wb2-list-count">…</b><i class="ph ph-caret-right" aria-hidden="true"></i>`;
            card.querySelector('strong').textContent = list.name;
            card.querySelector('small').textContent = list.id === 'all' ? ToolKit.levelLabel(state.book) : { learned: '复习中的词', wrong: '答错过、还没掌握', saved: '阅读、翻译、对话里收藏的词', known: '学的时候标为认识' }[list.id];
            card.addEventListener('click', () => this.renderList(list));
            cards.append(card);
            this.listRows(list.id).then(rows => { card.querySelector('.wb2-list-count').textContent = String(rows.length); }).catch(() => {});
        }
    }

    async renderList(list) {
        let rows;
        try {
            rows = await this.listRows(list.id);
        } catch (error) {
            ToolKit.showError(this.listsEl.querySelector('.tl-status'), error);
            return;
        }
        this.listView = list;
        const practicable = ['wrong', 'saved', 'learned'].includes(list.id) && rows.length >= 1;
        this.listsEl.innerHTML = `
            <div class="wb2-list-view">
                <div class="wb2-sub-head">
                    <button type="button" class="wb2-back" data-act="back" aria-label="返回"><i class="ph ph-arrow-left" aria-hidden="true"></i></button>
                    <h3></h3><span class="wb2-total"></span>
                    ${practicable ? '<button type="button" class="wb2-continue wb2-small" data-act="practice"><i class="ph ph-play" aria-hidden="true"></i>练习这些词</button>' : ''}
                </div>
                <label class="wb2-search"><i class="ph ph-magnifying-glass" aria-hidden="true"></i><input type="search" placeholder="搜索汉字、拼音或释义" aria-label="搜索单词"></label>
                <ul class="wb2-rows"></ul>
                <button type="button" class="wb2-ghost wb2-more" hidden>加载更多</button>
                <p class="tl-status" role="status"></p>
            </div>`;
        this.listsEl.querySelector('h3').textContent = list.name;
        this.listsEl.querySelector('[data-act="back"]').addEventListener('click', () => this.renderLists());
        this.listsEl.querySelector('[data-act="practice"]')?.addEventListener('click', async () => {
            const book = await WordBookTool.loadBook(this.load().book).catch(() => []);
            this.switchTab('study');
            this.startLesson({ kind: 'practice', title: list.name, fresh: [], review: WordBookTool.shuffle(rows).slice(0, WordBookTool.REVIEW_LIMIT).map(row => ({ box: 0, miss: 0, ...row })) }, book.length >= 4 ? book : rows);
        });
        const search = this.listsEl.querySelector('input');
        const more = this.listsEl.querySelector('.wb2-more');
        let shown = 0;
        let filtered = rows;
        const plain = text => String(text || '').normalize('NFD').replace(/[̀-ͯ\s]/g, '').toLowerCase();
        const draw = reset => {
            const ul = this.listsEl.querySelector('.wb2-rows');
            if (reset) { ul.replaceChildren(); shown = 0; }
            const page = filtered.slice(shown, shown + WordBookTool.PAGE);
            shown += page.length;
            ul.append(...page.map(row => this.renderRow(row)));
            if (!filtered.length) ul.innerHTML = '<li class="wb2-none">还没有单词</li>';
            this.listsEl.querySelector('.wb2-total').textContent = `${filtered.length} 个`;
            more.hidden = shown >= filtered.length;
        };
        search.addEventListener('input', () => {
            const query = plain(search.value);
            filtered = query ? rows.filter(row => row.word.includes(search.value.trim()) || plain(row.pinyin).includes(query) || String(row.meaning).toLowerCase().includes(query)) : rows;
            draw(true);
        });
        more.addEventListener('click', () => draw(false));
        draw(true);
    }

    renderRow(row) {
        const item = ToolKit.el('li', 'wb2-row');
        const level = WordBookTool.strength(row.box !== undefined || row.known ? row : null);
        item.innerHTML = `<span class="wb2-row-word"><b></b><i></i></span><span class="wb2-row-mean"></span>
            <span class="wb2-strength" title="掌握程度" aria-label="掌握程度 ${level} / 4">${[1, 2, 3, 4].map(n => `<i class="${n <= level ? 'wb2-on' : ''}"></i>`).join('')}</span>
            <button type="button" class="wb2-icon" data-act="say" aria-label="发音"><i class="ph ph-speaker-high" aria-hidden="true"></i></button>
            <button type="button" class="wb2-icon" data-act="speak" aria-label="跟读打分" title="跟读打分"><i class="ph ph-microphone" aria-hidden="true"></i></button>
            <button type="button" class="wb2-icon wb2-star" data-act="star"><i class="ph ph-star" aria-hidden="true"></i></button>`;
        item.querySelector('b').textContent = row.word;
        item.querySelector('.wb2-row-word i').textContent = row.pinyin;
        item.querySelector('.wb2-row-mean').textContent = row.meaning;
        item.querySelector('[data-act="say"]').addEventListener('click', () => this.say(row.word));
        item.querySelector('[data-act="speak"]').addEventListener('click', () => ToolKit.practice(row.word, { mode: '读汉字' }));
        const star = item.querySelector('[data-act="star"]');
        const sync = () => {
            const saved = ToolKit.hasWord(row.word);
            star.setAttribute('aria-pressed', String(saved));
            star.setAttribute('aria-label', saved ? '取消收藏' : '收藏');
            star.innerHTML = `<i class="${saved ? 'ph-fill' : 'ph'} ph-star" aria-hidden="true"></i>`;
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
