// 演讲家：和演讲家对话（说主题和要求、接着改），每一版演讲稿以卡片形式出现在对话里。
// 约定：回答里包含演讲稿时，用【演讲稿】标记开始，后面按“标题/正文”输出。
class SpeechWriterTool {
    // 学习者读得比母语者慢，大约每分钟 180 字。
    static CHARS_PER_MINUTE = 180;
    static SUGGESTIONS = [
        { label: '3 分钟演讲：我眼中的中国', prompt: '请帮我写一篇 3 分钟的演讲稿，题目是《我眼中的中国》，场合是课堂展示，风格亲切。' },
        { label: '1 分钟自我介绍', prompt: '请帮我写一篇 1 分钟的中文自我介绍演讲稿。' },
        '怎样让演讲更有感染力？'
    ];

    static split(answer) {
        const index = answer.indexOf('【演讲稿】');
        if (index < 0) return { text: answer, body: '' };
        return { text: answer.slice(0, index).trim(), body: answer.slice(index + '【演讲稿】'.length) };
    }

    constructor(root) {
        this.level = '4';
        root.innerHTML = '<section class="sp-chat"></section>';
        this.chat = new AgentChat(root.querySelector('.sp-chat'), {
            key: 'speech',
            name: '演讲家',
            greeting: '你好，我是演讲家。告诉我演讲的主题、场合和时长，我来写稿；写好后可以让我加故事、改长短、换风格。',
            placeholder: '说说演讲主题、场合和时长',
            suggestions: SpeechWriterTool.SUGGESTIONS,
            system: () => this.system(),
            onReply: answer => this.receive(answer),
            marker: /【演讲稿】/,
            markerLabel: () => '正在写演讲稿…'
        });
        this.chat.tools.append(ToolKit.levelSelect('语言难度', this.level, value => { this.level = value; }));
    }

    onShow() { this.chat.resize(); this.chat.input.focus(); }

    system() {
        return `你是「声达聆」的演讲家，帮外国学生写中文演讲稿。词汇和句式控制在 ${ToolKit.levelLabel(this.level)} 水平，避免超纲的生僻词；` +
            `按每分钟约 ${SpeechWriterTool.CHARS_PER_MINUTE} 字估算长度。学生没说清主题时先简短追问。\n` +
            '回答格式约定（不要使用 markdown 符号）：写出或修改演讲稿时，先用一两句话回复学生，然后另起一行写【演讲稿】，' +
            '再按“标题：”“正文：（每段一行，包含开场问候和结尾致谢）”输出完整稿子；只是讨论技巧时正常回答，不要出现【演讲稿】。' +
            '学生要求修改时，在上一版的基础上改，并给出完整的新版本。';
    }

    receive(answer) {
        const { text, body } = SpeechWriterTool.split(answer);
        const sections = body ? WritingTool.sections(body, ['标题', '正文']) : null;
        if (!sections?.正文.length) return { text: answer };
        const count = sections.正文.join('').replace(/\s/g, '').length;
        const minutes = Math.max(1, Math.round(count / SpeechWriterTool.CHARS_PER_MINUTE));
        const content = ToolKit.el('div', 'ag-doc-body');
        content.replaceChildren(...sections.正文.map(line => ToolKit.el('p', 'ag-readable', line)));
        const title = sections.标题[0] || '演讲稿';
        const card = ToolKit.card('sp-card', [
            ToolKit.el('p', 'ag-card-kind', `演讲稿 · ${count} 字 · 约 ${minutes} 分钟`),
            ToolKit.el('h3', 'ag-doc-title', title),
            content
        ], [
            { label: '朗读', onClick: button => ToolKit.readAloud(title + '。\n' + sections.正文.join('\n'), button) },
            { label: '练朗读', onClick: () => ToolKit.practice(sections.正文.join('\n')) },
            { label: '复制', onClick: button => ToolKit.copy(title + '\n\n' + sections.正文.join('\n'), button) }
        ]);
        return { text, extra: card };
    }
}

if (typeof window !== 'undefined') window.SpeechWriterTool = SpeechWriterTool;
if (typeof module !== 'undefined' && module.exports) module.exports = SpeechWriterTool;
