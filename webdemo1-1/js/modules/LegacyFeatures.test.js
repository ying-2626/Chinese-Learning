const test = require('node:test');
const assert = require('node:assert/strict');
const LegacyContent = require('./LegacyContent.js');
const Chatbot = require('./Chatbot.js');
const { ChatServerStore } = Chatbot;
const CustomLearning = require('./CustomLearning.js');
const History = require('./History.js');
const SpeechEval = require('./SpeechEval.js');
const ScoreService = require('../services/scoreService.js');

let store;
test.beforeEach(() => {
    store = new Map();
    global.localStorage = {getItem:key => store.get(key) ?? null, setItem:(key,value) => store.set(key,value)};
    global.window = {location:{href:'http://localhost:4193/index.html'}};
    global.LegacyContent = LegacyContent;
    global.ScoreService = ScoreService;
    global.CONFIG = {BACKEND_API:'http://localhost:4193'};
    global.axios = async () => { throw new Error('Unexpected network request'); };
    store.set('user_info', JSON.stringify({id:7,sessionId:'local-test-session'}));
});
function deferred() {
    let resolve;
    const promise = new Promise(done => { resolve = done; });
    return {promise,resolve};
}
test('HTTP success with a failed business code must not mark a score as saved', async () => {
    global.axios = async () => ({data:{code:1013,message:'登录已过期'}});
    await assert.rejects(ScoreService.createScoreAction({totalScore:80}), error => error.code === 1013);
});
test('unauthenticated score request stops before the network and malformed record lists reject', async () => {
    store.delete('user_info');
    await assert.rejects(ScoreService.findCurrentUserScoreActions(), /请先登录/);
    store.set('user_info',JSON.stringify({id:7,sessionId:'test'}));
    global.axios = async () => ({data:{code:0,result:{unexpected:true}}});
    await assert.rejects(ScoreService.findCurrentUserScoreActions(), /格式异常/);
});
test('reports persist per user and discard provider results if the account changes', async () => {
    const learning=Object.create(CustomLearning.prototype);
    Object.assign(learning,{generating:false,profile:{},scoreActions:[{totalScore:80,accuracy:81,fluency:82,completeness:83}],reports:[],renderPage(){this.rendered=true;}});
    assert.notEqual(learning.reportStorageKey({id:7}),learning.reportStorageKey({id:8}));
    const area={innerHTML:'',firstElementChild:{textContent:''}};
    global.document={getElementById:()=>area};
    const provider=deferred(); global.axios=()=>provider.promise;
    const pending=learning.generateReport();
    store.set('user_info',JSON.stringify({id:8,sessionId:'other-test-session'}));
    provider.resolve({data:{code:0,result:{choices:[{message:{content:'第一位用户的报告'}}]}}});
    await pending;
    assert.equal(store.has('analysis_reports:7'),false);
    assert.equal(store.has('analysis_reports:8'),false);
    global.axios=async()=>({data:{code:0,result:{choices:[{message:{content:'第二位用户的报告'}}]}}});
    await learning.generateReport();
    assert.match(store.get('analysis_reports:8'),/第二位用户/);
    assert.equal(store.has('analysis_reports'),false);
});
test('history shows connectivity failures separately from unauthenticated state', async () => {
    const history=Object.create(History.prototype);
    const paragraph={textContent:''}, button={};
    Object.assign(history,{container:{innerHTML:'',querySelector:selector=>selector==='p'?paragraph:button},renderNotLoggedInState(){this.unauth=true;}});
    store.delete('user_info');
    await history.loadHistory(); assert.equal(history.unauth,true);
    history.unauth=false;
    store.set('user_info',JSON.stringify({id:7,sessionId:'test'}));
    global.axios=async()=>{throw new Error('Network Error');};
    await history.loadHistory();
    assert.equal(history.unauth,false);
    assert.match(paragraph.textContent,/记录加载失败.*Network Error/);
    assert.equal(typeof button.onclick,'function');
    assert.equal(history.audioUrl('/audios/local.wav'),'/audios/local.wav');
    assert.equal(history.audioUrl('javascript:alert(1)'),'');
});
test('old feedback cannot overwrite the next recording feedback', async () => {
    const speech=Object.create(SpeechEval.prototype);
    const suggestion={value:'',disabled:false};
    Object.assign(speech,{suggestionBox:suggestion,feedbackGeneration:0,feedbackSpeech:null,updateFeedbackSpeechUi(){}});
    global.document={querySelector:selector=>selector==='.suggestion-box'?suggestion:null};
    const provider=deferred(); global.axios=()=>provider.promise;
    const pending=speech.getAnalysis('{}');
    speech.prepareForNewFeedback('新录音'); suggestion.value='新的录音状态';
    provider.resolve({data:{code:0,result:{choices:[{message:{content:'旧的反馈'}}]}}});
    assert.equal(await pending,'旧的反馈');
    assert.equal(suggestion.value,'新的录音状态');
});
test('plain text fallback escapes stored and generated HTML', () => {
    assert.equal(LegacyContent.markdown('<img src=x onerror=alert(1)>'), '&lt;img src=x onerror=alert(1)&gt;');
    assert.equal(LegacyContent.safeUrl('javascript:alert(1)'),'');
    assert.equal(LegacyContent.isAuthError(new Error('Network Error')),false);
});

