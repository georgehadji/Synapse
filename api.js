/* ============================================
   SYNAPSE api: the chat client for the providers in CONFIG.PROVIDERS (OpenAI, OpenRouter, FreeLLMAPI). openaiStream() is
   the only code that calls the API.
   A classic script: it shares the global scope with the other scripts (see index.html for the order).
   Provider, key and model come from Settings (localStorage), then CONFIG.
   ============================================ */

// The provider id from Settings ('openai' unless another was chosen).
function getProvider() {
    const id = localStorage.getItem(CONFIG.STORAGE.provider);
    return id && Object.prototype.hasOwnProperty.call(CONFIG.PROVIDERS, id) ? id : 'openai';
}

// The provider's model id from Settings, else its default.
function getModel(provider = getProvider()) {
    const p = CONFIG.PROVIDERS[provider];
    return (localStorage.getItem(p.storage.model) || '').trim() || p.model;
}

// The model a thinker speaks through (changes/40_thinker-models): its own on OpenRouter, the only
// provider that reaches every lab; elsewhere the one Model from Settings.
function thinkerModel(thinker, provider = getProvider()) {
    return provider === 'openrouter' && thinker.model ? thinker.model : getModel(provider);
}

// Critique mode's second model (the critic's) from Settings, else the provider's default ('' for none).
function getCriticModel(provider = getProvider()) {
    const p = CONFIG.PROVIDERS[provider];
    return (localStorage.getItem(p.storage.criticModel) || '').trim() || p.criticModel;
}

// Where the provider's calls go: its URL, or for a server on this computer (storage.address) the
// address saved in Settings, null while none is saved.
function getUrl(provider = getProvider()) {
    const p = CONFIG.PROVIDERS[provider];
    return p.storage.address ? SynapseEngine.localEndpoint(localStorage.getItem(p.storage.address)) : p.url;
}

