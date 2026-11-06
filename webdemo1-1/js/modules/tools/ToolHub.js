// 工具 tab: card grid, opening one tool view at a time. Each tool module renders into its own view.
class ToolHubModule {
    static TOOLS = [
        { id: 'wordbook', name: '单词本', icon: 'SVG/单词本.svg', desc: '选一本 HSK 单词书，每天背新词、按时复习', module: () => window.WordBookTool },
        { id: 'speech', name: '演讲家', icon: 'SVG/演讲家.svg', desc: '说出话题和场合，AI 按你的水平写演讲稿', module: () => window.SpeechWriterTool },
        { id: 'grammar', name: '语法家', icon: 'SVG/语法.svg', desc: '按 HSK 等级学语法点，也可以让 AI 检查句子、讲解语法', module: () => window.GrammarTool },
        { id: 'writing', name: '写作家', icon: 'SVG/写作生成.svg', desc: '按题目生成范文，或批改你写的中文短文', module: () => window.WritingTool },
        { id: 'reading', name: '阅读家', icon: 'SVG/阅读.svg', desc: '选择 HSK 等级，读适合自己的中文短文', module: () => window.ReadingTool },
        { id: 'culture', name: '文化家', icon: 'SVG/文化.svg', desc: '在知识图谱里逛中国文化，有问题直接问数字人', module: () => window.CultureTool },
        { id: 'translate', name: '中外互译', icon: 'SVG/中外互译.svg', desc: '中文与多种语言互译，可附带拼音', module: () => window.TranslatorTool }
    ];

    constructor() {
        this.container = document.getElementById('magic-tool');
        if (!this.container) return;
        this.instances = {};
        this.render();
    }

    render() {
        this.home = document.createElement('div');
        this.home.className = 'tl-grid';
        ToolHubModule.TOOLS.forEach(tool => {
            const card = document.createElement('button');
            card.type = 'button';
            card.className = 'tl-card';
            card.innerHTML = `<img src="${tool.icon}" alt=""><span><strong></strong><small></small></span>`;
            card.querySelector('strong').textContent = tool.name;
            card.querySelector('small').textContent = tool.desc;
            card.addEventListener('click', () => this.open(tool.id));
            this.home.append(card);
        });
        this.container.replaceChildren(this.home);
    }

    open(id) {
        const tool = ToolHubModule.TOOLS.find(item => item.id === id);
        if (!tool) return;
        if (!this.instances[id]) {
            const view = document.createElement('section');
            view.className = 'tl-view tl-' + id;
            view.setAttribute('aria-label', tool.name);
            view.innerHTML = '<header class="tl-view-head"><button type="button" class="tl-back"><i class="ph ph-caret-left" aria-hidden="true"></i>全部工具</button><h2></h2></header><div class="tl-view-body"></div>';
            view.querySelector('h2').textContent = tool.name;
            view.querySelector('.tl-back').addEventListener('click', () => this.close());
            this.container.append(view);
            const Module = tool.module();
            this.instances[id] = { view, tool: Module ? new Module(view.querySelector('.tl-view-body')) : null };
        }
        this.home.hidden = true;
        Object.entries(this.instances).forEach(([key, item]) => { item.view.hidden = key !== id; });
        this.instances[id].tool?.onShow?.();
    }

    close() {
        Object.values(this.instances).forEach(item => { item.view.hidden = true; });
        this.home.hidden = false;
    }
}

if (typeof window !== 'undefined') window.ToolHubModule = ToolHubModule;
