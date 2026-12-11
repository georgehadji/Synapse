// Run: node tests/engine.test.js
const assert = require('node:assert/strict');
const { modelParams, classifyHttpError, createSseDecoder } = require('../engine.js');

let failed = 0;
function test(name, fn) {
    try { fn(); console.log('ok   ' + name); }
    catch (e) { failed++; console.log('FAIL ' + name + '\n     ' + e.message); }
}

const sse = (obj) => 'data: ' + JSON.stringify(obj) + '\n\n';
const delta = (content) => sse({ choices: [{ delta: { content } }] });

test('modelParams: classic model keeps max_tokens and temperature', () => {
    assert.deepEqual(modelParams('gpt-4', { maxTokens: 10, temperature: 0.5 }), { max_tokens: 10, temperature: 0.5 });
    assert.deepEqual(modelParams('gpt-4o', { maxTokens: 10, temperature: 0.5 }), { max_tokens: 10, temperature: 0.5 });
});

test('modelParams: reasoning model drops temperature, uses max_completion_tokens', () => {
    for (const m of ['o3', 'o4-mini', 'gpt-5', 'gpt-5-mini']) {
        assert.deepEqual(modelParams(m, { maxTokens: 10, temperature: 0.5 }), { max_completion_tokens: 10 }, m);
    }
});

test('classifyHttpError: status table', () => {
    assert.equal(classifyHttpError(401, null), 'invalid_key');
    assert.equal(classifyHttpError(429, { error: { code: 'insufficient_quota' } }), 'quota');
    assert.equal(classifyHttpError(429, { error: { type: 'insufficient_quota' } }), 'quota');
    assert.equal(classifyHttpError(429, { error: { code: 'rate_limit_exceeded' } }), 'rate_limit');
    assert.equal(classifyHttpError(429, null), 'rate_limit');
    assert.equal(classifyHttpError(404, null), 'model_unavailable');
    assert.equal(classifyHttpError(400, { error: { code: 'model_not_found' } }), 'model_unavailable');
    assert.equal(classifyHttpError(400, { error: { message: 'The model `gpt-9` does not exist' } }), 'model_unavailable');
    assert.equal(classifyHttpError(500, null), 'server');
    assert.equal(classifyHttpError(503, null), 'server');
});

test('classifyHttpError: a 400 that only mentions "model" in passing is not model_unavailable', () => {
    const body = { error: { message: "'max_tokens' is not supported with this model. Use 'max_completion_tokens'." } };
    assert.equal(classifyHttpError(400, body), 'unknown');
    assert.equal(classifyHttpError(403, null), 'unknown');
    assert.equal(classifyHttpError(403, { error: { message: 'Country not supported' } }), 'unknown');
});

test('classifyHttpError: 403 project without model access is model_unavailable', () => {
    assert.equal(classifyHttpError(403, { error: { code: 'model_not_found' } }), 'model_unavailable');
    assert.equal(classifyHttpError(403, { error: { message: 'Project `proj_x` does not have access to model `gpt-4`' } }), 'model_unavailable');
});

test('sse: an error object in the stream becomes an error event', () => {
    const d = createSseDecoder();
    const events = d.push(delta('a') + sse({ error: { message: 'boom' } }));
    assert.deepEqual(events, [{ delta: 'a' }, { error: 'boom' }]);
});

test('sse: yields deltas, finish and done in order', () => {
    const d = createSseDecoder();
    const events = d.push(delta('Hel') + delta('lo') + sse({ choices: [{ delta: {}, finish_reason: 'stop' }] }) + 'data: [DONE]\n\n');
    assert.deepEqual(events, [{ delta: 'Hel' }, { delta: 'lo' }, { finish: 'stop' }, { done: true }]);
});

test('sse: a line split across chunks is reassembled at every cut point', () => {
    const whole = delta('split me');
    for (let cut = 1; cut < whole.length; cut++) {
        const dec = createSseDecoder();
        const events = [...dec.push(whole.slice(0, cut)), ...dec.push(whole.slice(cut))];
        assert.deepEqual(events, [{ delta: 'split me' }], 'cut at ' + cut);
    }
});

test('sse: CRLF line endings, split between CR and LF', () => {
    const d = createSseDecoder();
    const a = d.push('data: ' + JSON.stringify({ choices: [{ delta: { content: 'x' } }] }) + '\r');
    const b = d.push('\n\r\n');
    assert.deepEqual([...a, ...b], [{ delta: 'x' }]);
});

test('sse: ignores comments, blank lines, malformed JSON and empty deltas', () => {
    const d = createSseDecoder();
    const events = d.push(': keep-alive\n\ndata: {not json}\n\n' + delta('') + sse({ choices: [] }) + delta('ok'));
    assert.deepEqual(events, [{ delta: 'ok' }]);
});

test('sse: flush() emits a final line that has no trailing newline', () => {
    const d = createSseDecoder();
    assert.deepEqual(d.push('data: ' + JSON.stringify({ choices: [{ delta: { content: 'tail' } }] })), []);
    assert.deepEqual(d.flush(), [{ delta: 'tail' }]);
    assert.deepEqual(d.flush(), []);
});

test('sse: Greek text survives intact', () => {
    const d = createSseDecoder();
    assert.deepEqual(d.push(delta('Καλημέρα κόσμε')), [{ delta: 'Καλημέρα κόσμε' }]);
});

if (failed) { console.log('\n' + failed + ' failed'); process.exit(1); }
console.log('\nall passed');
