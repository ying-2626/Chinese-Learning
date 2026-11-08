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
        return this.chat([{ role: 'user', content: prompt }]);
    },

    // 多轮请求：messages 为 [{ role: 'system'|'user'|'assistant', content }]，模型不保存历史，由调用方带上。
    async chat(messages) {
        const response = await axios({
            url: CONFIG.BACKEND_API + '/api/fastgpt/chat/completions',
            method: 'post',
            data: { stream: false, messages },
            headers: LegacyContent.headers(true),
            withCredentials: true,
            timeout: 65000
        });
        const answer = LegacyContent.result(response)?.choices?.[0]?.message?.content;
        if (typeof answer !== 'string' || !answer.trim()) throw new Error('AI 未返回有效内容，请重试');
        return answer.trim();
    },

    // 流式请求超过这么久没有收到新内容就断开。
    STREAM_IDLE_MS: 30000,

    // 同一个页面同一时间只跑一条流式回答（服务器也是每个用户一条），其余按先后排队，轮到了自动开始。
    // onQueue(n)：n > 0 表示前面还有 n 条，0 表示开始生成，-1 表示在服务器上排队（比如另一个标签页正在生成）。
    streamSlots: { active: false, waiters: [] },

    acquireStream(signal, onQueue) {
        const slots = this.streamSlots;
        if (!slots.active && !slots.waiters.length) {
            slots.active = true;
            return Promise.resolve();
        }
        return new Promise((resolve, reject) => {
            const waiter = { resolve, onQueue };
            const abort = () => {
                const index = slots.waiters.indexOf(waiter);
                if (index >= 0) slots.waiters.splice(index, 1);
                this.notifyQueue();
                reject(this.streamError(null, false, signal));
            };
            waiter.cleanup = () => signal?.removeEventListener('abort', abort);
            signal?.addEventListener('abort', abort, { once: true });
            slots.waiters.push(waiter);
            this.notifyQueue();
        });
    },

    notifyQueue() {
        this.streamSlots.waiters.forEach((waiter, index) => waiter.onQueue?.(index + 1));
    },

    releaseStream() {
        const slots = this.streamSlots;
        const next = slots.waiters.shift();
        if (!next) { slots.active = false; return; }
        next.cleanup?.();
        next.onQueue?.(0);
        next.resolve();
        this.notifyQueue();
    },

    // 流式多轮请求：onDelta(片段, 累计全文) 逐段回调，返回完整回答。signal 中断时抛出 aborted 错误（排队中也可以中断）。
    async chatStream(messages, { onDelta, signal, onQueue } = {}) {
        if (signal?.aborted) throw this.streamError(null, false, signal);
        await this.acquireStream(signal, onQueue);
        try {
            return await this.streamOnce(messages, { onDelta, signal, onQueue });
        } finally {
            this.releaseStream();
        }
    },

    // 登录态在自定义 session 请求头里，EventSource 设不了请求头，所以用 fetch 读 SSE。
    // 浏览器不支持流或后端还没有流式接口（404/405）时，自动退回整段返回的 chat()。
    async streamOnce(messages, { onDelta, signal, onQueue } = {}) {
        if (typeof fetch !== 'function' || typeof TextDecoder === 'undefined' || typeof ReadableStream === 'undefined') {
            return this.chat(messages);
        }
        const headers = { ...LegacyContent.headers(true), Accept: 'text/event-stream' };
        const controller = new AbortController();
        const abort = () => controller.abort();
        if (signal?.aborted) throw this.streamError(null, false, signal);
        signal?.addEventListener('abort', abort);
        let timedOut = false;
        let idle = 0;
        const touch = () => {
            clearTimeout(idle);
            idle = setTimeout(() => { timedOut = true; controller.abort(); }, this.STREAM_IDLE_MS);
        };
        try {
            touch();
            let response;
            try {
                response = await fetch(CONFIG.BACKEND_API + '/api/fastgpt/chat/stream', {
                    method: 'POST', headers, credentials: 'include', signal: controller.signal,
                    body: JSON.stringify({ stream: true, messages })
                });
            } catch (error) {
                throw this.streamError(error, timedOut, signal);
            }
            if (response.status === 404 || response.status === 405) {
                clearTimeout(idle);
                return this.chat(messages);
            }
            const type = response.headers.get('content-type') || '';
            if (!type.includes('text/event-stream')) {
                // 校验没通过时后端直接返回 { code, message } 格式的 JSON。
                let data = null;
                try { data = await response.json(); } catch (_) { /* 非 JSON */ }
                const error = new Error(data?.message || '服务暂时不可用，请稍后重试');
                error.code = data?.code;
                throw error;
            }
            const reader = response.body.getReader();
            const decoder = new TextDecoder();
            const parser = this.sseParser();
            let text = '';
            let done = false;
            for (;;) {
                let chunk;
                try {
                    chunk = await reader.read();
                } catch (error) {
                    throw this.streamError(error, timedOut, signal);
                }
                if (chunk.done) break;
                touch();
                for (const event of parser.push(decoder.decode(chunk.value, { stream: true }))) {
                    let data = null;
                    try { data = event.data ? JSON.parse(event.data) : null; } catch (_) { data = null; }
                    if (event.event === 'error') throw new Error(data?.message || 'AI 回复失败，请稍后重试');
                    if (event.event === 'done') { done = true; continue; }
                    if (event.event === 'queued') { onQueue?.(-1); continue; }
                    if (event.event === 'started') { onQueue?.(0); continue; }
                    if (typeof data?.t === 'string' && data.t) {
                        text += data.t;
                        onDelta?.(data.t, text);
                    }
                }
            }
            if (!done) throw new Error('连接中断，回答没有生成完，请重试');
            if (!text.trim()) throw new Error('AI 未返回有效内容，请重试');
            return text.trim();
        } finally {
            clearTimeout(idle);
            signal?.removeEventListener('abort', abort);
        }
    },

    streamError(error, timedOut, signal) {
        if (signal?.aborted) {
            const stopped = new Error('已停止');
            stopped.aborted = true;
            return stopped;
        }
        if (timedOut) {
            const timeout = new Error('请求超时，请稍后重试');
            timeout.code = 'ETIMEDOUT';
            return timeout;
        }
        return new Error('网络连接失败，请检查网络后重试');
    },

    // SSE 分帧：push(文本片段) 返回这次凑齐的事件 [{ event, data }]；跨片段的半个事件留到下次。
    sseParser() {
        let buffer = '';
        return {
            push(chunk) {
                buffer = (buffer + chunk).replace(/\r\n/g, '\n');
                const events = [];
                let index;
                while ((index = buffer.indexOf('\n\n')) >= 0) {
                    const raw = buffer.slice(0, index);
                    buffer = buffer.slice(index + 2);
                    let event = 'message';
                    const data = [];
                    raw.split('\n').forEach(line => {
                        if (!line || line.startsWith(':')) return;
                        const colon = line.indexOf(':');
                        const field = colon < 0 ? line : line.slice(0, colon);
                        let value = colon < 0 ? '' : line.slice(colon + 1);
                        if (value.startsWith(' ')) value = value.slice(1);
                        if (field === 'event') event = value;
                        else if (field === 'data') data.push(value);
                    });
                    if (data.length || event !== 'message') events.push({ event, data: data.join('\n') });
                }
                return events;
            }
        };
    },

    // 网络层错误是英文，统一换成学习者能看懂的提示。
    errorText(error) {
        return error?.code === 'ECONNABORTED' || error?.code === 'ETIMEDOUT' || /timeout/i.test(error?.message || '')
            ? '请求超时，请稍后重试'
            : error?.message === 'Network Error' || error?.message === 'Failed to fetch'
                ? '网络连接失败，请检查网络后重试'
                : error?.message || '服务暂时不可用，请稍后重试';
    },

    // Shows an error in a tool's status line; auth errors get a login link.
    showError(statusEl, error) {
        statusEl.replaceChildren();
        const message = document.createElement('span');
        message.textContent = this.errorText(error);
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

    // 腾讯口语评测按汉字或英文单词计字数，与 SpeechEvalModule.countUnits 一致。
    countUnits(text) {
        return (String(text).match(/[\u3400-\u9fff\uf900-\ufaff]|[A-Za-z0-9']+/g) || []).length;
    },

    // 选练习模式并把内容控制在该模式的字数上限内（读汉字/读句子 30，读段落 120），超出时按句截取。
    practicePlan(text, mode) {
        const clean = String(text || '').replace(/[#*`>]/g, '').replace(/[ \t]+/g, ' ').replace(/\n{2,}/g, '\n').trim();
        const units = this.countUnits(clean);
        const chosen = mode || (units <= 4 && !/[，。！？、,.!?\s]/.test(clean) ? '读汉字' : units <= 30 ? '读句子' : '读段落');
        const limit = chosen === '读段落' ? 120 : 30;
        if (units <= limit) return { mode: chosen, text: clean, note: '' };
        let out = '';
        for (const sentence of clean.match(/[^。！？!?；;\n]+[。！？!?；;]?\n?/g) || [clean]) {
            if (this.countUnits(out + sentence) > limit) break;
            out += sentence;
        }
        if (!out) {
            for (const ch of clean) {
                if (this.countUnits(out + ch) > limit) break;
                out += ch;
            }
        }
        return { mode: chosen, text: out.trim(), note: `一次最多读 ${limit} 个字，已截取前面一部分；读完可以点「自己输入」粘贴后面的内容。` };
    },

    // 打开语音测评并填入内容；listen 为 true 时是“听后重复”：先播放示范音、原文先模糊，点文字框才显示。
    practice(text, { mode, listen = false } = {}) {
        const plan = this.practicePlan(text, mode);
        document.querySelector('#sidebar .side-footer.speech-evaluation')?.click();
        const radio = document.querySelector(`input[name="group"][value="${plan.mode}"]`);
        if (radio && !radio.disabled) radio.checked = true;
        const box = document.getElementById('evalText');
        if (box && box.getAttribute('contenteditable') !== 'false') {
            box.textContent = plan.text;
            box.focus();
        }
        this.listenMode(listen);
        const status = document.getElementById('recording_status');
        if (!listen) {
            if (status) status.textContent = plan.note;
            return;
        }
        // 示范音按钮开始时会清空提示，所以先点示范再写提示。
        setTimeout(() => {
            document.getElementById('practice_demo')?.click();
            if (status) status.textContent = '听后重复：先听一遍（可点「听示范」再听），再按「开始录音」复述；点文字框可以看原文。';
        }, 300);
    },

    listenMode(on) {
        const panel = document.getElementById('speech-evaluation');
        const box = document.getElementById('evalText');
        if (!panel || !box) return;
        panel.classList.toggle('eval-listen', on);
        if (!this.listenBound) {
            this.listenBound = true;
            const off = () => panel.classList.remove('eval-listen');
            box.addEventListener('click', off);
            ['practice_next', 'practice_custom'].forEach(id => document.getElementById(id)?.addEventListener('click', off));
            document.querySelectorAll('input[name="group"], .practice-levels button').forEach(el => el.addEventListener('click', off));
        }
    },

    // 朗读较长的文字（范文、短文、演讲稿）：服务器语音合成，失败时用浏览器朗读；再点同一个按钮停止。
    readAloud(text, button) {
        if (typeof FeedbackSpeech === 'undefined') return;
        this.reader = this.reader || new FeedbackSpeech();
        if (!this.readerBound) {
            this.readerBound = true;
            document.addEventListener('click', event => {
                if (event.target.closest?.('[data-module], .workspace-back, .ag-new, .ag-sessions')) this.stopReading();
            });
        }
        const same = this.readerButton === button && this.reader.isReading();
        this.stopReading();
        if (same) return;
        this.readerButton = button || null;
        if (button) {
            button.dataset.label = button.dataset.label || button.textContent;
            button.textContent = '加载中…';
        }
        try {
            this.reader.speak(text, {
                rate: 1,
                onStart: () => { if (this.readerButton === button && button) button.textContent = '停止朗读'; },
                onEnd: () => this.resetReadButton(button),
                onError: () => this.resetReadButton(button)
            });
        } catch (_) {
            this.resetReadButton(button);
        }
    },

    stopReading() {
        this.reader?.stop();
        this.resetReadButton(this.readerButton);
    },

    resetReadButton(button) {
        if (button && button.dataset.label) button.textContent = button.dataset.label;
        if (this.readerButton === button) this.readerButton = null;
    },

    // 智能体对话里的卡片：标题行 + 内容 + 底部按钮（[{ label, onClick }]），只有一层边框。
    card(className, parts, actions = []) {
        const card = document.createElement('div');
        card.className = 'ag-card ' + className;
        card.append(...parts);
        if (actions.length) {
            const row = document.createElement('div');
            row.className = 'ag-card-actions';
            actions.forEach(({ label, onClick }) => {
                const button = document.createElement('button');
                button.type = 'button';
                button.textContent = label;
                button.addEventListener('click', () => onClick(button));
                row.append(button);
            });
            card.append(row);
        }
        return card;
    },

    // 智能体工具栏里的等级下拉框。
    levelSelect(label, value, onChange) {
        const wrap = document.createElement('label');
        wrap.append(label + ' ');
        const select = document.createElement('select');
        select.setAttribute('aria-label', label);
        this.LEVELS.forEach(item => select.add(new Option(item.label, item.id)));
        select.value = value;
        select.addEventListener('change', () => onChange(select.value));
        wrap.append(select);
        return wrap;
    },

    el(tag, className, text) {
        const element = document.createElement(tag);
        if (className) element.className = className;
        if (text !== undefined) element.textContent = text;
        return element;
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
