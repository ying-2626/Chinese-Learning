// 语法家：按 HSK 等级浏览常用语法点（grammar-points.js），也可以输入句子或问题让 AI 讲解。
class GrammarTool {
    static MAX = 300;

    constructor(root) {
        this.root = root;
        this.level = '1';
        this.request = 0;
        root.innerHTML = `
            <div class="rd-layout">
                <nav class="tl-panel rd-levels" aria-label="等级"></nav>
                <div class="rd-main">
                    <form class="tl-panel gr-ask">
                        <textarea class="gr-input" rows="2" maxlength="${GrammarTool.MAX}" placeholder="输入一个句子检查语法，或问一个语法问题，例如：“了”和“过”有什么区别？" aria-label="问语法"></textarea>
                        <button type="submit" class="tl-primary gr-go" disabled>问语法家</button>
                    </form>
                    <article class="tl-panel gr-answer" hidden>
                        <div class="gr-answer-body"></div>
                        <div class="tl-actions"><span class="tl-status" role="status"></span></div>
                    </article>
                    <div class="gr-points"></div>
                    <article class="tl-panel gr-detail" hidden></article>
                </div>
            </div>`;
        const $ = selector => root.querySelector(selector);
        this.levelsEl = $('.rd-levels');
        this.pointsEl = $('.gr-points');
        this.detailEl = $('.gr-detail');
        this.input = $('.gr-input');
        this.goBtn = $('.gr-go');
        this.answerEl = $('.gr-answer');
        this.answerBody = $('.gr-answer-body');
        this.status = $('.gr-answer .tl-status');

        ToolKit.LEVELS.forEach(level => {
            const points = window.GRAMMAR_POINTS?.[level.id] || [];
            const button = document.createElement('button');
            button.type = 'button';
            button.dataset.level = level.id;
            button.innerHTML = '<strong></strong><small></small>';
            button.querySelector('strong').textContent = level.label;
            button.querySelector('small').textContent = `${points.length} 个语法点`;
            button.addEventListener('click', () => this.selectLevel(level.id));
            this.levelsEl.append(button);
        });
        this.input.addEventListener('input', () => { this.goBtn.disabled = !this.input.value.trim(); });
        this.input.addEventListener('keydown', event => {
            if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) { event.preventDefault(); this.ask(); }
        });
        $('.gr-ask').addEventListener('submit', event => { event.preventDefault(); this.ask(); });
        this.selectLevel(this.level);
    }

    onShow() { this.input.focus(); }

    selectLevel(id) {
        this.level = id;
        this.levelsEl.querySelectorAll('button').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.level === id)));
        const points = window.GRAMMAR_POINTS?.[id] || [];
        this.pointsEl.replaceChildren(...points.map((point, index) => {
            const chip = document.createElement('button');
            chip.type = 'button';
            chip.className = 'gr-chip';
            chip.textContent = point.name;
            chip.addEventListener('click', () => this.showPoint(index));
            return chip;
        }));
        if (points.length) this.showPoint(0);
        else this.detailEl.hidden = true;
    }

    showPoint(index) {
        const point = window.GRAMMAR_POINTS[this.level][index];
        this.pointsEl.querySelectorAll('.gr-chip').forEach((chip, i) => chip.setAttribute('aria-pressed', String(i === index)));
        this.detailEl.innerHTML = `
            <div class="gr-head"><h3></h3><span class="gr-level"></span></div>
            <p class="gr-pattern"></p>
            <p class="gr-explain"></p>
            <h4>例句</h4>
            <ul class="gr-examples"></ul>
            <h4>常见错误</h4>
            <div class="gr-mistake"><p class="gr-wrong"></p><p class="gr-right"></p><p class="gr-note"></p></div>
            <div class="tl-actions"><span class="tl-status" role="status"></span><button type="button" class="tl-ghost gr-more">让 AI 再讲讲</button></div>`;
        const $ = selector => this.detailEl.querySelector(selector);
        $('h3').textContent = point.name;
        $('.gr-level').textContent = ToolKit.levelLabel(this.level);
        $('.gr-pattern').textContent = point.pattern;
        $('.gr-explain').textContent = point.explain;
        $('.gr-examples').replaceChildren(...point.examples.map(example => {
            const item = document.createElement('li');
            item.innerHTML = '<div><p class="gr-zh"></p><p class="gr-py"></p><p class="gr-en"></p></div><button type="button" class="wb-say" aria-label="发音"><i class="ph ph-speaker-high" aria-hidden="true"></i></button><button type="button" class="tl-ghost gr-practice">练朗读</button>';
            item.querySelector('.gr-zh').textContent = example.zh;
            item.querySelector('.gr-py').textContent = example.pinyin;
            item.querySelector('.gr-en').textContent = example.en;
            item.querySelector('.wb-say').addEventListener('click', () => ToolKit.speak(example.zh).catch(error => ToolKit.showError($('.tl-status'), error)));
            item.querySelector('.gr-practice').addEventListener('click', () => this.practice(example.zh));
            return item;
        }));
        $('.gr-wrong').replaceChildren(Object.assign(document.createElement('s'), { textContent: point.mistake.wrong }));
        $('.gr-right').textContent = point.mistake.right;
        $('.gr-note').textContent = point.mistake.note;
        $('.gr-more').addEventListener('click', () => this.ask(`请再讲讲 ${ToolKit.levelLabel(this.level)} 语法点「${point.name}」（${point.pattern}）：` +
            '换一种说法解释它的用法，再给 3 个新的生活化例句（每句附拼音和英文），最后提醒一个容易用错的地方。'));
        this.detailEl.hidden = false;
    }

    // 语音测评的读句子模式。
    practice(text) {
        ToolKit.practice(text);
        const mode = document.querySelector('input[name="group"][value="读句子"]');
        if (mode && !mode.disabled) mode.checked = true;
    }

    buildPrompt(question) {
        return '你是「声达聆」的语法家，给学中文的外国学生讲语法。用简单的简体中文回答，必要时附英文。' +
            '如果学生给的是一个句子：先判断有没有语法错误，有错就指出错在哪里并给出正确说法；再说明句子用到的主要语法点。' +
            '如果学生问的是语法问题：先用一两句话讲清规则，再给 2 到 3 个例句（每句附拼音），最后提醒一个常见错误。' +
            '不要使用 markdown 符号（如 #、*、**），可以用“1.”编号；回答控制在 300 字以内。\n' +
            `学生的输入："""${question}"""`;
    }

    async ask(question = this.input.value.trim()) {
        if (!question) return;
        const request = ++this.request;
        this.status.textContent = '';
        this.answerEl.hidden = false;
        this.answerBody.replaceChildren();
        this.answerEl.setAttribute('aria-busy', 'true');
        const slow = setTimeout(() => { if (request === this.request) this.answerBody.textContent = '语法家正在思考…'; }, 400);
        try {
            const answer = await ToolKit.setBusy(this.goBtn, '思考中…', () => ToolKit.ask(this.buildPrompt(question)));
            if (request !== this.request) return;
            this.answerBody.replaceChildren(...answer.replace(/\*\*|^#+\s*/gm, '').split('\n').filter(line => line.trim())
                .map(line => Object.assign(document.createElement('p'), { textContent: line.trim() })));
            this.answerEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        } catch (error) {
            if (request !== this.request) return;
            this.answerBody.replaceChildren();
            ToolKit.showError(this.status, error);
        } finally {
            clearTimeout(slow);
            if (request === this.request) {
                this.answerEl.removeAttribute('aria-busy');
                this.goBtn.disabled = !this.input.value.trim();
            }
        }
    }
}

if (typeof window !== 'undefined') window.GrammarTool = GrammarTool;