function getApiKey(provider = getProvider()) {
    // Priority: localStorage > CONFIG.API_KEY (OpenAI only, for development) > null
    const storedKey = localStorage.getItem(CONFIG.PROVIDERS[provider].storage.key);
    if (storedKey && storedKey.trim()) {
        return storedKey.trim();
    }
    if (provider === 'openai' && CONFIG.API_KEY && CONFIG.API_KEY.trim()) {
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
// `model` overrides the model from Settings (Critique mode's critic speaks through its own).
// Every request is bounded: it is abandoned with ApiError('timeout') when nothing arrives for
// CONFIG.REQUEST_IDLE_TIMEOUT_MS (or the provider's idleTimeoutMs), retried once after a 429 rate limit or a 5xx (honouring
// Retry-After), and logged once to the console with model, outcome, time and token usage.
async function* openaiStream({ messages, model: modelOverride, maxTokens, temperature, schema, signal, onFinish }) {
    const provider = getProvider();
    const apiKey = getApiKey(provider);
    if (!apiKey) throw new ApiError('no_key');
    const url = getUrl(provider);
    if (!url) throw new ApiError('no_address');
    const idleMs = CONFIG.PROVIDERS[provider].idleTimeoutMs || CONFIG.REQUEST_IDLE_TIMEOUT_MS;
    const model = modelOverride || getModel(provider);
    const origin = provider === 'openrouter' && /^https?:/.test(location.protocol) ? location.origin : null;
    const extraHeaders = SynapseEngine.providerHeaders(provider, { title: CONFIG.PROVIDERS[provider].title, origin });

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
        timer = setTimeout(() => { timedOut = true; controller.abort(); }, idleMs);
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
        ...SynapseEngine.requestBody({ model, messages, schema, maxTokens, temperature }, provider),
        stream: true,
        stream_options: { include_usage: true },
    };

    let response;
    let reader = null;
    try {
        // A 400 naming one parameter the model rejects (or OpenRouter's 404 when no host takes
        // one) is retried without it, at most 3 times; a 429 rate limit or a 5xx is retried once.
        let transientRetried = false;
        for (let attempt = 0; ; attempt++) {
            arm();
            try {
                response = await fetch(url, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${apiKey}`,
                        ...extraHeaders,
                    },
                    body: JSON.stringify(request),
                    signal: controller.signal,
                });
            } catch (error) {
                // No response at all: for a server on this computer, not running or refusing this origin
                throw fail(error, CONFIG.PROVIDERS[provider].storage.address ? 'unreachable' : 'network');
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
            const retry = (response.status === 400 || response.status === 404) && attempt < 3
                && SynapseEngine.withoutRejectedParam(request, detail);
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
        console.info('[synapse] api', {
            provider, model: request.model, outcome, ms: Date.now() - started,
            prompt_tokens: usage ? usage.prompt_tokens : null,
            completion_tokens: usage ? usage.completion_tokens : null,
            cached_tokens: usage && usage.prompt_tokens_details ? usage.prompt_tokens_details.cached_tokens : null,
            cost: usage && usage.cost !== undefined ? usage.cost : null, // OpenRouter only, in credits (USD)
        });
        reportUsage(signal, usage !== null, usage && usage.cost);
    }
}

// Tells the page what a billed request cost, for the run's cost line (the synapse:usage event,
// counted in app.js): `cost` in US dollars, or null when the request was billed but no price came
// with it. A request that reported no usage (it failed, or was cancelled) is not counted.
function reportUsage(signal, billed, cost) {
    if (!billed) return;
    window.dispatchEvent(new CustomEvent('synapse:usage', { detail: { signal, cost: typeof cost === 'number' ? cost : null } }));
}

async function openaiText(request) {
    let text = '';
    for await (const delta of openaiStream(request)) text += delta;
    return text;
}

// jev, TypeSafe's scoring model, on Critique's four dimensions through OpenRouter's /systemone
// endpoint (not chat completions): { scores, total }, or null to leave the round to the critic
// model. Only with OpenRouter, and never for a question and answer over CONFIG.CRITIQUE.jevMaxChars.
// Throws only when `signal` aborts: a failure, a bad reply or a timeout is null. Logged like openaiStream.
async function jevScores(problem, answer, signal) {
    const c = CONFIG.CRITIQUE;
    if (localStorage.getItem(CONFIG.STORAGE.jev) !== 'on') return null; // off unless turned on in Settings
    const apiKey = getProvider() === 'openrouter' && getApiKey('openrouter');
    if (!apiKey || problem.length + answer.length > c.jevMaxChars) return null;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), c.jevTimeoutMs);
    const onCallerAbort = () => controller.abort();
    signal?.addEventListener('abort', onCallerAbort, { once: true });
    const origin = /^https?:/.test(location.protocol) ? location.origin : null;
    const started = Date.now();
    let outcome = 'network';
    let cost = null;
    try {
        const response = await fetch(c.jevUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`,
                ...SynapseEngine.providerHeaders('openrouter', { title: CONFIG.PROVIDERS.openrouter.title, origin }),
            },
            body: JSON.stringify({ model: c.jevModel, state: { problem, answer }, questions: SynapseEngine.CRITIQUE_JEV_QUESTIONS }),
            signal: controller.signal,
        });
        if (!response.ok) {
            outcome = `HTTP ${response.status}`;
            return null;
        }
        const data = await response.json();
        cost = data.usage && typeof data.usage.cost === 'number' ? data.usage.cost : null;
        const result = SynapseEngine.jevToScores(data.answers);
        outcome = result ? 'ok' : 'malformed';
        return result;
    } catch (error) {
        signal?.throwIfAborted();
        if (error.name === 'AbortError') outcome = 'timeout';
        return null;
    } finally {
        clearTimeout(timer);
        signal?.removeEventListener('abort', onCallerAbort);
        console.info('[synapse] jev', { model: c.jevModel, outcome, ms: Date.now() - started, cost });
        reportUsage(signal, outcome === 'ok' || outcome === 'malformed', cost);
    }
}

function errorMessage(error) {
    if (error instanceof ApiError) {
        // Error texts name the provider ("{provider}") and, for a server on this computer, its address.
        const provider = getProvider();
        const url = getUrl(provider);
        const base = tr('error_' + error.code)
            .replace('{provider}', CONFIG.PROVIDERS[provider].name)
            .replace('{address}', url ? new URL(url).origin : '');
        return error.code === 'unknown' && error.detail ? `${base} ${error.detail}` : base;
    }
    return error.message || tr('error_unknown');
}
