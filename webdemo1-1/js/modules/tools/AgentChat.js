// 智能体对话：语法家、写作家、演讲家、文化家共用。对话直接铺在页面上，没有外框；
// 各智能体的内容（文稿、语法点、知识图谱等）用 onReply() 渲染成卡片，嵌在对话消息里。
// 历史按账号存在本浏览器：每个角色有自己的会话列表，从对话区左上角的会话下拉切换，刷新后连同卡片一起恢复。
// 回答逐字流式显示；生成中可以停止，也可以切到别的会话，回答会继续写回它自己的会话。
// 传入 store 时会话改存在服务器（如 AI 对话）：store.load() / messages(session) / commit(session, items) /
// rename(session) / remove(session)，都返回 Promise；会话的消息在第一次打开时才加载。
class AgentChat {
    static HISTORY = 12;          // 发给模型的最近消息条数
    static BUDGET = 12000;        // 发给模型的历史字数上限（不含 system）
    static KEEP = 40;             // 每段会话最多保留的消息
    static SESSIONS = 20;         // 每个角色最多保留的会话
    static UNDO_MS = 5000;
    static docked = new Set();    // 当前显示中的对话区，用来去掉外层页面底部留白

    // 去掉模型偶尔带出的 markdown 记号，按行分段。
    static lines(text) {
        return String(text).replace(/\*\*/g, '').split('\n').map(line => line.replace(/^#+\s*/, '').trim()).filter(Boolean);
    }

    static newId() {
        return 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    }

    // 用第一条用户消息给会话起名；只有卡片时用卡片名（如“语法点：把字句”）；都没有时叫“新对话”。
    static titleOf(messages) {
        const list = messages || [];
        const first = list.find(item => item && item.role === 'user' && String(item.text || item.content || '').trim());
        const text = String(first ? (first.text || first.content) : (list.find(item => item && item.label)?.label || ''))
            .replace(/\s+/g, ' ').trim();
        if (!text) return '新对话';
        return text.length > 18 ? text.slice(0, 18) + '…' : text;
    }

    // 发给模型的历史：最近 HISTORY 条，总字数超过 BUDGET 时从最早的开始丢，至少保留最后一条。
    static context(messages, history = AgentChat.HISTORY, budget = AgentChat.BUDGET) {
        const recent = messages.slice(-history).map(({ role, content }) => ({ role, content }));
        let total = recent.reduce((sum, item) => sum + item.content.length, 0);
        while (recent.length > 1 && total > budget) total -= recent.shift().content.length;
        return recent;
    }

    // 会话列表的分组：今天 / 昨天 / 更早。
    static group(time, now = Date.now()) {
        const day = value => { const d = new Date(value); d.setHours(0, 0, 0, 0); return d.getTime(); };
        const diff = Math.round((day(now) - day(time)) / 86400000);
        return diff <= 0 ? '今天' : diff === 1 ? '昨天' : '更早';
    }

    // 兼容旧版“只有一个消息数组”的存储，并清洗会话列表。
    static normalizeState(raw) {
        const validMessage = item => item && typeof item.content === 'string';
        if (Array.isArray(raw)) {
            const messages = raw.filter(validMessage).slice(-AgentChat.KEEP);
            return messages.length
                ? { activeId: 'legacy', sessions: [{ id: 'legacy', title: AgentChat.titleOf(messages), custom: false, updatedAt: Date.now(), messages }] }
                : { activeId: null, sessions: [] };
        }
        if (raw && Array.isArray(raw.sessions)) {
            const sessions = raw.sessions
                .filter(session => session && typeof session.id === 'string' && Array.isArray(session.messages))
                .map(session => ({
                    id: session.id,
                    title: typeof session.title === 'string' && session.title.trim() ? session.title : AgentChat.titleOf(session.messages),
                    custom: Boolean(session.custom),
                    updatedAt: Number(session.updatedAt) || Date.now(),
                    messages: session.messages.filter(validMessage).slice(-AgentChat.KEEP)
                }))
                .filter(session => session.messages.length)
                .sort((a, b) => b.updatedAt - a.updatedAt)
                .slice(0, AgentChat.SESSIONS);
            const activeId = sessions.some(session => session.id === raw.activeId) ? raw.activeId : sessions[0]?.id || null;
            return { activeId, sessions };
        }
        return { activeId: null, sessions: [] };
    }

    static reducedMotion() {
        return typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
    }

    // onReply(content, { restore }) 返回 { text, extra }：text 显示在对话里，extra 是嵌在消息里的卡片。
    // marker：回答里卡片开始的标记（如 /【(范文|批改)】/），流式输出时标记后的内容先显示为占位卡片，markerLabel(match) 给占位文字。
    constructor(root, { key, name, system, greeting = '', greetingExtra, placeholder = '', suggestions = [], onReply, onClear, marker = null, markerLabel = null, store = null }) {
        Object.assign(this, { root, key, name, system, greeting, greetingExtra, onReply, onClear, marker, markerLabel, store });
        this.pending = new Map();   // 会话 id → 正在生成的请求
        this.queues = new Map();    // 会话 id → 生成中又发的问题，按顺序等当前回答结束后自动发出
        this.follow = true;         // 是否跟随最新消息自动滚动
        root.classList.add('ag-chat');
        root.innerHTML = `
            <div class="ag-bar">
                <div class="ag-switch">
                    <button type="button" class="ag-session-toggle" aria-haspopup="true" aria-expanded="false" title="切换历史对话">
                        <span class="ag-session-name">新对话</span><span class="ag-spin ag-session-busy" hidden></span><i class="ph ph-caret-down ag-caret" aria-hidden="true"></i>
                        <span class="ag-sr">，切换历史对话</span>
                    </button>
                    <button type="button" class="ag-new" aria-label="新对话" title="新对话"><i class="ph ph-note-pencil" aria-hidden="true"></i></button>
                    <div class="ag-menu" hidden>
                        <button type="button" class="ag-menu-new"><i class="ph ph-plus" aria-hidden="true"></i>新对话</button>
                        <div class="ag-sessions" role="list" aria-label="历史对话"></div>
                        <div class="ag-undo" hidden><span>已删除</span><button type="button">撤销</button></div>
                    </div>
                </div>
                <div class="ag-tools"></div>
            </div>
            <div class="ag-log-wrap">
                <div class="ag-log" aria-live="polite"></div>
                <button type="button" class="ag-latest" hidden><i class="ph ph-arrow-down" aria-hidden="true"></i>回到最新</button>
            </div>
            <div class="ag-suggest"></div>
            <div class="ag-queue" hidden aria-live="polite"></div>
            <p class="tl-status ag-status" role="status"></p>
            <form class="ag-composer">
                <textarea rows="1" maxlength="2000" aria-label="输入消息"></textarea>
                <button type="submit" class="ag-send" aria-label="发送"><i class="ph ph-arrow-up" aria-hidden="true"></i></button>
            </form>`;
        const $ = selector => root.querySelector(selector);
        this.tools = $('.ag-tools');
        this.log = $('.ag-log');
        this.input = $('textarea');
        this.sendBtn = $('.ag-send');
        this.status = $('.ag-status');
        this.toggle = $('.ag-session-toggle');
        this.sessionName = $('.ag-session-name');
        this.sessionBusy = $('.ag-session-busy');
        this.menu = $('.ag-menu');
        this.sessionsList = $('.ag-sessions');
        this.undoBar = $('.ag-undo');
        this.latest = $('.ag-latest');
        this.input.placeholder = placeholder;
        this.picker = new WordPicker(this.log, name);

        this.state = store ? { activeId: null, sessions: [] } : this.loadState();
        this.session = this.state.sessions.find(session => session.id === this.state.activeId) || this.state.sessions[0] || this.blankSession();

        $('.ag-new').addEventListener('click', () => this.newChat());
        $('.ag-menu-new').addEventListener('click', () => this.newChat());
        this.toggle.addEventListener('click', () => this.openMenu(this.menu.hidden));
        this.undoBar.querySelector('button').addEventListener('click', () => this.undoDelete());
        this.sessionsList.addEventListener('click', event => this.onSessionClick(event));
        this.sessionsList.addEventListener('dblclick', event => {
            const row = event.target.closest('.ag-session');
            if (row && !event.target.closest('.ag-session-act')) this.rename(row.dataset.id);
        });
        this.menu.addEventListener('keydown', event => this.onMenuKey(event));
        root.addEventListener('keydown', event => {
            if (event.key === 'Escape' && !this.menu.hidden) { event.stopPropagation(); this.openMenu(false); this.toggle.focus(); }
        });
        // 点面板外关闭；窄屏的半透明遮罩是 .ag-switch 自己的伪元素，点它时 target 就是 .ag-switch。
        document.addEventListener('pointerdown', event => {
            if (this.menu.hidden) return;
            const inside = event.target.closest?.('.ag-switch');
            if (!inside || event.target === inside) this.openMenu(false);
        });
        root.querySelector('form').addEventListener('submit', event => { event.preventDefault(); this.onSubmit(); });
        this.input.addEventListener('keydown', event => {
            if (event.key === 'Enter' && !event.shiftKey && !event.isComposing && event.keyCode !== 229) { event.preventDefault(); this.onSubmit(); }
        });
        this.input.addEventListener('input', () => { this.fit(); if (this.busy) this.updateButton(); });
        this.log.addEventListener('scroll', () => {
            this.follow = this.log.scrollHeight - this.log.scrollTop - this.log.clientHeight < 80;
            if (this.follow) this.latest.hidden = true;
        });
        this.latest.addEventListener('click', () => {
            this.follow = true;
            this.latest.hidden = true;
            this.log.scrollTo({ top: this.log.scrollHeight, behavior: AgentChat.reducedMotion() ? 'auto' : 'smooth' });
        });
        this.setSuggestions(suggestions);
        this.renderAll();
        this.renderHistory();

        // 对话区占满窗口剩余高度：输入框贴近窗口底部，外层页面不出现滚动条。
        this.resize = () => {
            const shown = Boolean(root.offsetParent);
            if (shown) AgentChat.docked.add(this); else AgentChat.docked.delete(this);
            root.closest('.main-container')?.classList.toggle('ag-docked', AgentChat.docked.size > 0);
            if (!shown) return;
            const page = document.scrollingElement;
            const rect = root.getBoundingClientRect();
            const gap = window.innerWidth <= 800 ? 12 : 20;
            const height = Math.max(420, Math.floor(window.innerHeight - (rect.top + page.scrollTop) - gap));
            if (Math.abs(height - rect.height) > 1) root.style.height = height + 'px';
        };
        window.addEventListener('resize', this.resize);
        // 工具页从隐藏变为显示、切到别的模块时都会触发；放到下一帧再改高度，避免 ResizeObserver 循环警告。
        new ResizeObserver(() => requestAnimationFrame(this.resize)).observe(root);
        if (store) this.loadRemote();
    }

    // ---------- 服务器存储（store） ----------

    async loadRemote() {
        this.loading = true;
        this.updateButton();
        try {
            const sessions = await this.store.load();
            this.state.sessions = sessions.sort((a, b) => b.updatedAt - a.updatedAt);
            if (!this.session.messages.length && sessions[0]) {
                this.session = sessions[0];
                this.state.activeId = sessions[0].id;
                await this.ensureMessages(sessions[0]);
            }
        } catch (error) {
            ToolKit.showError(this.status, error);
        } finally {
            this.loading = false;
            this.renderHistory();
            this.updateButton();
        }
    }

    // 会话的消息第一次打开时才从服务器取；取完如果仍是当前会话就重画。
    async ensureMessages(session) {
        if (session.messages) return;
        if (session.loadingMessages) return session.loadingMessages;
        if (session === this.session) this.renderAll();
        session.loadingMessages = (async () => {
            try {
                session.messages = await this.store.messages(session);
                this.status.textContent = '';
            } catch (error) {
                if (session === this.session) {
                    ToolKit.showError(this.status, error);
                    this.log.querySelector('.ag-loading')?.remove();
                }
                return;
            } finally {
                session.loadingMessages = null;
            }
            if (session === this.session) { this.renderAll(); this.updateButton(); }
        })();
        return session.loadingMessages;
    }

    // 把新消息写到服务器；失败时提示，但不影响对话里已经显示的内容。
    commit(session, items) {
        if (!this.store) return;
        this.store.commit(session, items).then(() => this.renderHistory()).catch(error => {
            if (session !== this.session) return;
            const failed = new Error('回复已显示，但没有保存到服务器：' + ToolKit.errorText(error));
            failed.code = error?.code;
            ToolKit.showError(this.status, failed);
        });
    }

    // Culture.receive 等读取 this.chat.messages 找最近的提问：生成回答时指向回答所属的会话。
    get messages() {
        return (this.replying || this.session).messages;
    }

    get busy() {
        return this.pending.has(this.session.id);
    }

    blankSession() {
        return { id: AgentChat.newId(), title: '新对话', custom: false, updatedAt: Date.now(), messages: [] };
    }

    storageKey() {
        return ToolKit.userKey('sdl.agent.' + this.key);
    }

    loadState() {
        try {
            return AgentChat.normalizeState(JSON.parse(localStorage.getItem(this.storageKey()) || 'null'));
        } catch (_) {
            return { activeId: null, sessions: [] };
        }
    }

    // 把会话写回列表并保存；空会话不保留（避免“新对话”占位置）。
    persist(session = this.session) {
        const messages = session.messages;
        if (!this.store && messages && messages.length > AgentChat.KEEP) messages.splice(0, messages.length - AgentChat.KEEP);
        if (!session.custom && messages) session.title = AgentChat.titleOf(messages);
        let sessions = this.state.sessions.filter(item => item.id !== session.id);
        if (!messages || messages.length) sessions.push(session);
        sessions.sort((a, b) => b.updatedAt - a.updatedAt);
        if (!this.store) sessions = sessions.slice(0, AgentChat.SESSIONS);
        this.state = { version: 2, activeId: this.session.id, sessions };
        this.save();
        this.renderHistory();
    }

    save() {
        if (this.store) return; // 服务器存储按操作写入（commit / rename / remove）
        const data = {
            version: 2,
            activeId: this.state.activeId,
            sessions: this.state.sessions.map(({ id, title, custom, updatedAt, messages }) => ({ id, title, custom, updatedAt, messages }))
        };
        try {
            localStorage.setItem(this.storageKey(), JSON.stringify(data));
            if (this.storageFull) { this.storageFull = false; this.status.textContent = ''; }
        } catch (_) {
            // 写满时不影响当前对话继续使用，但要让学习者知道历史没有存上。
            this.storageFull = true;
            this.status.textContent = '本地存储已满，新的对话没有保存，请删除部分旧对话';
        }
    }

    fit() {
        this.input.style.height = 'auto';
        this.input.style.height = Math.min(this.input.scrollHeight, 160) + 'px';
    }

    setSuggestions(list) {
        const box = this.root.querySelector('.ag-suggest');
        box.replaceChildren(...list.map(item => {
            const { label, prompt, fill } = typeof item === 'string' ? { label: item, prompt: item } : item;
            const chip = document.createElement('button');
            chip.type = 'button';
            chip.textContent = label;
            // fill：只把开头填进输入框，让学习者接着写（如粘贴作文）。
            chip.addEventListener('click', () => {
                if (!fill) return this.send(prompt, label);
                this.input.value = prompt;
                this.fit();
                this.input.focus();
            });
            return chip;
        }));
        if (this.session) this.updateButton();
    }

    reply(content, restore) {
        return this.onReply ? this.onReply(content, { restore }) : { text: content };
    }

    // ---------- 渲染 ----------

    renderAll() {
        this.log.replaceChildren();
        if (this.greeting || this.greetingExtra) this.bubble('assistant', this.greeting, this.greetingExtra?.());
        if (!this.session.messages) {
            const loading = ToolKit.el('div', 'ag-msg ag-ai ag-loading');
            const box = ToolKit.el('div', 'ag-thinking');
            box.append(ToolKit.el('span', 'ag-spin'), ToolKit.el('span', '', '正在加载对话'));
            loading.append(box);
            this.log.append(loading);
            this.sessionName.textContent = this.session.title;
            return;
        }
        this.session.messages.forEach(item => this.renderMessage(item, true));
        const job = this.pending.get(this.session.id);
        if (job) this.mountJob(job);
        else if (this.session.messages.at(-1)?.role === 'user') this.interruptedBubble(this.session.messages.at(-1));
        this.latest.hidden = true;
        // 还没有对话时从开场消息看起，有记录时接着最后一条。
        if (this.session.messages.length) this.scroll(true);
        else { this.follow = true; this.log.scrollTop = 0; }
        this.sessionName.textContent = this.session.messages.length || this.session.custom ? this.session.title : '新对话';
        this.renderQueue();
    }

    renderMessage(item, restore) {
        if (item.role === 'user') return this.bubble('user', item.text ?? item.content);
        if (item.partial) return this.partialBubble(item);
        const reply = this.reply(item.content, restore);
        return this.bubble('assistant', item.text ?? reply.text, reply.extra);
    }

    bubble(role, text, extra) {
        const item = document.createElement('div');
        item.className = 'ag-msg ' + (role === 'user' ? 'ag-user' : 'ag-ai');
        const lines = role === 'user' ? [text] : AgentChat.lines(text || '');
        item.replaceChildren(...lines.map(line => Object.assign(document.createElement('p'), { textContent: line })));
        if (extra) item.append(extra);
        this.log.append(item);
        // 回答文字和卡片里标了 ag-readable 的段落可以点词查词。
        if (role !== 'user') this.picker.wrap(item.querySelectorAll(':scope > p, .ag-readable'));
        return item;
    }

    // 停止或中途失败的回答：只显示已生成的文字，不渲染没写完的卡片。
    partialBubble(item) {
        const bubble = this.bubble('assistant', item.text || '');
        bubble.append(ToolKit.el('p', 'ag-partial-note', item.stopped ? '（已停止）' : '（回答没有生成完）'));
        if (this.store) return bubble; // 服务器上的消息不能删改，需要时直接再问一次
        const actions = ToolKit.el('div', 'ag-actions');
        const again = ToolKit.el('button', '');
        again.type = 'button';
        again.innerHTML = '<i class="ph ph-arrow-clockwise" aria-hidden="true"></i> 重新生成';
        again.addEventListener('click', () => this.regenerate(item));
        actions.append(again);
        bubble.append(actions);
        return bubble;
    }

    // 最后一条是没有回答的提问（生成时刷新或关掉了页面）：说明一下，并可以一键重新发送。
    interruptedBubble(item) {
        const bubble = ToolKit.el('div', 'ag-msg ag-ai ag-interrupted');
        bubble.append(ToolKit.el('p', 'ag-partial-note', '这一问还没有回答（生成时页面被刷新或关闭了）'));
        const actions = ToolKit.el('div', 'ag-actions');
        const again = ToolKit.el('button', '');
        again.type = 'button';
        again.innerHTML = '<i class="ph ph-arrow-clockwise" aria-hidden="true"></i> 重新发送';
        again.addEventListener('click', () => {
            const messages = this.session.messages;
            if (messages.at(-1) !== item || this.busy) return;
            messages.pop();
            this.persist();
            this.renderAll();
            this.send(item.content, item.text || item.content);
        });
        actions.append(again);
        bubble.append(actions);
        this.log.append(bubble);
    }

    scroll(force) {
        if (force) this.follow = true;
        if (this.follow) this.log.scrollTop = this.log.scrollHeight;
        else if (this.pending.has(this.session.id)) this.latest.hidden = false;
    }

    // ---------- 会话下拉 ----------

    renderHistory() {
        const sessions = this.state.sessions || [];
        const busyIds = new Set(this.pending.keys());
        this.sessionsList.replaceChildren();
        this.sessionName.textContent = this.session.messages?.length || this.session.custom ? this.session.title : '新对话';
        // 别的会话还在后台生成时，在会话名旁边显示小转圈。
        this.sessionBusy.hidden = ![...busyIds].some(id => id !== this.session.id);
        if (!sessions.length) {
            this.sessionsList.append(ToolKit.el('p', 'ag-sessions-empty', '还没有历史对话'));
            return;
        }
        let lastGroup = null;
        sessions.forEach(session => {
            const group = AgentChat.group(session.updatedAt);
            if (group !== lastGroup) {
                this.sessionsList.append(ToolKit.el('p', 'ag-group', group));
                lastGroup = group;
            }
            const row = document.createElement('div');
            row.className = 'ag-session';
            row.setAttribute('role', 'listitem');
            row.dataset.id = session.id;
            const current = session.id === this.session.id;
            if (current) row.setAttribute('aria-current', 'true');

            const open = document.createElement('button');
            open.type = 'button';
            open.className = 'ag-session-open';
            const time = new Date(session.updatedAt);
            const when = group === '今天'
                ? time.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
                : time.toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric' });
            open.append(ToolKit.el('span', 'ag-session-title', session.title), ToolKit.el('small', 'ag-session-date', when));
            row.append(open);
            if (busyIds.has(session.id)) {
                const spin = ToolKit.el('span', 'ag-spin');
                spin.title = '正在生成';
                row.append(spin);
            } else if (current) {
                const check = ToolKit.el('i', 'ph ph-check ag-session-check');
                check.setAttribute('aria-hidden', 'true');
                row.append(check);
            }
            const rename = ToolKit.el('button', 'ag-session-act ag-session-rename');
            rename.type = 'button';
            rename.setAttribute('aria-label', '重命名');
            rename.title = '重命名';
            rename.innerHTML = '<i class="ph ph-pencil-simple" aria-hidden="true"></i>';
            const remove = ToolKit.el('button', 'ag-session-act ag-session-del');
            remove.type = 'button';
            remove.setAttribute('aria-label', '删除这条历史对话');
            remove.title = '删除';
            remove.innerHTML = '<i class="ph ph-trash" aria-hidden="true"></i>';
            row.append(rename, remove);
            this.sessionsList.append(row);
        });
    }

    openMenu(open) {
        this.menu.hidden = !open;
        this.toggle.setAttribute('aria-expanded', String(open));
        if (open) {
            this.renderHistory();
            (this.sessionsList.querySelector('[aria-current] .ag-session-open') || this.menu.querySelector('.ag-menu-new')).focus();
        } else {
            this.finishUndo();
        }
    }

    onSessionClick(event) {
        const row = event.target.closest('.ag-session');
        if (!row) return;
        if (event.target.closest('.ag-session-del')) return this.deleteSession(row.dataset.id);
        if (event.target.closest('.ag-session-rename')) return this.rename(row.dataset.id);
        if (event.target.closest('.ag-session-open') && !row.querySelector('input')) this.switchSession(row.dataset.id);
    }

    // 方向键在“新对话”和各会话之间移动。
    onMenuKey(event) {
        if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
        if (event.target.tagName === 'INPUT') return;
        const items = [...this.menu.querySelectorAll('.ag-menu-new, .ag-session-open')];
        const index = items.indexOf(document.activeElement);
        const next = items[(index + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length];
        event.preventDefault();
        next?.focus();
    }

    rename(id) {
        const session = this.state.sessions.find(item => item.id === id);
        const row = [...this.sessionsList.querySelectorAll('.ag-session')].find(item => item.dataset.id === id);
        const title = row?.querySelector('.ag-session-title');
        if (!session || !title) return;
        const input = document.createElement('input');
        input.className = 'ag-session-input';
        input.value = session.title;
        input.maxLength = 30;
        input.setAttribute('aria-label', '对话名称');
        title.replaceWith(input);
        input.focus();
        input.select();
        let done = false;
        const finish = keep => {
            if (done) return;
            done = true;
            const value = input.value.replace(/\s+/g, ' ').trim();
            if (keep && value && value !== session.title) {
                session.title = value;
                session.custom = true;
                this.save();
                this.store?.rename(session).catch(error => ToolKit.showError(this.status, error));
            }
            this.renderHistory();
        };
        input.addEventListener('keydown', event => {
            if (event.key === 'Enter') { event.preventDefault(); finish(true); }
            if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); finish(false); }
        });
        input.addEventListener('blur', () => finish(true));
        input.addEventListener('click', event => event.stopPropagation());
    }

    switchSession(id) {
        if (id === this.session.id) { this.openMenu(false); this.toggle.focus(); return; }
        const target = this.state.sessions.find(session => session.id === id);
        if (!target) return;
        this.session = target;
        this.state.activeId = target.id;
        this.save();
        this.status.textContent = '';
        this.openMenu(false);
        this.renderAll();
        this.renderHistory();
        this.updateButton();
        this.input.focus();
        if (!target.messages) this.ensureMessages(target);
    }

    deleteSession(id) {
        const index = this.state.sessions.findIndex(session => session.id === id);
        if (index < 0) return;
        this.finishUndo();
        const [session] = this.state.sessions.splice(index, 1);
        const job = this.pending.get(id);
        if (job) { job.stopped = true; job.controller.abort(); }
        const wasCurrent = id === this.session.id;
        if (wasCurrent) {
            this.session = this.blankSession();
            this.state.activeId = this.session.id;
            this.renderAll();
            this.updateButton();
        }
        this.save();
        this.renderHistory();
        this.deleted = { session, index, wasCurrent, timer: setTimeout(() => this.finishUndo(), AgentChat.UNDO_MS) };
        this.undoBar.hidden = false;
        this.undoBar.querySelector('button').focus();
    }

    undoDelete() {
        const deleted = this.deleted;
        if (!deleted) return;
        this.finishUndo(false);
        this.state.sessions.splice(Math.min(deleted.index, this.state.sessions.length), 0, deleted.session);
        if (deleted.wasCurrent && !this.session.messages.length) {
            this.session = deleted.session;
            this.state.activeId = deleted.session.id;
            this.renderAll();
            this.updateButton();
        }
        this.save();
        this.renderHistory();
        [...this.sessionsList.querySelectorAll('.ag-session')].find(row => row.dataset.id === deleted.session.id)
            ?.querySelector('.ag-session-open')?.focus();
    }

    // 撤销时间到（或关掉下拉）才真正删除；服务器存储这时才发删除请求。
    finishUndo(commit = true) {
        const deleted = this.deleted;
        if (deleted) {
            clearTimeout(deleted.timer);
            if (commit && this.store) this.store.remove(deleted.session).catch(error => ToolKit.showError(this.status, error));
        }
        this.deleted = null;
        this.undoBar.hidden = true;
    }

    newChat() {
        this.openMenu(false);
        // 当前已经是空会话：不重复创建，只聚焦输入框。
        if (this.session.messages && !this.session.messages.length && !this.busy) { this.input.focus(); return; }
        this.session = this.blankSession();
        this.state.activeId = this.session.id;
        this.save();
        this.status.textContent = '';
        this.onClear?.();
        this.renderAll();
        this.renderHistory();
        this.updateButton();
        this.input.focus();
    }

    // 兼容旧调用：开始新对话，上一段保留在历史里。
    clear() {
        this.newChat();
    }

    // 不经过模型、直接放进对话的卡片消息（语法点、知识点）。content 以【语法点】/【知识点】标记开头，
    // 刷新后由 onReply 还原成卡片；它也作为上下文告诉模型学生正在看什么。label 用作只有卡片时的会话名。
    post(content, { label = '' } = {}) {
        const item = { role: 'assistant', content, text: '' };
        if (label) item.label = label;
        this.session.messages.push(item);
        this.session.updatedAt = Date.now();
        const bubble = this.renderMessage(item, false);
        bubble.classList.add('ag-enter');
        this.persist();
        this.commit(this.session, [item]);
        this.follow = true;
        bubble.scrollIntoView?.({ block: 'start', behavior: AgentChat.reducedMotion() ? 'auto' : 'smooth' });
        return bubble;
    }

    // 生成中：输入框空着时按钮是「停止」；输入了内容就是「排队发送」，当前回答结束后自动发出。
    updateButton() {
        const busy = this.busy;
        const stopMode = busy && !this.input.value.trim();
        const blocked = Boolean(this.loading) || !this.session?.messages;
        this.sendBtn.disabled = !busy && blocked;
        this.sendBtn.classList.toggle('ag-stop', stopMode);
        this.sendBtn.classList.toggle('ag-queueing', busy && !stopMode);
        const label = stopMode ? '停止生成' : busy ? '排队发送：当前回答结束后自动发出' : '发送';
        this.sendBtn.setAttribute('aria-label', label);
        this.sendBtn.title = busy ? label : '';
        this.sendBtn.innerHTML = stopMode ? '<i class="ph-fill ph-stop" aria-hidden="true"></i>' : '<i class="ph ph-arrow-up" aria-hidden="true"></i>';
        this.root.querySelectorAll('.ag-suggest button').forEach(chip => { chip.disabled = blocked; });
    }

    enqueue(session, text, display) {
        const queue = this.queues.get(session.id) || [];
        if (queue.length >= 5) {
            ToolKit.showError(this.status, new Error('最多排队 5 个问题，请等前面的回答完成'));
            return false;
        }
        queue.push({ text, display: String(display).trim() || text });
        this.queues.set(session.id, queue);
        if (session === this.session) this.renderQueue();
        return true;
    }

    // 输入框上方列出排队中的问题，可以单独取消。
    renderQueue() {
        const box = this.root.querySelector('.ag-queue');
        const queue = this.queues.get(this.session.id) || [];
        box.hidden = !queue.length;
        box.replaceChildren(...queue.map((item, index) => {
            const row = ToolKit.el('div', 'ag-queued ag-enter');
            const label = ToolKit.el('span', 'ag-queued-tag', index ? `排队第 ${index + 1}` : '下一条');
            const text = ToolKit.el('span', 'ag-queued-text', item.display);
            const cancel = ToolKit.el('button', 'ag-queued-cancel');
            cancel.type = 'button';
            cancel.setAttribute('aria-label', '取消这条排队的问题');
            cancel.innerHTML = '<i class="ph ph-x" aria-hidden="true"></i>';
            cancel.addEventListener('click', () => {
                queue.splice(queue.indexOf(item), 1);
                if (!queue.length) this.queues.delete(this.session.id);
                this.renderQueue();
            });
            row.append(label, text, cancel);
            return row;
        }));
    }

    // ---------- 发送与流式输出 ----------

    onSubmit() {
        const text = this.input.value;
        if (this.busy && !text.trim()) return this.stop();
        if (this.send(text)) {
            this.input.value = '';
            this.fit();
            this.updateButton();
        }
    }

    stop() {
        const job = this.pending.get(this.session.id);
        if (!job) return;
        job.stopped = true;
        job.controller.abort();
    }

    // 重新生成：去掉这条没写完的回答和它对应的提问，再把提问发一次。
    regenerate(item) {
        if (this.busy) return;
        const messages = this.session.messages;
        const index = messages.indexOf(item);
        if (index < 0) return;
        const userIndex = messages.slice(0, index).map(message => message.role).lastIndexOf('user');
        if (userIndex < 0) return;
        const user = messages[userIndex];
        messages.splice(userIndex, index - userIndex + 1);
        this.persist();
        this.renderAll();
        this.send(user.content, user.text || user.content);
    }

    // text 发给模型；display 是对话里显示给学习者的文字（快捷提问可以显示得更短）。
    // 返回 true 表示已发出或已排队（调用方可以清空输入框）。session 默认是当前会话；排队的问题轮到时发回它自己的会话。
    send(text, display = text, session = this.session) {
        text = String(text).trim();
        if (!text || this.loading || !session.messages) return false;
        if (this.pending.has(session.id)) return this.enqueue(session, text, display);
        this.start(session, text, display);
        return true;
    }

    async start(session, text, display) {
        const current = session === this.session;
        const userItem = { role: 'user', content: text, text: String(display).trim() || text };
        session.messages.push(userItem);
        session.updatedAt = Date.now();
        const job = { session, userItem, controller: new AbortController(), buffer: '', started: Date.now(), queue: 0, stopped: false, view: null, userBubble: null };
        this.pending.set(session.id, job);
        const system = { role: 'system', content: this.system() };
        this.persist(session);
        if (current) {
            this.status.textContent = '';
            job.userBubble = this.bubble('user', userItem.text);
            job.userBubble.classList.add('ag-enter');
            this.mountJob(job);
            this.scroll(true);
            this.updateButton();
        }
        job.tick = setInterval(() => this.paintThinking(job), 1000);
        try {
            const answer = await ToolKit.chatStream([system, ...AgentChat.context(session.messages)], {
                signal: job.controller.signal,
                onDelta: (_, full) => { job.buffer = full; this.schedulePaint(job); },
                onQueue: position => {
                    job.queue = position;
                    if (position === 0) job.started = Date.now();
                    this.paintThinking(job);
                }
            });
            this.finish(job, answer, null);
        } catch (error) {
            this.finish(job, job.buffer, error);
        }
    }

    // 生成中的回答气泡：先是转圈 + “正在思考”，出字后逐字显示；切回这个会话时重新挂上。
    mountJob(job) {
        const bubble = document.createElement('div');
        bubble.className = 'ag-msg ag-ai ag-streaming ag-enter';
        bubble.setAttribute('aria-busy', 'true');
        this.log.append(bubble);
        job.view = bubble;
        if (job.buffer) this.paint(job); else this.paintThinking(job);
    }

    paintThinking(job) {
        if (job.buffer || !job.view?.isConnected) return;
        const seconds = Math.floor((Date.now() - job.started) / 1000);
        let box = job.view.querySelector('.ag-thinking');
        if (!box) {
            box = ToolKit.el('div', 'ag-thinking');
            box.append(ToolKit.el('span', 'ag-spin'), ToolKit.el('span', 'ag-thinking-text'), ToolKit.el('small', 'ag-thinking-time'));
            job.view.replaceChildren(box);
        }
        // 排队中：说明在等什么；轮到后才开始计时。
        const queued = job.queue > 0 || job.queue === -1;
        box.classList.toggle('ag-waiting', queued);
        box.querySelector('.ag-thinking-text').textContent = job.queue > 0 ? `排队中 · 前面还有 ${job.queue} 条回答`
            : job.queue === -1 ? '排队中 · 等上一条回答结束' : `${this.name}正在思考`;
        box.querySelector('.ag-thinking-time').textContent = queued ? '轮到后自动开始'
            : seconds >= 20 ? `已等待 ${seconds} 秒 · 内容较长，请稍候` : seconds >= 5 ? `已等待 ${seconds} 秒` : '';
    }

    schedulePaint(job) {
        if (job.frame) return;
        const run = () => { job.frame = 0; this.paint(job); };
        job.frame = typeof requestAnimationFrame === 'function' ? requestAnimationFrame(run) : setTimeout(run, 16);
    }

    // 标记（如【范文】）之前的文字逐字显示；标记之后先显示占位卡片，结束后再渲染正式卡片。
    paint(job) {
        if (!job.view?.isConnected) return;
        const match = this.marker ? job.buffer.match(this.marker) : null;
        const visible = match ? job.buffer.slice(0, match.index) : job.buffer;
        const nodes = AgentChat.lines(visible).map(line => Object.assign(document.createElement('p'), { textContent: line }));
        if (match) {
            const holder = ToolKit.el('div', 'ag-card ag-card-skeleton');
            holder.append(
                ToolKit.el('p', 'ag-card-kind', this.markerLabel ? this.markerLabel(match) : '正在生成…'),
                ToolKit.el('span', 'ag-skeleton-line'), ToolKit.el('span', 'ag-skeleton-line'), ToolKit.el('span', 'ag-skeleton-line ag-short')
            );
            job.view.replaceChildren(...nodes, holder);
        } else {
            if (!nodes.length) nodes.push(document.createElement('p'));
            nodes.at(-1).append(ToolKit.el('span', 'ag-caret-blink'));
            job.view.replaceChildren(...nodes);
        }
        this.scroll();
    }

    finish(job, answer, error) {
        clearInterval(job.tick);
        if (job.frame) (typeof cancelAnimationFrame === 'function' ? cancelAnimationFrame : clearTimeout)(job.frame);
        this.pending.delete(job.session.id);
        job.view?.remove();
        const session = job.session;
        const current = session === this.session;
        // 会话在生成中被删掉了：结果丢弃。
        if (!current && !this.state.sessions.includes(session)) { this.queues.delete(session.id); this.renderHistory(); return; }
        const stopped = job.stopped || Boolean(error?.aborted);
        const text = String(answer || '').trim();

        if (!error && text) {
            this.replying = session;
            let reply;
            try { reply = this.reply(text, false); } finally { this.replying = null; }
            const answerItem = { role: 'assistant', content: text, text: reply.text };
            session.messages.push(answerItem);
            session.updatedAt = Date.now();
            this.persist(session);
            this.commit(session, [job.userItem, answerItem]);
            if (current) {
                const bubble = this.bubble('assistant', reply.text, reply.extra);
                bubble.classList.add('ag-enter');
                if (reply.extra?.classList?.contains('ag-card') && this.follow) bubble.scrollIntoView?.({ block: 'start', behavior: AgentChat.reducedMotion() ? 'auto' : 'smooth' });
                else this.scroll();
            }
        } else if (text) {
            // 停止或中途失败：保留已生成的文字（不含没写完的卡片），可以重新生成。
            const match = this.marker ? text.match(this.marker) : null;
            const item = { role: 'assistant', content: text, text: (match ? text.slice(0, match.index) : text).trim(), partial: true, stopped };
            session.messages.push(item);
            session.updatedAt = Date.now();
            this.persist(session);
            this.commit(session, [job.userItem, item]);
            if (current) {
                this.partialBubble(item);
                this.scroll();
                if (!stopped) ToolKit.showError(this.status, error);
            }
        } else {
            // 还没出字就失败或停止：这句不进历史，放回输入框方便重发（快捷提问恢复完整 prompt）。
            const index = session.messages.indexOf(job.userItem);
            if (index >= 0) session.messages.splice(index, 1);
            this.persist(session);
            if (current) {
                job.userBubble?.remove();
                if (!this.input.value.trim()) { this.input.value = job.userItem.content; this.fit(); }
                if (!stopped) ToolKit.showError(this.status, error || new Error('AI 未返回有效内容，请重试'));
            }
        }
        // 排队的问题：正常结束或手动停止后接着发下一条；出错时不再自动发，放回输入框，避免连续失败。
        const queue = this.queues.get(session.id);
        if (queue?.length) {
            if (error && !stopped) {
                this.queues.delete(session.id);
                if (current) {
                    this.input.value = [this.input.value.trim(), ...queue.map(item => item.text)].filter(Boolean).join('\n');
                    this.fit();
                }
            } else {
                const next = queue.shift();
                if (!queue.length) this.queues.delete(session.id);
                setTimeout(() => this.send(next.text, next.display, session), 0);
            }
        }
        if (current) { this.renderQueue(); this.updateButton(); }
        this.renderHistory();
    }
}

if (typeof window !== 'undefined') window.AgentChat = AgentChat;
if (typeof module !== 'undefined' && module.exports) module.exports = AgentChat;
