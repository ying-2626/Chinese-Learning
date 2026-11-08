// 写作家：和写作家对话（要范文、批改作文、接着改），范文和批改稿以卡片形式出现在对话里。
// 约定：回答里包含文稿时，用【范文】或【批改】标记开始，后面按固定小节输出。
class WritingTool {
    static SUGGESTIONS = [
        { label: '写一篇范文', prompt: '请帮我写一篇 200 字左右的记叙文范文，题目是《我的周末》。' },
        { label: '批改我的作文', prompt: '请批改我的作文：\n', fill: true },
        '写作文有什么好的开头方法？'
    ];

    // 按“标题/正文/要点…”分段，未标注的行归到上一段。
    static sections(answer, names) {
        const sections = Object.fromEntries(names.map(name => [name, []]));
        let current = names[0];
        answer.split('\n').forEach(raw => {
            const line = raw.replace(/\*\*/g, '').replace(/^[#*\s]+/, '').trim();
            if (!line) return;
            const head = line.match(new RegExp(`^(${names.join('|')})(?:[:：]\\s*(.*))?$`));
            if (head) {
                current = head[1];
                if (head[2]) sections[current].push(head[2]);
            } else {
                sections[current].push(line);
            }
        });
        return sections;
    }

    // 拆成对话里的回复和文稿：{ text, kind: '范文'|'批改'|null, body }。
    static split(answer) {
        const match = answer.match(/【(范文|批改)】/);
        if (!match) return { text: answer, kind: null, body: '' };
        return { text: answer.slice(0, match.index).trim(), kind: match[1], body: answer.slice(match.index + match[0].length) };
    }

    constructor(root) {
        this.level = '3';
        root.innerHTML = '<section class="wr-chat"></section>';
        this.chat = new AgentChat(root.querySelector('.wr-chat'), {
            key: 'writing',
            name: '写作家',
            greeting: '你好，我是写作家。可以让我写一篇范文，也可以把你写的作文发给我批改；改完还能接着让我调整。',
            placeholder: '说说要写什么，或粘贴你的作文',
            suggestions: WritingTool.SUGGESTIONS,
            system: () => this.system(),
            onReply: answer => this.receive(answer),
            marker: /【(范文|批改)】/,
            markerLabel: match => `正在写${match[1] === '批改' ? '批改稿' : '范文'}…`
        });
        this.chat.tools.append(ToolKit.levelSelect('我的水平', this.level, value => { this.level = value; }));
    }

    onShow() { this.chat.resize(); this.chat.input.focus(); }

    system() {
        return `你是「声达聆」的写作家，帮 ${ToolKit.levelLabel(this.level)} 水平的外国学生写中文作文。用简单的简体中文交流，词汇和句式控制在这个水平。\n` +
            '回答格式约定（不要使用 markdown 符号）：\n' +
            '1. 写范文或按学生要求改写文章时：先用一两句话回复学生，然后另起一行写【范文】，再按“标题：”“正文：（每段一行）”“要点：（2 到 3 条值得学习的写法，每条一行）”输出。\n' +
            '2. 批改学生的作文时：先用一两句鼓励性的话总评，然后另起一行写【批改】，再按“得分：（0 到 100 的整数）”“错误：（每行一个，格式：原文片段|修改后|简短说明；没有错误写“无”）”“修改稿：（改正后的全文，每段一行，尽量保留学生原意）”输出。\n' +
            '3. 只是回答问题或讨论写法时，正常回答，不要出现【范文】或【批改】。\n' +
            '学生要求接着修改时，在上一版的基础上改，并给出完整的新版本。';
    }

    receive(answer) {
        const { text, kind, body } = WritingTool.split(answer);
        if (!kind) return { text: answer };
        const card = kind === '范文'
            ? this.modelCard(WritingTool.sections(body, ['标题', '正文', '要点']))
            : this.reviewCard(WritingTool.sections(body, ['得分', '错误', '修改稿']));
        return { text: text || (card ? '' : answer), extra: card };
    }

    paragraphs(lines, className) {
        const box = ToolKit.el('div', className);
        box.replaceChildren(...lines.map(line => ToolKit.el('p', 'ag-readable', line)));
        return box;
    }

    docActions(text) {
        return [
            { label: '朗读', onClick: button => ToolKit.readAloud(text, button) },
            { label: '练朗读', onClick: () => ToolKit.practice(text) },
            { label: '复制', onClick: button => ToolKit.copy(text, button) }
        ];
    }

    modelCard(sections) {
        if (!sections.正文.length) return null;
        const count = sections.正文.join('').replace(/\s/g, '').length;
        const parts = [
            ToolKit.el('p', 'ag-card-kind', `范文 · ${count} 字 · ${ToolKit.levelLabel(this.level)}`),
            ToolKit.el('h3', 'ag-doc-title', sections.标题[0] || '范文'),
            this.paragraphs(sections.正文, 'ag-doc-body')
        ];
        if (sections.要点.length) {
            parts.push(ToolKit.el('h4', '', '值得学习的写法'), this.paragraphs(sections.要点.map(line => line.replace(/^\d+[.、)]\s*/, '')), 'wr-tips'));
        }
        return ToolKit.card('wr-card', parts, this.docActions(sections.正文.join('\n')));
    }

    reviewCard(sections) {
        if (!sections.修改稿.length && !sections.错误.length) return null;
        const score = parseInt(sections.得分[0], 10);
        const head = ToolKit.el('div', 'wr-score');
        head.append(ToolKit.el('b', '', Number.isFinite(score) ? String(score) : '—'), ToolKit.el('span', '', '分'));
        const errors = sections.错误.filter(line => line !== '无').map(line => line.split(/\s*[|｜]\s*/))
            .filter(parts => parts.length >= 2 && parts[0] !== parts[1]); // 模型偶尔把没改的句子也列进来
        const list = ToolKit.el('ul', 'wr-errors');
        list.replaceChildren(...errors.map(([wrong, right, note = '']) => {
            const item = document.createElement('li');
            item.innerHTML = '<p><s></s><i class="ph ph-arrow-right" aria-hidden="true"></i><b></b></p><small></small>';
            item.querySelector('s').textContent = wrong;
            item.querySelector('b').textContent = right;
            item.querySelector('small').textContent = note;
            return item;
        }));
        const parts = [ToolKit.el('p', 'ag-card-kind', `批改 · ${ToolKit.levelLabel(this.level)}`), head,
            ToolKit.el('h4', '', errors.length ? `需要修改的地方（${errors.length}）` : '没有发现明显错误')];
        if (errors.length) parts.push(list);
        if (sections.修改稿.length) parts.push(ToolKit.el('h4', '', '修改稿'), this.paragraphs(sections.修改稿, 'ag-doc-body'));
        return ToolKit.card('wr-card', parts, sections.修改稿.length ? this.docActions(sections.修改稿.join('\n')) : []);
    }
}

if (typeof window !== 'undefined') window.WritingTool = WritingTool;
if (typeof module !== 'undefined' && module.exports) module.exports = WritingTool;
