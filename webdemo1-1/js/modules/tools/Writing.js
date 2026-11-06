// 写作家：按题目生成范文，或批改学生自己写的短文（总评、得分、逐条改错、修改稿）。
class WritingTool {
    static GENRES = ['记叙文', '说明文', '议论文', '书信', '日记'];
    static LENGTHS = [{ value: 100, label: '100 字' }, { value: 200, label: '200 字' }, { value: 400, label: '400 字' }, { value: 600, label: '600 字' }];
    static MAX = 1000;

    constructor(root) {
        this.root = root;
        this.state = { genre: '记叙文', length: 200, level: '3' };
        this.request = 0;
        root.innerHTML = `
            <div class="tl-tabs" role="tablist">
                <button type="button" role="tab" data-tab="model">写范文</button>
                <button type="button" role="tab" data-tab="review">批改</button>
            </div>
            <div class="sp-layout">
                <form class="tl-panel sp-form">
                    <div class="wr-model">
                        <label class="tl-field"><span>题目</span><input class="wr-topic" maxlength="40" placeholder="例如：我的周末"></label>
                        <div class="tl-field"><span>文体</span><div class="tl-chips wr-genre"></div></div>
                        <div class="tl-field"><span>字数</span><div class="tl-chips wr-length"></div></div>
                    </div>
                    <label class="tl-field wr-review"><span>你的作文</span>
                        <textarea class="wr-text" rows="10" maxlength="${WritingTool.MAX}" placeholder="把你写的中文短文贴在这里"></textarea>
                        <small class="wr-count"></small>
                    </label>
                    <div class="tl-field"><span>我的水平</span><div class="tl-chips wr-level"></div></div>
                    <button type="submit" class="tl-primary wr-go" disabled></button>
                </form>
                <article class="tl-panel sp-out">
                    <div class="sp-empty"><img src="SVG/写作生成.svg" alt=""></div>
                    <div class="wr-doc" hidden></div>
                    <div class="tl-actions">
                        <span class="tl-status" role="status"></span>
                        <button type="button" class="tl-ghost wr-copy" hidden>复制</button>
                        <button type="button" class="tl-ghost wr-practice" hidden>练朗读</button>
                    </div>
                </article>
            </div>`;
        const $ = selector => root.querySelector(selector);
        this.topic = $('.wr-topic');
        this.text = $('.wr-text');
        this.goBtn = $('.wr-go');
        this.doc = $('.wr-doc');
        this.empty = $('.sp-empty');
        this.status = $('.sp-out .tl-status');
        this.copyBtn = $('.wr-copy');
        this.practiceBtn = $('.wr-practice');
        this.picker = new WordPicker(this.doc, '写作家');

        ToolKit.chips($('.wr-genre'), WritingTool.GENRES.map(value => ({ value, label: value })), this.state.genre, value => { this.state.genre = value; });
        ToolKit.chips($('.wr-length'), WritingTool.LENGTHS, this.state.length, value => { this.state.length = value; });
        ToolKit.chips($('.wr-level'), ToolKit.LEVELS.map(level => ({ value: level.id, label: level.label })), this.state.level, value => { this.state.level = value; });
        root.querySelectorAll('[role="tab"]').forEach(tab => tab.addEventListener('click', () => this.switchTab(tab.dataset.tab)));
        [this.topic, this.text].forEach(field => field.addEventListener('input', () => this.updateButton()));
        $('.sp-form').addEventListener('submit', event => { event.preventDefault(); this.run(); });
        this.copyBtn.addEventListener('click', () => ToolKit.copy(this.result, this.copyBtn));
        this.practiceBtn.addEventListener('click', () => ToolKit.practice(this.result));
        this.switchTab('model');
    }

    onShow() { (this.tab === 'model' ? this.topic : this.text).focus(); }

    switchTab(name) {
        this.tab = name;
        this.request++;
        this.root.querySelectorAll('[role="tab"]').forEach(tab => tab.setAttribute('aria-selected', String(tab.dataset.tab === name)));
        this.root.querySelector('.wr-model').hidden = name !== 'model';
        this.root.querySelector('.wr-review').hidden = name !== 'review';
        this.root.querySelector('.sp-empty img').src = name === 'model' ? 'SVG/写作生成.svg' : 'SVG/语法.svg';
        this.clear();
        this.updateButton();
    }

    updateButton() {
        const length = this.text.value.length;
        this.root.querySelector('.wr-count').textContent = `${length} / ${WritingTool.MAX}`;
        this.goBtn.textContent = this.tab === 'model' ? '生成范文' : '开始批改';
        this.goBtn.disabled = this.tab === 'model' ? !this.topic.value.trim() : !this.text.value.trim();
    }

    clear() {
        this.result = '';
        this.doc.replaceChildren();
        this.doc.hidden = true;
        this.empty.hidden = false;
        this.copyBtn.hidden = true;
        this.practiceBtn.hidden = true;
        this.status.textContent = '';
    }

    modelPrompt() {
        const { genre, length, level } = this.state;
        return `请写一篇中文${genre}范文，给正在学中文的外国学生参考。\n题目：${this.topic.value.trim()}\n` +
            `正文约 ${length} 字；词汇和句式控制在 ${ToolKit.levelLabel(level)} 水平。\n` +
            '严格按以下格式输出，不要使用 markdown 符号，不要输出其他内容：\n' +
            '标题：（标题）\n正文：\n（正文，每段一行）\n要点：\n（2 到 3 条这篇范文值得学习的写法，每行一条，每条不超过 30 字）';
    }

