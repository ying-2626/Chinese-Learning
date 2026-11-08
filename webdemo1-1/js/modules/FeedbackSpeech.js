class FeedbackSpeech {
    constructor(options = {}) {
        const browserWindow = typeof window !== 'undefined' ? window : {};

        this.synth = Object.prototype.hasOwnProperty.call(options, 'synth')
            ? options.synth
            : browserWindow.speechSynthesis;
        this.Utterance = Object.prototype.hasOwnProperty.call(options, 'Utterance')
            ? options.Utterance
            : browserWindow.SpeechSynthesisUtterance;
        // 优先用服务器的腾讯语音合成（音色自然、各设备一致）；取不到时退回浏览器自带朗读。
        this.fetchAudio = Object.prototype.hasOwnProperty.call(options, 'fetchAudio')
            ? options.fetchAudio
            : FeedbackSpeech.serverFetcher(browserWindow);
        this.AudioCtor = Object.prototype.hasOwnProperty.call(options, 'Audio')
            ? options.Audio
            : browserWindow.Audio;
        this.cache = new Map();
        this.player = null;
        this.reading = false;
        this.runId = 0;
    }

    // 服务器示范音接口：每段最多 200 字，需要登录；返回可播放的音频地址。
    static serverFetcher(scope) {
        if (!scope || typeof scope.fetch !== 'function') return null;
        return async (text) => {
            if (!scope.CONFIG || !scope.LegacyContent) throw new Error('发音服务未就绪');
            const response = await scope.fetch(scope.CONFIG.BACKEND_API + '/api/interaction/reference-tts', {
                method: 'POST', headers: scope.LegacyContent.headers(true), body: JSON.stringify({ text })
            });
            if (!response.ok) throw new Error(response.status === 401 ? '登录已失效，请重新登录' : '发音服务暂时不可用');
            return scope.URL.createObjectURL(await response.blob());
        };
    }

    hasRemote() {
        return Boolean(this.fetchAudio && this.AudioCtor);
    }

    isSupported() {
        return this.hasRemote() || Boolean(this.synth && this.Utterance);
    }

    // 把句子合并成不超过 limit 字的段落，减少请求次数；过长的句子再按长度切开。
    static chunk(sentences, limit = 150) {
        const chunks = [];
        let current = '';
        sentences.forEach(sentence => {
            for (let start = 0; start < sentence.length; start += limit) {
                const piece = sentence.slice(start, start + limit);
                if (current && current.length + piece.length > limit) {
                    chunks.push(current);
                    current = '';
                }
                current += piece;
            }
        });
        if (current) chunks.push(current);
        return chunks;
    }

    isReading() {
        return this.reading;
    }

    selectMandarinVoice() {
        const voices = typeof this.synth?.getVoices === 'function'
            ? this.synth.getVoices()
            : [];

        return voices.find((voice) => /^zh-CN$/i.test(voice.lang))
            || voices.find((voice) => /^zh/i.test(voice.lang))
            || null;
    }

    splitSentences(text) {
        return text.match(/[^。！？!?；;\n]+[。！？!?；;]?/g)
            ?.map((sentence) => sentence.trim())
            .filter(Boolean)
            || [];
    }

    speak(text, options = {}) {
        if (!this.isSupported()) {
            throw new Error('当前浏览器不支持语音朗读');
        }

        const normalizedText = String(text || '')
            .replace(/\r\n?/g, '\n')
            .replace(/[ \t]+/g, ' ')
            .trim();

        if (!normalizedText) {
            throw new Error('没有可朗读的反馈');
        }

        const sentences = this.splitSentences(normalizedText);
        if (sentences.length === 0) {
            throw new Error('没有可朗读的反馈');
        }

        this.stop();

        const currentRun = this.runId;
        const requestedRate = Number(options.rate) || 0.85;
        const rate = Math.min(1.2, Math.max(0.6, requestedRate));
        this.reading = true;
        if (this.hasRemote()) {
            this.speakRemote(sentences, rate, options, currentRun);
            return;
        }
        this.speakBrowser(sentences, rate, options, currentRun);
    }

    // 逐段请求服务器合成并播放，播放当前段时预取下一段；第一段就失败时改用浏览器朗读。
    speakRemote(sentences, rate, options, currentRun) {
        const chunks = FeedbackSpeech.chunk(sentences);
        let index = 0;
        let started = false;
        const load = (i) => {
            const key = chunks[i];
            if (!this.cache.has(key)) {
                const pending = Promise.resolve().then(() => this.fetchAudio(key));
                pending.catch(() => this.cache.delete(key));
                this.cache.set(key, pending);
                if (this.cache.size > 40) this.cache.delete(this.cache.keys().next().value);
            }
            return this.cache.get(key);
        };
        const fail = (error) => {
            if (currentRun !== this.runId) return;
            if (!started && this.synth && this.Utterance) {
                this.speakBrowser(sentences, rate, options, currentRun);
                return;
            }
            this.reading = false;
            if (options.onError) options.onError(error);
        };
        const playNext = async () => {
            if (currentRun !== this.runId) return;
            if (index >= chunks.length) {
                this.reading = false;
                if (options.onEnd) options.onEnd();
                return;
            }
            const i = index++;
            let url;
            try {
                url = await load(i);
            } catch (error) {
                fail(error);
                return;
            }
            if (currentRun !== this.runId) return;
            if (i + 1 < chunks.length) load(i + 1).catch(() => {});
            const audio = this.player = new this.AudioCtor(url);
            audio.playbackRate = rate;
            audio.onended = playNext;
            audio.onerror = () => fail(new Error('播放失败'));
            try {
                await audio.play();
            } catch (error) {
                fail(error);
                return;
            }
            if (!started && currentRun === this.runId) {
                started = true;
                if (options.onStart) options.onStart();
            }
        };
        playNext();
    }

    speakBrowser(sentences, rate, options, currentRun) {
        if (!this.synth || !this.Utterance) {
            this.reading = false;
            if (options.onError) options.onError(new Error('当前浏览器不支持语音朗读'));
            return;
        }
        const voice = this.selectMandarinVoice();
        let sentenceIndex = 0;
        let hasStarted = false;

        const readNext = () => {
            if (currentRun !== this.runId) return;

            if (sentenceIndex >= sentences.length) {
                this.reading = false;
                if (options.onEnd) options.onEnd();
                return;
            }

            const utterance = new this.Utterance(sentences[sentenceIndex]);
            sentenceIndex += 1;
            utterance.lang = 'zh-CN';
            utterance.rate = rate;
            if (voice) utterance.voice = voice;

            utterance.onstart = () => {
                if (currentRun !== this.runId || hasStarted) return;
                hasStarted = true;
                if (options.onStart) options.onStart();
            };
            utterance.onend = readNext;
            utterance.onerror = (event) => {
                if (currentRun !== this.runId) return;
                this.reading = false;
                if (options.onError) options.onError(event);
            };

            this.synth.speak(utterance);
        };

        readNext();
    }

    stop() {
        this.runId += 1;
        this.reading = false;
        if (this.player) {
            this.player.onended = null;
            this.player.onerror = null;
            if (typeof this.player.pause === 'function') this.player.pause();
            this.player = null;
        }
        if (typeof this.synth?.cancel === 'function') {
            this.synth.cancel();
        }
    }
}

if (typeof window !== 'undefined') {
    window.FeedbackSpeech = FeedbackSpeech;
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = FeedbackSpeech;
}
