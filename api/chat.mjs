// A model call paid with credits (changes/109_credit-packs): check the person, hold credits, stream
// OpenRouter's reply through unchanged, then settle with the cost it reports. No text is stored or logged.
import { PRICES, secret, fail, person, rpc } from './_lib.mjs';

// One time budget, in seconds from the start of the request: the reply is cut at the deadline, and the
// rest is for reading its price (at most 13) and settling (at most 17) before Vercel stops the function.
export const config = { maxDuration: 300 };
const REPLY_DEADLINE_S = 265;

const OPENROUTER = 'https://openrouter.ai/api/v1';
const MAX_BODY = 1_000_000; // characters
const MAX_REPLY_TOKENS = 60000; // above the app's largest: a doubled long rewrite plus high-effort thinking

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

const textPart = (p) =>
    isObject(p) && p.type === 'text' && typeof p.text === 'string'
        ? { type: 'text', text: p.text, ...(p.cache_control?.type === 'ephemeral' ? { cache_control: { type: 'ephemeral' } } : {}) }
        : null;

function message(m) {
    if (!isObject(m) || !['system', 'user', 'assistant'].includes(m.role)) return null;
    if (typeof m.content === 'string') return { role: m.role, content: m.content };
    if (!Array.isArray(m.content) || !m.content.length) return null;
    const parts = m.content.map(textPart);
    return parts.every(Boolean) ? { role: m.role, content: parts } : null;
}

const known = (model) => typeof model === 'string' && Object.hasOwn(PRICES, model);

// The model and its stand-in (changes/111_stand-in-models), as the app sends them: two models we know the price of.
const isPair = (models, model) => Array.isArray(models) && models.length === 2 && models[0] === model && models[1] !== model && known(models[1]);

// The request OpenRouter gets: built from known fields only, never forwarded. Null when it is not one the app sends.
function upstreamRequest(body) {
    if (!isObject(body) || !known(body.model)) return null;
    if (body.models !== undefined && !isPair(body.models, body.model)) return null;
    const messages = Array.isArray(body.messages) && body.messages.length <= 50 ? body.messages.map(message) : [];
    if (!messages.length || !messages.every(Boolean)) return null;
    const { max_tokens: max, temperature, reasoning, response_format: format } = body;
    if (!Number.isInteger(max) || max < 1 || max > MAX_REPLY_TOKENS) return null;
    return {
        model: body.model,
        ...(body.models ? { models: body.models } : {}),
        messages,
        max_tokens: max,
        ...(typeof temperature === 'number' && temperature >= 0 && temperature <= 2 ? { temperature } : {}),
        ...(['low', 'medium', 'high'].includes(reasoning?.effort) ? { reasoning: { effort: reasoning.effort } } : {}),
        ...(format?.type === 'json_schema' && isObject(format.json_schema?.schema)
            ? {
                response_format: {
                    type: 'json_schema',
                    json_schema: { name: String(format.json_schema.name), strict: true, schema: format.json_schema.schema },
                },
            }
            : {}),
        stream: true,
        usage: { include: true },
    };
}

// Millionths of a dollar to set aside: the input (about 3 bytes a token) and half of the longest
// reply, at the dearer model's price. The whole reply limit would turn away people who can easily pay.
function holdFor(sent) {
    const bytes = Buffer.byteLength(JSON.stringify([sent.messages, sent.response_format ?? null]));
    return Math.max(...(sent.models ?? [sent.model]).map((model) => {
        const [input, output] = PRICES[model];
        return Math.ceil((bytes / 3) * input + (sent.max_tokens / 2) * output);
    }));
}

// Up to three tries. Only for work that is safe to repeat: holding credits is not.
async function retry(pause, work) {
    for (let left = 2; ; left--) {
        try {
            return await work();
        } catch (error) {
            if (!left) throw error;
            await new Promise((resolve) => setTimeout(resolve, pause));
        }
    }
}

// The price of a reply that ended without one, from OpenRouter's record of it (which may appear late), or null.
async function recordedCost(id, key) {
    if (!id) return null;
    try {
        return await retry(2000, async () => {
            const response = await fetch(`${OPENROUTER}/generation?id=${encodeURIComponent(id)}`, {
                headers: { Authorization: `Bearer ${key}` },
                signal: AbortSignal.timeout(3000),
            });
            const cost = response.ok ? (await response.json()).data?.total_cost : undefined;
            if (typeof cost !== 'number') throw new Error(`HTTP ${response.status}`);
            return cost;
        });
    } catch {
        return null;
    }
}

const micro = (dollars) => Math.ceil(dollars * 1e6);

