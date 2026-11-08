// 语法家：和语法家对话（问语法、检查句子、做练习）。开场消息里是按 HSK 等级排列的语法点目录（grammar-points.js），
// 点一个语法点，对话里就出现它的卡片，并作为上下文告诉语法家学生正在看什么。
class GrammarTool {
    static SUGGESTIONS = [
        '“了”和“过”有什么区别？',
        { label: '帮我检查一个句子', prompt: '请帮我检查这个句子：我把作业做。' },
        '给我出一道语法练习题'
    ];
    static MARK = /^【语法点】(?:#([^\n]+)|([0-9-]+)\|(\d+))/;

    constructor(root) {
        this.level = '1';
        this.point = null;
        root.innerHTML = '<section class="gr-chat"></section>';
        this.catalog = this.buildCatalog();
        this.chat = new AgentChat(root.querySelector('.gr-chat'), {
            key: 'grammar',
            name: '语法家',
            greeting: '你好，我是语法家。可以问我语法问题，也可以发一个句子让我检查，或者让我出题考考你。下面是各等级的常用语法点，点一个就能看讲解。',
            greetingExtra: () => this.catalog,
            placeholder: '问语法，或输入一个句子让我检查',
            suggestions: GrammarTool.SUGGESTIONS,
            system: () => this.system(),
            onReply: answer => this.receive(answer)
        });
    }

    onShow() { this.chat.resize(); this.chat.input.focus(); }

    system() {
        return '你是「声达聆」的语法家，给学中文的外国学生讲语法。用简单的简体中文回答，必要时附英文。' +
            `学生大约是 ${ToolKit.levelLabel(this.level)} 水平` + (this.point ? `，正在看语法点「${this.point.name}」（${this.point.pattern}）` : '') + '。' +
            '学生给出一个句子时：先判断有没有语法错误，有错就指出错在哪里并给出正确说法，再说明用到的语法点。' +
            '学生问语法问题时：先用一两句话讲清规则，再给 2 到 3 个例句（每句附拼音），最后提醒一个常见错误。' +
            '学生要练习时：一次只出一道题并等学生回答，再判断对错、讲解。' +
            '不要使用 markdown 符号（如 #、*），可以用“1.”编号；每次回答控制在 250 字以内。';
    }

    // 语法点目录：等级 + 该等级的语法点，嵌在开场消息里。
    buildCatalog() {
        const levels = ToolKit.el('div', 'tl-chips');
        const points = ToolKit.el('div', 'gr-points');
        const card = ToolKit.card('gr-catalog', [levels, points]);
        const showLevel = id => {
            this.level = id;
            points.replaceChildren(...(window.GRAMMAR_POINTS?.[id] || []).map((point, index) => {
                const chip = ToolKit.el('button', 'gr-chip', point.name);
                chip.type = 'button';
                chip.addEventListener('click', () => this.openPoint(id, index));
                return chip;
            }));
        };
        ToolKit.chips(levels, ToolKit.LEVELS.map(level => ({ value: level.id, label: level.label })), this.level, showLevel);
        showLevel(this.level);
        return card;
    }

    // 按语法点名称查找（77 个名称互不重复，调整顺序也不会错位）；旧记录是“等级|下标”，仍然能读。
    static find(mark) {
        const points = window.GRAMMAR_POINTS || {};
        if (mark[1]) {
            for (const [level, list] of Object.entries(points)) {
                const point = list.find(item => item.name === mark[1]);
                if (point) return { point, level };
            }
            return null;
        }
        const point = points[mark[2]]?.[Number(mark[3])];
        return point ? { point, level: mark[2] } : null;
    }

    openPoint(level, index) {
        const point = window.GRAMMAR_POINTS[level][index];
        this.chat.post(`【语法点】#${point.name}\n${point.name}（${point.pattern}）：${point.explain}`, { label: `语法点：${point.name}` });
        this.chat.setSuggestions([
            { label: `讲讲「${point.name}」`, prompt: `请给我讲讲语法点「${point.name}」（${point.pattern}）怎么用。` },
            { label: '再给几个例句', prompt: `请再给 3 个使用「${point.name}」的生活化例句，每句附拼音和英文。` },
            { label: '出一道练习题', prompt: `请用「${point.name}」给我出一道练习题。` }
        ]);
        this.chat.input.focus();
    }

    receive(content) {
        const mark = content.match(GrammarTool.MARK);
        const found = mark && GrammarTool.find(mark);
        if (!found) return { text: content };
        this.point = found.point;
        return { text: '', extra: this.pointCard(found.point, found.level) };
    }

    pointCard(point, level) {
        const status = ToolKit.el('p', 'tl-status');
        const examples = ToolKit.el('ul', 'gr-examples');
        examples.replaceChildren(...point.examples.map(example => {
            const item = document.createElement('li');
            item.innerHTML = '<div><p class="gr-zh"></p><p class="gr-py"></p><p class="gr-en"></p></div><button type="button" class="wb-say" aria-label="发音"><i class="ph ph-speaker-high" aria-hidden="true"></i></button><button type="button" class="gr-practice">练朗读</button>';
            item.querySelector('.gr-zh').textContent = example.zh;
            item.querySelector('.gr-py').textContent = example.pinyin;
            item.querySelector('.gr-en').textContent = example.en;
            item.querySelector('.wb-say').addEventListener('click', () => ToolKit.speak(example.zh).catch(error => ToolKit.showError(status, error)));
            item.querySelector('.gr-practice').addEventListener('click', () => this.practice(example.zh));
            return item;
        }));
        const mistake = ToolKit.el('div', 'gr-mistake');
        const wrong = ToolKit.el('p', 'gr-wrong');
        wrong.append(ToolKit.el('s', '', point.mistake.wrong));
        mistake.append(wrong, ToolKit.el('p', 'gr-right', point.mistake.right), ToolKit.el('p', 'gr-note', point.mistake.note));
        return ToolKit.card('gr-card', [
            ToolKit.el('p', 'ag-card-kind', `语法点 · ${ToolKit.levelLabel(level)}`),
            ToolKit.el('h3', 'ag-doc-title', point.name),
            ToolKit.el('p', 'gr-pattern', point.pattern),
            ToolKit.el('p', 'gr-explain', point.explain),
            ToolKit.el('h4', '', '例句'), examples,
            ToolKit.el('h4', '', '常见错误'), mistake,
            status
        ]);
    }

    // 语音测评的读句子模式。
    practice(text) {
        ToolKit.practice(text);
        const mode = document.querySelector('input[name="group"][value="读句子"]');
        if (mode && !mode.disabled) mode.checked = true;
    }
}

if (typeof window !== 'undefined') window.GrammarTool = GrammarTool;
if (typeof module !== 'undefined' && module.exports) module.exports = GrammarTool;
