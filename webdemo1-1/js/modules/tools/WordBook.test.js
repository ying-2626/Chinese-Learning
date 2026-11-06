const test = require('node:test');
const assert = require('node:assert/strict');
const WordBookTool = require('./WordBook.js');

const NOW = new Date(2026, 10, 6);

test('remembering moves a word up one box and spaces the next review further out', () => {
    let entry = { word: '学习', pinyin: 'xuéxí', box: 1, miss: 0 };
    const dues = [];
    for (let i = 0; i < 6; i++) {
        entry = WordBookTool.review(entry, true, NOW);
        dues.push(entry.due);
    }
    assert.deepEqual(dues, ['2026-11-08', '2026-11-10', '2026-11-13', '2026-11-21', '2026-12-06', '2026-12-06']);
    assert.equal(entry.box, WordBookTool.INTERVALS.length - 1);
    assert.equal(WordBookTool.isWrong({ ...entry, miss: 2 }), false, '学到最高级的词离开错词本');
});

test('forgetting sends a word back to tomorrow and records a miss', () => {
    const entry = WordBookTool.review({ word: '把', pinyin: 'bǎ', box: 4, miss: 1, known: true }, false, NOW);
    assert.deepEqual([entry.box, entry.due, entry.miss, entry.known], [1, '2026-11-07', 2, false]);
    assert.equal(WordBookTool.isWrong(entry), true);
    assert.equal(WordBookTool.isLearned(entry), true);
});

test('dates roll over months and years in local time', () => {
    assert.equal(WordBookTool.day(1, new Date(2026, 11, 31)), '2027-01-01');
    assert.equal(WordBookTool.day(30, new Date(2026, 1, 1)), '2026-03-03');
});
