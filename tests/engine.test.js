// Run: node tests/engine.test.js
const assert = require('node:assert/strict');
const { modelParams, classifyHttpError, createSseDecoder, resolveSpeaker, createTurnParser } = require('../engine.js');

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

// ---------- speaker resolution and turn parser ----------

const COUNCIL = [
    { name: 'Marcus Aurelius' }, { name: 'Leonardo da Vinci' },
    { name: 'Nassim Taleb' }, { name: 'Sun Tzu' },
];

// Runs `chunks` through a parser and folds the events into [{ speaker, text }].
function parse(chunks, thinkers = COUNCIL) {
    const p = createTurnParser(thinkers);
    const events = [];
    for (const c of chunks) events.push(...p.push(c));
    events.push(...p.end());
    const turns = [];
    let cur = null;
    for (const e of events) {
        if (e.type === 'turn-start') { cur = { speaker: e.thinker.name, text: '' }; turns.push(cur); }
        else if (e.type === 'text') cur.text += e.text;
        else if (e.type === 'turn-end') { cur.text = cur.text.trim(); cur = null; }
    }
    return { events, turns };
}
const chars = (s) => [...s];

test('resolveSpeaker: full names, surnames, particles and decorations', () => {
    const r = (s) => (resolveSpeaker(s, COUNCIL) || {}).name;
    assert.equal(r('Marcus Aurelius'), 'Marcus Aurelius');
    assert.equal(r('[Marcus Aurelius]'), 'Marcus Aurelius');
    assert.equal(r('**Marcus Aurelius**'), 'Marcus Aurelius');
    assert.equal(r('Marcus Aurelius (Round 2)'), 'Marcus Aurelius');
    assert.equal(r('aurelius'), 'Marcus Aurelius');
    assert.equal(r('da Vinci'), 'Leonardo da Vinci');
    assert.equal(r('Leonardo'), 'Leonardo da Vinci');
    assert.equal(r('TALEB'), 'Nassim Taleb');
    assert.equal(r('Sun Tzu'), 'Sun Tzu');
});

test('resolveSpeaker: non-speakers and ambiguous labels resolve to null', () => {
    for (const s of ['Round 2', 'Note', 'Question', '', '[ ]', 'Marcus Aurelius and Taleb']) {
        assert.equal(resolveSpeaker(s, COUNCIL), null, JSON.stringify(s));
    }
    const twins = [{ name: 'Marcus Aurelius' }, { name: 'Marcus Tullius Cicero' }];
    assert.equal(resolveSpeaker('Marcus', twins), null);
    assert.equal(resolveSpeaker('Aurelius', twins).name, 'Marcus Aurelius');
});

test('parser: bracketed, bare and markdown-wrapped speaker lines', () => {
    const { turns } = parse([
        '[Marcus Aurelius]: Be calm.\n**Nassim Taleb**: Fear ruin.\n**Sun Tzu:** Win first.\nda Vinci: Observe.\n',
    ]);
    assert.deepEqual(turns, [
        { speaker: 'Marcus Aurelius', text: 'Be calm.' },
        { speaker: 'Nassim Taleb', text: 'Fear ruin.' },
        { speaker: 'Sun Tzu', text: 'Win first.' },
        { speaker: 'Leonardo da Vinci', text: 'Observe.' },
    ]);
});

test('parser: structure labels are dropped, not shown as text', () => {
    const { turns } = parse(['Round 1:\n[Marcus Aurelius]: A.\n\n**Round 2**:\nNassim Taleb: B.\n[Closing]: \nSun Tzu: C.']);
    assert.deepEqual(turns.map(t => t.text), ['A.', 'B.', 'C.']);
});

test('parser: a colon inside a sentence does not start a turn', () => {
    const { turns } = parse(['Nassim Taleb: Consider this: ruin is final. Note: it is not symmetric.\nStill Taleb: here.']);
    assert.equal(turns.length, 1);
    assert.equal(turns[0].text, 'Consider this: ruin is final. Note: it is not symmetric.\nStill Taleb: here.');
});

