const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const CultureTool = require('./Culture.js');

const context = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, 'culture-graph.js'), 'utf8'), context);
const graph = context.window.CULTURE_GRAPH;

test('the graph layout is the same every time, stays on the canvas and keeps nodes apart', () => {
    const first = CultureTool.layout(graph);
    assert.deepEqual([...CultureTool.layout(graph)], [...first]);
    const points = [...first.values()];
    assert.equal(points.length, graph.nodes.length);
    assert.ok(points.every(({ x, y }) => x >= 40 && x <= CultureTool.WIDTH - 40 && y >= 30 && y <= CultureTool.HEIGHT - 30));
    let closest = Infinity;
    for (let i = 0; i < points.length; i++) {
        for (let j = i + 1; j < points.length; j++) closest = Math.min(closest, Math.hypot(points[i].x - points[j].x, points[i].y - points[j].y));
    }
    assert.ok(closest > 30, `节点最近距离 ${closest.toFixed(1)}`);
});