function speechSaveFixture() {
    const speech = Object.create(SpeechEval.prototype);
    Object.assign(speech, {
        feedbackGeneration: 0, audioChunks: [new Uint8Array([1, 2]).buffer], statuses: [],
        getAnalysis: async () => '实际生成的建议',
        showSaveStatus(message) { this.statuses.push(message); }
    });
    return speech;
}
const measuredScores = {accuracy:83, fluency:84, completeness:90, initialSoundScore:81, finalSoundScore:82, toneScore:80, totalScore:85};

test('advice failure preserves the measured scores and successfully uploaded recording', async () => {
    const speech = speechSaveFixture();
    speech.getAnalysis = async () => { throw new Error('AI 服务未配置'); };
    let saved;
    global.ScoreService = {
        async uploadAudioFile(blob) { assert.equal(blob.type, 'audio/wav'); return '/audios/recording.wav'; },
        async createScoreAction(data) { saved = data; return {id:3}; }
    };
    await speech.saveEvaluation(measuredScores, '{}');
    assert.deepEqual(saved, {...measuredScores, advice:null, audioUrl:'/audios/recording.wav'});
    assert.match(speech.statuses.at(-1), /评分和录音已保存.*AI 建议未生成.*未配置/);
});

test('audio failure preserves scores and available advice without claiming the recording was saved', async () => {
    const speech = speechSaveFixture();
    let saved;
    global.ScoreService = {
        async uploadAudioFile() { throw new Error('磁盘写入失败'); },
        async createScoreAction(data) { saved = data; return {id:3}; }
    };
    await speech.saveEvaluation(measuredScores, '{}');
    assert.deepEqual(saved, {...measuredScores, advice:'实际生成的建议', audioUrl:null});
    assert.match(speech.statuses.at(-1), /本次评分已保存.*录音未保存.*磁盘/);
});

test('two supplemental failures still save scores; persistence failure is never reported as saved', async () => {
    const speech = speechSaveFixture();
    speech.getAnalysis = async () => { throw new Error('建议失败'); };
    const writes = [];
    global.ScoreService = {
        async uploadAudioFile() { throw new Error('上传失败'); },
        async createScoreAction(data) { writes.push(data); return {id:3}; }
    };
    await speech.saveEvaluation(measuredScores, '{}');
    assert.deepEqual(writes, [{...measuredScores, advice:null, audioUrl:null}]);
    assert.match(speech.statuses.at(-1), /评分已保存.*AI 建议未生成.*录音未保存/);
    global.ScoreService.createScoreAction = async () => { throw new Error('数据库不可用'); };
    await speech.saveEvaluation(measuredScores, '{}');
    assert.match(speech.statuses.at(-1), /^本次评测未保存.*数据库/);
});

