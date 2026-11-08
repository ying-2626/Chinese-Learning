const test = require('node:test');
const assert = require('node:assert/strict');
const AgentChat = require('./AgentChat.js');
const SpeechWriterTool = require('./SpeechWriter.js');
const ToolKit = require('./ToolKit.js');

test('assistant text loses markdown marks and blank lines before display', () => {
    assert.deepEqual(AgentChat.lines('## 规则\n**了** 表示完成。\n\n1. 我吃了饭。'), ['规则', '了 表示完成。', '1. 我吃了饭。']);
});

test('speech drafts are split from the chat reply by the 【演讲稿】 marker', () => {
    const { text, body } = SpeechWriterTool.split('加了一个小故事。\n【演讲稿】\n标题：我眼中的中国\n正文：\n大家好。');
    assert.equal(text, '加了一个小故事。');
    assert.match(body, /标题：我眼中的中国/);
    assert.equal(SpeechWriterTool.split('多练习停顿。').body, '');
});

test('network and timeout failures are shown in Chinese instead of raw browser errors', () => {
    assert.equal(ToolKit.errorText({ message: 'Network Error' }), '网络连接失败，请检查网络后重试');
    assert.equal(ToolKit.errorText({ code: 'ECONNABORTED', message: 'timeout of 65000ms exceeded' }), '请求超时，请稍后重试');
    assert.equal(ToolKit.errorText({ message: '登录已失效，请重新登录' }), '登录已失效，请重新登录');
    assert.equal(ToolKit.errorText({}), '服务暂时不可用，请稍后重试');
});

test('session titles come from the first user message and legacy history arrays migrate', () => {
    assert.equal(AgentChat.titleOf([]), '新对话');
    assert.equal(AgentChat.titleOf([{ role: 'user', text: '  第一行\n第二行  ' }]), '第一行 第二行');
    const state = AgentChat.normalizeState([
        { role: 'user', content: '请帮我写一篇关于周末的作文', text: '请帮我写一篇关于周末的作文' },
        { role: 'assistant', content: '好的。' }
    ]);
    assert.equal(state.activeId, 'legacy');
    assert.equal(state.sessions.length, 1);
    assert.match(state.sessions[0].title, /请帮我写一篇/);
});

test('malformed sessions are dropped and the active session falls back to the newest one', () => {
    const state = AgentChat.normalizeState({
        activeId: 'missing',
        sessions: [
            { id: 'older', messages: [{ role: 'user', content: '旧对话' }], updatedAt: 1 },
            { id: 'newer', messages: [{ role: 'user', content: '新对话' }], updatedAt: 2 },
            { id: 'empty', messages: [] },
            null
        ]
    });
    assert.deepEqual(state.sessions.map(session => session.id), ['newer', 'older']);
    assert.equal(state.activeId, 'newer');
});

test('every AgentChat method the four roles call exists on AgentChat', () => {
    const fs = require('node:fs');
    const path = require('node:path');
    const owned = new Set([...Object.getOwnPropertyNames(AgentChat.prototype), 'tools', 'input', 'log', 'messages', 'resize', 'status']);
    for (const file of ['Writing.js', 'SpeechWriter.js', 'Grammar.js', 'Culture.js']) {
        const source = fs.readFileSync(path.join(__dirname, file), 'utf8');
        const used = new Set([...source.matchAll(/this\.chat\??\.(\w+)/g)].map(match => match[1]));
        for (const name of used) assert.ok(owned.has(name), `${file} uses this.chat.${name}, which AgentChat does not provide`);
    }
    assert.equal(typeof AgentChat.prototype.post, 'function');
});

test('cards-only sessions are named after the card, user questions still win', () => {
    assert.equal(AgentChat.titleOf([{ role: 'assistant', content: '【语法点】#把字句', label: '语法点：把字句' }]), '语法点：把字句');
    assert.equal(AgentChat.titleOf([
        { role: 'assistant', content: '【知识点】mid-autumn', label: '知识点：中秋节' },
        { role: 'user', content: '为什么吃月饼？', text: '为什么吃月饼？' }
    ]), '为什么吃月饼？');
});

