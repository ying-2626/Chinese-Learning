// AI 对话：通用的中文学习助手。界面和四个对话角色共用 AgentChat（左上角会话下拉、逐字输出、停止、贴底输入框），
// 会话仍然保存在服务器（/chat/sessions），换设备也能看到；会话的消息在第一次打开时才加载。

// 服务器上的会话：只在一轮回答结束后写入（先建会话，再按顺序写提问和回答），所以失败的提问不会留下半截记录。
// 写入按顺序排队，前一轮还没存完时发下一句也不会乱序。
class ChatServerStore {
    constructor(request) {
        this.request = request;
        this.queue = Promise.resolve();
    }

    // 后端时间可能是 ISO 字符串，也可能是 [年, 月, 日, 时, 分, 秒] 数组。
    static time(value) {
        if (Array.isArray(value)) {
            const [y, m = 1, d = 1, h = 0, mi = 0, s = 0] = value;
            return new Date(y, m - 1, d, h, mi, s).getTime();
        }
        const parsed = Date.parse(value);
        return Number.isFinite(parsed) ? parsed : Date.now();
    }

    static toSession(raw) {
        const title = typeof raw.title === 'string' && raw.title.trim() ? raw.title : '新对话';
        return {
            id: 'r' + raw.id,
            remote: { id: raw.id, chatId: raw.chatId },
            title,
            remoteTitle: title,
            custom: true,
            updatedAt: ChatServerStore.time(raw.updateTime ?? raw.createTime),
            messages: null
        };
    }

    async load() {
        const sessions = await this.request('/chat/sessions');
        if (!Array.isArray(sessions)) throw new Error('对话列表格式异常，请重试');
        return sessions.filter(item => item && item.id != null).map(ChatServerStore.toSession);
    }

    async messages(session) {
        const messages = await this.request('/chat/sessions/' + session.remote.id + '/messages');
        if (!Array.isArray(messages)) throw new Error('消息格式异常，请重试');
        return messages
            .filter(item => item && ['user', 'assistant'].includes(item.role) && typeof item.content === 'string')
            .map(({ role, content }) => (role === 'user' ? { role, content, text: content } : { role, content }));
    }

    enqueue(task) {
        const run = this.queue.then(task);
        this.queue = run.catch(() => {});
        return run;
    }

    commit(session, items) {
        return this.enqueue(() => this.write(session, items));
    }

    async write(session, items) {
        if (!session.remote) {
            const created = await this.request('/chat/sessions', 'post', { title: session.title || '新对话' });
            if (created?.id == null) throw new Error('创建对话失败，请重试');
            session.remote = { id: created.id, chatId: created.chatId };
            session.remoteTitle = created.title || session.title;
        }
        for (const item of items) {
            await this.request('/chat/sessions/' + session.remote.id + '/messages', 'post', { role: item.role, content: item.content });
        }
        if (session.title && session.title !== session.remoteTitle) {
            await this.request('/chat/sessions/' + session.remote.id, 'put', { title: session.title });
            session.remoteTitle = session.title;
        }
    }

    // 改名：会话已经在服务器上就同步标题；还没建好的会话在第一次写入时带上新标题。
    rename(session) {
        return session.remote ? this.commit(session, []) : Promise.resolve();
    }

    remove(session) {
        return session.remote
            ? this.enqueue(() => this.request('/chat/sessions/' + session.remote.id, 'delete'))
            : Promise.resolve();
    }
}

class ChatbotModule {
    // 大模型不保存对话，每次带上人设和最近几条消息（AgentChat 负责截取）。
    static SYSTEM = '你是「声达聆」的中文学习助手，面向正在学习汉语的学习者。用简体中文回答，语言简单清楚；' +
        '学习者用其他语言提问时，可以先用对方的语言简短说明，再给出中文。解释词语或句子时附上拼音和一两个例句；' +
        '学习者写的句子有错时，先指出错在哪里，再给出正确说法。回答尽量简短，可以用简单列表，不要用加粗；不要编造不确定的内容。';
    static SUGGESTIONS = [
        '“了”和“过”有什么区别？',
        { label: '帮我改一个句子', prompt: '请帮我改这个句子：', fill: true },
        '“加油”是什么意思，怎么用？'
    ];

    constructor() {
        this.container = document.getElementById('chat-bot');
        if (!this.container) return;
        this.container.innerHTML = '<section class="cb-chat"></section>';
        this.store = new ChatServerStore((path, method, data) => this.request(path, method, data));
        this.chat = new AgentChat(this.container.querySelector('.cb-chat'), {
            key: 'chatbot',
            name: 'AI 助手',
            greeting: '你好！汉语学习上的问题都可以问我：词语、句子、语法、写作，都可以。',
            placeholder: '输入你的问题',
            suggestions: ChatbotModule.SUGGESTIONS,
            system: () => ChatbotModule.SYSTEM,
            onReply: content => ChatbotModule.receive(content),
            store: this.store
        });
    }

    async request(path, method = 'get', data) {
        const response = await axios({
            url: CONFIG.BACKEND_API + path,
            method, data,
            headers: LegacyContent.headers(data !== undefined),
            withCredentials: true
        });
        return LegacyContent.result(response);
    }

    // 回答按 Markdown 渲染（列表、代码等）；LegacyContent.markdown 只保留安全的标签。
    static receive(content) {
        const box = document.createElement('div');
        box.className = 'ag-markdown';
        box.innerHTML = LegacyContent.markdown(content);
        return { text: '', extra: box };
    }
}

if (typeof window !== 'undefined') {
    window.ChatbotModule = ChatbotModule;
    window.ChatServerStore = ChatServerStore;
}
if (typeof module !== 'undefined' && module.exports) {
    module.exports = ChatbotModule;
    module.exports.ChatServerStore = ChatServerStore;
}