test('saving an older recording cannot overwrite a newer recording status or save under a different login', async () => {
    const speech = speechSaveFixture();
    const analysis = deferred();
    speech.getAnalysis = () => analysis.promise;
    let saves = 0;
    global.ScoreService = {async uploadAudioFile(){return '/audios/test.wav';}, async createScoreAction(){saves++;}};
    const pending = speech.saveEvaluation(measuredScores, '{}');
    speech.feedbackGeneration++;
    speech.showSaveStatus('新的录音状态');
    analysis.resolve('上一次的建议');
    await pending;
    assert.equal(saves, 1);
    assert.equal(speech.statuses.at(-1), '新的录音状态');

    const other = speechSaveFixture();
    const nextAnalysis = deferred();
    other.getAnalysis = () => nextAnalysis.promise;
    const otherPending = other.saveEvaluation(measuredScores, '{}');
    store.set('user_info', JSON.stringify({id:8,sessionId:'other-session'}));
    nextAnalysis.resolve('上一位用户的建议');
    await otherPending;
    assert.equal(saves, 1);
    assert.match(other.statuses.at(-1), /未保存.*登录状态已变化/);
});

test('recording button exposes actual lifecycle states to the motion layer', () => {
    const speech = Object.create(SpeechEval.prototype);
    speech.btnControl = {dataset:{},setAttribute(){}};
    global.document = {getElementById(){return null;},querySelectorAll(){return [];}};
    for (const [status, state, disabled] of [
        ['CONNECTING','connecting',true], ['OPEN','recording',false],
        ['CLOSING','closing',true], ['CLOSED','idle',false]
    ]) {
        speech.changeBtnStatus(status);
        assert.equal(speech.btnControl.dataset.state, state);
        assert.equal(speech.btnControl.disabled, disabled);
    }
});

// ---------- AI 对话：服务器会话存储（界面由 AgentChat 负责） ----------

function fakeServer(handler = () => ({})) {
    const calls = [];
    const request = async (path, method = 'get', data) => { calls.push([method, path, data]); return handler(path, method, data); };
    return { calls, store: new ChatServerStore(request) };
}

test('a new chat is created on the server only when a round finishes, then question, answer and title are written in order', async () => {
    const { calls, store } = fakeServer((path, method) => (method === 'post' && path === '/chat/sessions' ? { id: 31, chatId: 'c-31', title: '你好吗' } : {}));
    const session = { id: 's1', title: '你好吗', custom: false, messages: [] };
    await store.commit(session, [{ role: 'user', content: '你好吗', text: '你好吗' }, { role: 'assistant', content: '我很好。', partial: false }]);
    assert.deepEqual(calls, [
        ['post', '/chat/sessions', { title: '你好吗' }],
        ['post', '/chat/sessions/31/messages', { role: 'user', content: '你好吗' }],
        ['post', '/chat/sessions/31/messages', { role: 'assistant', content: '我很好。' }]
    ]);
    assert.deepEqual(session.remote, { id: 31, chatId: 'c-31' });
    session.title = '改过的名字';
    await store.rename(session);
    assert.deepEqual(calls.at(-1), ['put', '/chat/sessions/31', { title: '改过的名字' }]);
});

test('server writes are queued so the next round never overtakes the previous one', async () => {
    const slow = deferred();
    const { calls, store } = fakeServer((path, method, data) => (data?.content === '第一问' ? slow.promise : {}));
    const session = { id: 's1', title: 't', remote: { id: 5 }, remoteTitle: 't', messages: [] };
    const first = store.commit(session, [{ role: 'user', content: '第一问' }, { role: 'assistant', content: '第一答' }]);
    const second = store.commit(session, [{ role: 'user', content: '第二问' }]);
    await Promise.resolve(); await Promise.resolve();
    assert.deepEqual(calls.map(call => call[2]?.content), ['第一问']);
    slow.resolve({});
    await first; await second;
    assert.deepEqual(calls.map(call => call[2]?.content), ['第一问', '第一答', '第二问']);
});

