// 文化家：中国文化知识图谱（数据见 culture-graph.js）。点节点看介绍、收藏相关词，或带着问题去问数字人。
class CultureTool {
    static COLORS = { festival: '#e8684a', food: '#e9a23b', hanzi: '#4f86f0', idiom: '#8b6cd1', art: '#25a99a', place: '#5d7092' };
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

    constructor(root) {
        this.root = root;
        this.graph = window.CULTURE_GRAPH;
        this.nodes = new Map(this.graph.nodes.map(node => [node.id, node]));
        this.position = CultureTool.layout(this.graph);
        root.innerHTML = `
            <div class="cg-layout">
                <div class="tl-panel cg-map">
                    <div class="tl-chips cg-filter"></div>
                    <svg class="cg-svg" viewBox="0 0 ${CultureTool.WIDTH} ${CultureTool.HEIGHT}" role="img" aria-label="中国文化知识图谱"></svg>
                </div>
                <article class="tl-panel cg-card"></article>
            </div>`;
        this.svg = root.querySelector('.cg-svg');
        this.card = root.querySelector('.cg-card');
        this.picker = new WordPicker(this.card, '文化家');
        const filters = [{ value: 'all', label: '全部' }, ...this.graph.categories.map(category => ({ value: category.id, label: category.name }))];
        ToolKit.chips(root.querySelector('.cg-filter'), filters, 'all', value => this.filter(value));
        root.querySelectorAll('.cg-filter .tl-chip').forEach((chip, i) => {
            if (i) chip.style.setProperty('--cg-color', CultureTool.COLORS[filters[i].value]);
        });
        this.draw();
        document.addEventListener('wordbook:change', () => this.syncWords());
        this.select(this.nodes.has('zhongqiu') ? 'zhongqiu' : this.graph.nodes[0].id);
    }

    el(name, attributes = {}) {
        const element = document.createElementNS(CultureTool.SVG, name);
        Object.entries(attributes).forEach(([key, value]) => element.setAttribute(key, value));
        return element;
    }

    draw() {
        const linkLayer = this.el('g', { class: 'cg-links' });
        const nodeLayer = this.el('g', { class: 'cg-nodes' });
        this.lines = this.graph.links.map(link => {
            const line = this.el('line', { class: 'cg-link' });
            line.dataset.source = link.source;
            line.dataset.target = link.target;
            linkLayer.append(line);
            return line;
        });
        this.dots = new Map(this.graph.nodes.map(node => {
            const hub = node.id === node.category;
            const group = this.el('g', { class: 'cg-node' + (hub ? ' cg-hub' : ''), tabindex: '0', role: 'button', 'aria-label': node.name });
            group.dataset.id = node.id;
            group.dataset.category = node.category;
            group.append(this.el('circle', { r: hub ? 33 : 12, fill: CultureTool.COLORS[node.category] }));
            const label = this.el('text', { y: hub ? 4 : 27, 'text-anchor': 'middle' });
            label.textContent = node.name;
            group.append(label);
            this.bindNode(group, node.id);
            nodeLayer.append(group);
            return [node.id, group];
        }));
        this.svg.replaceChildren(linkLayer, nodeLayer);
        this.place();
    }

