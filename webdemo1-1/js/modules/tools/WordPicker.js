// 点词查词：把中文按词切开，点一个词或划选几个字，弹出拼音、释义、发音和收藏。阅读家、中外互译共用。
class WordPicker {
    static HAN = /[\u3400-\u9fff]/;
    static dict = null;
    static segmenter = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter('zh', { granularity: 'word' }) : null;

    // 文本切成 [片段, 是否可点]；浏览器不支持分词时按字切。
    static split(text) {
        if (!WordPicker.segmenter) return [...text].map(ch => [ch, WordPicker.HAN.test(ch)]);
        return [...WordPicker.segmenter.segment(text)].map(part => [part.segment, part.isWordLike && WordPicker.HAN.test(part.segment)]);
    }

    // 全部 HSK 词表合成一本查词词典（同形词取第一个，即较低等级）。
    static dictionary() {
        if (!WordPicker.dict) {
            WordPicker.dict = Promise.all(ToolKit.LEVELS.map(level => WordBookTool.loadBook(level.id).catch(() => [])))
                .then(books => {
                    const map = new Map();
                    books.flat().forEach(row => { if (!map.has(row.word)) map.set(row.word, row); });
                    return map;
                });
        }
        return WordPicker.dict;
    }

    // 先查 HSK 词表，查不到再问 AI。
    static async lookup(word) {
        const dict = await WordPicker.dictionary();
        if (dict.has(word)) return dict.get(word);
        const answer = await ToolKit.ask(`中文词语「${word}」：只输出一行，格式为“带声调拼音|简短英文释义”，不要其他内容。`);
        const [pinyin = '', meaning = ''] = answer.split('\n')[0].split(/\s*[|｜]\s*/);
        return { word, pinyin: pinyin.trim(), meaning: meaning.trim(), book: '' };
    }

    constructor(container, source) {
        this.container = container;
        this.source = source;
        container.classList.add('wp-text');
        container.addEventListener('click', event => this.onClick(event));
        container.addEventListener('mouseup', () => this.onSelect());
        document.addEventListener('mousedown', event => {
            if (this.pop && !this.pop.contains(event.target) && !event.target.closest?.('.wp-word')) this.close();
        });
        document.addEventListener('keydown', event => { if (event.key === 'Escape') this.close(); });
        window.addEventListener('scroll', () => this.close(), true);
        document.addEventListener('wordbook:change', () => this.markSaved());
    }

    wrap(elements) {
        this.close();
        for (const element of elements) {
            const parts = WordPicker.split(element.textContent).map(([text, word]) => {
                if (!word) return document.createTextNode(text);
                const span = document.createElement('span');
                span.className = 'wp-word';
                span.textContent = text;
                return span;
            });
            element.replaceChildren(...parts);
        }
        this.markSaved();
        // 词典加载后细分：浏览器会把“我想”“我的”当成一个词。
        WordPicker.dictionary().then(dict => {
            this.container.querySelectorAll('.wp-word').forEach(span => {
                const pieces = WordPicker.refine(span.textContent, dict);
                if (pieces.length < 2) return;
                span.replaceWith(...pieces.map(text => Object.assign(document.createElement('span'), { className: 'wp-word', textContent: text })));
            });
            this.markSaved();
        });
    }

    // 只拆两个字、且两个字都是词典词的块（如“我想”“我的”）；更长的块多是专有名词，留给 AI 查。
    static refine(text, dict) {
        if (text.length !== 2 || dict.has(text) || ![...text].every(ch => dict.has(ch))) return [text];
        return [...text];
    }

    // 收藏的词在正文里加下划线；被切碎的词（最多 3 段相邻）合起来也能匹配。
    markSaved() {
        const saved = new Set(ToolKit.loadWords().map(item => item.word));
        const spans = [...this.container.querySelectorAll('.wp-word')];
        spans.forEach(span => span.classList.remove('wp-saved'));
        spans.forEach((span, index) => {
            let run = [span];
            for (let next = index + 1; next < index + 3 && spans[next] === run.at(-1).nextSibling; next++) run.push(spans[next]);
            while (run.length && !saved.has(run.map(item => item.textContent).join(''))) run = run.slice(0, -1);
            run.forEach(item => item.classList.add('wp-saved'));
        });
    }

