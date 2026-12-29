// Browser-only test helper. Never referenced by index.html.
// Inject it into the page (e.g. via evaluate_script) to run any mode without an API key.
// Control it with window.__mock = { mode, delay, calls }:
//   mode 'ok'                  Decide's jury (change 62): "Propose your own answer" requests get a proposal with two
//                              key claims; "Score the anonymous proposals" requests score the letters they list;
//                              "Check a jury's work" requests label one claim per proposal and rate every critic;
//                              every other request is the verdict. The Socratic dialogue ("Socratic dialogue"
//                              requests) asks two questions, then closes with the user's conclusion
//   mode 'juryfail'            every proposal by the model of the 2nd proposal request is not JSON (that juror drops out)
//   mode 'jurycritiquefail'    every critique by the model of the 2nd critique request is not JSON (its scores are missing)
//   mode 'strictcritic'        the 1st critic takes 3 points off every score (the ranking is corrected and says so)
//   mode 'jury401late'         the 2nd critique request gets HTTP 401 (that critic drops out; the note gives the key error)
//   mode 'juryjudgefail'       every judge reply is not JSON (the ranking weighs every critic the same)
//   mode 'juryhighscore'       every critique gives factuality 15 (read as 10)
//   mode 'jurysrcbadid'        with source excerpts, every judged claim cites only the invented id S9 (read as could not assess)
//                              (in 'ok' with excerpts, sound and wrong claims cite S1 and doubtful ones cite none)
//   Chat after the answer (change 123): "Follow-up chat" requests get a short Markdown reply that counts the questions
//   mode 'chatfail'            the 2nd chat request answers HTTP 401 (the question goes back in the box)
//   mode 'socraticnoclose'     Socrates never closes (the answer limit ends the dialogue)
//   mode 'socraticcutonce'     the first Socratic reply is cut off with finish_reason 'length'
//   mode 'truncatedverdict'    verdict ends with finish_reason 'length'
//   mode 'badverdict'          every verdict reply is not JSON (the fallback shows)
//   mode 'badverdictonce'      first verdict reply is not JSON, the retry is valid
//   mode 'safetyverdict'       valid verdict with a safety_note
//   mode 'rejectschema'        a request with response_format gets a 400 (pick a json_schema model, e.g. gpt-6.1-terra)
//   mode 'schemafail'          a request with response_format gets a cut reply whose own stop reason is schema_enforcement_failed
//   mode 'noendpoints'         a request with response_format gets OpenRouter's 404 "No endpoints found ... parameters"
//   Brainstorm: "Generate ideas" requests get four ideas for the thinker (the last one rare), and
//   "Converge the ideas" requests get a map over the listed ids, "Develop the ideas" requests a
//   first step, risk and test for each listed id.
//   mode 'ideasfail'           the 2nd idea request, and that model's retry, return text that is not JSON (that thinker fails)
//   mode 'ideasretry'          every model's first idea reply is not JSON, its retry is read 
//   mode 'alikeideas'          the map puts every thinker's 1st idea in one theme and scores those highest (one of them makes the top three)
//   mode 'mapgaps'             the 1st map scores only its first idea (it is asked for once more)
//   mode 'badmap'              every converge reply is not JSON (the ideas are listed without a map)
//   /v1/models (Settings, FreeLLMAPI and OpenRouter) lists auto and two named models from two labs.
//   Critique (change 42): "Answer the user's question" requests get a plain answer; "Review and improve"
//   requests get a REVIEW: and an IMPROVED ANSWER:, and the 3rd one NO CHANGES NEEDED (the relay converges).
//   mode 'relaymax'            relay steps never say NO CHANGES NEEDED (the step limit stops it)
//   mode 'relay500'            every relay request answers HTTP 500 (after its retries the first answer stands)
//   mode 'badrelayonce'        the 1st relay reply has no markers (its retry is read)
//   mode 'badrelay'            every relay reply has no markers (the first answer stands)
//   mode 'badanswer'           every first answer is empty (the run fails)
//   mode 'cutansweronce'       the 1st answer stops at the token budget (finish_reason length) and empty
//   Refine (change 47): the first answer is an "Answer the user's question" request as above; "You are a strict,
//   sceptical evaluator" requests get a JSON grade of 6, then 8, then 9 (the run reaches the target at round 3);
//   "You are revising" requests get a plain revised answer.
//   mode 'badgraderound'       the 1st grade and its retry are not JSON (round 1 is degraded), later ones are read
//   mode 'gradedrop'           the 2nd grade is lower than the 1st (8, 6, 9): the 3rd round revises the 1st answer
//   mode 'badgrade'            every grade is not JSON (two degraded rounds stop the run)
//   The 9/10 grade lists a LOW flaw (a MED one would cap it at 8.9, change 48).
//   Delphi (change 60): "Give your own estimate" requests get a numeric estimate (100, 120, 160, 90, 200 in call
//   order); "Revise or keep your estimate" requests get revisions close together (110 to 115: round 2 converges);
//   "Summarise a Delphi panel" a central view (converged from its 2nd call); "Write the minority report" a report;
//   "Write the result of a Delphi panel" the result.
//   mode 'delphiopen'          revisions stay far apart (80 to 200): round 3 runs, then the minority report
//   mode 'delphiwords'         estimates and revisions have no number (each round is summarised by a model)
//   mode 'delphifail'          every estimate or revision by the model of the 2nd estimate request is not JSON
//                              (that thinker drops out; the panel can no longer converge)
//   mode 'delphimixed'         every 2nd estimate and revision has no number (each round is summarised by a model)
//   mode 'delphisummary401'    as 'delphiwords', and every "Summarise a Delphi panel" request gets HTTP 401
//                              (the rounds stay unsummarised; the result is still written)
//   mode 'delphi401late'       the 2nd "Revise or keep your estimate" request gets HTTP 401 (that thinker drops
//                              out, and the round's note gives the key error)
//   mode 'revise401'           the 2nd revision (Refine) or 2nd relay step (Critique) gets HTTP 401 (the run ends,
//                              the answers so far stand)
// OpenAI (api.openai.com) and OpenRouter (openrouter.ai) requests are both answered; a system
// message sent with cache_control (content parts) is read as its text.
//   mode 'droplastonce'       the first idea, Idea Map, shortlist or verdict request fails as a dropped connection, its retry is answered (changes 116, 124)
//   mode '429once'             the first request of any kind gets a 429 with Retry-After: 1, later ones succeed
//   mode 'stall'               the response headers arrive, then the body never sends anything
//   Successful streams end with a usage chunk, as with stream_options.include_usage; on OpenRouter
//   it carries a cost of 0.0012 (USD), as OpenRouter's usage does. With __mock.standIn = true the stand-in answers
//   every request that names one (change 111).
//   mode 'rejecteffort'        a request with reasoning_effort gets a 400 (any gpt-5+/o model)
//   mode 'network'             fetch rejects
//   mode '401' | '402' | '429quota' | '429rate' | '404' | '400model' | '403model' | '403limit' | '500' | '403'   HTTP errors
//   mode 'html403'             403 with a non-JSON body
// Credits (change 109): /api/chat is answered as OpenRouter is, with the same cost, taken from window.__mock.credits
//   { open, balance, buy, settling }. /api/credits gives that balance and three packs; buying one leads to buy, by default this
//   page with ?credits=done, and the pack arrives (kept in sessionStorage 'mock_paid') at the 2nd read after that.
//   buy 'cancel' comes back unpaid, 'fail' is refused, 'stay' leads nowhere. settling n: the next n reads say that calls
//   are still being charged. mode '402' is "not enough credits". Replies carry the id of the call, as our server's do (change 127).
// Every response honours AbortSignal like real fetch: an aborted signal rejects the call or
// errors the body (error bodies stream slowly too, so a cancel can land mid-read).
// Accounts (change 94): MockAuth is the account adapter auth.js picks when this file is loaded as a <script> before
// auth.js (a temporary copy of index.html, tests/CONTEXT.md); a console injection comes too late. It never leaves
// tests/, which is not deployed. window.MockAuth.send(type, id) reports one event as supabase-js would, with the
// user id (null: no session): send('INITIAL_SESSION', 'a'), send('SIGNED_IN', 'b'), send('TOKEN_REFRESHED', 'a'),
// send('SIGNED_OUT', null). Until the first send, the page is `loading` (Run and Settings wait; 5 s, then anonymous).
// The Account section works against it: requestCode(email) does nothing but resolve (or rejects for an address
// starting with "bad"), verifyCode(email, code) signs in as the address's name for the code 123456 and rejects any
// other, signInWithGoogle() signs in as "google", signOut() and signOutEverywhere() sign out, accountInfo() gives the
// signed-in person's email and dates, and deleteAccount() signs out (it rejects while MockAuth.failDelete is true).
window.MockAuth ??= {
    enabled: true,
    start(emit) { this.emit = emit; },
    send(type, id) { this.userId = id; this.emit({ type, session: id ? { user: { id, email: id + '@example.com' } } : null }); },
    async requestCode(email) { if (email.startsWith('bad')) throw Object.assign(new Error('rate'), { key: 'auth_err_rate' }); },
    async verifyCode(email, code) {
        if (code !== '123456') throw Object.assign(new Error('code'), { key: 'auth_err_code' });
        this.send('SIGNED_IN', email.split('@')[0]);
    },
    async signInWithGoogle() { this.send('SIGNED_IN', 'google'); },
    async signOut() { this.send('SIGNED_OUT', null); },
    async signOutEverywhere() { this.send('SIGNED_OUT', null); },
    async accountInfo() { return { email: this.userId + '@example.com', createdAt: '2026-01-01T00:00:00Z', lastSignInAt: '2026-01-02T00:00:00Z' }; },
    async accessToken() { return this.userId ? 'mock-token' : null; },
    // Only what userdata.js and credits.js ask of the credit tables
    async request(action) {
        const rows = { credit_accounts: { balance: 5416000 }, credit_ledger: window.__mock.credits.ledger };
        return action({ from: table => {
            let found = rows[table];
            const query = { gt: (key, value) => { found = found.filter(r => r[key] > value); return query; }, order: (key, how) => { if (how) found = found.toReversed(); return query; },
                limit: n => { found = found.slice(0, n); return query; }, then: (ok, no) => Promise.resolve(found).then(ok, no) };
            query.select = query.eq = query.maybeSingle = () => query;
            return query;
        } });
    },
    async deleteAccount() {
        if (this.failDelete) throw Object.assign(new Error('delete'), { key: 'auth_err_server' });
        this.send('SIGNED_OUT', null);
    },
};
// Saved inquiries (change 98): the repository inquiries.js picks when this file is loaded, as MockAuth is. Rows live in
// this page only. MockInquiries.fail = true makes every call fail as with no connection.
window.MockInquiries ??= (() => {
    const rows = new Map();
    let on = true, clock = Date.now();
    const copy = v => JSON.parse(JSON.stringify(v));
    const newest = () => [...rows.values()].sort((a, b) => b.created_at.localeCompare(a.created_at) || a.id.localeCompare(b.id));
    const call = fn => async (...args) => {
        if (window.MockInquiries.fail) throw Object.assign(new Error('offline'), { key: 'inquiry_err_network' });
        return fn(...args);
    };
    const refuseIfOff = () => { if (!on) throw Object.assign(new Error('off'), { key: 'inquiry_err_refused', code: '42501' }); };
    return {
        rows, fail: false,
        insert: call(row => {
            refuseIfOff();
            if (rows.has(row.id)) throw Object.assign(new Error('duplicate'), { code: '23505' });
            rows.set(row.id, { ...copy(row), created_at: new Date(clock++).toISOString() });
        }),
        update: call((id, result, seen, next) => {
            refuseIfOff();
            const row = rows.get(id);
            if (row?.revision !== seen) return false;
            Object.assign(row, { result: copy(result), revision: next });
            return true;
        }),
        revision: call(id => rows.get(id)?.revision ?? null),
        list: call(({ after = null, limit = 20, mode = null, text = '' } = {}) => {
            const fold = SynnousEngine.foldText;
            const all = newest().filter(r => (!mode || r.mode === mode) && fold(r.question).includes(fold(text)));
            const from = after ? all.findIndex(r => r.created_at < after.created_at || (r.created_at === after.created_at && r.id > after.id)) : 0;
            return from < 0 ? [] : copy(all.slice(from, from + limit));
        }),
        read: call(id => (rows.has(id) ? copy(rows.get(id)) : null)),
        remove: call(id => { rows.delete(id); }),
        removeAll: call(() => { rows.clear(); }),
        saving: call(() => on),
        setSaving: call((owner, saving) => { on = saving; }),
    };
})();
(() => {
    if (window.__mockInstalled) return;
    window.__mockInstalled = true;
    const realFetch = window.fetch.bind(window);
    const enc = new TextEncoder();
    const mock = window.__mock = { mode: 'ok', delay: 15, calls: [], credits: { open: true, balance: 5500, buy: 'done', settling: 0,
        ledger: [{ id: 1, kind: 'purchase', amount: 5500000, created_at: '2026-12-22T10:00:00Z' }] } };
    const aborted = () => new DOMException('Aborted', 'AbortError');

    const HTTP = {
        '401': [401, { error: { message: 'Incorrect API key provided: sk-test', code: 'invalid_api_key' } }],
        '402': [402, { error: { message: 'Insufficient credits. Add more using https://openrouter.ai/settings/credits', code: 402 } }],
        '429quota': [429, { error: { message: 'You exceeded your current quota', code: 'insufficient_quota' } }],
        '429rate': [429, { error: { message: 'Rate limit reached', code: 'rate_limit_exceeded' } }],
        '404': [404, { error: { message: 'Not found' } }],
        '400model': [400, { error: { message: 'The model `gpt-4` does not exist', code: 'model_not_found' } }],
        '403model': [403, { error: { message: 'Project `proj_x` does not have access to model `gpt-4`', code: 'model_not_found' } }],
        '403limit': [403, { error: { message: 'Key limit exceeded', code: 403, metadata: { limit_source: 'openrouter_key_limit' } } }],
        '500': [500, { error: { message: 'The server had an error' } }],
        '403': [403, { error: { message: 'Country not supported' } }],
    };

    function verdictText(systemPrompt, safety) {
        const m = /thinker fields use one of these names exactly: (.+)/.exec(systemPrompt);
        const names = m ? m[1].split('; ') : ['Thinker'];
        const dim = (score, what) => ({ score, reason: `Mock reason: the jury leaned on ${what}.` });
        return JSON.stringify({
            recommendation: 'Mock recommendation for the test run.',
            reasoning: 'Mock reasoning that ties the jury\'s work together.',
            strongest_for: { thinker: names[0], point: 'Mock argument for.' },
            strongest_against: { thinker: names[names.length - 1], point: 'Mock argument against.' },
            disagreement: 'Mock split between the proposals.',
            next_step: 'Mock next step.',
            would_change: 'Mock fact that would change it.',
            dimensions: { logic: dim(80, 'logic'), ethics: dim(55, 'ethics'), empathy: dim(140, 'empathy'), action: dim(35, 'action') },
            agreement: 62,
            safety_note: safety ? 'Mock safety note: please talk to a professional.' : null,
        });
    }

    // Decide's jury (change 62). A proposal per juror; a critique scores the letters its prompt lists (higher for
    // earlier letters, so the ranking is stable); the judge labels the first claim of each proposal and rates each critic.
    function juryText(kind, body, system) {
        const nth = mock.calls.filter(c => c.kind === kind).length;
        if (kind === 'juryproposal') {
            if (nth === 2) mock.juryFailModel = body.model;
            if (mock.mode === 'juryfail' && body.model === mock.juryFailModel) return 'My answer is to wait and see.';
            return JSON.stringify({ approach: `Mock approach ${nth}.`, answer: `Mock answer ${nth} from ${body.model}. It says what to do and why.`,
                confidence: [0.8, 0.6, 0.7, 0.5, 0.9][(nth - 1) % 5], key_claims: [`Mock claim ${nth}a.`, `Mock claim ${nth}b.`] });
        }
        if (kind === 'jurycritique') {
            if (nth === 2) mock.juryCritiqueFailModel = body.model;
            if (mock.mode === 'jurycritiquefail' && body.model === mock.juryCritiqueFailModel) return 'They all look fine to me.';
            const letters = ((/one entry for each proposal below \(([A-J, ]+)\)/.exec(system) || [])[1] || 'A').split(', ');
            return JSON.stringify({ scores: letters.map(letter => {
                const v = 9 - 'ABCDEFGHIJ'.indexOf(letter) - (mock.mode === 'strictcritic' && nth === 1 ? 3 : 0);
                return { proposal: letter, factuality: mock.mode === 'juryhighscore' ? 15 : v, reasoning: v, completeness: v - 1, helpfulness: v,
                    confidence_penalty: letter === 'C' ? 1 : 0, steel_man: `Mock steel man for ${letter}.` };
            }), note: nth === 1 ? 'Mock note: one proposal ignores the cost.' : '' });
        }
        if (mock.mode === 'juryjudgefail') return 'The critics seem fair.';
        const user = body.messages[1].content;
        const proposals = [...new Set([...user.matchAll(/^Proposal ([A-J])/gm)].map(m => m[1]))];
        const critics = [...user.matchAll(/^Critic ([A-J]):/gm)].map(m => m[1]);
        const labels = ['sound', 'doubtful', 'wrong'];
        // With a <sources> block (change 79): sound and wrong cite S1, doubtful cites none; mode 'jurysrcbadid' cites only S9
        const cited = user.includes('<sources>');
        const sourcesOf = (label) => (mock.mode === 'jurysrcbadid' ? ['S9'] : label === 'doubtful' ? [] : ['S1']);
        return JSON.stringify({
            claims: proposals.map((letter, i) => ({ proposal: letter, claim: `Mock checked claim of ${letter}.`, label: labels[i % 3], note: 'Mock check note.',
                ...(cited ? { sources: sourcesOf(labels[i % 3]) } : {}) })),
            reliability: critics.map((letter, i) => ({ critic: letter, score: [8, 6, 4, 7, 5][i % 5], bias: i === 1 ? 'Mock bias: generous.' : '' })),
        });
    }

    // Emits `parts` one per tick; errors with AbortError if the signal aborts first.
    function slowBody(parts, signal) {
        return new ReadableStream({
            async start(controller) {
                if (signal) {
                    if (signal.aborted) return controller.error(aborted());
                    signal.addEventListener('abort', () => controller.error(aborted()), { once: true });
                }
                for (const part of parts) {
                    await new Promise(r => setTimeout(r, mock.delay));
                    if (signal && signal.aborted) return;
                    controller.enqueue(enc.encode(part));
                }
                controller.close();
            },
        });
    }

    let onOpenRouter = false; // the last request's host: OpenRouter's usage carries a cost

    function sseParts(text, ending, model) {
        // Small deltas, including one that cuts a word in half. Every piece names the model that answers.
        const data = (obj) => 'data: ' + JSON.stringify({ id: 'gen-mock-' + mock.calls.length, model, ...obj }) + '\n\n';
        const parts = (text.match(/[\s\S]{1,23}/g) || []).map(piece => data({ choices: [{ delta: { content: piece } }] }));
        const usage = data({ choices: [], usage: { prompt_tokens: 100, completion_tokens: Math.ceil(text.length / 4), total_tokens: 100 + Math.ceil(text.length / 4),
            ...(onOpenRouter ? { cost: 0.0012 } : {}) } });
        return [...parts, data({ choices: [{ delta: {}, finish_reason: ending }] }), usage, 'data: [DONE]\n\n'];
    }

    function critiqueText(kind, model) {
        const nth = mock.calls.filter(c => c.kind === kind).length;
        if (kind === 'answer') return mock.mode === 'badanswer' ? '' : `Mock answer from ${model}. It takes a position and gives its reasons.\n\nA second paragraph says what to do.`;
        if (mock.mode === 'badrelay' || (mock.mode === 'badrelayonce' && nth === 1)) return 'The answer is fine, I think.';
        if (nth === 3 && mock.mode !== 'relaymax') return 'NO CHANGES NEEDED';
        return `REVIEW:\nMock review ${nth} by ${model}: it misses an edge case.\n\nIMPROVED ANSWER:\nMock improved answer ${nth} from ${model}. It covers the edge case.`;
    }

    // Synnous's own server for credits (api/credits.mjs)
    const packs = [{ id: 'small', cents: 500, credits: 2500 }, { id: 'medium', cents: 1000, credits: 5500 }, { id: 'large', cents: 2500, credits: 15000 }];
    function creditsReply({ method, body }) {
        const { credits } = mock, reply = (json, status = 200) => new Response(JSON.stringify(json), { status });
        if (credits.fail || (method === 'POST' && credits.buy === 'fail')) return reply({ error: { code: 'unavailable', message: 'unavailable' } }, 503);
        if (method === 'POST') {
            const paid = credits.buy === 'done';
            if (paid) sessionStorage.setItem('mock_paid', JSON.stringify({ credits: packs.find(p => p.id === JSON.parse(body).pack).credits, reads: 0 }));
            return reply({ url: credits.buy === 'stay' ? '#stay' : `${location.pathname}?credits=${credits.buy}` });
        }
        const paid = JSON.parse(sessionStorage.getItem('mock_paid'));
        if (paid && ++paid.reads >= 2) {
            credits.balance += paid.credits;
            credits.ledger.push({ id: 2, kind: 'purchase', amount: paid.credits * 1000, created_at: new Date().toISOString() });
            sessionStorage.removeItem('mock_paid');
        }
        else if (paid) sessionStorage.setItem('mock_paid', JSON.stringify(paid));
        return reply(credits.open ? { open: true, balance: Math.floor(credits.balance), settling: credits.settling-- > 0, packs } : { open: false });
    }

    window.fetch = async (url, init = {}) => {
        if (String(url) === '/api/credits') return creditsReply(init);
        if (!/^\/api\/chat$|api\.openai\.com|openrouter\.ai|\/\/(localhost|127\.0\.0\.1):\d+\/v1\//.test(String(url))) return realFetch(url, init);
        // Connecting an OpenRouter account (change 142): any code gets a key, the code "bad" is refused
        if (/\/auth\/keys$/.test(String(url))) {
            const { code } = JSON.parse(init.body);
            mock.calls.push({ kind: 'connect', body: init.body, aborted: false });
            return new Response(JSON.stringify(code === 'bad' ? { error: { code: 403, message: 'Invalid code' } } : { key: 'mock-connected-key' }), { status: code === 'bad' ? 403 : 200 });
        }
        // The /models list (Settings suggestions, FreeLLMAPI and OpenRouter): two named models from two labs, and an id
        // the config already lists (auto)
        if (/\/v1\/models$/.test(String(url))) {
            mock.calls.push({ kind: 'models', body: null, aborted: false });
            return new Response(JSON.stringify({ data: [{ id: 'auto' }, { id: 'meta/llama-3.3-70b' }, { id: 'google/gemini-2.5-flash' }] }),
                { status: 200, headers: { 'Content-Type': 'application/json' } });
        }
        const { signal } = init;
        if (signal && signal.aborted) throw aborted();
        const body = JSON.parse(init.body);
        onOpenRouter = /openrouter\.ai|^\/api\/chat$/.test(String(url));
        const first = body.messages[0].content;
        const system = typeof first === 'string' ? first : first.map(part => part.text).join('');
        const kind = system.startsWith('Propose your own answer') ? 'juryproposal' : system.startsWith('Score the anonymous proposals') ? 'jurycritique'
            : system.startsWith('Check a jury\'s work') ? 'juryjudge'
            : system.startsWith('Socratic dialogue') ? 'socratic' : system.startsWith('Follow-up chat') ? 'chat'
            : system.startsWith('Generate ideas') ? 'ideas' : system.startsWith('Converge the ideas') ? 'converge'
            : system.startsWith('Develop the ideas') ? 'develop'
            : system.startsWith('Answer the user\'s question') ? 'answer' : system.startsWith('Review and improve') ? 'relay'
            : system.startsWith('You are a strict, sceptical evaluator') ? 'grade' : system.startsWith('You are revising') ? 'revise'
            : system.startsWith('Give your own estimate') ? 'delphiestimate' : system.startsWith('Revise or keep your estimate') ? 'delphirevise'
            : system.startsWith('Summarise a Delphi panel') ? 'delphisummary' : system.startsWith('Write the minority report') ? 'delphidissent'
            : system.startsWith('Write the result of a Delphi panel') ? 'delphiresult'
            : 'verdict';
        const call = { kind, body, aborted: false };
        mock.calls.push(call);
        if (signal) signal.addEventListener('abort', () => { call.aborted = true; });

        if (mock.mode === 'network') throw new TypeError('Failed to fetch');
        if (mock.mode === 'rejecteffort' && body.reasoning_effort) {
            const text = JSON.stringify({ error: { message: "Unsupported parameter: 'reasoning_effort' is not supported with this model." } });
            return new Response(slowBody([text], signal), { status: 400, headers: { 'Content-Type': 'application/json' } });
        }
        if (mock.mode === 'rejectschema' && body.response_format) {
            const text = JSON.stringify({ error: { message: "Invalid parameter: 'response_format' of type 'json_schema' is not supported with this model." } });
            return new Response(slowBody([text], signal), { status: 400, headers: { 'Content-Type': 'application/json' } });
        }
        if (mock.mode === 'noendpoints' && body.response_format) {
            const text = JSON.stringify({ error: { message: 'No endpoints found that can handle the requested parameters.', code: 404 } });
            return new Response(slowBody([text], signal), { status: 404, headers: { 'Content-Type': 'application/json' } });
        }
        if (mock.mode === 'html403') {
            return new Response(slowBody(['<html>Forbidden</html>'], signal), { status: 403, headers: { 'Content-Type': 'text/html' } });
        }
        const cutSocratic = kind === 'socratic' && mock.mode === 'socraticcutonce'
            && mock.calls.filter(c => c.kind === 'socratic').length === 1;
        if (mock.mode === '429once' && mock.calls.length === 1) {
            const [status, json] = HTTP['429rate'];
            return new Response(slowBody([JSON.stringify(json)], signal), { status, headers: { 'Content-Type': 'application/json', 'Retry-After': '1' } });
        }
        if (mock.mode === 'stall') {
            return new Response(new ReadableStream({ start(c) { if (signal) signal.addEventListener('abort', () => c.error(aborted()), { once: true }); } }),
                { status: 200, headers: { 'Content-Type': 'text/event-stream' } });
        }
        if ((mock.mode === 'delphisummary401' && kind === 'delphisummary')
            || (mock.mode === 'jury401late' && kind === 'jurycritique' && mock.calls.filter(c => c.kind === kind).length === 2)
            || (mock.mode === 'chatfail' && kind === 'chat' && mock.calls.filter(c => c.kind === kind).length === 2)
            || (mock.mode === 'delphi401late' && kind === 'delphirevise' && mock.calls.filter(c => c.kind === kind).length === 2)) {
            const [status, json] = HTTP['401'];
            return new Response(slowBody([JSON.stringify(json)], signal), { status, headers: { 'Content-Type': 'application/json' } });
        }
        if (mock.mode === 'revise401' && (kind === 'revise' || kind === 'relay') && mock.calls.filter(c => c.kind === kind).length === 2) {
            const [status, json] = HTTP['401'];
            return new Response(slowBody([JSON.stringify(json)], signal), { status, headers: { 'Content-Type': 'application/json' } });
        }
        if (mock.mode === 'droplastonce' && ['ideas', 'converge', 'develop', 'verdict'].includes(kind) && mock.calls.filter(c => c.kind === kind).length === 1) {
            throw new TypeError('Failed to fetch');
        }
        if (mock.mode === 'relay500' && kind === 'relay') {
            const text = JSON.stringify({ error: { message: 'The server had an error while processing your request.' } });
            return new Response(slowBody([text], signal), { status: 500, headers: { 'Content-Type': 'application/json', 'Retry-After': '1' } });
        }
        if (HTTP[mock.mode]) {
            const [status, json] = HTTP[mock.mode];
            const text = JSON.stringify(json);
            return new Response(slowBody([text.slice(0, 10), text.slice(10)], signal), { status, headers: { 'Content-Type': 'application/json' } });
        }
        let text;
        if (kind.startsWith('jury')) text = juryText(kind, body, system);
        else if (kind === 'ideas') {
            const name = body.model || 'Model';
            const nth = mock.calls.filter(c => c.kind === 'ideas').length;
            if (mock.mode === 'ideasfail' && nth === 2) mock.ideasFailModel = body.model; // that thinker's retry fails too
            const first = !(mock.ideasSeen = nth === 1 || !mock.ideasSeen ? new Set() : mock.ideasSeen).has(body.model) && mock.ideasSeen.add(body.model);
            text = (mock.mode === 'ideasfail' && body.model === mock.ideasFailModel) || (mock.mode === 'ideasretry' && first) ? 'Here are some ideas, in prose.'
                : JSON.stringify({ ideas: [0.6, 0.4, 0.3, 0.05].map((probability, i) => ({
                    title: `${name} idea ${i + 1}`, description: `Mock idea ${i + 1} from ${name}, in two sentences. It could work.`, probability })) });
        }
        else if (kind === 'converge') {
            const ids = [...body.messages[1].content.matchAll(/^\[([^\]]+)\]/gm)].map(m => m[1]);
            const half = Math.ceil(ids.length / 2);
            const alike = mock.mode === 'alikeideas' ? ids.filter(id => id.endsWith('-1')) : [];
            const gaps = mock.mode === 'mapgaps' && mock.calls.filter(c => c.kind === 'converge').length === 1;
            text = mock.mode === 'badmap' ? 'IDEA MAP: not JSON.' : JSON.stringify({
                themes: [...(alike.length ? [{ name: 'Mock theme alike', idea_ids: alike }] : []), { name: 'Mock theme A', idea_ids: ids.slice(0, half) }, { name: 'Mock theme B', idea_ids: ids.slice(half) }],
                scores: ids.slice(0, gaps ? 1 : undefined).map((id, i) => (alike.includes(id) ? { id, feasibility: 10, novelty: 9, impact: 10 }
                    : { id, feasibility: 9 - (i % 7), novelty: 3 + (i % 5), impact: 8 - (i % 4) })),
                synthesis: 'Mock synthesis: the strongest ideas share one thread.',
            });
        }
        else if (kind === 'develop') {
            const ids = [...body.messages[1].content.matchAll(/^\[([^\]]+)\]/gm)].map(m => m[1]);
            text = JSON.stringify({ developments: ids.map(id => ({ id, first_step: `Mock first step for ${id}.`, risk: 'Mock risk.', test: 'Mock cheap test.' })) });
        }
        else if (kind === 'answer' || kind === 'relay') text = critiqueText(kind, body.model);
        else if (kind === 'grade') {
            const nth = mock.calls.filter(c => c.kind === 'grade').length;
            const unread = mock.mode === 'badgrade' ? nth : mock.mode === 'badgraderound' ? Math.min(nth, 2) : 0;
            text = nth <= unread ? 'The answer looks good to me, about a nine.'
                : JSON.stringify({ flaws: [{ flaw: `Mock flaw ${nth - unread}: it misses an edge case.`, severity: nth - unread >= 3 ? 'LOW' : 'MED', fix: 'Cover the edge case.' }],
                    score: (mock.mode === 'gradedrop' ? [8, 6, 9] : [6, 8, 9])[Math.min(nth - unread - 1, 2)], rationale: 'Mock rationale.' });
        }
        else if (kind === 'delphiestimate' || kind === 'delphirevise') {
            const nth = mock.calls.filter(c => c.kind === kind).length;
            if (kind === 'delphiestimate' && nth === 2) mock.delphiFailModel = body.model;
            const words = mock.mode === 'delphiwords' || mock.mode === 'delphisummary401' || (mock.mode === 'delphimixed' && nth % 2 === 0);
            const value = kind === 'delphiestimate' ? [100, 120, 160, 90, 200][(nth - 1) % 5]
                : mock.mode === 'delphiopen' ? [80, 150, 200, 100, 120][(nth - 1) % 5] : [110, 112, 115, 108, 111][(nth - 1) % 5];
            const label = words ? `Mock view ${nth}: a modest rise.` : `About ${value} units`;
            text = mock.mode === 'delphifail' && body.model === mock.delphiFailModel ? 'I estimate roughly a hundred.'
                : JSON.stringify(kind === 'delphiestimate'
                    ? { estimate_value: words ? null : value, estimate_label: label, confidence: 'medium', key_assumptions: ['Mock assumption.'], reasoning: `Mock reasoning ${nth}.` }
                    : { revised_estimate: words ? null : value, revised_label: label, position: nth % 2 ? 'revised' : 'maintained', rationale: `Mock rationale ${nth}.`, remaining_uncertainty: 'Mock uncertainty.' });
        }
        else if (kind === 'delphisummary') {
            const nth = mock.calls.filter(c => c.kind === 'delphisummary').length;
            text = JSON.stringify({ central_view: 'Mock central view: a modest rise.', spread: 'Mock spread.', outlier: 'B', converged: nth >= 2 });
        }
        else if (kind === 'delphidissent') {
            text = JSON.stringify({ what_consensus_misses: ['Mock missed factor.'], evidence: ['Mock evidence.'], would_change: 'Mock condition.', minority_report: 'Mock minority report.' });
        }
        else if (kind === 'delphiresult') {
            text = JSON.stringify({ estimate: 'Mock panel estimate: about 112 units.', confidence: 'medium', reasoning: 'Mock panel reasoning.', agreement: 'Mock agreement.', would_change: 'Mock change.', safety_note: null });
        }
        else if (kind === 'revise') text = `Mock revised answer ${mock.calls.filter(c => c.kind === 'revise').length} from ${body.model}. It covers the edge case.`;
        else if (kind === 'chat') text = `Mock reply ${body.messages.filter(m => m.role === 'user').length}.\n\n- **First** point\n- Second point`;
        else if (kind === 'socratic') {
            const answers = body.messages.filter(m => m.role === 'user').length - 1;
            text = JSON.stringify(answers >= 2 && mock.mode !== 'socraticnoclose'
                ? { close: 'conclusion', message: 'You conclude what your answers held: mock conclusion.' }
                : { close: 'no', message: `Mock question ${answers + 1}: what do you mean by that?` });
            if (cutSocratic) text = text.slice(0, 24);
        }
        else {
            const nth = mock.calls.filter(c => c.kind === 'verdict').length;
            const bad = mock.mode === 'badverdict' || (mock.mode === 'badverdictonce' && nth === 1);
            text = bad ? 'FINAL VERDICT: Mock verdict text that is not JSON.' : verdictText(system, mock.mode === 'safetyverdict');
        }
        let ending = 'stop';
        if (kind === 'verdict' && mock.mode === 'truncatedverdict') ending = 'length';
        if (cutSocratic) ending = 'length';
        if (kind === 'answer' && mock.mode === 'cutansweronce' && mock.calls.filter(c => c.kind === 'answer').length === 1) {
            text = '';
            ending = 'length';
        }
        const parts = sseParts(text, ending, (mock.standIn && body.models?.[1]) || body.model);
        if (String(url) === '/api/chat') mock.credits.balance -= 1.2;
        if (mock.mode === 'schemafail' && body.response_format) {
            parts.splice(0, parts.length - 2, 'data: ' + JSON.stringify({ choices: [{ delta: { content: text.slice(0, 5) }, finish_reason: ending, native_finish_reason: 'schema_enforcement_failed' }] }) + '\n\n');
        }
        return new Response(slowBody(parts, signal), { status: 200, headers: { 'Content-Type': 'text/event-stream', ...(String(url) === '/api/chat' ? { 'Synnous-Call': 'call-mock-' + mock.calls.length } : {}) } });
    };
})();
