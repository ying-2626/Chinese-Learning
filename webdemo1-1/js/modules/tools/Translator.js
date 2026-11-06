// 中外互译: two-pane translator. The AI returns only the translation, optionally followed by "---" and pinyin.
class TranslatorTool {
    static LANGS = ['中文', '英语', '日语', '韩语', '法语', '德语', '西班牙语', '俄语', '葡萄牙语', '意大利语', '阿拉伯语', '泰语', '越南语', '印尼语'];
    static MAX = 2000;

    constructor(root) {
        this.root = root;
        this.request = 0;
        root.innerHTML = `
            <div class="tr-bar">
                <select class="tr-from" aria-label="原文语言"></select>
                <button type="button" class="tr-swap" aria-label="交换语言"><i class="ph ph-arrows-left-right" aria-hidden="true"></i></button>
                <select class="tr-to" aria-label="译文语言"></select>
                <label class="tr-pinyin"><input type="checkbox" checked> 附拼音</label>
            </div>
            <div class="tr-panes">
                <div class="tr-pane">
                    <textarea class="tr-input" placeholder="输入要翻译的文字" aria-label="原文"></textarea>
                    <div class="tr-foot">
                        <span class="tr-count">0 / ${TranslatorTool.MAX}</span>
                        <button type="button" class="tl-ghost tr-clear">清空</button>
                        <button type="button" class="tl-primary tr-go">翻译</button>
                    </div>
                </div>
                <div class="tr-pane tr-out">
                    <div class="tr-result" aria-live="polite"></div>
                    <p class="tr-py"></p>
                    <div class="tr-foot">
                        <span class="tl-status" role="status"></span>
                        <button type="button" class="tl-ghost tr-practice" hidden>练朗读</button>
                        <button type="button" class="tl-ghost tr-copy" hidden>复制</button>
                    </div>
                </div>
            </div>`;
        const $ = selector => root.querySelector(selector);
        this.from = $('.tr-from');
        this.to = $('.tr-to');
        this.input = $('.tr-input');
        this.result = $('.tr-result');
        this.pinyin = $('.tr-py');
        this.pinyinToggle = $('.tr-pinyin');
        this.status = $('.tl-status');
        this.goBtn = $('.tr-go');
        this.copyBtn = $('.tr-copy');
        this.practiceBtn = $('.tr-practice');

        this.from.add(new Option('自动检测', 'auto'));
        TranslatorTool.LANGS.forEach(lang => {
            this.from.add(new Option(lang, lang));
            this.to.add(new Option(lang, lang));
        });
        this.to.value = '英语';

        this.input.addEventListener('input', () => this.updateCount());
        this.input.addEventListener('keydown', event => {
            if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) this.translate();
        });
        this.to.addEventListener('change', () => this.updatePinyinToggle());
        $('.tr-swap').addEventListener('click', () => this.swap());
        $('.tr-clear').addEventListener('click', () => { this.input.value = ''; this.updateCount(); this.showResult(''); this.input.focus(); });
        this.goBtn.addEventListener('click', () => this.translate());
        this.copyBtn.addEventListener('click', () => ToolKit.copy(this.result.textContent, this.copyBtn));
        this.practiceBtn.addEventListener('click', () => ToolKit.practice(this.result.textContent));
        this.updatePinyinToggle();
        this.updateCount();
    }

    onShow() { this.input.focus(); }

    updateCount() {
        const length = this.input.value.length;
        this.root.querySelector('.tr-count').textContent = `${length} / ${TranslatorTool.MAX}`;
        this.goBtn.disabled = !this.input.value.trim() || length > TranslatorTool.MAX;
    }

    updatePinyinToggle() {
        this.pinyinToggle.hidden = this.to.value !== '中文';
    }

    swap() {
        const from = this.from.value;
        const to = this.to.value;
        this.from.value = to;
        this.to.value = from === 'auto' ? (to === '中文' ? '英语' : '中文') : from;
        if (this.result.textContent) {
            this.input.value = this.result.textContent;
            this.showResult('');
        }
        this.updatePinyinToggle();
        this.updateCount();
    }

    showResult(text, pinyin = '') {
        this.result.textContent = text;
        // 中文译文里点词或划选即可查词、收藏到单词本。
        this.picker ||= new WordPicker(this.result, '中外互译');
        this.picker.wrap([this.result]);
        this.pinyin.textContent = pinyin;
        this.copyBtn.hidden = !text;
        this.practiceBtn.hidden = !text || this.to.value !== '中文';
    }

    buildPrompt(text) {
        const target = this.to.value;
        const source = this.from.value === 'auto' ? '' : `原文是${this.from.value}。`;
        const withPinyin = target === '中文' && this.pinyinToggle.querySelector('input').checked;
        return `你现在是翻译引擎。${source}把三引号中的文本翻译成${target}；如果原文本身就是${target}，就翻译成${target === '英语' ? '中文' : '英语'}。` +
            '只输出译文，保持原有分段，不要解释、不要加引号或任何前缀。' +
            (withPinyin ? '译文之后另起一行输出三个减号 ---，再另起一行输出译文的带声调拼音。' : '') +
            `\n"""\n${text}\n"""`;
    }

    async translate() {
        const text = this.input.value.trim();
        if (!text || text.length > TranslatorTool.MAX) return;
        const request = ++this.request;
        this.status.textContent = '';
        try {
            const answer = await ToolKit.setBusy(this.goBtn, '翻译中…', () => ToolKit.ask(this.buildPrompt(text)));
            if (request !== this.request) return;
            const [translation, pinyin = ''] = answer.split(/\n\s*-{3,}\s*\n/);
            this.showResult(translation.trim(), pinyin.trim());
        } catch (error) {
            if (request === this.request) ToolKit.showError(this.status, error);
        } finally {
            this.updateCount();
        }
    }
}

if (typeof window !== 'undefined') window.TranslatorTool = TranslatorTool;
