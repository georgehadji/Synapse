/* ============================================
   SYNNOUS api: the chat client for the providers in CONFIG.PROVIDERS. openaiStream() is the only code that calls the API.
   A classic script: it shares the global scope with the other scripts (see index.html for the order).
   Provider, key and model come from Settings (localStorage), then CONFIG.
   ============================================ */

// A run keeps the provider and tier it began with: another tab may save others meanwhile. Null when none is in flight.
const runSettings = () => (typeof runInFlight === 'function' && runInFlight() && state.run.provider ? state.run : null);

// The provider id from Settings ('openai' unless another was chosen).
function getProvider() {
    if (runSettings()) return runSettings().provider;
    const id = UserStore.get(CONFIG.STORAGE.provider);
    return id && Object.prototype.hasOwnProperty.call(CONFIG.PROVIDERS, id) ? id : 'openai';
}

// The provider's model id from Settings, else its default.
function getModel(provider = getProvider()) {
    const p = CONFIG.PROVIDERS[provider];
    return ((p.storage.model && UserStore.get(p.storage.model)) || '').trim() || p.model;
}

// 'premium' or 'standard' (changes/44_premium-tier). Only OpenRouter (and credits, which use it) reaches every lab, so
// elsewhere the tier is always standard. Below, "on OpenRouter" means SynnousEngine.speaksOpenRouter().
function getTier(provider = getProvider()) {
    const tier = runSettings()?.tier ?? UserStore.get(CONFIG.STORAGE.tier);
    return SynnousEngine.speaksOpenRouter(provider) && tier === 'premium' ? 'premium' : 'standard';
}

// The model that judges and synthesises (verdict, Idea Map, idea development, Socratic dialogue):
// Premium's judge, else the Model from Settings.
function judgeModel(provider = getProvider()) {
    return getTier(provider) === 'premium' ? CONFIG.TIERS.premium.judge : getModel(provider);
}

// A Brainstorm stage's model ('converge': the Idea Map, 'develop': the shortlist worked out): on OpenRouter the
// tier's own, else judgeModel() (changes/83_brainstorm-models).
function brainstormModel(stage, provider = getProvider()) {
    return SynnousEngine.speaksOpenRouter(provider) ? CONFIG.TIERS[getTier(provider)].brainstorm[stage] : judgeModel(provider);
}

// The council of a mode: three seats, one lab each on OpenRouter (the tier's models), else three on the Settings Model
// (change 84). A seat is called by the letter of its answer, never by its model or a person (changes 91, 122); the letter
// is the seat's jury letter (DELPHI_LETTERS). `lang`: the run's.
function councilSeats(lang = currentLang, provider = getProvider()) {
    const seats = SynnousEngine.speaksOpenRouter(provider) ? CONFIG.TIERS[getTier(provider)].council : Array(3).fill({ model: getModel(provider) });
    return seats.map(({ model, standIn }, i) => {
        const name = SynnousEngine.proposalName('ABC'[i], lang);
        return { id: i + 1, letter: 'ABC'[i], model, standIn, name, label: name };
    });
}

// The model that summarises a round and writes Pythia's result: the tier's on OpenRouter, else judgeModel().
function pythiaJudge(provider = getProvider()) {
    return SynnousEngine.speaksOpenRouter(provider) ? CONFIG.TIERS[getTier(provider)].pythia.judge : judgeModel(provider);
}

// A Decide stage's model ('judge', 'verdict' or 'dialogue'): on OpenRouter the tier's own, else
// judgeModel() (changes/73_decide-judge).
function decideModel(stage, provider = getProvider()) {
    return SynnousEngine.speaksOpenRouter(provider) ? CONFIG.TIERS[getTier(provider)].decide[stage] : judgeModel(provider);
}

// Critique mode's second model (the critic's) from Settings, else the provider's default ('' for none).
function getCriticModel(provider = getProvider()) {
    const p = CONFIG.PROVIDERS[provider];
    return ((p.storage.criticModel && UserStore.get(p.storage.criticModel)) || '').trim() || p.criticModel;
}

