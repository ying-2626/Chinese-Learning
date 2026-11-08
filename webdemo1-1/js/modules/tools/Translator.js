// 中外互译：左边原文、右边译文。译文下面列出中文一侧的重点词语（拼音、释义），可以单个收藏或全部加入单词本；
// 原文和译文里的中文都可以点词查词、收藏。最近的翻译记在本地，点一下就能找回。
class TranslatorTool {
    static LANGS = ['中文', '英语', '日语', '韩语', '法语', '德语', '西班牙语', '俄语', '葡萄牙语', '意大利语', '阿拉伯语', '泰语', '越南语', '印尼语'];
    static MAX = 2000;
    static HISTORY = 8;
    static HAN = /[㐀-鿿]/g;

    static isChinese(text) {
        const han = (String(text).match(TranslatorTool.HAN) || []).length;
        const letters = String(text).replace(/[\s\d\p{P}\p{S}]/gu, '').length;
        return letters > 0 && han / letters >= 0.5;
    }

    // 解析“译文：/拼音：/生词：”三段；模型没按格式时整段当译文。
    static parse(answer) {
        const text = String(answer).replace(/\r/g, '');
        const pick = (name, next) => {
            const match = text.match(new RegExp(`(?:^|\\n)\\s*${name}[:：]\\s*([\\s\\S]*?)(?=\\n\\s*(?:${next})[:：]|$)`));
            return match ? match[1].trim() : '';
        };
        if (!/(^|\n)\s*译文[:：]/.test(text)) return { translation: text.trim(), pinyin: '', words: [] };
        const translation = pick('译文', '拼音|生词');
        const pinyin = pick('拼音', '生词');
        const words = ToolKit.parseWords(pick('生词', '$^'));
        return { translation, pinyin: /^无$/.test(pinyin) ? '' : pinyin, words };
    }

