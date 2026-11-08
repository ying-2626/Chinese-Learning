// 工具 tab: card grid, opening one tool view at a time. Each tool module renders into its own view.
class ToolHubModule {
    static TOOLS = [
        { id: 'wordbook', name: '单词本', icon: 'SVG/单词本.svg', desc: '选一本 HSK 单词书，每天背新词、按时复习', module: () => window.WordBookTool },
        { id: 'speech', name: '演讲家', icon: 'SVG/演讲家.svg', desc: '和演讲家聊主题和要求，写稿、改稿一步步来', module: () => window.SpeechWriterTool },
        { id: 'grammar', name: '语法家', icon: 'SVG/语法.svg', desc: '问语法、检查句子、做练习，旁边对照语法点', module: () => window.GrammarTool },
        { id: 'writing', name: '写作家', icon: 'SVG/写作生成.svg', desc: '要一篇范文或批改作文，改完还能接着调整', module: () => window.WritingTool },
        { id: 'reading', name: '阅读家', icon: 'SVG/阅读.svg', desc: '说个主题，按你的等级写短文，还能问生词、答阅读题', module: () => window.ReadingTool },
        { id: 'culture', name: '文化家', icon: 'SVG/文化.svg', desc: '逛中国文化知识图谱，有问题直接问文化家', module: () => window.CultureTool },
        { id: 'translate', name: '中外互译', icon: 'SVG/中外互译.svg', desc: '中文与多种语言互译，可附带拼音', module: () => window.TranslatorTool }
    ];

    constructor() {
        this.container = document.getElementById('magic-tool');
        if (!this.container) return;
        this.instances = {};
        this.current = null;
        this.heading = document.querySelector('.workspace-heading');
        this.back = this.heading?.querySelector('.workspace-back');
        this.title = this.heading?.querySelector('.workspace-title');
        this.back?.addEventListener('click', () => this.close());
        // 离开工具页时隐藏返回键；回到工具页时恢复当前工具的标题与返回键。
        document.addEventListener('click', event => {
            const item = event.target.closest?.('.side-footer[data-module]');
            if (!item) return;
            if (item.dataset.module === 'tool-hub') {
                setTimeout(() => this.syncHeading(), 0);
            } else if (this.back) {
                this.back.hidden = true;
            }
        });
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
            view.innerHTML = '<div class="tl-view-body"></div>';
            this.container.append(view);
            const Module = tool.module();
            this.instances[id] = { view, tool: Module ? new Module(view.querySelector('.tl-view-body')) : null };
        }
        this.home.hidden = true;
        Object.entries(this.instances).forEach(([key, item]) => { item.view.hidden = key !== id; });
        this.current = tool;
        this.setHeading(tool.name);
        this.instances[id].tool?.onShow?.();
    }

    close() {
        Object.values(this.instances).forEach(item => { item.view.hidden = true; });
        this.home.hidden = false;
        this.current = null;
        this.setHeading(null);
    }

    setHeading(name) {
        if (this.title) this.title.textContent = name || '工具';
        if (this.back) this.back.hidden = !name;
    }

    // 从别的模块切回工具页时，侧栏会把标题改成“工具”；这里恢复当前打开的视图。
    syncHeading() {
        this.setHeading(this.current?.name || null);
    }
}

if (typeof window !== 'undefined') window.ToolHubModule = ToolHubModule;
