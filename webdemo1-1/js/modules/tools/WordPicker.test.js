const test = require('node:test');
const assert = require('node:assert/strict');
const WordPicker = require('./WordPicker.js');

test('only Chinese words become clickable; punctuation, spaces and Latin text stay plain and the text is unchanged', () => {
    const text = '中秋节，我们吃月饼。Hello 2026！';
    const parts = WordPicker.split(text);
    assert.equal(parts.map(([part]) => part).join(''), text);
    const words = parts.filter(([, word]) => word).map(([part]) => part);
    assert.ok(words.includes('月饼'));
    assert.ok(words.every(word => /^[㐀-鿿]+$/.test(word)));
});

test('two-character chunks made of two dictionary words are split; real words and longer names stay whole', () => {
    const dict = new Map(['我', '想', '的', '朋友', '中秋节'].map(word => [word, {}]));
    assert.deepEqual(WordPicker.refine('我想', dict), ['我', '想']);
    assert.deepEqual(WordPicker.refine('朋友', dict), ['朋友']);
    assert.deepEqual(WordPicker.refine('广寒宫', dict), ['广寒宫']);
    assert.deepEqual(WordPicker.refine('想他', dict), ['想他']);
});
