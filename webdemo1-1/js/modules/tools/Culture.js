// 文化家：中国文化知识图谱（数据见 culture-graph.js）嵌在开场消息里；点节点，对话里出现知识点卡片；
// 直接提问由文化家回答，回答提到的知识点在图谱上高亮，也可以交给数字人讲。
class CultureTool {
    static COLORS = { festival: '#ef6f5e', food: '#f0a24a', hanzi: '#5b8cf0', idiom: '#9a7be3', art: '#2db3a0', place: '#6f7fa3' };
    static WIDTH = 820;
    static HEIGHT = 600;
    static SVG = 'http://www.w3.org/2000/svg';

    // 简单的力导向布局：节点互相排斥、连线像弹簧、整体向中心收拢。初始位置固定，所以每次布局一样。
    static layout(graph, width = CultureTool.WIDTH, height = CultureTool.HEIGHT) {
        const cx = width / 2, cy = height / 2;
        const hubs = graph.categories.map(category => category.id);
        const position = new Map();
        let seed = 7;
        const jitter = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280 - 0.5) * 20;
        hubs.forEach((id, i) => {
            const angle = (i / hubs.length) * Math.PI * 2 - Math.PI / 2;
            position.set(id, { x: cx + Math.cos(angle) * 190, y: cy + Math.sin(angle) * 170 });
        });
        hubs.forEach(hub => {
            const members = graph.nodes.filter(node => node.category === hub && node.id !== hub);
            const center = position.get(hub);
            const outward = Math.atan2(center.y - cy, center.x - cx);
            members.forEach((node, i) => {
                const angle = outward + (i - (members.length - 1) / 2) * 0.42;
                position.set(node.id, { x: center.x + Math.cos(angle) * 110 + jitter(), y: center.y + Math.sin(angle) * 110 + jitter() });
            });
        });
        const nodes = graph.nodes.map(node => Object.assign(position.get(node.id), { id: node.id, hub: hubs.includes(node.id), dx: 0, dy: 0 }));
        const byId = new Map(nodes.map(node => [node.id, node]));
        const links = graph.links.map(link => [byId.get(link.source), byId.get(link.target)]);
        for (let step = 0; step < 320; step++) {
            const cooling = 1 - step / 320;
            nodes.forEach(node => { node.dx = (cx - node.x) * 0.012; node.dy = (cy - node.y) * 0.012; });
            for (let i = 0; i < nodes.length; i++) {
                for (let j = i + 1; j < nodes.length; j++) {
                    const a = nodes[i], b = nodes[j];
                    let x = a.x - b.x, y = a.y - b.y;
                    const distance = Math.max(Math.hypot(x, y), 1);
                    const push = Math.min(2600 / (distance * distance), 6);
                    x /= distance; y /= distance;
                    a.dx += x * push; a.dy += y * push;
                    b.dx -= x * push; b.dy -= y * push;
                }
            }
            links.forEach(([a, b]) => {
                const length = a.hub && b.hub ? 210 : a.hub || b.hub ? 78 : 120;
                const x = b.x - a.x, y = b.y - a.y;
                const distance = Math.max(Math.hypot(x, y), 1);
                const pull = (distance - length) * 0.03;
                a.dx += (x / distance) * pull; a.dy += (y / distance) * pull;
                b.dx -= (x / distance) * pull; b.dy -= (y / distance) * pull;
            });
            nodes.forEach(node => {
                const limit = 12 * cooling + 0.5;
                node.x += Math.max(-limit, Math.min(limit, node.dx));
                node.y += Math.max(-limit, Math.min(limit, node.dy));
                node.x = Math.max(40, Math.min(width - 40, node.x));
                node.y = Math.max(30, Math.min(height - 30, node.y));
            });
        }
        // 收敛后整体拉伸铺满画布（留出标签的边距）。
        const xs = nodes.map(node => node.x), ys = nodes.map(node => node.y);
        const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
        const fit = (value, min, max, size, margin) => margin + ((value - min) / Math.max(max - min, 1)) * (size - margin * 2);
        return new Map(nodes.map(node => [node.id, { x: fit(node.x, minX, maxX, width, 50), y: fit(node.y, minY, maxY, height, 40) }]));
    }

    static MARK = /^【知识点】([a-z0-9-]+)/;
    static MIN_ZOOM = 0.6;
    static MAX_ZOOM = 3;

    constructor(root) {
        this.graph = window.CULTURE_GRAPH;
        this.nodes = new Map(this.graph.nodes.map(node => [node.id, node]));
        this.position = CultureTool.layout(this.graph);
        this.view = { x: 0, y: 0, k: 1 };
        root.innerHTML = `
            <div class="cg-layout">
                <section class="cg-chat"></section>
                <aside class="cg-panel" aria-label="中国文化知识图谱">
                    <div class="cg-panel-head">
                        <div class="cg-panel-title"><strong>知识图谱</strong><small></small></div>
                        <label class="cg-search"><i class="ph ph-magnifying-glass" aria-hidden="true"></i><input type="search" placeholder="搜索知识点" aria-label="搜索知识点"></label>
                        <button type="button" class="cg-close" aria-label="收起知识图谱" title="收起"><i class="ph ph-x" aria-hidden="true"></i></button>
                    </div>
                    <div class="tl-chips cg-filter"></div>
                    <div class="cg-stage">
                        <div class="cg-zoom">
                            <button type="button" data-zoom="in" aria-label="放大" title="放大"><i class="ph ph-plus" aria-hidden="true"></i></button>
                            <button type="button" data-zoom="out" aria-label="缩小" title="缩小"><i class="ph ph-minus" aria-hidden="true"></i></button>
                            <button type="button" data-zoom="fit" aria-label="回到全图" title="回到全图"><i class="ph ph-arrows-in-simple" aria-hidden="true"></i></button>
                        </div>
                        <p class="cg-hint">滚轮缩放 · 拖动空白处平移 · 点节点查看</p>
                    </div>
                </aside>
            </div>`;
        this.layoutEl = root.querySelector('.cg-layout');
        this.panel = root.querySelector('.cg-panel');
        this.stage = root.querySelector('.cg-stage');
        this.panel.querySelector('.cg-panel-title small').textContent = `${this.graph.nodes.length} 个知识点 · ${this.graph.links.length} 条关联`;
        this.buildMap();
        this.chat = new AgentChat(root.querySelector('.cg-chat'), {
            key: 'culture',
            name: '文化家',
            greeting: '你好，我是文化家。在知识图谱里点一个知识点就能看介绍，卡片里的「相关知识」可以接着往下逛；关于节日、美食、汉字、成语和名胜，也可以直接问我。',
            placeholder: '问一个中国文化的问题',
            suggestions: ['中秋节为什么要吃月饼？', '“福”字为什么倒着贴？', '给我讲一个成语故事'],
            system: () => this.system(),
            onReply: (answer, { restore }) => this.receive(answer, restore)
        });
        // 窄屏时图谱收在侧边，用右上角的「知识图谱」按钮打开。
        this.toggle = ToolKit.el('button', 'cg-toggle');
        this.toggle.type = 'button';
        this.toggle.setAttribute('aria-expanded', 'false');
        this.toggle.innerHTML = '<i class="ph ph-graph" aria-hidden="true"></i>知识图谱';
        this.toggle.addEventListener('click', () => this.openPanel(!this.layoutEl.classList.contains('cg-open')));
        this.chat.tools.append(this.toggle);
        this.panel.querySelector('.cg-close').addEventListener('click', () => this.openPanel(false));
        root.addEventListener('keydown', event => {
            if (event.key === 'Escape' && this.layoutEl.classList.contains('cg-open')) this.openPanel(false);
        });
        document.addEventListener('wordbook:change', () => this.syncWords());
    }

    onShow() { this.chat.resize(); this.chat.input.focus(); }

    // 图谱常驻在侧边时（宽屏）不需要开关；窄屏时是抽屉。
    drawerMode() {
        return typeof window !== 'undefined' && window.matchMedia?.('(max-width: 1279px)').matches;
    }

    openPanel(open) {
        this.layoutEl.classList.toggle('cg-open', open);
        this.toggle.setAttribute('aria-expanded', String(open));
        if (open) this.panel.querySelector('input').focus({ preventScroll: true });
    }

    buildMap() {
        const filter = this.panel.querySelector('.cg-filter');
        const filters = [{ value: 'all', label: '全部' }, ...this.graph.categories.map(category => ({ value: category.id, label: category.name }))];
        ToolKit.chips(filter, filters, 'all', value => this.filter(value));
        filter.querySelectorAll('.tl-chip').forEach((chip, i) => {
            if (i) chip.style.setProperty('--cg-color', CultureTool.COLORS[filters[i].value]);
        });
        this.svg = this.el('svg', { class: 'cg-svg', viewBox: `0 0 ${CultureTool.WIDTH} ${CultureTool.HEIGHT}`, role: 'img', 'aria-label': '中国文化知识图谱' });
        this.stage.prepend(this.svg);
        this.draw();
        this.bindStage();
        const search = this.panel.querySelector('.cg-search input');
        search.addEventListener('input', () => this.search(search.value));
        search.addEventListener('keydown', event => {
            if (event.key !== 'Enter') return;
            event.preventDefault();
            const first = this.matches(search.value)[0];
            if (first) this.select(first.id);
        });
    }

    el(name, attributes = {}) {
        const element = document.createElementNS(CultureTool.SVG, name);
        Object.entries(attributes).forEach(([key, value]) => element.setAttribute(key, value));
        return element;
    }

    // Obsidian 式的图谱：细线、小圆点、柔和的光晕；每个节点在原地轻轻浮动（呼吸感）。
    // 缩放只改变节点之间的距离，圆点和文字保持原来的大小，所以缩小时字不会变得看不清。
    draw() {
        const defs = this.el('defs');
        const glow = this.el('filter', { id: 'cg-glow', x: '-100%', y: '-100%', width: '300%', height: '300%' });
        glow.append(this.el('feGaussianBlur', { stdDeviation: '4' }));
        defs.append(glow);
        const linkLayer = this.el('g', { class: 'cg-links' });
        const nodeLayer = this.el('g', { class: 'cg-nodes' });
        this.lines = this.graph.links.map(link => {
            const line = this.el('line', { class: 'cg-link' });
            line.dataset.source = link.source;
            line.dataset.target = link.target;
            linkLayer.append(line);
            return line;
        });
        this.dots = new Map(this.graph.nodes.map((node, index) => {
            const hub = node.id === node.category;
            const color = CultureTool.COLORS[node.category];
            const group = this.el('g', { class: 'cg-node' + (hub ? ' cg-hub' : ''), tabindex: '0', role: 'button', 'aria-label': node.name });
            group.dataset.id = node.id;
            group.dataset.category = node.category;
            group.style.setProperty('--cg-color', color);
            const float = this.el('g', { class: 'cg-float' });
            float.style.setProperty('--cg-d', (6 + (index * 7) % 5) + 's');
            float.style.setProperty('--cg-delay', -((index * 13) % 9) + 's');
            float.append(
                this.el('circle', { class: 'cg-halo', r: hub ? 16 : 9, fill: color, filter: 'url(#cg-glow)' }),
                this.el('circle', { class: 'cg-dot', r: hub ? 8.5 : 4.5, fill: color })
            );
            const label = this.el('text', { class: 'cg-label', y: hub ? 25 : 17, 'text-anchor': 'middle' });
            label.textContent = node.name;
            float.append(label);
            group.append(float);
            this.bindNode(group, node.id);
            nodeLayer.append(group);
            return [node.id, group];
        }));
        this.svg.replaceChildren(defs, linkLayer, nodeLayer);
        // 面板大小变化（宽屏侧栏、窄屏抽屉、窗口缩放）时，按面板比例重新布局并铺满。
        new ResizeObserver(() => this.measure()).observe(this.stage);
    }

    measure() {
        const rect = this.stage.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const changed = !this.size || Math.abs(this.size.w - rect.width) > 1 || Math.abs(this.size.h - rect.height) > 1;
        if (!changed) return;
        this.size = { w: rect.width, h: rect.height };
        this.svg.setAttribute('viewBox', `0 0 ${rect.width.toFixed(0)} ${rect.height.toFixed(0)}`);
        const height = Math.round(Math.min(1100, Math.max(480, CultureTool.WIDTH * rect.height / rect.width)));
        if (height !== this.layoutHeight) {
            this.layoutHeight = height;
            this.position = CultureTool.layout(this.graph, CultureTool.WIDTH, height);
        }
        this.fit(false);
    }

    // 世界坐标（布局）→ 画布坐标：scale = base × k，再平移 view.x / view.y。
    get scale() {
        return this.base * this.view.k;
    }

    render() {
        if (!this.size) return;
        const s = this.scale, { x: tx, y: ty } = this.view;
        const at = id => { const p = this.position.get(id); return { x: p.x * s + tx, y: p.y * s + ty }; };
        this.dots.forEach((group, id) => {
            const { x, y } = at(id);
            group.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
        });
        this.lines.forEach(line => {
            const a = at(line.dataset.source), b = at(line.dataset.target);
            line.setAttribute('x1', a.x.toFixed(1)); line.setAttribute('y1', a.y.toFixed(1));
            line.setAttribute('x2', b.x.toFixed(1)); line.setAttribute('y2', b.y.toFixed(1));
        });
        this.svg.classList.toggle('cg-zoomed', this.view.k >= 1.35);
    }

    // 平滑过渡到目标视图（约 0.5 秒）；减少动态效果时直接跳过去。
    animateTo(target) {
        cancelAnimationFrame(this.tween || 0);
        if (AgentChat.reducedMotion()) { this.view = target; this.render(); return; }
        const from = { ...this.view }, start = performance.now(), duration = 480;
        const step = now => {
            const t = Math.min(1, (now - start) / duration), e = 1 - Math.pow(1 - t, 3);
            this.view = { k: from.k + (target.k - from.k) * e, x: from.x + (target.x - from.x) * e, y: from.y + (target.y - from.y) * e };
            this.render();
            if (t < 1) this.tween = requestAnimationFrame(step);
        };
        this.tween = requestAnimationFrame(step);
    }

    fit(animate) {
        if (!this.size) return;
        const { w, h } = this.size;
        this.base = Math.min(w / CultureTool.WIDTH, h / this.layoutHeight) * 0.94;
        const target = { k: 1, x: (w - CultureTool.WIDTH * this.base) / 2, y: (h - this.layoutHeight * this.base) / 2 };
        if (animate) this.animateTo(target);
        else { this.view = target; this.render(); }
    }

    // 屏幕坐标 → 画布坐标（viewBox 与面板像素一致）。
    toCanvas(clientX, clientY) {
        return new DOMPoint(clientX, clientY).matrixTransform(this.svg.getScreenCTM().inverse());
    }

    zoomAt(factor, cx, cy, animate = false) {
        if (!this.size) return;
        cx ??= this.size.w / 2;
        cy ??= this.size.h / 2;
        const k = Math.min(CultureTool.MAX_ZOOM, Math.max(CultureTool.MIN_ZOOM, this.view.k * factor));
        const ratio = k / this.view.k;
        const target = { k, x: cx - (cx - this.view.x) * ratio, y: cy - (cy - this.view.y) * ratio };
        if (animate) this.animateTo(target);
        else { cancelAnimationFrame(this.tween || 0); this.view = target; this.render(); }
    }

    // 把某个节点平滑地移到画布中央（至少放大到 1.3 倍，邻居的名字能看清）。
    centerOn(id) {
        const point = this.position.get(id);
        if (!point || !this.size) return;
        const k = Math.max(this.view.k, 1.3);
        const s = this.base * k;
        this.animateTo({ k, x: this.size.w / 2 - point.x * s, y: this.size.h / 2 - point.y * s });
    }

    bindStage() {
        this.stage.querySelector('.cg-zoom').addEventListener('click', event => {
            const button = event.target.closest('button');
            if (!button) return;
            if (button.dataset.zoom === 'fit') this.fit(true);
            else this.zoomAt(button.dataset.zoom === 'in' ? 1.35 : 1 / 1.35, undefined, undefined, true);
        });
        this.svg.addEventListener('wheel', event => {
            event.preventDefault();
            const point = this.toCanvas(event.clientX, event.clientY);
            this.zoomAt(Math.exp(-event.deltaY * 0.0015), point.x, point.y);
        }, { passive: false });
        let pan = null;
        this.svg.addEventListener('pointerdown', event => {
            if (event.target.closest('.cg-node')) return;
            cancelAnimationFrame(this.tween || 0);
            const point = this.toCanvas(event.clientX, event.clientY);
            pan = { x: point.x, y: point.y, view: { ...this.view } };
            this.svg.setPointerCapture(event.pointerId);
            this.svg.classList.add('cg-panning');
        });
        this.svg.addEventListener('pointermove', event => {
            if (!pan) return;
            const point = this.toCanvas(event.clientX, event.clientY);
            this.view = { ...pan.view, x: pan.view.x + point.x - pan.x, y: pan.view.y + point.y - pan.y };
            this.render();
        });
        const end = () => { pan = null; this.svg.classList.remove('cg-panning'); };
        this.svg.addEventListener('pointerup', end);
        this.svg.addEventListener('pointercancel', end);
    }

    // 拖动节点可以调整位置；没拖动就是点击。
    bindNode(group, id) {
        let start = null;
        group.addEventListener('pointerdown', event => {
            start = { x: event.clientX, y: event.clientY, moved: false };
            group.setPointerCapture(event.pointerId);
        });
        group.addEventListener('pointermove', event => {
            if (!start) return;
            if (Math.hypot(event.clientX - start.x, event.clientY - start.y) > 4) start.moved = true;
            if (!start.moved) return;
            const point = this.toCanvas(event.clientX, event.clientY);
            this.position.set(id, { x: (point.x - this.view.x) / this.scale, y: (point.y - this.view.y) / this.scale });
            this.render();
        });
        group.addEventListener('pointerup', () => {
            if (start && !start.moved) this.select(id);
            start = null;
        });
        group.addEventListener('keydown', event => {
            if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); this.select(id); }
        });
        // 悬停时只看它和邻居；离开就恢复全图（选中的节点只保留光环，不压暗别的节点）。
        group.addEventListener('pointerenter', () => this.highlight(id));
        group.addEventListener('pointerleave', () => this.highlight(null));
        group.addEventListener('focus', () => this.highlight(id));
        group.addEventListener('blur', () => this.highlight(null));
    }

    neighbors(id) {
        return this.graph.links.filter(link => link.source === id || link.target === id)
            .map(link => ({ id: link.source === id ? link.target : link.source, relation: link.relation }));
    }

    highlight(id) {
        const near = new Set([id, ...this.neighbors(id).map(item => item.id)]);
        this.svg.classList.toggle('cg-focus', Boolean(id));
        this.dots.forEach((group, key) => group.classList.toggle('cg-near', near.has(key)));
        this.lines.forEach(line => line.classList.toggle('cg-near', line.dataset.source === id || line.dataset.target === id));
    }

    filter(category) {
        this.svg.classList.toggle('cg-filtered', category !== 'all');
        this.dots.forEach(group => group.classList.toggle('cg-in', group.dataset.category === category));
        this.lines.forEach(line => line.classList.toggle('cg-in',
            this.nodes.get(line.dataset.source).category === category && this.nodes.get(line.dataset.target).category === category));
    }

    matches(query) {
        const q = String(query).trim().toLowerCase();
        if (!q) return [];
        return this.graph.nodes.filter(node => node.name.includes(q) || (node.pinyin || '').toLowerCase().replace(/\s/g, '').includes(q.replace(/\s/g, '')));
    }

    // 搜索：匹配的节点高亮，其余变淡；只有一个结果时移到中央。
    search(query) {
        const found = this.matches(query);
        const ids = new Set(found.map(node => node.id));
        this.svg.classList.toggle('cg-searching', Boolean(String(query).trim()));
        this.dots.forEach((group, id) => group.classList.toggle('cg-match', ids.has(id)));
        if (found.length === 1) this.centerOn(found[0].id);
    }

    // 点节点：图谱上标出它和相邻节点并移到中央，对话里加一张知识点卡片；抽屉模式下顺手收起图谱，让卡片露出来。
    select(id) {
        const node = this.nodes.get(id);
        if (!node) return;
        this.chat.post(`【知识点】${id}\n${node.name}：${node.summary}`, { label: `知识点：${node.name}` });
        this.chat.setSuggestions([node.ask, `「${node.name}」有什么有趣的故事？`, `和「${node.name}」有关的词语怎么用？`]);
        this.centerOn(id);
        if (this.drawerMode()) this.openPanel(false);
    }

    mark(id) {
        this.selected = id;
        this.dots.forEach((group, key) => group.classList.toggle('cg-selected', key === id));
        this.lines.forEach(line => line.classList.toggle('cg-sel', line.dataset.source === id || line.dataset.target === id));
    }

    system() {
        const node = this.nodes.get(this.selected);
        return '你是「声达聆」的文化家，给学中文的外国学生讲中国文化。用简单的简体中文回答，一次三到五句；' +
            '传说和故事要说明是传说；必要时给关键词附拼音。回答后可以反问一个小问题，鼓励学生用中文回答。不要使用 markdown 符号。' +
            (node ? `学生正在看的知识点是「${node.name}」：${node.summary}` : '');
    }

    receive(content, restore) {
        const mark = content.match(CultureTool.MARK);
        const node = mark && this.nodes.get(mark[1]);
        if (node) {
            this.mark(node.id);
            return { text: '', extra: this.nodeCard(node) };
        }
        // 回答里提到的知识点在图谱上高亮。
        const mentioned = this.graph.nodes.filter(item => item.name.length >= 2 && content.includes(item.name)).map(item => item.id);
        this.dots.forEach((group, id) => group.classList.toggle('cg-mentioned', mentioned.includes(id)));
        if (restore) return { text: content };
        const question = [...this.chat.messages].reverse().find(item => item.role === 'user')?.content || '';
        const topic = this.nodes.get(this.selected)?.name || '中国文化';
        const actions = ToolKit.el('div', 'ag-actions');
        const voice = ToolKit.el('button', '');
        voice.type = 'button';
        voice.innerHTML = '<i class="ph ph-smiley" aria-hidden="true"></i> 让数字人讲';
        voice.addEventListener('click', () => window.dispatchEvent(new CustomEvent('voice:ask', { detail: { topic, question } })));
        actions.append(voice);
        return { text: content, extra: actions };
    }

    nodeCard(node) {
        const category = this.graph.categories.find(item => item.id === node.category);
        const tag = ToolKit.el('span', 'cg-tag', category?.name || '');
        tag.style.setProperty('--cg-color', CultureTool.COLORS[node.category]);
        const title = ToolKit.el('div', 'cg-title');
        title.append(ToolKit.el('h3', 'ag-doc-title', node.name), tag);
        const status = ToolKit.el('p', 'tl-status');
        const words = ToolKit.el('ul', 'wb-rows cg-words');
        words.replaceChildren(...node.words.map(word => {
            const item = document.createElement('li');
            item.innerHTML = '<span class="wb-word"><b></b><i></i></span><span class="wb-row-mean"></span><button type="button" class="wb-say" aria-label="发音"><i class="ph ph-speaker-high" aria-hidden="true"></i></button><button type="button" class="wb-star"><i class="ph ph-star" aria-hidden="true"></i></button>';
            item.querySelector('b').textContent = word.word;
            item.querySelector('.wb-word i').textContent = word.pinyin;
            item.querySelector('.wb-row-mean').textContent = word.meaning;
            item.querySelector('.wb-say').addEventListener('click', () => ToolKit.speak(word.word).catch(error => ToolKit.showError(status, error)));
            const star = item.querySelector('.wb-star');
            star.dataset.word = word.word;
            star.addEventListener('click', () => ToolKit.toggleWord({ ...word, source: '文化家' }));
            return item;
        }));
        const related = ToolKit.el('div', 'cg-related');
        related.replaceChildren(...this.neighbors(node.id).map(({ id, relation }) => {
            const chip = ToolKit.el('button', 'cg-link-chip');
            chip.type = 'button';
            chip.append(ToolKit.el('small', '', relation), ToolKit.el('span', '', this.nodes.get(id).name));
            chip.style.setProperty('--cg-color', CultureTool.COLORS[this.nodes.get(id).category]);
            chip.addEventListener('click', () => this.select(id));
            return chip;
        }));
        const card = ToolKit.card('cg-node-card', [
            ToolKit.el('p', 'ag-card-kind', '知识点'), title,
            ToolKit.el('p', 'cg-py', node.pinyin),
            ToolKit.el('p', 'cg-summary', node.summary),
            ToolKit.el('p', 'cg-detail ag-readable', node.detail),
            ToolKit.el('h4', '', '相关词语'), words,
            ToolKit.el('h4', '', '相关知识'), related,
            status
        ], [{ label: '问文化家：' + node.ask, onClick: () => this.chat.send(node.ask) }]);
        this.syncWords(card);
        return card;
    }

    syncWords(scope = this.chat?.log) {
        scope?.querySelectorAll('.cg-words .wb-star').forEach(star => {
            const saved = ToolKit.hasWord(star.dataset.word);
            star.setAttribute('aria-pressed', String(saved));
            star.setAttribute('aria-label', saved ? '取消收藏' : '收藏');
        });
    }
}

if (typeof window !== 'undefined') window.CultureTool = CultureTool;
if (typeof module !== 'undefined' && module.exports) module.exports = CultureTool;
