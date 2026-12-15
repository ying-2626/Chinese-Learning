// 语音测评的题库练习：按模式和难度随机出题、拼音开关、听示范。题目见 speech-presets.js。
// 自己输入或粘贴的内容用 pinyin-pro 现场生成拼音。
// pinyin-pro 漏标轻声的常用词（取自普通话常用轻声词，最后一个字读轻声）；它已经能标对的不在这里。
const SPEECH_NEUTRAL_WORDS = new Set(('时候 朋友 葡萄 月亮 晚上 早上 事情 知道 意思 先生 学生 谢谢 舒服 明白 清楚 告诉 麻烦 消息 ' +
    '脑袋 眼睛 地方 东西 关系 客气 热闹 窗户 打扮 打听 商量 收拾 照顾 欺负 名字 生意 买卖 本事 脾气 规矩 道理 招呼 ' +
    '老实 糊涂 马虎 苗条 媳妇 姑娘 太阳 星星 玻璃 骆驼 芝麻 核桃 动静 点心 和尚 学问 工夫 多少 ' +
    '上边 下边 里边 外边 前边 后边 左边 右边 上面 下面 里面 外面 前面 后面').split(' '));
// 重叠后第二个字读轻声的单音节动词：看看、想想。
const SPEECH_REDUP_VERBS = '看想试说听走尝问找写读学练聊谈玩洗歇坐';
// 这些动词后面的「过」表示经历，读轻声：去过、看过。
const SPEECH_GUO_VERBS = '去来吃看见听做学说用住玩喝试读写坐到想遇爬';

class SpeechPracticeModule {
    constructor(presets = window.SPEECH_PRESETS || {}) {
        this.presets = presets;
        this.current = null;
        this.generated = null;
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

        // 输入、粘贴或考试冲刺、工具页改写文本后，内容不再是当前题目时改用自动生成的拼音，并隐藏出处。
        new MutationObserver(() => this.sync()).observe(this.box, { childList: true, characterData: true, subtree: true });
        // 输入法拼字时框里是临时字母，选完字再更新拼音。
        this.box.addEventListener('compositionstart', () => { this.composing = true; });
        this.box.addEventListener('compositionend', () => { this.composing = false; this.sync(); });
        const recordButton = document.getElementById('btn_control');
        if (recordButton) {
            new MutationObserver(() => this.setBusy(recordButton.dataset.state !== 'idle'))
                .observe(recordButton, { attributes: true, attributeFilter: ['data-state'] });
        }

        if (!this.box.textContent.trim()) this.next();
        else this.sync();
    }

    mode() {
        return document.querySelector('input[name="group"]:checked')?.value || '读汉字';
    }

    static normalize(text) {
        return String(text).replace(/[^\u3400-\u9fff\uf900-\ufaffA-Za-z0-9]/g, '');
    }

    // 输出与题库同样的写法：音节空格分隔，标点改半角并紧跟前一个音节。
    static toPinyin(text) {
        if (!window.pinyinPro || !/[\u3400-\u9fff\uf900-\ufaff]/.test(text)) return '';
        const chars = window.pinyinPro.pinyin(text, { type: 'all' });
        const syllables = chars.map(item => item.isZh ? item.pinyin : null);
        chars.forEach((item, i) => {
            const prev = chars[i - 1]?.isZh ? chars[i - 1].origin : '';
            const prev2 = chars[i - 2]?.isZh ? chars[i - 2].origin : '';
            const next = chars[i + 1]?.origin || '';
            const next2 = chars[i + 2]?.origin || '';
            if (!item.isZh) return;
            if (item.origin !== '儿') {
                syllables[i] = SpeechPracticeModule.fixReading(item.origin, syllables[i], prev, prev2, next, next2);
            } else if (prev && syllables[i - 1] && !'女婴孤幼健宠胎男孙侄'.includes(prev) && !'子童女科时歌媳孙'.includes(next)) {
                // 儿化：没事儿 → méi shìr
                syllables[i - 1] += 'r';
                syllables[i] = '';
            }
        });
        SpeechPracticeModule.markNeutral(chars, syllables);
        const ascii = { '，': ', ', '、': ', ', '。': '. ', '！': '! ', '？': '? ', '；': '; ', '：': ': ', '（': ' (', '）': ') ' };
        return chars.map((item, i) => item.isZh ? ` ${syllables[i]} ` : item.origin).join('')
            .replace(/[，、。！？；：（）]/g, mark => ascii[mark])
            .replace(/…+/g, '... ')
            .replace(/\s+([,.!?;:)”’》」』】])/g, '$1')
            .replace(/([(“‘《「『【])\s+/g, '$1')
            .replace(/\s+/g, ' ')
            .trim();
    }

