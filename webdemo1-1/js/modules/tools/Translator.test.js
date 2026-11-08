const test = require('node:test');
const assert = require('node:assert/strict');
global.ToolKit = require('./ToolKit.js');
const TranslatorTool = require('./Translator.js');

test('translation answers are split into text, pinyin and key words', () => {
    const parsed = TranslatorTool.parse('译文：\n我喜欢学习中文。\n拼音：wǒ xǐhuan xuéxí zhōngwén.\n生词：\n喜欢|xǐhuan|to like\n学习|xuéxí|to study');
    assert.equal(parsed.translation, '我喜欢学习中文。');
    assert.equal(parsed.pinyin, 'wǒ xǐhuan xuéxí zhōngwén.');
    assert.deepEqual(parsed.words.map(word => word.word), ['喜欢', '学习']);
    const english = TranslatorTool.parse('译文：\nI like it.\n拼音：无\n生词：\n无');
    assert.deepEqual([english.translation, english.pinyin, english.words.length], ['I like it.', '', 0]);
    assert.equal(TranslatorTool.parse('Just the translation').translation, 'Just the translation');
});

test('chinese detection looks at the share of characters', () => {
    assert.equal(TranslatorTool.isChinese('我喜欢 HSK 考试'), true);
    assert.equal(TranslatorTool.isChinese('I like the word 好'), false);
    assert.equal(TranslatorTool.isChinese('...'), false);
});