test('history sent to the model keeps the newest messages within the character budget', () => {
    const messages = Array.from({ length: 20 }, (_, i) => ({ role: i % 2 ? 'assistant' : 'user', content: String(i).padEnd(1000, 'x'), text: 'shown' }));
    const context = AgentChat.context(messages, 12, 5000);
    assert.equal(context.length, 5);
    assert.equal(context.at(-1).content, messages.at(-1).content);
    assert.deepEqual(Object.keys(context[0]), ['role', 'content']);
    assert.equal(AgentChat.context([{ role: 'user', content: 'y'.repeat(9000) }], 12, 5000).length, 1);
});

test('sessions are grouped into today, yesterday and earlier', () => {
    const now = new Date(2026, 10, 8, 20, 0).getTime();
    assert.equal(AgentChat.group(new Date(2026, 10, 8, 0, 5).getTime(), now), '今天');
    assert.equal(AgentChat.group(new Date(2026, 10, 7, 23, 59).getTime(), now), '昨天');
    assert.equal(AgentChat.group(new Date(2026, 10, 1).getTime(), now), '更早');
});

test('SSE parser joins events split across chunks and keeps multi-byte text intact', () => {
    const parser = ToolKit.sseParser();
    assert.deepEqual(parser.push('data:{"t":"你'), []);
    assert.deepEqual(parser.push('好"}\n\ndata:{"t":"！"}\n\nevent:done\ndata:{}\n\n'), [
        { event: 'message', data: '{"t":"你好"}' },
        { event: 'message', data: '{"t":"！"}' },
        { event: 'done', data: '{}' }
    ]);
    const crlf = ToolKit.sseParser();
    assert.deepEqual(crlf.push('event: error\r'), []);
    assert.deepEqual(crlf.push('\ndata: {"message":"超时"}\r\n\r\n'), [{ event: 'error', data: '{"message":"超时"}' }]);
    const decoder = new TextDecoder();
    const bytes = new TextEncoder().encode('data:{"t":"中文"}\n\n');
    const stream = ToolKit.sseParser();
    const first = stream.push(decoder.decode(bytes.slice(0, 12), { stream: true }));
    const rest = stream.push(decoder.decode(bytes.slice(12), { stream: true }));
    assert.deepEqual([...first, ...rest], [{ event: 'message', data: '{"t":"中文"}' }]);
});

test('grammar cards restore by stable name and still read old level|index records', () => {
    global.window = global.window || {};
    const previous = global.window.GRAMMAR_POINTS;
    global.window.GRAMMAR_POINTS = { 1: [{ name: '是字句' }, { name: '有字句' }], 3: [{ name: '把字句' }] };
    try {
        const GrammarTool = require('./Grammar.js');
        const byName = GrammarTool.find('【语法点】#把字句\n说明'.match(GrammarTool.MARK));
        assert.equal(byName.point.name, '把字句');
        assert.equal(byName.level, '3');
        const legacy = GrammarTool.find('【语法点】1|1\n说明'.match(GrammarTool.MARK));
        assert.equal(legacy.point.name, '有字句');
        assert.equal(GrammarTool.find('【语法点】#不存在'.match(GrammarTool.MARK)), null);
    } finally {
        global.window.GRAMMAR_POINTS = previous;
    }
});

test('streams run one at a time in order, report their place in line, and can be cancelled while waiting', async () => {
    ToolKit.streamSlots = { active: false, waiters: [] };
    const events = [];
    await ToolKit.acquireStream(null, position => events.push(['a', position]));
    const second = ToolKit.acquireStream(null, position => events.push(['b', position])).then(() => events.push(['b', 'start']));
    const cancel = new AbortController();
    const third = ToolKit.acquireStream(cancel.signal, position => events.push(['c', position]));
    const fourth = ToolKit.acquireStream(null, position => events.push(['d', position])).then(() => events.push(['d', 'start']));
    assert.deepEqual(events.slice(-3), [['b', 1], ['c', 2], ['d', 3]]);
    cancel.abort();
    await assert.rejects(third, error => error.aborted === true);
    assert.deepEqual(events.slice(-2), [['b', 1], ['d', 2]]);
    ToolKit.releaseStream();
    await second;
    assert.deepEqual(events.slice(-3), [['b', 0], ['d', 1], ['b', 'start']]);
    ToolKit.releaseStream();
    await fourth;
    ToolKit.releaseStream();
    assert.equal(ToolKit.streamSlots.active, false);
    assert.equal(events.some(([name]) => name === 'a'), false);
});