// A settle that fails leaves the hold open; the database releases it after 10 minutes.
// Every log line that starts with MONEY: is a call we may have paid for ourselves.
async function settle(call, cost) {
    try {
        await retry(1000, () => rpc('credit_settle', { p_call: call, p_cost: cost }));
    } catch (error) {
        console.error('MONEY: settle failed', call, cost, error.message);
    }
}

// Passes the reply on and settles when it ends. It keeps reading when the person leaves: the model
// is billed either way, and the price is only in the last lines.
function relay(upstream, { call, held, key }) {
    let sink = null;
    const stream = new ReadableStream({
        start: (controller) => { sink = controller; },
        cancel: () => { sink = null; },
    });
    const done = (async () => {
        const decoder = new TextDecoder();
        let rest = '';
        let cost = null;
        let id = '';
        let failure = null;
        const scan = (line) => {
            if (!line.startsWith('data:')) return;
            try {
                const event = JSON.parse(line.slice(5));
                id = event.id || id;
                if (typeof event.usage?.cost === 'number') cost = event.usage.cost;
            } catch { /* [DONE] and keep-alive lines */ }
        };
        try {
            for await (const chunk of upstream.body) {
                try { sink?.enqueue(chunk); } catch { sink = null; }
                const lines = (rest + decoder.decode(chunk, { stream: true })).split('\n');
                rest = lines.pop();
                lines.forEach(scan);
            }
            scan(rest);
        } catch (error) {
            failure = error;
        }
        cost ??= await recordedCost(id, key);
        if (cost === null) console.error('MONEY: no price found', call, id, failure?.message || '');
        // No price anywhere: a person can make a reply run into our deadline, so that costs what was held.
        // Any other break is not their doing.
        await settle(call, cost !== null ? micro(cost) : failure?.name === 'TimeoutError' ? held : 0);
        try {
            if (failure) sink?.error(failure);
            else sink?.close();
        } catch { /* the person left */ }
    })();
    // Vercel's waitUntil, without its package: the function stays alive until the settle is done.
    globalThis[Symbol.for('@vercel/request-context')]?.get?.()?.waitUntil?.(done);
    return new Response(stream, { headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store' } });
}

export async function POST(request) {
    const deadline = AbortSignal.timeout(REPLY_DEADLINE_S * 1000);
    let user, key, sent;
    try {
        key = secret('OPENROUTER_API_KEY');
        user = await person(request);
        if (!user) return fail(401, 'sign_in');
        const text = await request.text();
        if (text.length > MAX_BODY) return fail(413, 'too_large');
        try { sent = upstreamRequest(JSON.parse(text)); } catch { sent = null; }
        if (!sent) return fail(400, 'bad_request');
    } catch (error) {
        console.error(error.message);
        return fail(503, 'unavailable');
    }

    const held = holdFor(sent);
    let call;
    try {
        call = await rpc('credit_hold', { p_user: user.id, p_model: sent.model, p_amount: held });
    } catch (error) {
        if (error.code === 'SY402') return fail(402, 'no_credits');
        if (error.code === 'SY429') return fail(429, 'too_many');
        console.error(error.message);
        return fail(503, 'unavailable');
    }

    // The page logs the id beside its own line, so a call can be followed from there to its row (changes/127_an-id-for-each-call).
    const answer = (response) => {
        response.headers.set('Synnous-Call', call);
        return response;
    };

    let upstream;
    try {
        upstream = await fetch(`${OPENROUTER}/chat/completions`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${key}`,
                'X-Title': 'Synnous',
                'HTTP-Referer': new URL(request.url).origin,
            },
            body: JSON.stringify(sent),
            signal: deadline,
        });
    } catch (error) {
        console.error('openrouter', call, error.message);
        await settle(call, 0);
        return answer(fail(502, 'unavailable'));
    }
    if (upstream.ok && upstream.body) return answer(relay(upstream, { call, held, key }));

    await settle(call, 0);
    const body = await upstream.json().catch(() => null);
    // Our key or our balance, not the person's: they see "try again later".
    if ([401, 402, 403].includes(upstream.status)) {
        console.error('openrouter refused us', call, upstream.status, body?.error?.message);
        return answer(fail(503, 'unavailable'));
    }
    // OpenRouter's own words, so the page can drop a parameter a model rejects (withoutRejectedParam).
    return answer(body?.error
        ? new Response(JSON.stringify({ error: body.error }), { status: upstream.status, headers: { 'Content-Type': 'application/json' } })
        : fail(upstream.status, 'unavailable'));
}
