// Browser-only test helper. Never referenced by index.html.
// Inject it into the page (e.g. via evaluate_script) to run a debate without an API key.
// Control it with window.__mock = { mode, delay, calls }:
//   mode 'ok'                  streamed debate / verdict
//   mode 'truncated'           debate ends with finish_reason 'length'
//   mode 'badformat'           reply has no "[Name]:" lines
//   mode 'network'             fetch rejects
//   mode '401' | '429quota' | '429rate' | '404' | '400model' | '500' | '403'   HTTP errors
(() => {
    if (window.__mockInstalled) return;
    window.__mockInstalled = true;
    const realFetch = window.fetch.bind(window);
    const enc = new TextEncoder();
    const mock = window.__mock = { mode: 'ok', delay: 15, calls: [] };

    const HTTP = {
        '401': [401, { error: { message: 'Incorrect API key provided: sk-test', code: 'invalid_api_key' } }],
        '429quota': [429, { error: { message: 'You exceeded your current quota', code: 'insufficient_quota' } }],
        '429rate': [429, { error: { message: 'Rate limit reached', code: 'rate_limit_exceeded' } }],
        '404': [404, { error: { message: 'Not found' } }],
        '400model': [400, { error: { message: 'The model `gpt-4` does not exist', code: 'model_not_found' } }],
        '500': [500, { error: { message: 'The server had an error' } }],
        '403': [403, { error: { message: 'Country not supported' } }],
    };

    function debateText(systemPrompt) {
        const m = /between these thinkers: (.+?)\./.exec(systemPrompt);
        const names = m ? m[1].split(', ') : ['Thinker'];
        const lines = [];
        for (let round = 1; round <= 2; round++) {
            for (const name of names) lines.push(`[${name}]: Round ${round} point from ${name}. It has a few words to type out.`);
        }
        return lines.join('\n');
    }

    function sseBody(text, finish, signal) {
        // Split into small deltas, including one that cuts a word in half.
        const pieces = text.match(/[\s\S]{1,23}/g) || [];
        return new ReadableStream({
            async start(controller) {
                const abort = () => controller.error(new DOMException('Aborted', 'AbortError'));
                if (signal) {
                    if (signal.aborted) return abort();
                    signal.addEventListener('abort', abort, { once: true });
                }
                for (const piece of pieces) {
                    await new Promise(r => setTimeout(r, mock.delay));
                    if (signal && signal.aborted) return;
                    controller.enqueue(enc.encode('data: ' + JSON.stringify({ choices: [{ delta: { content: piece } }] }) + '\n\n'));
                }
                controller.enqueue(enc.encode('data: ' + JSON.stringify({ choices: [{ delta: {}, finish_reason: finish }] }) + '\n\n'));
                controller.enqueue(enc.encode('data: [DONE]\n\n'));
                controller.close();
            },
        });
    }

    window.fetch = async (url, init = {}) => {
        if (!String(url).includes('api.openai.com')) return realFetch(url, init);
        const body = JSON.parse(init.body);
        const system = body.messages[0].content;
        const kind = system.includes('orchestrating') ? 'debate' : 'verdict';
        mock.calls.push({ kind, body, aborted: false });
        const call = mock.calls[mock.calls.length - 1];
        if (init.signal) init.signal.addEventListener('abort', () => { call.aborted = true; });

        if (mock.mode === 'network') throw new TypeError('Failed to fetch');
        if (HTTP[mock.mode]) {
            const [status, json] = HTTP[mock.mode];
            return new Response(JSON.stringify(json), { status, headers: { 'Content-Type': 'application/json' } });
        }
        let text;
        if (kind === 'debate') text = mock.mode === 'badformat' ? 'No speakers here at all.' : debateText(system);
        else text = 'FINAL VERDICT: Mock verdict text for the test run.';
        const finish = mock.mode === 'truncated' && kind === 'debate' ? 'length' : 'stop';
        return new Response(sseBody(text, finish, init.signal), { status: 200, headers: { 'Content-Type': 'text/event-stream' } });
    };
})();
