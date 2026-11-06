# 生成 webdemo1-1/data/hsk/*.json。用法：
#   1. 新建空目录 SRC，下载 ivankra/hsk30 的 hsk30.csv 和 drkameleon/complete-hsk-vocabulary 的 wordlists/exclusive/new/{1..7}.min.json 到 SRC
#   2. python3 -I scripts/build_hsk_wordlists.py SRC webdemo1-1/data/hsk
#   来源与授权见 webdemo1-1/data/hsk/README.md
# 以 ivankra/hsk30 的大纲词表（官方等级与拼音）为准，按 CC-CEDICT 读音从 drkameleon 数据取英文释义与词频。
import csv, json, sys, os, re, glob
src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
forms, freq = {}, {}
for path in glob.glob(os.path.join(src, '*.min.json')):
    for item in json.load(open(path, encoding='utf-8')):
        freq[item['s']] = min(freq.get(item['s'], 10**9), item.get('q') or 10**9)
        for f in item['f']:
            forms.setdefault(item['s'], []).append(f)
NOISE = re.compile(r'(old )?variant of|surname |see |abbr\. for|used in |\(Tw\)')
def meaning_for(word, cedict):
    keys = [k.lower() for k in re.findall(r'\[([^\]]+)\]', cedict or '')]
    candidates = forms.get(word, [])
    chosen = [f for f in candidates if f['i']['n'].lower() in keys] or [f for f in candidates if f['i']['y'][:1].islower()]
    meanings = [m for f in chosen for m in f.get('m', []) if not NOISE.match(m)]
    meanings = [re.sub(r'\s*\(Taiwan pr\. \[[^\]]*\]\)', '', m) for m in meanings]
    text = '; '.join(dict.fromkeys(meanings[:3]))
    return text if len(text) <= 70 else text[:67].rsplit(' ', 1)[0] + '…'
# 两个数据源对不上的词，手工补释义
MANUAL = {
    '表示': 'to express; to show; to indicate', '干吗': 'why; what for; what to do', '…极了': 'extremely; exceedingly (after adj.)',
    '纪录': 'record (e.g. a world record)', '老头儿': 'old man; old fellow', '…分之…': 'fraction (e.g. 三分之一 one third)',
    '森林': 'forest', '体检': 'physical examination; health check', '纯朴': 'simple and honest; unsophisticated',
    '得意扬扬': 'very pleased with oneself; smug', '火暴': 'fiery; hot-tempered; booming (business)', '水灵灵': 'fresh and juicy; bright and lively',
    '无可厚非': 'understandable; beyond reproach', '下功夫': 'to put in effort; to work hard at', '效仿': 'to imitate; to follow the example of',
    '抑扬顿挫': 'rising and falling cadence (of speech)', '做证': 'to testify; to give evidence',
}
levels, missing = {}, []
for row in csv.DictReader(open(os.path.join(src, 'hsk30.csv'), encoding='utf-8')):
    # 大纲写法：“称1”（同形词编号）、“第（第二）”（括号里是示例）、“有（一）些”（括号里是可省略的字）
    raw = re.sub(r'\d+$', '', row['Simplified'].split('|')[0])
    m = re.match(r'^(.*?)（(.*?)）(.*)$', raw)
    word = (m.group(1) + m.group(3) if m.group(3) else m.group(1)) if m else raw
    pinyin = re.sub(r'\s*\(.*?\)|\d+$', '', row['Pinyin'].split('|')[0]).strip()
    meaning = MANUAL.get(word) or meaning_for(word, row['CEDICT'].split('/')[0])
    if not meaning:
        missing.append(word)
    levels.setdefault(row['Level'], []).append((freq.get(word, 10**9), [word, pinyin, meaning]))
summary = {}
for level, rows in levels.items():
    rows.sort(key=lambda r: r[0])
    with open(os.path.join(out, f'hsk-{level}.json'), 'w', encoding='utf-8') as f:
        f.write('[\n' + ',\n'.join(json.dumps(r[1], ensure_ascii=False) for r in rows) + '\n]\n')
    summary[level] = len(rows)
print(summary, 'no meaning:', len(missing), missing[:15])
