// Browser-only test helper. Never referenced by index.html.
// Inject it into the page (e.g. via evaluate_script) to run a debate without an API key.
// Control it with window.__mock = { mode, delay, calls }:
//   mode 'ok'                  streamed debate / verdict; Socratic dialogue ("Socratic dialogue" requests)
//                              asks two questions, then closes with the user's conclusion
//   mode 'socraticnoclose'     Socrates never closes (the answer limit ends the dialogue)
//   mode 'socraticcutonce'     the first Socratic reply is cut off with finish_reason 'length'
//   mode 'truncated'           debate ends with finish_reason 'length'
//   mode 'truncatedverdict'    verdict ends with finish_reason 'length'
//   mode 'badverdict'          every verdict reply is not JSON (the fallback shows)
//   mode 'badverdictonce'      first verdict reply is not JSON, the retry is valid
//   mode 'safetyverdict'       valid verdict with a safety_note
//   mode 'rejectschema'        a request with response_format gets a 400 (pick a json_schema model, e.g. gpt-6.1-terra)
//   mode 'noendpoints'         a request with response_format gets OpenRouter's 404 "No endpoints found ... parameters"
//   Brainstorm: "Generate ideas" requests get four ideas for the thinker (the last one rare), and
//   "Converge the ideas" requests get a map over the listed ids, "Develop the ideas" requests a
//   first step, risk and test for each listed id.
//   mode 'ideasfail'           the 2nd idea request returns text that is not JSON (that thinker fails)
//   mode 'badmap'              every converge reply is not JSON (the ideas are listed without a map)
//   /v1/models (Settings, FreeLLMAPI and OpenRouter) lists auto and two named models from two labs.
//   Critique: "Answer the user's question" requests get an answer, "Revise the answer" requests a stance
//   per flaw and a revision, "Critique" requests a review (REVISE, then ACCEPT); OpenRouter's jev
//   (/systemone), when turned on in Settings, scores every dimension 6, so the critic model still runs.
//   mode 'critic500'           every review answers HTTP 500 (after its retry: two degraded rounds stop the run)
//   mode 'revision500'         every revision answers HTTP 500 (the previous answer stands, and the critic accepts it)
//   mode 'regen500'            reviews always REJECT; every answer after the first answers HTTP 500 (stops: proposer unavailable)
//   mode 'cutansweronce'       the 1st answer stops at the token budget (finish_reason length), cut mid-JSON
//   mode 'cutreview'           every first try at a review is cut mid-JSON (the retry with twice the budget completes)
//   mode 'cutreviewalways'     every review is cut mid-JSON (two degraded rounds stop: critic unavailable)
//   mode 'critiquereject'      reviews: REJECT, REVISE, ACCEPT (round 2 is a fresh answer)
//   mode 'critiquemax'         reviews always REVISE with rising scores and new flaws (the round limit stops it)
//   mode 'critiqueplateau'     reviews always REVISE with the same scores (stops in round 3)
//   mode 'critiquestalemate'   reviews REVISE with the same top flaw (stops in round 3)
//   mode 'badreview'           every review is not JSON (two degraded rounds stop it)
//   mode 'badrevision'         the 1st revision is not JSON (the previous answer stands)
//   mode 'badanswer'           every first answer is not JSON (the run fails)
//   mode 'jevaccept'           jev scores every dimension 8 (round 1 ends without a critic request)
//   mode 'jevfail'             jev answers 500 (the critic model decides)
// OpenAI (api.openai.com) and OpenRouter (openrouter.ai) requests are both answered; a system
// message sent with cache_control (content parts) is read as its text.
//   per-turn mode ("Write one turn" requests) answers with one plain turn, every other one labelled
//   mode 'turn429once'         the 2nd turn request gets a 429 rate limit, later ones succeed
//   mode 'emptyturnonce'       the 2nd turn request returns no text, later ones succeed
//   mode 'emptyturn'           the 2nd and 3rd turn requests return no text (one turn stays empty)
//   mode '429once'             the first request of any kind gets a 429 with Retry-After: 1, later ones succeed
//   mode 'stall'               the response headers arrive, then the body never sends anything
//   Successful streams end with a usage chunk, as with stream_options.include_usage; on OpenRouter
//   it carries a cost of 0.0012 (USD), as OpenRouter's usage does.
//   mode 'rejecteffort'        a request with reasoning_effort gets a 400 (any gpt-5+/o model)
//   mode 'cutoff'              debate stream closes with no finish_reason and no [DONE]
//   mode 'streamerror'         debate stream sends an error object mid-way
//   mode 'badformat'           reply has no "[Name]:" lines
//   mode 'network'             fetch rejects
//   mode '401' | '402' | '429quota' | '429rate' | '404' | '400model' | '403model' | '500' | '403'   HTTP errors
//   mode 'html403'             403 with a non-JSON body
// Every response honours AbortSignal like real fetch: an aborted signal rejects the call or
// errors the body (error bodies stream slowly too, so a cancel can land mid-read).
(() => {
    if (window.__mockInstalled) return;
    window.__mockInstalled = true;
    const realFetch = window.fetch.bind(window);
    const enc = new TextEncoder();
    const mock = window.__mock = { mode: 'ok', delay: 15, calls: [] };
    const aborted = () => new DOMException('Aborted', 'AbortError');

    const HTTP = {
        '401': [401, { error: { message: 'Incorrect API key provided: sk-test', code: 'invalid_api_key' } }],
        '402': [402, { error: { message: 'Insufficient credits. Add more using https://openrouter.ai/settings/credits', code: 402 } }],
        '429quota': [429, { error: { message: 'You exceeded your current quota', code: 'insufficient_quota' } }],
        '429rate': [429, { error: { message: 'Rate limit reached', code: 'rate_limit_exceeded' } }],
        '404': [404, { error: { message: 'Not found' } }],
        '400model': [400, { error: { message: 'The model `gpt-4` does not exist', code: 'model_not_found' } }],
        '403model': [403, { error: { message: 'Project `proj_x` does not have access to model `gpt-4`', code: 'model_not_found' } }],
        '500': [500, { error: { message: 'The server had an error' } }],
        '403': [403, { error: { message: 'Country not supported' } }],
    };

    function verdictText(systemPrompt, safety) {
        const m = /thinker fields use one of these names exactly: (.+)/.exec(systemPrompt);
        const names = m ? m[1].split('; ') : ['Thinker'];
        const dim = (score, what) => ({ score, reason: `Mock reason: the debate leaned on ${what}.` });
        return JSON.stringify({
            recommendation: 'Mock recommendation for the test run.',
            reasoning: 'Mock reasoning that ties the debate together.',
            strongest_for: { thinker: names[0], point: 'Mock argument for.' },
            strongest_against: { thinker: names[names.length - 1], point: 'Mock argument against.' },
            disagreement: 'Mock split between the thinkers.',
            next_step: 'Mock next step.',
            would_change: 'Mock fact that would change it.',
            dimensions: { logic: dim(80, 'logic'), ethics: dim(55, 'ethics'), empathy: dim(140, 'empathy'), action: dim(35, 'action') },
            agreement: 62,
            safety_note: safety ? 'Mock safety note: please talk to a professional.' : null,
        });
    }

    function debateText(systemPrompt) {
        const m = /Allowed names, exactly as written: (.+)/.exec(systemPrompt);
        const names = m ? m[1].split('; ') : ['Thinker'];
        const lines = [];
        for (let round = 1; round <= 3; round++) {
            for (const name of names) lines.push(`[${name}]: Round ${round} point from ${name}. It has a few words to type out.`);
        }
        return lines.join('\n');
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

    function sseParts(text, ending) {
        // Small deltas, including one that cuts a word in half.
        const data = (obj) => 'data: ' + JSON.stringify(obj) + '\n\n';
        const parts = (text.match(/[\s\S]{1,23}/g) || []).map(piece => data({ choices: [{ delta: { content: piece } }] }));
        if (ending === 'cutoff') return parts.slice(0, Math.ceil(parts.length / 2));
        if (ending === 'streamerror') return [...parts.slice(0, 3), data({ error: { message: 'The server had an error while processing your request.' } })];
        const usage = data({ choices: [], usage: { prompt_tokens: 100, completion_tokens: Math.ceil(text.length / 4), total_tokens: 100 + Math.ceil(text.length / 4),
            ...(onOpenRouter ? { cost: 0.0012 } : {}) } });
        return [...parts, data({ choices: [{ delta: {}, finish_reason: ending }] }), usage, 'data: [DONE]\n\n'];
    }

    // jev on OpenRouter's /systemone: typed answers, one JSON body (no stream).
    async function jevResponse(body, signal) {
        mock.calls.push({ kind: 'jev', body, aborted: false });
        await new Promise((resolve, reject) => {
            const timer = setTimeout(resolve, mock.delay * 4);
            if (signal) signal.addEventListener('abort', () => { clearTimeout(timer); reject(aborted()); }, { once: true });
        });
        if (mock.mode === 'jevfail') return new Response(JSON.stringify({ error: { message: 'Mock jev outage' } }), { status: 500 });
        const level = mock.mode === 'jevaccept' ? 4 : 3;
        const answers = Object.fromEntries(Object.keys(body.questions).map(k => [k, { score: level, probabilities: [], confidence: 0.8 }]));
        return new Response(JSON.stringify({ model: 'typesafe/jev-1.13-20260917', answers, usage: { cost: 0.0004 } }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }

    function critiqueText(kind, system, user) {
        const nth = mock.calls.filter(c => c.kind === kind).length;
        const name = (/^THINKER\n(.+?) \(/m.exec(system) || [])[1] || 'Thinker';
        if (kind === 'answer') {
            return mock.mode === 'badanswer' ? 'My answer, in prose.' : JSON.stringify({
                answer: `Mock answer ${nth} from ${name}${system.includes('REJECTED') ? ', a fresh approach' : ''}. It takes a position and gives its reasons.\n\nA second paragraph says what to do.`,
                key_claims: ['Mock claim one.', 'Mock claim two.'] });
        }
        if (kind === 'revision') {
            const flaws = JSON.parse((/<critique>\n([\s\S]*?)\n<\/critique>/.exec(user) || [0, '[]'])[1]);
            return mock.mode === 'badrevision' && nth === 1 ? 'Revised, in prose.' : JSON.stringify({
                flaw_responses: flaws.map((f, i) => ({ flaw: f.flaw, stance: i ? 'DISAGREE' : 'AGREE', response: i ? 'Mock counter-argument.' : 'Mock fix.' })),
                revised_answer: `Mock revised answer ${nth} from ${name}. It fixes what it agreed with.`, changes_summary: 'Mock change.' });
        }
        if (mock.mode === 'badreview') return 'The answer is good, I think.';
        const plans = {
            critiquereject: [['REJECT', 2], ['REVISE', 6], ['ACCEPT', 9]],
            regen500: [['REJECT', 2]],
            critiquemax: [['REVISE', 3], ['REVISE', 5], ['REVISE', 6], ['REVISE', 7]],
            critiqueplateau: [['REVISE', 6]],
            critiquestalemate: [['REVISE', 3], ['REVISE', 5], ['REVISE', 7]],
        };
        const plan = plans[mock.mode] || [['REVISE', 6], ['ACCEPT', 9]];
        const [verdict, n] = plan[Math.min(nth, plan.length) - 1];
        const flaw = (i) => ({ flaw: mock.mode === 'critiquestalemate' && i === 1 ? 'Mock flaw: ignores the cost.' : `Mock flaw ${nth}.${i}: misses an edge case.`,
            severity: i === 1 ? 'HIGH' : 'LOW', evidence: 'Mock evidence from the answer.' });
        return JSON.stringify({ scores: { factuality: n, reasoning: n, completeness: n - 1, clarity: n + 1 },
            flaws: verdict === 'ACCEPT' ? [] : [flaw(1), flaw(2)], verdict, rationale: `Mock rationale ${nth}.` });
    }

    window.fetch = async (url, init = {}) => {
        if (!/api\.openai\.com|openrouter\.ai|\/\/(localhost|127\.0\.0\.1):\d+\/v1\//.test(String(url))) return realFetch(url, init);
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
        if (/\/systemone$/.test(String(url))) return jevResponse(body, signal);
        onOpenRouter = /openrouter\.ai/.test(String(url));
        const first = body.messages[0].content;
        const system = typeof first === 'string' ? first : first.map(part => part.text).join('');
        const kind = system.startsWith('Write a debate') ? 'debate' : system.startsWith('Write one turn') ? 'turn'
            : system.startsWith('Socratic dialogue') ? 'socratic'
            : system.startsWith('Generate ideas') ? 'ideas' : system.startsWith('Converge the ideas') ? 'converge'
            : system.startsWith('Develop the ideas') ? 'develop'
            : system.startsWith('Answer the user\'s question') ? 'answer' : system.startsWith('Revise the answer') ? 'revision'
            : system.startsWith('Critique ') ? 'review' : 'verdict';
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
        const nthTurn = mock.calls.filter(c => c.kind === 'turn').length;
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
        if (kind === 'turn' && mock.mode === 'turn429once' && nthTurn === 2) {
            const [status, json] = HTTP['429rate'];
            return new Response(slowBody([JSON.stringify(json)], signal), { status, headers: { 'Content-Type': 'application/json' } });
        }
        if ((mock.mode === 'critic500' && kind === 'review') || (mock.mode === 'revision500' && kind === 'revision')
            || (mock.mode === 'regen500' && kind === 'answer' && mock.calls.filter(c => c.kind === 'answer').length > 1)) {
            const text = JSON.stringify({ error: { message: 'The server had an error while processing your request.' } });
            return new Response(slowBody([text], signal), { status: 500, headers: { 'Content-Type': 'application/json', 'Retry-After': '1' } });
        }
        if (HTTP[mock.mode]) {
            const [status, json] = HTTP[mock.mode];
            const text = JSON.stringify(json);
            return new Response(slowBody([text.slice(0, 10), text.slice(10)], signal), { status, headers: { 'Content-Type': 'application/json' } });
        }
        let text;
        if (kind === 'debate') text = mock.mode === 'badformat' ? 'No speakers here at all.' : debateText(system);
        else if (kind === 'turn') {
            const speaker = (/The speaker is (.+?)\.$/m.exec(system) || [])[1] || 'Thinker';
            const round = (/^Round (\d) of 3/m.exec(system) || [])[1] || '?';
            // Every other turn carries the "[Name]: " label the prompt forbids, to exercise the cleaner.
            const prefix = mock.calls.filter(c => c.kind === 'turn').length % 2 ? `[${speaker}]: ` : '';
            const empty = (mock.mode === 'emptyturnonce' && nthTurn === 2) || (mock.mode === 'emptyturn' && (nthTurn === 2 || nthTurn === 3));
            text = empty ? '' : `${prefix}Round ${round} point from ${speaker}. It has a few words to type out.`;
        }
        else if (kind === 'ideas') {
            const name = (/^THINKER\n(.+?) \(/m.exec(system) || [])[1] || 'Thinker';
            const nth = mock.calls.filter(c => c.kind === 'ideas').length;
            text = mock.mode === 'ideasfail' && nth === 2 ? 'Here are some ideas, in prose.'
                : JSON.stringify({ ideas: [0.6, 0.4, 0.3, 0.05].map((probability, i) => ({
                    title: `${name} idea ${i + 1}`, description: `Mock idea ${i + 1} from ${name}, in two sentences. It fits the lens.`, probability })) });
        }
        else if (kind === 'converge') {
            const ids = [...body.messages[1].content.matchAll(/^\[([^\]]+)\]/gm)].map(m => m[1]);
            const half = Math.ceil(ids.length / 2);
            text = mock.mode === 'badmap' ? 'IDEA MAP: not JSON.' : JSON.stringify({
                themes: [{ name: 'Mock theme A', idea_ids: ids.slice(0, half) }, { name: 'Mock theme B', idea_ids: ids.slice(half) }],
                scores: ids.map((id, i) => ({ id, feasibility: 9 - (i % 7), novelty: 3 + (i % 5), impact: 8 - (i % 4) })),
                synthesis: 'Mock synthesis: the strongest ideas share one thread.',
            });
        }
        else if (kind === 'develop') {
            const ids = [...body.messages[1].content.matchAll(/^\[([^\]]+)\]/gm)].map(m => m[1]);
            text = JSON.stringify({ developments: ids.map(id => ({ id, first_step: `Mock first step for ${id}.`, risk: 'Mock risk.', test: 'Mock cheap test.' })) });
        }
        else if (kind === 'answer' || kind === 'revision' || kind === 'review') text = critiqueText(kind, system, body.messages[1].content);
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
        const debateEnding = { truncated: 'length', cutoff: 'cutoff', streamerror: 'streamerror' }[mock.mode];
        let ending = kind === 'debate' && debateEnding ? debateEnding : 'stop';
        if (kind === 'verdict' && mock.mode === 'truncatedverdict') ending = 'length';
        if (cutSocratic) ending = 'length';
        if (kind === 'answer' && mock.mode === 'cutansweronce' && mock.calls.filter(c => c.kind === 'answer').length === 1) {
            text = text.slice(0, 40);
            ending = 'length';
        }
        // Every first try at a review stops at the budget, as a thorough critic did (anthropic/claude-opus-5, 800 tokens)
        if (kind === 'review' && /^cutreview/.test(mock.mode) && (mock.mode === 'cutreviewalways' || mock.calls.filter(c => c.kind === 'review').length % 2 === 1)) {
            text = text.slice(0, 40);
            ending = 'length';
        }
        return new Response(slowBody(sseParts(text, ending), signal), { status: 200, headers: { 'Content-Type': 'text/event-stream' } });
    };
})();
