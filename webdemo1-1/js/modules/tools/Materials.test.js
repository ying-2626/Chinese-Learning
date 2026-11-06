// 素材数据校验：阅读家文章、语法点、文化图谱、HSK 词表。组员改素材后运行 node --test 即可发现格式问题。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

function load(file, name) {
    const context = { window: {} };
    vm.runInNewContext(fs.readFileSync(path.join(__dirname, file), 'utf8'), context);
    return context.window[name];
}
const LEVELS = ['1', '2', '3', '4', '5', '6', '7-9'];
const PINYIN_WORD = /^[a-zA-ZāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜüÜ'’·-]+$/;
const hanCount = text => (text.match(/[\u3400-\u9fff]/g) || []).length;

test('reading library: every level has articles of suitable length and its words appear in the text', () => {
    const library = load('reading-library.js', 'READING_LIBRARY');
    const topics = ['日常生活', '校园学习', '旅行出行', '美食', '节日文化', '工作职场', '科技', '自然环境'];
    const target = { '1': 80, '2': 150, '3': 250, '4': 400, '5': 600, '6': 800, '7-9': 1000 };
    assert.deepEqual(Object.keys(library), LEVELS);
    for (const level of LEVELS) {
        assert.ok(library[level].length >= 2, `HSK ${level} 文章太少`);
        for (const article of library[level]) {
            const body = article.body.join('');
            const length = hanCount(body);
            assert.ok(article.title && topics.includes(article.topic), `「${article.title}」主题 ${article.topic}`);
            assert.ok(Math.abs(length - target[level]) <= target[level] * 0.3, `「${article.title}」${length} 字，目标约 ${target[level]}`);
            assert.ok(article.questions.length >= 2, `「${article.title}」问题太少`);
            for (const word of article.words) {
                assert.ok(body.includes(word.word), `「${article.title}」正文里没有生词 ${word.word}`);
                assert.match(word.pinyin, PINYIN_WORD, `${word.word} 拼音 ${word.pinyin}`);
                assert.ok(word.meaning, `${word.word} 缺释义`);
            }
        }
    }
});

test('grammar points: each level is filled, names are unique, every point has examples and a typical mistake', () => {
    const grammar = load('grammar-points.js', 'GRAMMAR_POINTS');
    assert.deepEqual(Object.keys(grammar), LEVELS);
    const names = new Set();
    for (const level of LEVELS) {
        assert.ok(grammar[level].length >= 8, `HSK ${level} 语法点太少`);
        for (const point of grammar[level]) {
            assert.ok(!names.has(point.name), `语法点重复：${point.name}`);
            names.add(point.name);
            assert.ok(point.pattern && point.explain, `${point.name} 缺结构或说明`);
            assert.ok(point.examples.length >= 2 && point.examples.every(example => example.zh && example.pinyin && example.en), `${point.name} 例句不完整`);
            assert.ok(point.mistake.wrong && point.mistake.right && point.mistake.wrong !== point.mistake.right, `${point.name} 常见错误不完整`);
        }
    }
});

test('culture graph: ids are unique, links point to real nodes, and every node is connected to its category', () => {
    const graph = load('culture-graph.js', 'CULTURE_GRAPH');
    const ids = new Set(graph.nodes.map(node => node.id));
    assert.equal(ids.size, graph.nodes.length, '节点 id 重复');
    const categories = new Set(graph.categories.map(category => category.id));
    for (const category of categories) assert.ok(ids.has(category), `缺少分类中心节点 ${category}`);
    const linked = new Set();
    for (const link of graph.links) {
        assert.ok(ids.has(link.source) && ids.has(link.target), `连线指向不存在的节点：${link.source} → ${link.target}`);
        assert.ok(link.relation, `${link.source} → ${link.target} 缺关系名`);
        linked.add(link.source).add(link.target);
    }
    for (const node of graph.nodes) {
        assert.ok(categories.has(node.category), `${node.name} 分类 ${node.category} 不存在`);
        assert.ok(linked.has(node.id), `${node.name} 没有任何连线`);
        assert.ok(node.summary && node.detail && node.ask, `${node.name} 内容不完整`);
        if (node.id !== node.category) {
            assert.ok(graph.links.some(link => [link.source, link.target].includes(node.id) && [link.source, link.target].includes(node.category)),
                `${node.name} 没有连到分类「${node.category}」`);
        }
        for (const word of node.words) assert.match(word.pinyin, PINYIN_WORD, `${word.word} 拼音 ${word.pinyin}`);
    }
});

test('HSK word lists match the official syllabus counts and every row has word, pinyin and meaning', () => {
    const counts = { '1': 500, '2': 772, '3': 973, '4': 1000, '5': 1071, '6': 1140, '7-9': 5636 };
    for (const level of LEVELS) {
        const rows = JSON.parse(fs.readFileSync(path.join(__dirname, '../../../data/hsk', `hsk-${level}.json`), 'utf8'));
        assert.equal(rows.length, counts[level], `HSK ${level} 词数`);
        for (const [word, pinyin, meaning] of rows) {
            assert.ok(hanCount(word) > 0 && pinyin && meaning, `HSK ${level} 词条不完整：${word}`);
        }
    }
});