test('parser: a continuation line starting with "[" or an unknown name stays in the turn', () => {
    const { turns } = parse(['Marcus Aurelius: First.\n[sic] more.\nSocrates: not on the council.\nNote: aside.\n']);
    assert.equal(turns.length, 1);
    assert.equal(turns[0].text, 'First.\n[sic] more.\nSocrates: not on the council.\nNote: aside.');
});

test('parser: same result at every chunk size, including one character at a time', () => {
    const text = 'Intro line.\n[Marcus Aurelius]: Be calm, always.\n\n**Leonardo da Vinci:** Observe: then act.\nSun Tzu (Round 2): Win.\n';
    const whole = parse([text]).turns;
    assert.equal(whole.length, 3);
    for (const size of [1, 2, 3, 5, 7, 13]) {
        const chunks = text.match(new RegExp('[\\s\\S]{1,' + size + '}', 'g'));
        assert.deepEqual(parse(chunks).turns, whole, 'size ' + size);
    }
    assert.deepEqual(parse(chars(text)).turns, whole);
});

test('parser: a name split across two chunks still resolves', () => {
    const { turns } = parse(['[Marcus Aur', 'elius]: Hello.\nSun T', 'zu: Bye.']);
    assert.deepEqual(turns, [{ speaker: 'Marcus Aurelius', text: 'Hello.' }, { speaker: 'Sun Tzu', text: 'Bye.' }]);
});

test('parser: text before the first speaker is discarded', () => {
    const { turns } = parse(['Here is the debate you asked for!\n\nMarcus Aurelius: Hi.']);
    assert.deepEqual(turns, [{ speaker: 'Marcus Aurelius', text: 'Hi.' }]);
});

test('parser: text streams while a turn is open (no wait for the line end)', () => {
    const p = createTurnParser(COUNCIL);
    const events = [...p.push('Sun Tzu: The supreme'), ...p.push(' art of war')];
    assert.deepEqual(events.map(e => e.type), ['turn-start', 'text', 'text']);
    assert.equal(events[1].text + events[2].text, 'The supreme art of war');
});

test('parser: a long line start without a colon is flushed as text', () => {
    const long = 'x'.repeat(60);
    const { turns } = parse(['Sun Tzu: A.\n' + long + ' end']);
    assert.equal(turns[0].text, 'A.\n' + long + ' end');
});

test('parser: Greek text and Greek-typed content survive', () => {
    const { turns } = parse(['[Marcus Aurelius]: Η ηρεμία είναι δύναμη.\nSun Tzu: Νίκη χωρίς μάχη.']);
    assert.deepEqual(turns, [
        { speaker: 'Marcus Aurelius', text: 'Η ηρεμία είναι δύναμη.' },
        { speaker: 'Sun Tzu', text: 'Νίκη χωρίς μάχη.' },
    ]);
});

test('parser: zero turns, empty input, and dashes removed', () => {
    assert.equal(parse(['No speakers here at all.']).turns.length, 0);
    assert.equal(parse(['']).turns.length, 0);
    // Models separate turns with a "---" line; it must not reach the bubble.
    assert.equal(parse(['Sun Tzu: A.\n---\nB.']).turns[0].text, 'A.\n\nB.');
    assert.equal(parse(['Sun Tzu: A.\n', '--', '-\nB.']).turns[0].text, 'A.\n\nB.');
});

test('parser: end() closes a turn cut off mid-sentence', () => {
    const { events, turns } = parse(['Sun Tzu: The supreme art of']);
    assert.equal(events[events.length - 1].type, 'turn-end');
    assert.equal(turns[0].text, 'The supreme art of');
});