    constructor(root) {
        this.root = root;
        this.request = 0;
        this.words = [];
        root.innerHTML = `
            <div class="tr2">
                <div class="tr2-bar">
                    <div class="tr2-langs">
                        <label class="tr2-select"><select class="tr2-from" aria-label="原文语言"></select><i class="ph ph-caret-down" aria-hidden="true"></i></label>
                        <button type="button" class="tr2-swap" aria-label="交换语言" title="交换语言"><i class="ph ph-arrows-left-right" aria-hidden="true"></i></button>
                        <label class="tr2-select"><select class="tr2-to" aria-label="译文语言"></select><i class="ph ph-caret-down" aria-hidden="true"></i></label>
                    </div>
                    <label class="tr2-switch"><input type="checkbox" class="tr2-pinyin-toggle" checked><span></span>附拼音</label>
                </div>
                <div class="tr2-panes">
                    <section class="tr2-pane tr2-src">
                        <textarea class="tr2-input" placeholder="输入或粘贴要翻译的文字" aria-label="原文"></textarea>
                        <div class="tr2-foot">
                            <button type="button" class="tr2-icon tr2-clear" aria-label="清空" title="清空"><i class="ph ph-x-circle" aria-hidden="true"></i></button>
                            <span class="tr2-count"></span>
                            <span class="tr2-tip">Ctrl / ⌘ + Enter 翻译</span>
                            <button type="button" class="tr2-go"><i class="ph ph-translate" aria-hidden="true"></i>翻译</button>
                        </div>
                    </section>
                    <section class="tr2-pane tr2-out" aria-live="polite">
                        <div class="tr2-empty"><i class="ph ph-translate" aria-hidden="true"></i><p>译文会出现在这里</p><small>中文部分可以点词查词，重点词语可以一键加入单词本</small></div>
                        <div class="tr2-busy" hidden><span class="ag-spin"></span>正在翻译…</div>
                        <div class="tr2-doc" hidden>
                            <div class="tr2-result"></div>
                            <p class="tr2-py"></p>
                            <div class="tr2-actions">
                                <button type="button" class="tr2-icon" data-act="say" aria-label="朗读译文" title="朗读"><i class="ph ph-speaker-high" aria-hidden="true"></i></button>
                                <button type="button" class="tr2-icon" data-act="copy" aria-label="复制译文" title="复制"><i class="ph ph-copy" aria-hidden="true"></i></button>
                                <button type="button" class="tr2-chip" data-act="practice"><i class="ph ph-microphone" aria-hidden="true"></i>练朗读</button>
                                <span class="tl-status" role="status"></span>
                            </div>
                            <details class="tr2-source" hidden><summary>原文查词</summary><div class="tr2-source-text"></div></details>
                            <section class="tr2-words" hidden>
                                <div class="tr2-words-head"><h4>重点词语</h4><small>点星标收藏，复习时会出现在单词本里</small><button type="button" class="tr2-chip" data-act="save-all"><i class="ph ph-plus" aria-hidden="true"></i>全部加入单词本</button></div>
                                <ul class="tr2-word-list"></ul>
                            </section>
                        </div>
                        <p class="tl-status tr2-error" role="status"></p>
                    </section>
                </div>
                <div class="tr2-history" hidden><span>最近翻译</span><div class="tr2-history-list"></div></div>
            </div>`;
        const $ = selector => root.querySelector(selector);
        this.from = $('.tr2-from');
        this.to = $('.tr2-to');
        this.input = $('.tr2-input');
        this.result = $('.tr2-result');
        this.pinyin = $('.tr2-py');
        this.pinyinToggle = $('.tr2-pinyin-toggle');
        this.goBtn = $('.tr2-go');
        this.error = $('.tr2-error');

        this.from.add(new Option('自动检测', 'auto'));
        TranslatorTool.LANGS.forEach(lang => {
            this.from.add(new Option(lang, lang));
            this.to.add(new Option(lang, lang));
        });
        this.to.value = '中文';

        this.input.addEventListener('input', () => this.updateCount());
        this.input.addEventListener('keydown', event => {
            if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) { event.preventDefault(); this.translate(); }
        });
        this.to.addEventListener('change', () => this.updateToggle());
        $('.tr2-swap').addEventListener('click', () => this.swap());
        $('.tr2-clear').addEventListener('click', () => { this.input.value = ''; this.updateCount(); this.show(null); this.input.focus(); });
        this.goBtn.addEventListener('click', () => this.translate());
        root.querySelector('.tr2-actions').addEventListener('click', event => {
            const act = event.target.closest('[data-act]')?.dataset.act;
            if (act === 'copy') ToolKit.copy(this.result.textContent, event.target.closest('button'));
            if (act === 'practice') ToolKit.practice(this.result.textContent);
            if (act === 'say') ToolKit.speak(this.result.textContent.slice(0, 120)).catch(error => ToolKit.showError(root.querySelector('.tr2-actions .tl-status'), error));
        });
        $('[data-act="save-all"]').addEventListener('click', () => this.saveAll());
        document.addEventListener('wordbook:change', () => this.syncStars());
        this.updateToggle();
        this.updateCount();
        this.renderHistory();
    }

    onShow() { this.input.focus(); }

    historyKey() {
        return ToolKit.userKey('sdl.translate.history');
    }

    loadHistory() {
        try {
            const list = JSON.parse(localStorage.getItem(this.historyKey()) || '[]');
            return Array.isArray(list) ? list.filter(item => item && typeof item.text === 'string') : [];
        } catch (_) {
            return [];
        }
    }

    updateCount() {
        const length = this.input.value.length;
        const count = this.root.querySelector('.tr2-count');
        count.textContent = length ? `${length} / ${TranslatorTool.MAX}` : '';
        count.classList.toggle('tr2-over', length > TranslatorTool.MAX);
        this.goBtn.disabled = !this.input.value.trim() || length > TranslatorTool.MAX;
        this.root.querySelector('.tr2-clear').hidden = !length;
    }

    updateToggle() {
        this.root.querySelector('.tr2-switch').hidden = this.to.value !== '中文';
    }

    swap() {
        const from = this.from.value;
        const to = this.to.value;
        this.from.value = to;
        this.to.value = from === 'auto' ? (to === '中文' ? '英语' : '中文') : from;
        if (this.current?.translation) {
            this.input.value = this.current.translation;
            this.show(null);
        }
        this.updateToggle();
        this.updateCount();
    }

    buildPrompt(text) {
        const target = this.to.value;
        const source = this.from.value === 'auto' ? '' : `原文是${this.from.value}。`;
        const withPinyin = target === '中文' && this.pinyinToggle.checked;
        return `你现在是翻译引擎，用户是学中文的外国学生。${source}把三引号中的文本翻译成${target}；如果原文本身就是${target}，就翻译成${target === '中文' ? '英语' : '中文'}。\n` +
            '严格按下面的格式输出，不要解释、不要加引号，不要使用 markdown 符号：\n' +
            '译文：\n（译文，保持原有分段）\n' +
            `拼音：${withPinyin ? '（译文是中文时，写出译文的带声调拼音；否则写“无”）' : '无'}\n` +
            '生词：\n（从原文和译文中是中文的那一边，挑 3 到 8 个对学习者有用的词语，每行一个，格式：词语|带声调拼音|简短英文释义；两边都没有中文时写“无”）\n' +
            `"""\n${text}\n"""`;
    }

    async translate() {
        const text = this.input.value.trim();
        if (!text || text.length > TranslatorTool.MAX) return;
        const request = ++this.request;
        this.error.textContent = '';
        this.setBusy(true);
        try {
            const answer = await ToolKit.ask(this.buildPrompt(text));
            if (request !== this.request) return;
            const parsed = TranslatorTool.parse(answer);
            if (!parsed.translation) throw new Error('没有得到译文，请重试');
            const item = { text, from: this.from.value, to: this.to.value, ...parsed, at: Date.now() };
            this.show(item);
            this.remember(item);
        } catch (error) {
            if (request === this.request) {
                this.show(this.current);
                ToolKit.showError(this.error, error);
            }
        } finally {
            if (request === this.request) this.setBusy(false);
        }
    }

    setBusy(busy) {
        this.goBtn.disabled = busy || !this.input.value.trim();
        this.goBtn.classList.toggle('tr2-loading', busy);
        this.root.querySelector('.tr2-busy').hidden = !busy;
        if (busy) {
            this.root.querySelector('.tr2-empty').hidden = true;
            this.root.querySelector('.tr2-doc').hidden = true;
        }
    }

    show(item) {
        this.current = item;
        const $ = selector => this.root.querySelector(selector);
        $('.tr2-empty').hidden = Boolean(item);
        $('.tr2-doc').hidden = !item;
        if (!item) return;
        const chinese = TranslatorTool.isChinese(item.translation);
        this.result.textContent = item.translation;
        this.result.classList.toggle('tr2-zh', chinese);
        // 中文译文里点词或划选即可查词、收藏到单词本。
        this.picker ||= new WordPicker(this.result, '中外互译');
        if (chinese) this.picker.wrap([this.result]);
        this.pinyin.textContent = item.pinyin || '';
        this.pinyin.hidden = !item.pinyin;
        $('[data-act="say"]').hidden = !chinese;
        $('[data-act="practice"]').hidden = !chinese;
        // 原文是中文时，也可以在原文里点词。
        const source = $('.tr2-source');
        const sourceChinese = !chinese && TranslatorTool.isChinese(item.text);
        source.hidden = !sourceChinese;
        if (sourceChinese) {
            const box = $('.tr2-source-text');
            box.textContent = item.text;
            this.sourcePicker ||= new WordPicker(box, '中外互译');
            this.sourcePicker.wrap([box]);
            source.open = true;
        }
        this.words = item.words || [];
        $('.tr2-words').hidden = !this.words.length;
        $('.tr2-word-list').replaceChildren(...this.words.map(entry => {
            const row = ToolKit.el('li', 'tr2-word');
            const word = ToolKit.el('span', 'tr2-word-main');
            word.append(ToolKit.el('b', '', entry.word), ToolKit.el('i', '', entry.pinyin || ''));
            const say = ToolKit.el('button', 'tr2-icon');
            say.type = 'button';
            say.setAttribute('aria-label', `朗读 ${entry.word}`);
            say.innerHTML = '<i class="ph ph-speaker-high" aria-hidden="true"></i>';
            say.addEventListener('click', () => ToolKit.speak(entry.word).catch(() => {}));
            const star = ToolKit.el('button', 'tr2-icon tr2-star');
            star.type = 'button';
            star.dataset.word = entry.word;
            star.addEventListener('click', () => ToolKit.toggleWord({ ...entry, source: '中外互译' }));
            row.append(word, ToolKit.el('span', 'tr2-word-mean', entry.meaning || ''), say, star);
            return row;
        }));
        this.syncStars();
    }

    saveAll() {
        const fresh = this.words.filter(entry => !ToolKit.hasWord(entry.word));
        if (!fresh.length) {
            this.root.querySelector('.tr2-actions .tl-status').textContent = '这些词都已经在单词本里了';
            return;
        }
        // 一次写入，避免每个词触发一次刷新。
        const words = ToolKit.loadWords();
        fresh.forEach(entry => words.unshift({ ...entry, source: '中外互译', addedAt: Date.now(), mastered: false }));
        ToolKit.saveWords(words);
        this.root.querySelector('.tr2-actions .tl-status').textContent = `已加入单词本 ${fresh.length} 个词`;
    }

    syncStars() {
        this.root.querySelectorAll('.tr2-star').forEach(star => {
            const saved = ToolKit.hasWord(star.dataset.word);
            star.setAttribute('aria-pressed', String(saved));
            star.setAttribute('aria-label', saved ? `取消收藏 ${star.dataset.word}` : `收藏 ${star.dataset.word}`);
            star.innerHTML = `<i class="${saved ? 'ph-fill' : 'ph'} ph-star" aria-hidden="true"></i>`;
        });
        const all = this.root.querySelector('[data-act="save-all"]');
        if (!all) return;
        const done = this.words.length > 0 && this.words.every(entry => ToolKit.hasWord(entry.word));
        all.disabled = done;
        all.innerHTML = done
            ? '<i class="ph-bold ph-check" aria-hidden="true"></i>已全部加入'
            : '<i class="ph ph-plus" aria-hidden="true"></i>全部加入单词本';
    }

    remember(item) {
        const list = this.loadHistory().filter(entry => !(entry.text === item.text && entry.to === item.to));
        list.unshift(item);
        try {
            localStorage.setItem(this.historyKey(), JSON.stringify(list.slice(0, TranslatorTool.HISTORY)));
        } catch (_) { /* 写满时不记录 */ }
        this.renderHistory();
    }

    renderHistory() {
        const list = this.loadHistory();
        const box = this.root.querySelector('.tr2-history');
        box.hidden = !list.length;
        box.querySelector('.tr2-history-list').replaceChildren(...list.map(item => {
            const chip = ToolKit.el('button', 'tr2-history-item');
            chip.type = 'button';
            chip.title = `${item.text}\n→ ${item.translation}`;
            chip.append(ToolKit.el('span', '', item.text.length > 16 ? item.text.slice(0, 16) + '…' : item.text), ToolKit.el('small', '', item.to));
            chip.addEventListener('click', () => {
                this.input.value = item.text;
                this.from.value = item.from || 'auto';
                this.to.value = item.to;
                this.updateToggle();
                this.updateCount();
                this.show(item);
            });
            return chip;
        }));
    }
}

if (typeof window !== 'undefined') window.TranslatorTool = TranslatorTool;
if (typeof module !== 'undefined' && module.exports) module.exports = TranslatorTool;