    // 分词常把词典里的词切碎（如“中秋节”切成“中秋 / 节”），点击时向后合并，取词典里最长的那个。
    async onClick(event) {
        const span = event.target.closest('.wp-word');
        if (!span || window.getSelection()?.toString().trim()) return;
        const spans = [span];
        for (let next = span.nextSibling; spans.length < 3 && next?.classList?.contains('wp-word'); next = next.nextSibling) spans.push(next);
        const dict = await WordPicker.dictionary();
        let count = spans.length;
        while (count > 1 && !dict.has(spans.slice(0, count).map(item => item.textContent).join(''))) count--;
        const picked = spans.slice(0, count);
        this.show(picked.map(item => item.textContent).join(''), span.getBoundingClientRect(), picked);
    }

    onSelect() {
        const selection = window.getSelection();
        const text = selection?.toString().replace(/\s/g, '') || '';
        if (!text || !this.container.contains(selection.anchorNode) || !/^[\u3400-\u9fff]{1,12}$/.test(text)) return;
        this.show(text, selection.getRangeAt(0).getBoundingClientRect(), []);
    }

    close() {
        this.token = null;
        this.pop?.remove();
        this.pop = null;
        this.container.querySelectorAll('.wp-active').forEach(span => span.classList.remove('wp-active'));
    }

    async show(word, rect, spans) {
        this.close();
        spans.forEach(span => span.classList.add('wp-active'));
        const pop = this.pop = document.createElement('div');
        pop.className = 'wp-pop';
        pop.setAttribute('role', 'dialog');
        pop.setAttribute('aria-label', '查词');
        pop.innerHTML = `
            <div class="wp-head"><b></b><button type="button" class="wb-say" aria-label="发音"><i class="ph ph-speaker-high" aria-hidden="true"></i></button>
                <button type="button" class="wp-close" aria-label="关闭"><i class="ph ph-x" aria-hidden="true"></i></button></div>
            <p class="wp-py"></p><p class="wp-mean"></p>
            <div class="wp-foot"><span class="tl-status" role="status"></span><button type="button" class="tl-save" hidden></button></div>`;
        pop.querySelector('b').textContent = word;
        pop.querySelector('.wp-close').addEventListener('click', () => this.close());
        const status = pop.querySelector('.tl-status');
        pop.querySelector('.wb-say').addEventListener('click', () => ToolKit.speak(word).catch(error => ToolKit.showError(status, error)));
        document.body.append(pop);
        this.place(pop, rect);

        const token = this.token = {};
        // 查词较慢（问 AI）时才显示“查询中”，避免一闪而过。
        const slow = setTimeout(() => { if (this.token === token) pop.querySelector('.wp-mean').textContent = '查询中…'; }, 400);
        try {
            const entry = await WordPicker.lookup(word);
            if (this.token !== token) return;
            pop.querySelector('.wp-py').textContent = [entry.pinyin, entry.book ? ToolKit.levelLabel(entry.book) : ''].filter(Boolean).join(' · ');
            pop.querySelector('.wp-mean').textContent = entry.meaning || '暂无释义';
            const save = pop.querySelector('.tl-save');
            const sync = () => {
                const saved = ToolKit.hasWord(word);
                save.textContent = saved ? '已收藏' : '收藏到单词本';
                save.setAttribute('aria-pressed', String(saved));
            };
            sync();
            save.hidden = false;
            save.addEventListener('click', () => {
                ToolKit.toggleWord({ word, pinyin: entry.pinyin, meaning: entry.meaning, level: entry.book, source: this.source });
                sync();
            });
        } catch (error) {
            if (this.token !== token) return;
            pop.querySelector('.wp-mean').textContent = '';
            ToolKit.showError(status, error);
        } finally {
            clearTimeout(slow);
            if (this.token === token) this.place(pop, rect);
        }
    }

    // 卡片放在词下方，放不下就放上方，左右不超出窗口。
    place(pop, rect) {
        const gap = 8;
        const width = pop.offsetWidth;
        const height = pop.offsetHeight;
        const left = Math.min(Math.max(rect.left, gap), window.innerWidth - width - gap);
        const below = rect.bottom + gap;
        const top = below + height > window.innerHeight - gap ? Math.max(rect.top - height - gap, gap) : below;
        pop.style.left = left + 'px';
        pop.style.top = top + 'px';
    }
}

if (typeof window !== 'undefined') window.WordPicker = WordPicker;
if (typeof module !== 'undefined' && module.exports) module.exports = WordPicker;
