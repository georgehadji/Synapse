/* ============================================
   SYNAPSE api: the OpenAI client. openaiStream() is the only code that calls the API.
   A classic script: it shares the global scope with the other scripts (see index.html for the order).
   Key and model come from Settings (localStorage), then CONFIG.
   ============================================ */

// The model id from Settings, else the default.
function getModel() {
    return (localStorage.getItem('synapse_model') || '').trim() || CONFIG.MODEL;
}

function getApiKey() {
    // Priority: localStorage > CONFIG.API_KEY > null
    const storedKey = localStorage.getItem('synapse_api_key');
    if (storedKey && storedKey.trim()) {
        return storedKey.trim();
    }
    // Fallback to CONFIG.API_KEY if set (for development)
    if (CONFIG.API_KEY && CONFIG.API_KEY.trim()) {
        return CONFIG.API_KEY.trim();
    }
    return null;
}

// ---------- OpenAI gateway ----------
// One place for headers, SSE decoding and error mapping. Callers show tr('error_' + code).

class ApiError extends Error {
    constructor(code, detail) {
        super(detail || code);
        this.name = 'ApiError';
        this.code = code;
        this.detail = detail || '';
    }
}

// Yields text deltas. `onFinish(reason)` is called with the stream's finish_reason
// ('stop', 'length', ...), so a truncated reply is reported, not thrown.
// `schema` ({ name, schema }) asks for strict JSON output where the model supports it.
// Every request is bounded: it is abandoned with ApiError('timeout') when nothing arrives for
// CONFIG.REQUEST_IDLE_TIMEOUT_MS, retried once after a 429 rate limit or a 5xx (honouring
// Retry-After), and logged once to the console with model, outcome, time and token usage.
async function* openaiStream({ messages, maxTokens, temperature, schema, signal, onFinish }) {
    const apiKey = getApiKey();
    if (!apiKey) throw new ApiError('no_key');
    const model = getModel();

    // The fetch listens to its own controller, aborted by the caller's signal or by the idle timer.
    const controller = new AbortController();
    const onCallerAbort = () => controller.abort();
    if (signal) {
        if (signal.aborted) controller.abort();
        else signal.addEventListener('abort', onCallerAbort, { once: true });
    }
    let timer = null;
    let timedOut = false;
    const arm = () => {
        clearTimeout(timer);
        timer = setTimeout(() => { timedOut = true; controller.abort(); }, CONFIG.REQUEST_IDLE_TIMEOUT_MS);
    };
    // An abort from the idle timer is a timeout; one from the caller stays an AbortError.
    const fail = (error, fallback) => {
        if (error.name !== 'AbortError') return error instanceof ApiError ? error : new ApiError(fallback);
        return timedOut && !(signal && signal.aborted) ? new ApiError('timeout') : error;
    };
    const started = Date.now();
    let outcome = 'stopped'; // a finish_reason, an error code, or 'stopped' if the reader quit early
    let usage = null;

    let request = {
        model,
        messages,
        stream: true,
        stream_options: { include_usage: true },
        ...SynapseEngine.modelParams(model, { maxTokens, temperature }),
        ...(schema && SynapseEngine.supportsJsonSchema(model)
            ? { response_format: { type: 'json_schema', json_schema: { name: schema.name, strict: true, schema: schema.schema } } }
            : {}),
    };

    let response;
    let reader = null;
    try {
        // A 400 naming one parameter the model rejects is retried without it, at most 3 times;
        // a 429 rate limit or a 5xx is retried once.
        let transientRetried = false;
        for (let attempt = 0; ; attempt++) {
            arm();
            try {
                response = await fetch(CONFIG.API_URL, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${apiKey}`,
                    },
                    body: JSON.stringify(request),
                    signal: controller.signal,
                });
            } catch (error) {
                throw fail(error, 'network');
            }
            if (response.ok) break;
            const body = await response.json().catch(() => null);
            if (timedOut || (signal && signal.aborted)) throw fail(new DOMException('Aborted', 'AbortError'));
            const detail = (body && body.error && body.error.message) || `HTTP ${response.status}`;
            const code = SynapseEngine.classifyHttpError(response.status, body);
            if ((code === 'rate_limit' || code === 'server') && !transientRetried) {
                transientRetried = true;
                clearTimeout(timer);
                const after = Number(response.headers.get('retry-after'));
                await sleep(Number.isFinite(after) && after > 0 ? Math.min(after, 20) * 1000 : 3000, signal);
                continue;
            }
            const retry = response.status === 400 && attempt < 3 && SynapseEngine.withoutRejectedParam(request, detail);
            if (!retry) throw new ApiError(code, detail);
            request = retry;
        }

        reader = response.body.getReader();
        const decoder = new TextDecoder('utf-8');
        const sse = SynapseEngine.createSseDecoder();
        let finished = false; // a reply without finish_reason or [DONE] was cut off in transit
        while (true) {
            arm();
            let chunk;
            try {
                chunk = await reader.read();
            } catch (error) {
                throw fail(error, 'network');
            }
            const events = chunk.done
                ? [...sse.push(decoder.decode()), ...sse.flush()]
                : sse.push(decoder.decode(chunk.value, { stream: true }));
            for (const event of events) {
                if (event.error) throw new ApiError('unknown', event.error);
                if (event.usage) usage = event.usage;
                if (event.delta) yield event.delta;
                if (event.finish) {
                    finished = true;
                    outcome = event.finish;
                    if (onFinish) onFinish(event.finish);
                }
                if (event.done) return;
            }
            if (chunk.done) {
                if (!finished) throw new ApiError('network');
                return;
            }
        }
    } catch (error) {
        outcome = error instanceof ApiError ? error.code : error.name;
        throw error;
    } finally {
        clearTimeout(timer);
        if (signal) signal.removeEventListener('abort', onCallerAbort);
        if (reader) reader.cancel().catch(() => {});
        // One line per request: the only record of model, time and token use (and so cost).
        console.info('[synapse] openai', {
            model: request.model, outcome, ms: Date.now() - started,
            prompt_tokens: usage ? usage.prompt_tokens : null,
            completion_tokens: usage ? usage.completion_tokens : null,
        });
    }
}

async function openaiText(request) {
    let text = '';
    for await (const delta of openaiStream(request)) text += delta;
    return text;
}

function errorMessage(error) {
    if (error instanceof ApiError) {
        const base = tr('error_' + error.code);
        return error.code === 'unknown' && error.detail ? `${base} ${error.detail}` : base;
    }
    return error.message || tr('error_unknown');
}