// Where the provider's calls go: its URL, or for a server on this computer (storage.address) the
// address saved in Settings, null while none is saved.
function getUrl(provider = getProvider()) {
    const p = CONFIG.PROVIDERS[provider];
    return p.storage.address ? SynnousEngine.localEndpoint(UserStore.get(p.storage.address)) : p.url;
}

function getApiKey(provider = getProvider()) {
    // Priority: localStorage > CONFIG.API_KEY (OpenAI only, for development) > null
    const slot = CONFIG.PROVIDERS[provider].storage.key; // none for credits: the sign-in pays (openaiStream)
    const storedKey = slot && UserStore.get(slot);
    if (storedKey && storedKey.trim()) {
        return storedKey.trim();
    }
    if (provider === 'openai' && CONFIG.API_KEY && CONFIG.API_KEY.trim()) {
        return CONFIG.API_KEY.trim();
    }
    return null;
}

// Whether OpenRouter's account can be connected here (connect.js): for one who chose OpenRouter, or has no key of any provider yet.
function canConnect(provider = getProvider()) {
    return Connect.available && (provider === 'openrouter' || (provider === 'openai' && !Object.keys(CONFIG.PROVIDERS).some(id => getApiKey(id))));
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

// The model's reply could not be held to the requested format: openaiText() asks again without it (changes/106_sonnet-5-6).
const formatFailure = (detail) => Object.assign(new ApiError('unknown', detail), { formatFailed: true });

// The provider failed after its reply had begun. A passing failure (5xx) is asked again by openaiText(): the retry in openaiStream() covers
// only a reply that has not begun.
function brokenReply({ error, status }) {
    const code = SynnousEngine.classifyHttpError(status || 0, { error: { message: error } });
    return Object.assign(new ApiError(code, error), { broken: code === 'server' });
}

// Yields text deltas. `onFinish(reason)` is called with the stream's finish_reason
// ('stop', 'length', ...), so a truncated reply is reported, not thrown.
// `effort` ('low', 'medium', 'high') is how hard a thinking model works on this step (SynnousEngine.modelParams).
// `schema` ({ name, schema }) asks for strict JSON output where the model supports it.
// `model` overrides the model from Settings (Critique mode's critic speaks through its own). On OpenRouter `standIn`
// answers when it cannot: a council seat's own, else the tier's for that model. `onModel(id)` is told which one answers.
// Every request is bounded: it is abandoned with ApiError('timeout') when nothing arrives for
// CONFIG.REQUEST_IDLE_TIMEOUT_MS (or the provider's idleTimeoutMs; twice that at high effort) or it lasts CONFIG.REQUEST_MAX_MS in all, retried once after a 429 rate limit or a 5xx (honouring
// Retry-After), and logged once to the console with model, outcome, time and token usage.
async function* openaiStream({ messages, model: modelOverride, standIn, maxTokens, temperature, effort, schema, signal, onFinish, onModel }) {
    const provider = getProvider();
    // Paid with credits, the call goes to our own server (api/chat.mjs) and the sign-in takes the key's place
    const paid = provider === 'credits';
    const apiKey = paid ? await Auth.accessToken().catch(() => { throw new ApiError('network'); }) : getApiKey(provider);
    if (!apiKey) throw new ApiError(paid ? 'invalid_key' : 'no_key');
    const url = getUrl(provider);
    if (!url) throw new ApiError('no_address');
    // OpenAI sends nothing while a model thinks, so the longest thinking gets twice the wait (changes/105_model-settings)
    const idleMs = (CONFIG.PROVIDERS[provider].idleTimeoutMs || CONFIG.REQUEST_IDLE_TIMEOUT_MS) * (effort === 'high' ? 2 : 1);
    const model = modelOverride || getModel(provider);
    const origin = provider === 'openrouter' && /^https?:/.test(location.protocol) ? location.origin : null;
    const extraHeaders = SynnousEngine.providerHeaders(provider, { title: CONFIG.PROVIDERS[provider].title, origin });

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
        timer = setTimeout(() => { timedOut = true; controller.abort(); }, Math.min(idleMs, started + CONFIG.REQUEST_MAX_MS - Date.now()));
    };
    // An abort from the idle timer is a timeout; one from the caller stays an AbortError.
    const fail = (error, fallback) => {
        if (error.name !== 'AbortError') return error instanceof ApiError ? error : new ApiError(fallback);
        return timedOut && !(signal && signal.aborted) ? new ApiError('timeout') : error;
    };
    const started = Date.now();
    let outcome = 'stopped'; // a finish_reason, an error code, or 'stopped' if the reader quit early
    let usage = null;
    let replyId = null; // the provider's own id of the reply (OpenRouter's record of it has the same)
    let answered = null; // the model that answers: a stand-in, or the asked one (often by its dated id)

    let request = {
        ...SynnousEngine.requestBody({ model, standIn: standIn || CONFIG.TIERS[getTier(provider)].standIns[model], messages, schema, maxTokens, temperature, effort }, provider),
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
            response = null; // not the last try's: whether this one was charged is not known until it answers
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
            const said = SynnousEngine.classifyHttpError(response.status, body);
            const code = paid && response.status === 413 ? 'too_large' : paid && said === 'key_limit' ? 'unknown' : said; // with credits the key is ours
            if ((code === 'rate_limit' || code === 'server') && !transientRetried) {
                transientRetried = true;
                clearTimeout(timer);
                const after = Number(response.headers.get('retry-after'));
                await sleep(Number.isFinite(after) && after > 0 ? Math.min(after, 20) * 1000 : 3000, signal);
                continue;
            }
            const retry = (response.status === 400 || response.status === 404) && attempt < 3
                && SynnousEngine.withoutRejectedParam(request, detail + ' ' + JSON.stringify(body?.error?.metadata?.raw ?? '')); // OpenRouter may say only "Provider returned error" and give the provider's words here
            if (!retry) throw new ApiError(code, detail);
            request = retry;
        }

        reader = response.body.getReader();
        const decoder = new TextDecoder('utf-8');
        const sse = SynnousEngine.createSseDecoder();
        let finished = false; // a reply without finish_reason or [DONE] was cut off in transit
        let unformatted = false; // thrown only at the stream's end, so the billed usage is still counted
        while (true) {
            arm();
            let chunk;
            try {
                chunk = await reader.read();
            } catch (error) {
                // Only the end of the stream was lost, not the reply: asking again would pay for it twice
                if (!finished || signal?.aborted) throw fail(error, 'network');
                chunk = { done: true };
            }
            const events = chunk.done
                ? [...sse.push(decoder.decode()), ...sse.flush()]
                : sse.push(decoder.decode(chunk.value, { stream: true }));
            let done = false;
            for (const event of events) {
                if (event.id) replyId = event.id;
                if (event.error) {
                    const format = 'response_format' in request && /schema/i.test(event.error + ' ' + (event.raw || ''));
                    throw format ? formatFailure(event.error) : brokenReply(event);
                }
                if (event.model) {
                    answered = event.model;
                    if (onModel) onModel(answered);
                }
                if (event.usage) usage = event.usage;
                if (event.delta) yield event.delta;
                if (event.finish) {
                    finished = true;
                    outcome = event.finish;
                    if (event.finish === 'schema_enforcement_failed' && 'response_format' in request) unformatted = true;
                    else if (onFinish) onFinish(event.finish);
                }
                if (event.done) { done = true; break; }
            }
            if (done || chunk.done) {
                if (!done && !finished) throw new ApiError('network');
                if (unformatted) throw formatFailure('schema_enforcement_failed');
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
        console.info('[synnous] api', {
            provider, model: request.model, answered, outcome, ms: Date.now() - started,
            call: response?.headers.get('Synnous-Call') ?? null, // with credits: its row in credit_calls and in the server's log (change 127)
            reply_id: replyId,
            prompt_tokens: usage ? usage.prompt_tokens : null,
            completion_tokens: usage ? usage.completion_tokens : null,
            cached_tokens: usage && usage.prompt_tokens_details ? usage.prompt_tokens_details.cached_tokens : null,
            cost: usage && usage.cost !== undefined ? usage.cost : null, // OpenRouter and credits only, in USD
        });
        if (paid && typeof usage?.cost === 'number') Credits.spend(usage.cost);
        // Our server reads a reply to its end and charges it even when the page lost it, before its first word too: then no price came here
        reportUsage(signal, usage !== null || (paid && response?.ok !== false), usage && usage.cost, provider);
    }
}

// Tells the page what a billed request cost, for the run's cost line (the synnous:usage event,
// counted in app.js): `cost` in US dollars, or null when the request was billed but no price came
// with it. A request that reported no usage (it failed, or was cancelled) is not counted.
function reportUsage(signal, billed, cost, provider) {
    if (!billed) return;
    window.dispatchEvent(new CustomEvent('synnous:usage', { detail: { signal, provider, cost: typeof cost === 'number' ? cost : null } }));
}

// A reply that broke off at the provider is asked once more; one that failed its format, once more without one: the prompts spell out the JSON and every reply is checked.
async function openaiText(request) {
    const read = async (sent) => {
        let text = '';
        for await (const delta of openaiStream(sent)) {
            text += delta;
            sent.onText?.(text);
        }
        return text;
    };
    try {
        return await read(request);
    } catch (error) {
        if (!error.formatFailed && !error.broken) throw error;
        return read(error.broken ? request : { ...request, schema: undefined });
    }
}

// The one rule for a second try (change 124), for every step of every mode: one request by `seat`'s model, asked once more
// when the reply cannot be read or was cut off, or the request fails in passing (SynnousEngine.critiqueSurvives); twice
// the budget and less thinking after a cut-off. A 429 or a 5xx gets no second try here, openaiStream() has already waited
// and retried it (change 69); `last` asks again all the same, for the last call of a paid run (change 116).
// Returns the parsed reply (a cut-off one stands if the retry fails), or null after two failures; with `rethrow`,
// a last failure that is an API error is thrown instead, so the caller can say why (change 71). Any other error is thrown.
// `budget`: a step that needs more than the usual room. `onModel`, `onFinish`: as in openaiStream().
async function askTwice({ messages, temperature, effort, schema, parse, rethrow = false, last = false, budget, onModel, onFinish }, { seat, lang }, signal) {
    let maxTokens = budget || SynnousEngine.planCritique(lang).maxTokens;
    let cutOff = null; // a reply that parsed but ended at the token limit
    let lastError = null;
    for (let attempt = 0; attempt < 2; attempt++) {
        let truncated = false;
        try {
            const text = await openaiText({
                messages, model: seat.model, standIn: seat.standIn, temperature, effort, maxTokens, schema, signal, onModel,
                onFinish: (reason) => { truncated = reason === 'length'; onFinish?.(reason); },
            });
            const reply = parse(text);
            if (truncated && attempt === 0) { cutOff = reply; maxTokens *= 2; effort = SynnousEngine.lowerEffort(effort); continue; }
            return reply;
        } catch (error) {
            if (cutOff && error.name !== 'AbortError' && !signal?.aborted) return cutOff; // the retry failed: the cut-off reply stands
            if (!SynnousEngine.critiqueSurvives(error)) throw error;
            lastError = error;
            if (!last && (error.code === 'rate_limit' || error.code === 'server')) break;
            if (truncated) { maxTokens *= 2; effort = SynnousEngine.lowerEffort(effort); } // cut off: once more with room to finish
        }
    }
    if (cutOff) return cutOff;
    if (rethrow && lastError instanceof ApiError) throw lastError;
    return null;
}

// In `lang`, the run's language, so a run's error box matches the run after a language switch (change 71).
function errorMessage(error, lang = currentLang, provider = getProvider()) {
    if (error instanceof ApiError) {
        // Error texts name the provider ("{provider}") and, for a server on this computer, its address.
        // With credits some errors mean something else (there is no key, and we sell the credit): error_credits_<code>.
        const { name, storage } = CONFIG.PROVIDERS[provider];
        const url = storage.address && getUrl(provider);
        const base = ((provider === 'credits' && tr('error_credits_' + error.code, lang)) || tr('error_' + error.code, lang))
            .replace('{provider}', name)
            .replace('{address}', url ? new URL(url).origin : '');
        return error.code === 'unknown' && error.detail ? `${base} ${error.detail}` : base;
    }
    return error.message || tr('error_unknown', lang);
}