    reviewPrompt() {
        return `你是中文写作老师。下面三引号里是一位 ${ToolKit.levelLabel(this.state.level)} 水平的外国学生写的中文短文，请批改。\n` +
            '严格按以下格式输出，不要使用 markdown 符号，不要输出其他内容：\n' +
            '总评：（一两句鼓励性的总体评价）\n得分：（0 到 100 的整数）\n' +
            '错误：\n（每行一个，格式：原文片段|修改后|简短说明；只列真正的错误，最多 10 条；没有错误就写“无”）\n' +
            '修改稿：\n（改正错误后的全文，尽量保留学生原意和用词，每段一行）\n' +
            `"""\n${this.text.value.trim()}\n"""`;
    }

    // 按“标题/正文/要点/总评…”分段，未标注的行归到上一段。
    static sections(answer, names) {
        const sections = Object.fromEntries(names.map(name => [name, []]));
        let current = names[0];
        answer.split('\n').forEach(raw => {
            const line = raw.replace(/\*\*/g, '').replace(/^[#*\s]+/, '').trim();
            if (!line) return;
            const head = line.match(new RegExp(`^(${names.join('|')})(?:[:：]\\s*(.*))?$`));
            if (head) {
                current = head[1];
                if (head[2]) sections[current].push(head[2]);
            } else {
                sections[current].push(line);
            }
        });
        return sections;
    }

    async run() {
        const request = ++this.request;
        const tab = this.tab;
        this.status.textContent = '';
        try {
            const prompt = tab === 'model' ? this.modelPrompt() : this.reviewPrompt();
            const answer = await ToolKit.setBusy(this.goBtn, tab === 'model' ? '撰写中…' : '批改中…', () => ToolKit.ask(prompt));
            if (request !== this.request) return;
            if (tab === 'model') this.showModel(WritingTool.sections(answer, ['标题', '正文', '要点']));
            else this.showReview(WritingTool.sections(answer, ['总评', '得分', '错误', '修改稿']));
        } catch (error) {
            if (request === this.request) ToolKit.showError(this.status, error);
        } finally {
            if (request === this.request) this.updateButton();
        }
    }

    paragraphs(lines, className) {
        const box = document.createElement('div');
        box.className = className;
        box.replaceChildren(...lines.map(line => Object.assign(document.createElement('p'), { textContent: line })));
        return box;
    }

    heading(text) {
        return Object.assign(document.createElement('h4'), { textContent: text });
    }

    showModel(sections) {
        if (!sections.正文.length) throw new Error('范文格式异常，请重试');
        const title = Object.assign(document.createElement('h3'), { className: 'sp-title', textContent: sections.标题[0] || this.topic.value.trim() });
        const body = this.paragraphs(sections.正文, 'sp-body');
        const count = sections.正文.join('').replace(/\s/g, '').length;
        const meta = Object.assign(document.createElement('p'), { className: 'sp-meta', textContent: `${this.state.genre} · ${count} 字 · ${ToolKit.levelLabel(this.state.level)}` });
        const parts = [title, body, meta];
        if (sections.要点.length) parts.push(this.heading('值得学习的写法'), this.paragraphs(sections.要点.map(line => line.replace(/^\d+[.、)]\s*/, '')), 'wr-tips'));
        this.result = sections.正文.join('\n');
        this.render(parts, body.querySelectorAll('p'));
    }

    showReview(sections) {
        if (!sections.修改稿.length && !sections.总评.length) throw new Error('批改结果格式异常，请重试');
        const score = parseInt(sections.得分[0], 10);
        const head = document.createElement('div');
        head.className = 'wr-score';
        head.innerHTML = '<b></b><p></p>';
        head.querySelector('b').textContent = Number.isFinite(score) ? String(score) : '—';
        head.querySelector('p').textContent = sections.总评.join('');
        const errors = sections.错误.filter(line => line !== '无').map(line => line.split(/\s*[|｜]\s*/)).filter(parts => parts.length >= 2);
        const list = document.createElement('ul');
        list.className = 'wr-errors';
        list.replaceChildren(...errors.map(([wrong, right, note = '']) => {
            const item = document.createElement('li');
            item.innerHTML = '<p><s></s><i class="ph ph-arrow-right" aria-hidden="true"></i><b></b></p><small></small>';
            item.querySelector('s').textContent = wrong;
            item.querySelector('b').textContent = right;
            item.querySelector('small').textContent = note;
            return item;
        }));
        const revised = this.paragraphs(sections.修改稿, 'sp-body');
        const parts = [head, this.heading(errors.length ? `需要修改的地方（${errors.length}）` : '没有发现明显错误')];
        if (errors.length) parts.push(list);
        if (sections.修改稿.length) parts.push(this.heading('修改稿'), revised);
        this.result = sections.修改稿.join('\n');
        this.render(parts, revised.querySelectorAll('p'));
    }

    render(parts, readable) {
        this.doc.replaceChildren(...parts);
        this.picker.wrap(readable);
        this.doc.hidden = false;
        this.empty.hidden = true;
        this.copyBtn.hidden = !this.result;
        this.practiceBtn.hidden = !this.result;
    }
}

if (typeof window !== 'undefined') window.WritingTool = WritingTool;
if (typeof module !== 'undefined' && module.exports) module.exports = WritingTool;
