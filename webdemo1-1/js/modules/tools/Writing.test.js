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

test('the chat reply and the document are separated by the 【范文】/【批改】 marker', () => {
    const plain = WritingTool.split('开头可以用一个问题吸引读者。');
    assert.equal(plain.kind, null);
    const review = WritingTool.split('写得很认真！\n【批改】\n得分：80\n错误：\n无\n修改稿：\n我很好。');
    assert.equal(review.text, '写得很认真！');
    assert.equal(review.kind, '批改');
    assert.deepEqual(WritingTool.sections(review.body, ['得分', '错误', '修改稿']).修改稿, ['我很好。']);
});