    place() {
        this.dots.forEach((group, id) => {
            const { x, y } = this.position.get(id);
            group.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
        });
        this.lines.forEach(line => {
            const a = this.position.get(line.dataset.source), b = this.position.get(line.dataset.target);
            line.setAttribute('x1', a.x.toFixed(1)); line.setAttribute('y1', a.y.toFixed(1));
            line.setAttribute('x2', b.x.toFixed(1)); line.setAttribute('y2', b.y.toFixed(1));
        });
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
            const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(this.svg.getScreenCTM().inverse());
            this.position.set(id, { x: point.x, y: point.y });
            this.place();
        });
        group.addEventListener('pointerup', () => {
            if (start && !start.moved) this.select(id);
            start = null;
        });
        group.addEventListener('keydown', event => {
            if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); this.select(id); }
        });
        group.addEventListener('pointerenter', () => this.highlight(id));
        group.addEventListener('pointerleave', () => this.highlight(this.selected));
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
        if (category !== 'all') this.select(category);
    }

    select(id) {
        const node = this.nodes.get(id);
        if (!node) return;
        this.selected = id;
        this.dots.forEach((group, key) => group.classList.toggle('cg-selected', key === id));
        this.highlight(id);
        const category = this.graph.categories.find(item => item.id === node.category);
        this.card.innerHTML = `
            <div class="cg-title"><h3></h3><span class="cg-tag"></span></div>
            <p class="cg-py"></p>
            <p class="cg-summary"></p>
            <p class="cg-detail"></p>
            <h4>相关词语</h4>
            <ul class="wb-rows cg-words"></ul>
            <h4>相关知识</h4>
            <div class="cg-related"></div>
            <button type="button" class="tl-primary cg-ask"><i class="ph ph-chat-circle-dots" aria-hidden="true"></i><span></span></button>
            <p class="tl-status" role="status"></p>`;
        const $ = selector => this.card.querySelector(selector);
        $('h3').textContent = node.name;
        $('.cg-tag').textContent = category?.name || '';
        $('.cg-tag').style.setProperty('--cg-color', CultureTool.COLORS[node.category]);
        $('.cg-py').textContent = node.pinyin;
        $('.cg-summary').textContent = node.summary;
        $('.cg-detail').textContent = node.detail;
        this.picker.wrap([$('.cg-detail')]);
        $('.cg-words').replaceChildren(...node.words.map(word => {
            const item = document.createElement('li');
            item.innerHTML = '<span class="wb-word"><b></b><i></i></span><span class="wb-row-mean"></span><button type="button" class="wb-say" aria-label="发音"><i class="ph ph-speaker-high" aria-hidden="true"></i></button><button type="button" class="wb-star"><i class="ph ph-star" aria-hidden="true"></i></button>';
            item.querySelector('b').textContent = word.word;
            item.querySelector('.wb-word i').textContent = word.pinyin;
            item.querySelector('.wb-row-mean').textContent = word.meaning;
            item.querySelector('.wb-say').addEventListener('click', () => ToolKit.speak(word.word).catch(error => ToolKit.showError($('.tl-status'), error)));
            const star = item.querySelector('.wb-star');
            star.dataset.word = word.word;
            star.addEventListener('click', () => ToolKit.toggleWord({ ...word, source: '文化家' }));
            return item;
        }));
        this.syncWords();
        $('.cg-related').replaceChildren(...this.neighbors(id).map(({ id: other, relation }) => {
            const chip = document.createElement('button');
            chip.type = 'button';
            chip.className = 'cg-link-chip';
            chip.innerHTML = '<small></small><span></span>';
            chip.querySelector('small').textContent = relation;
            chip.querySelector('span').textContent = this.nodes.get(other).name;
            chip.style.setProperty('--cg-color', CultureTool.COLORS[this.nodes.get(other).category]);
            chip.addEventListener('click', () => this.select(other));
            return chip;
        }));
        $('.cg-ask span').textContent = '问数字人：' + node.ask;
        $('.cg-ask').addEventListener('click', () => {
            window.dispatchEvent(new CustomEvent('voice:ask', { detail: { topic: node.name, question: node.ask } }));
        });
    }

    syncWords() {
        this.card.querySelectorAll('.wb-star').forEach(star => {
            const saved = ToolKit.hasWord(star.dataset.word);
            star.setAttribute('aria-pressed', String(saved));
            star.setAttribute('aria-label', saved ? '取消收藏' : '收藏');
        });
    }
}

if (typeof window !== 'undefined') window.CultureTool = CultureTool;
if (typeof module !== 'undefined' && module.exports) module.exports = CultureTool;
