const test = require('node:test');
const assert = require('node:assert/strict');
const WritingTool = require('./Writing.js');

test('AI answers are split by section headers, with markdown and inline values handled', () => {
    const answer = '**总评：** 写得很认真。\n得分：82\n错误：\n我昨天去了商店买了东西了|我昨天去商店买了东西|“了”不用重复\n\n修改稿：\n我昨天去商店买了东西。\n东西很便宜。';
    const sections = WritingTool.sections(answer, ['总评', '得分', '错误', '修改稿']);
    assert.deepEqual(sections.总评, ['写得很认真。']);
    assert.deepEqual(sections.得分, ['82']);
    assert.equal(sections.错误.length, 1);
    assert.deepEqual(sections.修改稿, ['我昨天去商店买了东西。', '东西很便宜。']);
});