    static toneless(syllable) {
        return syllable.normalize('NFD').replace(/[\u0300\u0301\u0304\u030c]/g, '').normalize('NFC');
    }

    static markNeutral(chars, syllables) {
        const origins = chars.map(item => item.origin);
        chars.forEach((item, i) => {
            if (!item.isZh || !syllables[i]) return;
            const prev = origins[i - 1], next = origins[i + 1] || '';
            const word = `${prev}${item.origin}`, word3 = `${origins[i - 2]}${word}`;
            // 东西南北、东西方的「西」和 大学生、留学生的「生」读本调。
            const exception = (word === '东西' && '南方两部'.includes(next)) || (word === '学生' && '大中小留'.includes(origins[i - 2]));
            const neutral = (SPEECH_NEUTRAL_WORDS.has(word) && !exception)
                || SPEECH_NEUTRAL_WORDS.has(word3)
                || (prev === item.origin && SPEECH_REDUP_VERBS.includes(item.origin))
                || (item.origin === '过' && SPEECH_GUO_VERBS.includes(prev) && !'来去'.includes(next));
            if (neutral) syllables[i] = SpeechPracticeModule.toneless(syllables[i]);
        });
    }

    // pinyin-pro 处理不好的常见多音字，按前后字修正。
    static fixReading(char, syllable, prev, prev2, next, next2) {
        // 单独的「得」它一律给 dé：得到 dé、我得去 děi、跑得快 de。
        if (char === '得' && syllable === 'dé' && prev) {
            if ('到了分意失罪奖病益出知逞以当体手'.includes(next) || '获取赢难所不自求免心'.includes(prev)) return 'dé';
            return '我你他她它们咱还就也都总可又只必非须'.includes(prev) ? 'děi' : 'de';
        }
        if (char === '地' && prev && (prev === prev2 || '真兴'.includes(prev))) return 'de'; // 慢慢地、认真地
        if (char === '长' && next === '得') return 'zhǎng'; // 长得
        if (char === '倒' && '茶水酒'.includes(next === '了' ? next2 : next)) return 'dào'; // 倒茶、倒了茶
        return syllable;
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
        if (this.composing) return;
        const text = this.box.textContent;
        const key = SpeechPracticeModule.normalize(text);
        if (this.current && key === SpeechPracticeModule.normalize(this.current.text)) return;
        this.current = null;
        // 评分后文本会变成不含标点的逐字着色，内容没变就保留原来带标点的拼音。
        if (this.generated?.key !== key) {
            this.generated = key ? { key, pinyin: SpeechPracticeModule.toPinyin(text) } : null;
        }
        this.render();
    }

    render() {
        const item = this.current;
        const pinyin = item ? item.pinyin : this.generated?.pinyin || '';
        this.pinyin.textContent = pinyin;
        this.pinyin.hidden = !pinyin || !this.showPinyin;
        if (this.source) {
            this.source.textContent = item?.source || '';
            this.source.hidden = !item?.source;
        }
        if (this.pinyinButton) this.pinyinButton.disabled = this.busy || !pinyin;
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
