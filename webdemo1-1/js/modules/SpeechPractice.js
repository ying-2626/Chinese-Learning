// 语音测评的题库练习：按模式和难度随机出题、拼音开关、听示范。题目见 speech-presets.js。
class SpeechPracticeModule {
    constructor(presets = window.SPEECH_PRESETS || {}) {
        this.presets = presets;
        this.current = null;
        this.bags = new Map();
        this.cache = new Map();
        this.audio = null;
        this.demoToken = null;
        this.init();
    }

    init() {
        this.box = document.getElementById('evalText');
        this.pinyin = document.getElementById('evalPinyin');
        this.source = document.getElementById('evalSource');
        this.demoButton = document.getElementById('practice_demo');
        this.pinyinButton = document.getElementById('practice_pinyin');
        this.levelButtons = [...document.querySelectorAll('.practice-levels [data-level]')];
        this.actionButtons = [...document.querySelectorAll('.practice-deck button')];
        if (!this.box || !this.pinyin) return;

        this.level = Number(localStorage.getItem('speech_practice_level')) || 1;
        this.showPinyin = localStorage.getItem('speech_practice_pinyin') !== '0';
        this.levelButtons.forEach(button => {
            button.setAttribute('aria-pressed', String(Number(button.dataset.level) === this.level));
            button.addEventListener('click', () => this.setLevel(Number(button.dataset.level)));
        });
        this.pinyinButton?.setAttribute('aria-pressed', String(this.showPinyin));
        this.pinyinButton?.addEventListener('click', () => this.togglePinyin());
        document.getElementById('practice_next')?.addEventListener('click', () => this.next());
        document.getElementById('practice_custom')?.addEventListener('click', () => this.custom());
        this.demoButton?.addEventListener('click', () => this.toggleDemo());
        document.querySelectorAll('input[name="group"]').forEach(input => {
            input.addEventListener('change', () => {
                // 自己输入的内容保留；正在用题库时换模式就换成该模式的题。
                if (this.current || !this.box.textContent.trim()) this.next();
            });
        });

        // 考试冲刺、工具页会直接改写文本；内容不再是当前题目时隐藏拼音和出处。
        new MutationObserver(() => this.sync()).observe(this.box, { childList: true, characterData: true, subtree: true });
        const recordButton = document.getElementById('btn_control');
        if (recordButton) {
            new MutationObserver(() => this.setBusy(recordButton.dataset.state !== 'idle'))
                .observe(recordButton, { attributes: true, attributeFilter: ['data-state'] });
        }

        if (!this.box.textContent.trim()) this.next();
    }

    mode() {
        return document.querySelector('input[name="group"]:checked')?.value || '读汉字';
    }

    static normalize(text) {
        return String(text).replace(/[^\u3400-\u9fff\uf900-\ufaffA-Za-z0-9]/g, '');
    }

    // 每个模式和难度一副“牌”，抽完一轮再洗牌，避免短时间内重复。
    draw() {
        const key = `${this.mode()}:${this.level}`;
        const pool = (this.presets[this.mode()] || []).filter(item => item.level === this.level);
        if (!pool.length) return null;
        let bag = this.bags.get(key);
        if (!bag?.length) {
            bag = pool.filter(item => item !== this.current);
            if (!bag.length) bag = [...pool];
            for (let i = bag.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [bag[i], bag[j]] = [bag[j], bag[i]];
            }
            this.bags.set(key, bag);
        }
        return bag.pop();
    }

    next() {
        const item = this.draw();
        if (!item) return;
        this.stopDemo();
        this.status('');
        this.current = item;
        this.box.textContent = item.text;
        this.render();
    }

    custom() {
        this.stopDemo();
        this.status('');
        this.current = null;
        this.box.textContent = '';
        this.render();
        this.box.focus();
    }

    setLevel(level) {
        this.level = level;
        localStorage.setItem('speech_practice_level', String(level));
        this.levelButtons.forEach(button => button.setAttribute('aria-pressed', String(Number(button.dataset.level) === level)));
        this.next();
    }

    togglePinyin() {
        this.showPinyin = !this.showPinyin;
        localStorage.setItem('speech_practice_pinyin', this.showPinyin ? '1' : '0');
        this.pinyinButton.setAttribute('aria-pressed', String(this.showPinyin));
        this.render();
    }

