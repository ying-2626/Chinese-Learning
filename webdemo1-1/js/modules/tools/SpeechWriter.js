// 演讲家: form on the left, generated speech on the right. First line of the answer is the title.
class SpeechWriterTool {
    static OCCASIONS = ['课堂展示', '演讲比赛', '自我介绍', '节日致辞', '毕业典礼', '工作汇报'];
    static DURATIONS = [{ value: 1, label: '1 分钟' }, { value: 3, label: '3 分钟' }, { value: 5, label: '5 分钟' }];
    static STYLES = ['正式', '亲切', '激昂'];
    // Learners read slower than native speakers; roughly 180 characters per minute.
    static CHARS_PER_MINUTE = 180;

    constructor(root) {
        this.state = { occasion: '课堂展示', duration: 3, style: '亲切', level: '4' };
        this.request = 0;
        root.innerHTML = `
            <div class="sp-layout">
                <form class="tl-panel sp-form">
                    <label class="tl-field"><span>演讲主题</span>
                        <input class="sp-topic" maxlength="60" placeholder="例如：我眼中的中国" required>
                    </label>
                    <div class="tl-field"><span>场合</span><div class="tl-chips sp-occasion"></div></div>
                    <div class="tl-field"><span>时长</span><div class="tl-chips sp-duration"></div></div>
                    <div class="tl-field"><span>语言难度</span><div class="tl-chips sp-level"></div></div>
                    <div class="tl-field"><span>风格</span><div class="tl-chips sp-style"></div></div>
                    <label class="tl-field"><span>其他要求</span>
                        <textarea class="sp-extra" maxlength="200" rows="3" placeholder="选填，例如：开头讲一个小故事"></textarea>
                    </label>
                    <button type="submit" class="tl-primary sp-go" disabled>生成演讲稿</button>
                </form>
                <article class="tl-panel sp-out">
                    <div class="sp-empty"><img src="SVG/演讲家.svg" alt=""></div>
                    <div class="sp-doc" hidden>
                        <h3 class="sp-title"></h3>
                        <div class="sp-body"></div>
                        <p class="sp-meta"></p>
                    </div>
                    <div class="tl-actions">
                        <span class="tl-status" role="status"></span>
                        <button type="button" class="tl-ghost sp-copy" hidden>复制</button>
                        <button type="button" class="tl-ghost sp-practice" hidden>练朗读</button>
                    </div>
                </article>
            </div>`;
        const $ = selector => root.querySelector(selector);
        this.topic = $('.sp-topic');
        this.extra = $('.sp-extra');
        this.goBtn = $('.sp-go');
        this.status = $('.tl-status');
        this.doc = $('.sp-doc');
        this.empty = $('.sp-empty');
        this.copyBtn = $('.sp-copy');
        this.practiceBtn = $('.sp-practice');

        const asOptions = list => list.map(item => typeof item === 'string' ? { value: item, label: item } : item);
        ToolKit.chips($('.sp-occasion'), asOptions(SpeechWriterTool.OCCASIONS), this.state.occasion, value => { this.state.occasion = value; });
        ToolKit.chips($('.sp-duration'), SpeechWriterTool.DURATIONS, this.state.duration, value => { this.state.duration = value; });
        ToolKit.chips($('.sp-level'), ToolKit.LEVELS.map(level => ({ value: level.id, label: level.label })), this.state.level, value => { this.state.level = value; });
        ToolKit.chips($('.sp-style'), asOptions(SpeechWriterTool.STYLES), this.state.style, value => { this.state.style = value; });

        this.topic.addEventListener('input', () => { this.goBtn.disabled = !this.topic.value.trim(); });
        $('.sp-form').addEventListener('submit', event => { event.preventDefault(); this.generate(); });
        this.copyBtn.addEventListener('click', () => ToolKit.copy(this.plainText(true), this.copyBtn));
        this.practiceBtn.addEventListener('click', () => ToolKit.practice(this.plainText(false)));
    }

    onShow() { this.topic.focus(); }

    plainText(withTitle) {
        const body = [...this.doc.querySelectorAll('.sp-body p')].map(p => p.textContent).join('\n');
        return withTitle ? this.doc.querySelector('.sp-title').textContent + '\n\n' + body : body;
    }

    buildPrompt() {
        const { occasion, duration, style, level } = this.state;
        const chars = duration * SpeechWriterTool.CHARS_PER_MINUTE;
        const extra = this.extra.value.trim();
        return `请写一篇中文演讲稿，给正在学中文的外国学生使用。\n` +
            `主题：${this.topic.value.trim()}\n场合：${occasion}\n时长：约 ${duration} 分钟，正文约 ${chars} 字\n` +
            `语言难度：词汇和句式控制在 ${ToolKit.levelLabel(level)} 水平，避免超纲的生僻词\n风格：${style}\n` +
            (extra ? `其他要求：${extra}\n` : '') +
            '输出要求：第一行只写标题；之后每段一行，段落之间空一行；包含开场问候和结尾致谢；' +
            '不要输出拼音、注释、说明文字或任何 markdown 符号。';
    }

    async generate() {
        if (!this.topic.value.trim()) return;
        const request = ++this.request;
        this.status.textContent = '';
        try {
            const answer = await ToolKit.setBusy(this.goBtn, '撰写中…', () => ToolKit.ask(this.buildPrompt()));
            if (request === this.request) this.show(answer);
        } catch (error) {
            if (request === this.request) ToolKit.showError(this.status, error);
        }
    }

    show(answer) {
        const lines = answer.split('\n').map(line => line.replace(/^[#*\s]+|\*+$/g, '').trim()).filter(Boolean);
        const title = (lines.shift() || '').replace(/^(标题|题目)[:：]\s*/, '');
        const body = this.doc.querySelector('.sp-body');
        body.replaceChildren(...lines.map(line => Object.assign(document.createElement('p'), { textContent: line })));
        this.doc.querySelector('.sp-title').textContent = title;
        const count = lines.join('').replace(/\s/g, '').length;
        this.doc.querySelector('.sp-meta').textContent = `${count} 字 · 约 ${Math.max(1, Math.round(count / SpeechWriterTool.CHARS_PER_MINUTE))} 分钟 · ${ToolKit.levelLabel(this.state.level)}`;
        this.doc.hidden = false;
        this.empty.hidden = true;
        this.copyBtn.hidden = false;
        this.practiceBtn.hidden = false;
    }
}

if (typeof window !== 'undefined') window.SpeechWriterTool = SpeechWriterTool;
