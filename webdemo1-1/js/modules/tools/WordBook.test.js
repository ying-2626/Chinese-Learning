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

test('streak continues from yesterday, restarts after a gap, and counts today once', () => {
    const today = new Date(2026, 10, 8);
    assert.deepEqual(WordBookTool.streak({ streak: { count: 4, last: '2026-11-07' } }, today), { count: 5, last: '2026-11-08' });
    assert.deepEqual(WordBookTool.streak({ streak: { count: 4, last: '2026-11-05' } }, today), { count: 1, last: '2026-11-08' });
    assert.deepEqual(WordBookTool.streak({ streak: { count: 5, last: '2026-11-08' } }, today), { count: 5, last: '2026-11-08' });
    assert.equal(WordBookTool.streakCount({ streak: { count: 3, last: '2026-11-07' } }, today), 3);
    assert.equal(WordBookTool.streakCount({ streak: { count: 3, last: '2026-11-01' } }, today), 0);
});

test('every exercise has four distinct options that include the answer', () => {
    const rows = ['一', '二', '三', '四', '五', '六'].map((word, i) => ({ word, pinyin: 'p' + i, meaning: 'm' + i, book: '1' }));
    let seed = 1;
    const random = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
    for (const type of WordBookTool.TYPES) {
        const item = WordBookTool.exercise(rows[2], rows, type, random);
        assert.equal(item.options.length, 4, type);
        assert.equal(new Set(item.options).size, 4, type);
        assert.ok(item.options.includes(item.answer), type);
        assert.equal(item.answer, { meaning: 'm2', listen: '三', word: '三', pinyin: 'p2' }[type]);
    }
});

test('strength shows how well a word is known', () => {
    assert.equal(WordBookTool.strength(null), 0);
    assert.equal(WordBookTool.strength({ known: true }), 4);
    assert.equal(WordBookTool.strength({ box: 1 }), 1);
    assert.equal(WordBookTool.strength({ box: WordBookTool.INTERVALS.length - 1 }), 4);
});

test('speakingSet dedupes words and stays within the 30-character limit', () => {
    assert.equal(WordBookTool.speakingSet(['你好', '你好', '学习', null]), '你好 学习');
    const many = Array.from({ length: 20 }, (_, i) => '词' + String.fromCharCode(0x4e00 + i));
    const set = WordBookTool.speakingSet(many);
    assert.equal(set.replace(/\s/g, '').length, 30);
});