test('a failed session create writes no messages, and a later round still creates the session', async () => {
    let fail = true;
    const { calls, store } = fakeServer((path, method) => {
        if (path === '/chat/sessions' && method === 'post') { if (fail) throw new Error('连接失败'); return { id: 9, chatId: 'c-9' }; }
        return {};
    });
    const session = { id: 's1', title: '问题', messages: [] };
    await assert.rejects(store.commit(session, [{ role: 'user', content: '问题' }]), /连接失败/);
    assert.equal(calls.filter(call => call[1].endsWith('/messages')).length, 0);
    assert.equal(session.remote, undefined);
    fail = false;
    await store.commit(session, [{ role: 'user', content: '问题' }]);
    assert.deepEqual(calls.at(-1), ['post', '/chat/sessions/9/messages', { role: 'user', content: '问题' }]);
});

test('server sessions keep their titles, accept array timestamps, and load only user and assistant text', async () => {
    const { store } = fakeServer(path => {
        if (path === '/chat/sessions') return [{ id: 3, chatId: 'c-3', title: '旧对话', updateTime: [2026, 11, 8, 20, 5, 0] }, { id: 4, title: '', updateTime: '2026-11-07T10:00:00' }, null];
        return [{ role: 'user', content: '你好' }, { role: 'system', content: '人设' }, { role: 'assistant', content: '你好！' }, { role: 'assistant', content: null }];
    });
    const sessions = await store.load();
    assert.deepEqual(sessions.map(item => [item.id, item.title, item.custom, item.messages]), [['r3', '旧对话', true, null], ['r4', '新对话', true, null]]);
    assert.equal(sessions[0].updatedAt, new Date(2026, 10, 8, 20, 5, 0).getTime());
    assert.deepEqual(await store.messages(sessions[0]), [{ role: 'user', content: '你好', text: '你好' }, { role: 'assistant', content: '你好！' }]);
    const broken = fakeServer(() => ({ unexpected: true })).store;
    await assert.rejects(broken.load(), /格式异常/);
});

test('deleting or renaming a chat that never reached the server makes no request', async () => {
    const { calls, store } = fakeServer();
    await store.remove({ id: 's1', title: 'x' });
    await store.rename({ id: 's1', title: 'x' });
    assert.equal(calls.length, 0);
    await store.remove({ id: 'r8', remote: { id: 8 } });
    assert.deepEqual(calls, [['delete', '/chat/sessions/8', undefined]]);
});

test('guest AI chat asks for login before any network request', async () => {
    store.delete('user_info');
    const chatStore = new ChatServerStore((path, method, data) => Chatbot.prototype.request.call({}, path, method, data));
    await assert.rejects(chatStore.load(), error => error.code === 1013 && /请先登录/.test(error.message));
    store.set('user_info', JSON.stringify({ id: 7, sessionId: 'expired' }));
    global.axios = async () => ({ data: { code: 2004, message: '登录已过期' } });
    await assert.rejects(chatStore.load(), error => LegacyContent.isAuthError(error));
});

test('AI chat answers are rendered through the escaping markdown helper and keep the tutor persona', () => {
    global.document = { createElement: () => ({ className: '', innerHTML: '' }) };
    const { text, extra } = Chatbot.receive('<img src=x onerror=alert(1)>');
    assert.equal(text, '');
    assert.equal(extra.className, 'ag-markdown');
    assert.equal(extra.innerHTML, '&lt;img src=x onerror=alert(1)&gt;');
    assert.match(Chatbot.SYSTEM, /中文学习助手/);
});