    sync() {
        if (this.current && SpeechPracticeModule.normalize(this.box.textContent) !== SpeechPracticeModule.normalize(this.current.text)) {
            this.current = null;
            this.render();
        }
    }

    render() {
        const item = this.current;
        this.pinyin.textContent = item?.pinyin || '';
        this.pinyin.hidden = !item || !this.showPinyin;
        if (this.source) {
            this.source.textContent = item?.source || '';
            this.source.hidden = !item?.source;
        }
        if (this.pinyinButton) this.pinyinButton.disabled = this.busy || !item;
    }

    setBusy(busy) {
        this.busy = busy;
        if (busy) this.stopDemo();
        this.actionButtons.forEach(button => { button.disabled = busy; });
        this.render();
    }

    status(message, needsLogin = false) {
        const status = document.getElementById('recording_status');
        if (!status) return;
        status.textContent = message;
        if (needsLogin) {
            const link = document.createElement('a');
            link.href = 'login.html';
            link.textContent = '前往登录';
            status.append(link);
        }
    }

    setDemoState(state) {
        if (!this.demoButton) return;
        const [icon, label] = { loading: ['ph-spinner-gap', '加载中'], playing: ['ph-stop-circle', '停止'] }[state] || ['ph-speaker-high', '听示范'];
        this.demoButton.dataset.state = state;
        this.demoButton.querySelector('i').className = `ph ${icon}`;
        this.demoButton.querySelector('span').textContent = label;
        this.demoButton.setAttribute('aria-label', label);
    }

    stopDemo() {
        this.demoToken = null;
        clearTimeout(this.loadingTimer);
        if (this.audio) {
            this.audio.onended = this.audio.onerror = null;
            this.audio.pause();
            this.audio = null;
        }
        this.setDemoState('idle');
    }

    async toggleDemo() {
        if (this.demoToken) {
            this.stopDemo();
            return;
        }
        // 评分后文本会变成不含标点的逐字着色，示范优先读原题。
        const text = this.current ? this.current.text : this.box.innerText.trim();
        if (!text) {
            this.status('请先选择或输入朗读内容');
            return;
        }
        let headers;
        try {
            headers = LegacyContent.headers(true);
        } catch (_) {
            this.status('请先登录后收听示范', true);
            return;
        }
        this.status('');
        const token = this.demoToken = {};
        try {
            let url = this.cache.get(text);
            if (!url) {
                // 只有请求较慢时才显示“加载中”，避免按钮闪一下。
                this.loadingTimer = setTimeout(() => this.demoToken === token && this.setDemoState('loading'), 400);
                const response = await fetch(`${CONFIG.BACKEND_API}/api/interaction/reference-tts`, {
                    method: 'POST', headers, body: JSON.stringify({ text })
                });
                if (!response.ok) {
                    const error = new Error((await response.json().catch(() => null))?.message || '');
                    error.status = response.status;
                    throw error;
                }
                url = URL.createObjectURL(await response.blob());
                this.cache.set(text, url);
                if (this.cache.size > 20) {
                    const [oldest] = this.cache.keys();
                    URL.revokeObjectURL(this.cache.get(oldest));
                    this.cache.delete(oldest);
                }
            }
            if (this.demoToken !== token) return;
            clearTimeout(this.loadingTimer);
            const audio = this.audio = new Audio(url);
            audio.onended = () => this.stopDemo();
            audio.onerror = () => { this.stopDemo(); this.status('示范读音播放失败，请重试'); };
            this.setDemoState('playing');
            await audio.play();
        } catch (error) {
            if (this.demoToken !== token) return;
            this.stopDemo();
            if (error.status === 401) {
                this.status('登录已失效，请重新登录', true);
            } else if (error.status === 503) {
                // 语音合成未开通时整页不再显示该按钮。
                this.demoButton.hidden = true;
                this.status('示范读音暂时不可用');
            } else {
                this.status('示范读音加载失败，请重试');
            }
        }
    }
}

if (typeof window !== 'undefined') {
    window.SpeechPracticeModule = SpeechPracticeModule;
    document.addEventListener('DOMContentLoaded', () => { window.speechPracticeModule = new SpeechPracticeModule(); });
}
