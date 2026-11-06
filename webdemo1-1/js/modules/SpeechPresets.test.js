const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const context = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, 'speech-presets.js'), 'utf8'), context);
const presets = context.window.SPEECH_PRESETS;
const HAN = /[\u3400-\u9fff\uf900-\ufaff]/g;
const LIMITS = { '读汉字': 1, '读句子': 30, '读段落': 120 };

test('every mode offers all three levels', () => {
    assert.deepEqual(Object.keys(presets), Object.keys(LIMITS));
    for (const [mode, items] of Object.entries(presets)) {
        for (const level of [1, 2, 3]) {
            assert.ok(items.some(item => item.level === level), `${mode} 缺少难度 ${level}`);
        }
    }
});

test('each item fits its mode and has one pinyin syllable per character', () => {
    for (const [mode, items] of Object.entries(presets)) {
        const seen = new Set();
        for (const item of items) {
            const chars = item.text.match(HAN) || [];
            const syllables = item.pinyin.replace(/[,.!?;:，。！？；：、]/g, ' ').trim().split(/\s+/);
            assert.ok(chars.length > 0 && chars.length <= LIMITS[mode], `${mode}「${item.text}」长度 ${chars.length}`);
            assert.equal(syllables.length, chars.length, `「${item.text}」拼音 ${syllables.length} 个音节，汉字 ${chars.length} 个`);
            assert.ok(syllables.every(syllable => /^[a-zü]*[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]?[a-zü]*$/.test(syllable)), `「${item.text}」拼音格式`);
            assert.ok(!seen.has(item.text), `${mode} 重复「${item.text}」`);
            seen.add(item.text);
        }
    }
});
