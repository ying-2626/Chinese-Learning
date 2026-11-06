// Shared helpers for the 工具 tabs: AI calls through the existing FastGPT proxy, HSK levels, practice hand-off.
const ToolKit = {
    LEVELS: [
        { id: '1', label: 'HSK 1', words: 500 },
        { id: '2', label: 'HSK 2', words: 1272 },
        { id: '3', label: 'HSK 3', words: 2245 },
        { id: '4', label: 'HSK 4', words: 3245 },
        { id: '5', label: 'HSK 5', words: 4316 },
        { id: '6', label: 'HSK 6', words: 5456 },
        { id: '7-9', label: 'HSK 7–9', words: 11092 }
    ],

    TOPICS: ['日常生活', '校园学习', '旅行出行', '美食', '节日文化', '工作职场', '科技', '自然环境'],

    levelLabel(id) {
        return this.LEVELS.find(level => level.id === id)?.label || 'HSK ' + id;
    },

    // One-off request without chatId, so tool prompts never mix into the AI 对话 history.
    async ask(prompt) {
        const response = await axios({
            url: CONFIG.BACKEND_API + '/api/fastgpt/chat/completions',
            method: 'post',
            data: { stream: false, detail: false, messages: [{ role: 'user', content: prompt }] },
            headers: LegacyContent.headers(true),
            withCredentials: true
        });
        const answer = LegacyContent.result(response)?.choices?.[0]?.message?.content;
        if (typeof answer !== 'string' || !answer.trim()) throw new Error('AI 未返回有效内容，请重试');
        return answer.trim();
    },

    // Shows an error in a tool's status line; auth errors get a login link.
    showError(statusEl, error) {
        statusEl.replaceChildren();
        const message = document.createElement('span');
        message.textContent = error?.message || '服务暂时不可用，请稍后重试';
        statusEl.append(message);
        if (LegacyContent.isAuthError(error) || !LegacyContent.getUser()) {
            const login = document.createElement('a');
            login.href = 'login.html';
            login.textContent = '前往登录';
            statusEl.append(login);
        }
    },

    async setBusy(button, busyText, task) {
        const label = button.textContent;
        button.disabled = true;
        button.setAttribute('aria-busy', 'true');
        button.textContent = busyText;
        try {
            return await task();
        } finally {
            button.disabled = false;
            button.removeAttribute('aria-busy');
            button.textContent = label;
        }
    },

    async copy(text, button) {
        try {
            await navigator.clipboard.writeText(text);
            const label = button.textContent;
            button.textContent = '已复制';
            setTimeout(() => { button.textContent = label; }, 1200);
        } catch (_) {
            button.textContent = '复制失败';
        }
    },

    // Opens 语音测评 in 读段落 mode with the given text, same hand-off as 考试冲刺.
    practice(text) {
        document.querySelector('#sidebar .side-footer.speech-evaluation')?.click();
        const mode = document.querySelector('input[name="group"][value="读段落"]');
        if (mode && !mode.disabled) mode.checked = true;
        const box = document.getElementById('evalText');
        if (box && box.getAttribute('contenteditable') !== 'false') {
            box.textContent = text;
            box.focus();
        }
    },

    chips(container, values, current, onSelect) {
        container.replaceChildren();
        values.forEach(({ value, label }) => {
            const chip = document.createElement('button');
            chip.type = 'button';
            chip.className = 'tl-chip';
            chip.textContent = label;
            chip.setAttribute('aria-pressed', String(value === current));
            chip.addEventListener('click', () => {
                container.querySelectorAll('.tl-chip').forEach(item => item.setAttribute('aria-pressed', 'false'));
                chip.setAttribute('aria-pressed', 'true');
                onSelect(value);
            });
            container.append(chip);
        });
    },

    // 生词本与背词进度按账号存在本浏览器；后端暂无单词表。
    userKey(prefix) {
        const user = LegacyContent.getUser();
        return prefix + '.' + (user?.id ?? user?.userId ?? user?.email ?? 'guest');
    },

    wordKey() {
        return this.userKey('sdl.wordbook');
    },

    // 朗读词语或句子（与语音测评“听示范”同一接口），音频按文本缓存。
    audio: new Map(),
    player: null,
    async speak(text) {
        let url = this.audio.get(text);
        if (!url) {
            const response = await fetch(CONFIG.BACKEND_API + '/api/interaction/reference-tts', {
                method: 'POST', headers: LegacyContent.headers(true), body: JSON.stringify({ text })
            });
            if (!response.ok) {
                throw new Error(response.status === 401 ? '登录已失效，请重新登录'
                    : response.status === 503 ? '发音服务暂时不可用' : '发音加载失败，请重试');
            }
            url = URL.createObjectURL(await response.blob());
            this.audio.set(text, url);
        }
        this.player?.pause();
        this.player = new Audio(url);
        await this.player.play();
    },

    loadWords() {
        try {
            const words = JSON.parse(localStorage.getItem(this.wordKey()) || '[]');
            return Array.isArray(words) ? words.filter(item => item && typeof item.word === 'string') : [];
        } catch (_) {
            return [];
        }
    },

    saveWords(words) {
        localStorage.setItem(this.wordKey(), JSON.stringify(words));
        document.dispatchEvent(new CustomEvent('wordbook:change'));
    },

    hasWord(word) {
        return this.loadWords().some(item => item.word === word);
    },

    // Adds the word, or removes it if already saved. Returns whether it is saved afterwards.
    toggleWord(entry) {
        const words = this.loadWords();
        const index = words.findIndex(item => item.word === entry.word);
        if (index >= 0) words.splice(index, 1);
        else words.unshift({ ...entry, addedAt: Date.now(), mastered: false });
        this.saveWords(words);
        return index < 0;
    },

    // Parses "词语|拼音|释义|例句" lines; lines in any other shape are ignored.
    parseWords(text) {
        return text.split('\n')
            .map(line => line.replace(/^\s*(?:[-*•]|\d+[.、)])\s*/, '').split(/\s*[|｜]\s*/))
            .filter(parts => parts.length >= 3 && /[一-鿿]/.test(parts[0]) && parts[0].length <= 12)
            .map(([word, pinyin, meaning, example = '']) => ({ word, pinyin, meaning, example }));
    }
};

if (typeof window !== 'undefined') window.ToolKit = ToolKit;
if (typeof module !== 'undefined' && module.exports) module.exports = ToolKit;