test('parser: "Round 2:" drops only the label; the rest of the line is judged afresh', () => {
    const { turns } = parse([
        'Round 1: Marcus Aurelius: Be calm.\n',
        'Round 2 - Nassim Taleb: Fear ruin.\n',
        '**Round 3: Rebuttals**\n',
        'Sun Tzu: Win.\nRound 2 was brutal: I concede.\n',
    ]);
    assert.deepEqual(turns, [
        { speaker: 'Marcus Aurelius', text: 'Be calm.' },
        { speaker: 'Nassim Taleb', text: 'Fear ruin.' },
        { speaker: 'Sun Tzu', text: 'Win.\nRound 2 was brutal: I concede.' },
    ]);
});

test('parser: headings without a colon are dropped, in English and Greek', () => {
    const { turns } = parse(['Sun Tzu: Win.\n\n[Round 2]\n### Round 3\n**Opening Statements**\nΓύρος 2\nΤελικές τοποθετήσεις\nTaleb: Ruin.']);
    assert.deepEqual(turns.map(t => t.text), ['Win.', 'Ruin.']);
});

test('parser: a long decorated speaker label still starts a turn', () => {
    const { turns } = parse(chars('Sun Tzu: A.\n**Leonardo da Vinci (Round 3 – Devil\'s Advocate, challenging the consensus):** I object.'));
    assert.deepEqual(turns[1], { speaker: 'Leonardo da Vinci', text: 'I object.' });
});

test('resolveSpeaker: list markers, role suffixes, joined names and Greek spellings', () => {
    const council = [...COUNCIL.slice(0, 3), { name: 'Sun Tzu', aliases: ['Σουν Τζου'] }, { name: 'Marie Curie', aliases: ['Μαρί Κιουρί', 'Μαρία Κιουρί'] }];
    const r = (s) => (resolveSpeaker(s, council) || {}).name;
    assert.equal(r('- Marcus Aurelius'), 'Marcus Aurelius');
    assert.equal(r('2. **Nassim Taleb**'), 'Nassim Taleb');
    assert.equal(r('Marcus Aurelius — Round 2'), 'Marcus Aurelius');
    assert.equal(r('Taleb - Devil\'s Advocate'), 'Nassim Taleb');
    assert.equal(r('SunTzu'), 'Sun Tzu');
    assert.equal(r('Σουν Τζου'), 'Sun Tzu');
    assert.equal(r('ΣΟΥΝ ΤΖΟΥ'), 'Sun Tzu');
    assert.equal(r('Μαρία Κιουρι'), 'Marie Curie');
    assert.equal(r('Κιουρί'), 'Marie Curie');
    assert.equal(r('da'), undefined);
    assert.equal(r('Marcus Aurelius - I disagree'), undefined);
});

test('parser: Greek-script speaker names start turns', () => {
    const council = [{ name: 'Marcus Aurelius', aliases: ['Μάρκος Αυρήλιος'] }, { name: 'Sun Tzu', aliases: ['Σουν Τζου'] }];
    const { turns } = parse(['**Μάρκος Αυρήλιος:** Η ηρεμία.\nΣουν Τζου: Νίκη.'], council);
    assert.deepEqual(turns, [
        { speaker: 'Marcus Aurelius', text: 'Η ηρεμία.' },
        { speaker: 'Sun Tzu', text: 'Νίκη.' },
    ]);
});

test('parser: a common-word name only counts in a marked label', () => {
    const council = [{ name: 'Steve Jobs' }, { name: 'Sun Tzu' }];
    const { turns } = parse(['Sun Tzu: AI changes work.\nJobs: they will vanish.\n**Jobs:** Not mine.'], council);
    assert.deepEqual(turns, [
        { speaker: 'Sun Tzu', text: 'AI changes work.\nJobs: they will vanish.' },
        { speaker: 'Steve Jobs', text: 'Not mine.' },
    ]);
});

test('parser: "---" mid-line is removed at any chunk size; short dashes stay', () => {
    const text = 'Sun Tzu: Calm --- always - calm -- now.\n';
    for (const chunks of [[text], chars(text)]) {
        assert.equal(parse(chunks).turns[0].text, 'Calm  always - calm -- now.');
    }
});

if (failed) { console.log('\n' + failed + ' failed'); process.exit(1); }
console.log('\nall passed');
