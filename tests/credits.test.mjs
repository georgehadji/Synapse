// Run: node tests/credits.test.mjs
// The server functions of credit packs, with Supabase, OpenRouter and Stripe faked: no network, no money.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { SUPABASE_URL, PACKS, PRICES, MICRO_PER_CREDIT } from '../api/_lib.mjs';
import * as chat from '../api/chat.mjs';
import * as credits from '../api/credits.mjs';
import * as stripe from '../api/stripe.mjs';

const SITE = 'https://synnous.test';
const SONNET = 'anthropic/claude-sonnet-5.6';

let world; // what the fakes answer
let seen; // what the functions sent out

const reply = (status, body) => new Response(typeof body === 'string' ? body : JSON.stringify(body), { status });
const sse = (...events) => events.map((e) => `data: ${typeof e === 'string' ? e : JSON.stringify(e)}\n\n`).join('');

// A stream that gives `chunks` one at a time, then ends or breaks.
const stream = (chunks, broken = null) => new ReadableStream({
    pull(controller) {
        if (chunks.length) controller.enqueue(new TextEncoder().encode(chunks.shift()));
        else if (broken) controller.error(broken);
        else controller.close();
    },
});

globalThis.setTimeout = (work) => setImmediate(work); // the pauses between tries

globalThis.fetch = async (url, init = {}) => {
    seen.push({ url: String(url), init });
    if (url === `${SUPABASE_URL}/auth/v1/user`) {
        return init.headers.Authorization === 'Bearer good' ? reply(200, world.user) : reply(401, {});
    }
    if (url.startsWith(`${SUPABASE_URL}/rest/v1/rpc/`)) {
        const name = url.split('/rpc/')[1];
        const code = Array.isArray(world.rpcError[name]) ? world.rpcError[name].shift() : world.rpcError[name];
        if (code) return reply(400, { code, message: code });
        return reply(200, name === 'credit_hold' ? '"call-1"' : '');
    }
    if (url.startsWith(`${SUPABASE_URL}/rest/v1/credit_accounts`)) return reply(200, world.account ? [world.account] : []);
    if (url.startsWith(`${SUPABASE_URL}/rest/v1/credit_calls`)) return reply(200, world.openCalls);
    if (url === 'https://openrouter.ai/api/v1/chat/completions') return world.openrouter();
    if (url.startsWith('https://openrouter.ai/api/v1/generation?id=')) {
        const cost = world.recorded.shift();
        return cost === undefined ? reply(404, { error: { code: 404 } }) : reply(200, { data: { total_cost: cost } });
    }
    if (url === 'https://api.stripe.com/v1/charges/ch_1') return reply(200, world.charge);
    if (url === 'https://api.stripe.com/v1/disputes?charge=ch_1&limit=100') return reply(200, { data: world.disputes });
    if (url === 'https://api.stripe.com/v1/checkout/sessions') return reply(200, { url: 'https://checkout.stripe.test/s1' });
    throw new Error(`unexpected request: ${url}`);
};

const rpcs = (name) => seen.filter((r) => r.url.endsWith(`/rpc/${name}`)).map((r) => JSON.parse(r.init.body));
const settled = () => rpcs('credit_settle').map((a) => a.p_cost);

beforeEach(() => {
    Object.assign(process.env, {
        OPENROUTER_API_KEY: 'or-test', SUPABASE_SECRET_KEY: 'db-test',
        STRIPE_SECRET_KEY: 'pay-test', STRIPE_WEBHOOK_SECRET: 'hook-test',
    });
    delete process.env.CREDITS_OPEN;
    seen = [];
    world = {
        user: { id: 'u1', email: 'buyer@example.test' },
        account: { balance: 5_500_000, tester: false },
        openCalls: [], // calls not charged yet
        rpcError: {}, // a function's error code, or a list: one for each call
        recorded: [], // OpenRouter's record of a reply: one price for each time it is asked, then none
        charge: { id: 'ch_1', payment_intent: 'pi_1', amount: 1000, amount_refunded: 0, disputed: false, metadata: { app: 'synnous' } },
        disputes: [],
        openrouter: () => new Response(stream([sse({ id: 'gen-1', choices: [{ delta: { content: 'Γεια' } }] }), sse({ id: 'gen-1', usage: { cost: 0.0123 } }, '[DONE]')])),
    };
});

const call = (path, { token = 'good', body, headers = {}, method = 'POST' } = {}) => new Request(SITE + path, {
    method,
    headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...headers },
    body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
});

const ask = (over = {}) => ({ model: SONNET, messages: [{ role: 'user', content: 'Hi' }], max_tokens: 4000, stream: true, ...over });
const code = async (response) => (await response.json()).error.code;

test('chat: no token or a bad one is refused before anything is spent', async () => {
    for (const token of [null, 'bad']) {
        const response = await chat.POST(call('/api/chat', { token, body: ask() }));
        assert.equal(response.status, 401);
    }
    assert.equal(rpcs('credit_hold').length, 0);
});

test('chat: an unknown model, too large a body or a malformed request is refused', async () => {
    const bad = [
        ask({ model: 'openai/gpt-7' }), ask({ model: '__proto__' }), ask({ max_tokens: 1_000_000 }), ask({ max_tokens: 0 }),
        ask({ messages: [] }), ask({ messages: [{ role: 'tool', content: 'x' }] }),
        ask({ messages: [{ role: 'user', content: [{ type: 'image_url', image_url: {} }] }] }), 'not json',
    ];
    for (const body of bad) assert.equal((await chat.POST(call('/api/chat', { body }))).status, 400, JSON.stringify(body));
    const huge = ask({ messages: [{ role: 'user', content: 'x'.repeat(1_000_001) }] });
    assert.equal((await chat.POST(call('/api/chat', { body: huge }))).status, 413);
    assert.equal(rpcs('credit_hold').length, 0);
});

test('chat: the request is rebuilt, and holds the input plus half of the longest reply', async () => {
    const body = ask({ temperature: 0.7, reasoning: { effort: 'high', max_tokens: 9 }, provider: { order: ['x'] }, plugins: [{ id: 'web' }], n: 8 });
    await (await chat.POST(call('/api/chat', { body }))).text();
    const sent = seen.find((r) => r.url.startsWith('https://openrouter.ai'));
    assert.deepEqual(JSON.parse(sent.init.body), {
        model: SONNET, messages: body.messages, max_tokens: 4000, temperature: 0.7,
        reasoning: { effort: 'high' }, stream: true, usage: { include: true },
    });
    assert.equal(sent.init.headers.Authorization, 'Bearer or-test');
    const [hold] = rpcs('credit_hold');
    const [input, output] = PRICES[SONNET];
    assert.equal(hold.p_amount, Math.ceil((Buffer.byteLength(JSON.stringify([body.messages, null])) / 3) * input + (4000 / 2) * output));
    assert.equal(hold.p_user, 'u1');
});

test('chat: a stand-in is passed on and held at the dearer price; any other list is refused', async () => {
    const neon = 'google/gemini-4-neon', hydrogen = 'google/gemini-4-hydrogen';
    const bad = [[SONNET], [SONNET, SONNET], [neon, SONNET], [SONNET, 'openai/gpt-7'], [SONNET, [neon]], [SONNET, neon, hydrogen], neon, null, {}];
    for (const models of bad) assert.equal((await chat.POST(call('/api/chat', { body: ask({ models }) }))).status, 400, JSON.stringify(models));
    assert.equal((await chat.POST(call('/api/chat', { body: ask({ model: [SONNET] }) }))).status, 400, 'a model is a text');
    assert.equal(rpcs('credit_hold').length, 0);
    const held = (model) => Math.ceil((Buffer.byteLength(JSON.stringify([ask().messages, null])) / 3) * PRICES[model][0] + (4000 / 2) * PRICES[model][1]);
    for (const [standIn, dearer] of [[neon, neon], [hydrogen, SONNET]]) {
        seen = [];
        await (await chat.POST(call('/api/chat', { body: ask({ models: [SONNET, standIn] }) }))).text();
        const sent = JSON.parse(seen.find((r) => r.url.startsWith('https://openrouter.ai')).init.body);
        assert.deepEqual([sent.model, sent.models], [SONNET, [SONNET, standIn]]);
        assert.equal(rpcs('credit_hold')[0].p_amount, held(dearer));
        assert.deepEqual(settled(), [12300], 'the real cost is charged, whoever answered');
    }
});

test('chat: no balance and too many open calls never reach OpenRouter', async () => {
    for (const [dbCode, status, error] of [['SY402', 402, 'no_credits'], ['SY429', 429, 'too_many'], ['XX000', 503, 'unavailable']]) {
        world.rpcError.credit_hold = dbCode;
        const response = await chat.POST(call('/api/chat', { body: ask() }));
        assert.equal(response.status, status);
        assert.equal(await code(response), error);
    }
    assert.equal(seen.filter((r) => r.url.startsWith('https://openrouter.ai')).length, 0);
});

test('chat: the reply passes through unchanged and is settled once with its price', async () => {
    const text = await (await chat.POST(call('/api/chat', { body: ask() }))).text();
    assert.match(text, /Γεια/);
    assert.match(text, /\[DONE\]/);
    assert.deepEqual(settled(), [12300]);
});

test('chat: a price split across chunks is still read', async () => {
    const whole = sse({ id: 'g', usage: { cost: 0.000002 } });
    world.openrouter = () => new Response(stream([whole.slice(0, 20), whole.slice(20)]));
    await (await chat.POST(call('/api/chat', { body: ask() }))).text();
    assert.deepEqual(settled(), [2]);
});

test('chat: the person leaving does not stop the charge', async () => {
    let finished;
    const done = new Promise((resolve) => { finished = resolve; });
    const symbol = Symbol.for('@vercel/request-context');
    globalThis[symbol] = { get: () => ({ waitUntil: (promise) => promise.then(finished) }) };
    const response = await chat.POST(call('/api/chat', { body: ask() }));
    await response.body.cancel();
    await done;
    delete globalThis[symbol];
    assert.deepEqual(settled(), [12300]);
});

test('chat: a failure before the stream frees the hold', async () => {
    for (const [upstream, status] of [[402, 503], [401, 503], [429, 429], [500, 500]]) {
        seen = [];
        world.openrouter = () => reply(upstream, { error: { code: upstream, message: 'nope' } });
        assert.equal((await chat.POST(call('/api/chat', { body: ask() }))).status, status);
        assert.deepEqual(settled(), [0]);
    }
    seen = [];
    world.openrouter = () => { throw new Error('offline'); };
    assert.equal((await chat.POST(call('/api/chat', { body: ask() }))).status, 502);
    assert.deepEqual(settled(), [0]);
});

// A reply that starts and then breaks, without a price in it.
const cut = (error) => { world.openrouter = () => new Response(stream([sse({ id: 'gen-9', choices: [{ delta: { content: 'half' } }] })], error)); };
const timeout = () => new DOMException('too long', 'TimeoutError');
const asked = () => seen.filter((r) => r.url.includes('/generation?')).length;
const askAndBreak = async () => assert.rejects((await chat.POST(call('/api/chat', { body: ask() }))).text());

test('chat: a reply without a price is charged what OpenRouter has on record', async () => {
    for (const error of [timeout(), new Error('cut')]) {
        seen = [];
        cut(error);
        world.recorded = [undefined, 0.5]; // the record appears late
        await askAndBreak();
        assert.equal(asked(), 2);
        assert.deepEqual(settled(), [500000]);
    }
    assert.match(seen.find((r) => r.url.includes('/generation?')).url, /id=gen-9$/);
});

test('chat: with no price anywhere, our deadline costs the hold and any other break nothing', async () => {
    cut(timeout());
    await askAndBreak();
    assert.equal(asked(), 3);
    assert.deepEqual(settled(), [rpcs('credit_hold')[0].p_amount]);
    seen = [];
    cut(new Error('cut'));
    await askAndBreak();
    assert.deepEqual(settled(), [0]);
});

test('chat: a failed settle is tried three times, a failed hold never again', async () => {
    world.rpcError.credit_settle = ['XX000', 'XX000'];
    await (await chat.POST(call('/api/chat', { body: ask() }))).text();
    assert.deepEqual(settled(), [12300, 12300, 12300]);
    seen = [];
    world.rpcError.credit_hold = 'XX000';
    assert.equal((await chat.POST(call('/api/chat', { body: ask() }))).status, 503);
    assert.equal(rpcs('credit_hold').length, 1);
});

test('chat: the deadline counts from the start of the request and leaves room to settle', async () => {
    const real = AbortSignal.timeout;
    const made = [];
    AbortSignal.timeout = (ms) => { const signal = real.call(AbortSignal, ms); made.push({ ms, signal, before: seen.length }); return signal; };
    try { await (await chat.POST(call('/api/chat', { body: ask() }))).text(); } finally { AbortSignal.timeout = real; }
    const [deadline] = made;
    assert.equal(deadline.before, 0); // before the sign-in check
    assert.equal(seen.find((r) => r.url.endsWith('/chat/completions')).init.signal, deadline.signal);
    assert.ok(deadline.ms / 1000 + 13 + 17 < chat.config.maxDuration);
});

test('chat: every answer after the hold carries the id of the call, and so do its log lines (change 127)', async () => {
    const real = console.error, lines = [];
    console.error = (...words) => lines.push(words.join(' '));
    const id = async (request = { body: ask() }) => {
        const response = await chat.POST(call('/api/chat', request));
        await response.text();
        return [response.status, response.headers.get('Synnous-Call')];
    };
    try {
        assert.deepEqual(await id(), [200, 'call-1']);
        world.openrouter = () => { throw new Error('connection reset'); };
        assert.deepEqual(await id(), [502, 'call-1']);
        for (const [theirs, ours] of [[402, 503], [400, 400], [500, 500]]) {
            world.openrouter = () => reply(theirs, { error: { message: 'no' } });
            assert.deepEqual(await id(), [ours, 'call-1']);
        }
        world.openrouter = () => new Response('', { status: 520 });
        assert.deepEqual(await id(), [520, 'call-1'], 'an answer with no words');
        assert.deepEqual(await id({ token: 'bad', body: ask() }), [401, null], 'no call yet');
        world.rpcError.credit_hold = 'SY402';
        assert.deepEqual(await id(), [402, null], 'no credits, no call');
    } finally { console.error = real; }
    assert.deepEqual(lines, ['openrouter call-1 connection reset', 'openrouter refused us call-1 402 no'], 'and nothing of the question');
});

test('chat: a call we may have paid for is logged as MONEY:', async () => {
    const real = console.error, lines = [];
    console.error = (...words) => lines.push(words.join(' '));
    try {
        world.rpcError.credit_settle = 'XX000';
        await (await chat.POST(call('/api/chat', { body: ask() }))).text();
        await new Promise((resolve) => setTimeout(resolve));
        world.rpcError = {};
        world.openrouter = () => new Response(stream([sse({ id: 'gen-1', choices: [] }, '[DONE]')]));
        await (await chat.POST(call('/api/chat', { body: ask() }))).text();
    } finally { console.error = real; }
    assert.equal(lines.length, 2);
    assert.match(lines[0], /^MONEY: settle failed call-1 12300/);
    assert.match(lines[1], /^MONEY: no price found call-1 gen-1/);
});

test('chat: a missing secret stops the call before any spending', async () => {
    delete process.env.OPENROUTER_API_KEY;
    assert.equal((await chat.POST(call('/api/chat', { body: ask() }))).status, 503);
    assert.equal(seen.length, 0);
});

test('credits: without its secrets nothing is offered before opening; after it that is a failure', async () => {
    delete process.env.STRIPE_WEBHOOK_SECRET;
    const get = () => credits.GET(call('/api/credits', { method: 'GET' }));
    world.account = { balance: 1000, tester: true };
    assert.deepEqual(await (await get()).json(), { open: false });
    assert.equal(seen.length, 0);
    process.env.CREDITS_OPEN = 'true';
    delete process.env.SUPABASE_SECRET_KEY;
    assert.equal((await get()).status, 503, 'the page then warns that unused credits may be lost');
});

test('credits: closed to everyone but testers', async () => {
    const get = () => credits.GET(call('/api/credits', { method: 'GET' }));
    assert.deepEqual(await (await get()).json(), { open: false });
    assert.equal((await credits.POST(call('/api/credits', { body: { pack: 'small' } }))).status, 403);
    world.account = { balance: 5_499_999, tester: true };
    const open = await (await get()).json();
    assert.equal(open.balance, 5499); // rounded down
    assert.equal(open.settling, false);
    world.openCalls = [{ id: 'c1' }];
    assert.equal((await (await get()).json()).settling, true, 'the page asks again: the balance will still go down');
    const asked = new URL(seen.at(-1).url).searchParams;
    assert.deepEqual([asked.get('user_id'), asked.get('cost')], ['eq.u1', 'is.null']);
    assert.match(asked.get('created_at'), /^gt\./, 'not one left by a function that died');
    assert.deepEqual(open.packs.map((p) => p.id), Object.keys(PACKS));
    world.account = null;
    process.env.CREDITS_OPEN = 'true';
    assert.equal((await (await get()).json()).balance, 0);
});

test('credits: a pack opens a Stripe checkout at the server’s price', async () => {
    world.account = { balance: 0, tester: true };
    const response = await credits.POST(call('/api/credits', { body: { pack: 'medium', cents: 1 } }));
    assert.deepEqual(await response.json(), { url: 'https://checkout.stripe.test/s1' });
    const sent = seen.find((r) => r.url.startsWith('https://api.stripe.com')).init.body;
    assert.equal(sent.get('line_items[0][price_data][unit_amount]'), '1000');
    assert.equal(sent.get('metadata[credits]'), '5500');
    assert.equal(sent.get('client_reference_id'), 'u1');
    assert.equal(sent.get('managed_payments[enabled]'), 'true');
    assert.equal(sent.get('payment_intent_data[metadata][app]'), 'synnous');
    assert.equal(sent.get('success_url'), `${SITE}/?credits=done`);
    for (const pack of ['huge', '__proto__', undefined]) {
        assert.equal((await credits.POST(call('/api/credits', { body: { pack } }))).status, 400);
    }
});

const hook = (event, { key = 'hook-test', age = 0, change = (b) => b, time = Math.floor(Date.now() / 1000) - age } = {}) => {
    const body = JSON.stringify(event);
    const v1 = createHmac('sha256', key).update(`${time}.${body}`).digest('hex');
    return stripe.POST(call('/api/stripe', { token: null, body: change(body), headers: { 'stripe-signature': `t=${time},v1=${v1}` } }));
};

const paid = (over = {}, live = true) => ({
    type: 'checkout.session.completed',
    livemode: live,
    data: { object: { id: 'cs_1', mode: 'payment', payment_status: 'paid', payment_intent: 'pi_1', client_reference_id: 'u1', metadata: { credits: '5500' }, ...over } },
});

test('webhook: a wrong, old or missing signature, or a changed body, is refused', async () => {
    assert.equal((await hook(paid(), { key: 'other' })).status, 400);
    assert.equal((await hook(paid(), { age: 301 })).status, 400);
    for (const time of ['soon', '', 'NaN']) assert.equal((await hook(paid(), { time })).status, 400, `time "${time}"`);
    assert.equal((await hook(paid(), { change: (b) => b.replace('5500', '9999') })).status, 400);
    assert.equal((await stripe.POST(call('/api/stripe', { token: null, body: paid() }))).status, 400);
    assert.equal(seen.length, 0);
});

test('webhook: a paid checkout adds its credits, named by the session so a repeat cannot add twice', async () => {
    assert.equal((await hook(paid())).status, 200);
    assert.equal((await hook({ ...paid(), type: 'checkout.session.async_payment_succeeded' })).status, 200);
    const calls = rpcs('credit_purchase');
    assert.equal(calls.length, 2);
    assert.deepEqual(calls[0], { p_user: 'u1', p_amount: 5_500_000, p_ref: 'cs_1', p_payment: 'pi_1' });
    assert.deepEqual(calls[1], calls[0]);
});

test('webhook: nothing for an unpaid or foreign checkout', async () => {
    for (const over of [{ payment_status: 'unpaid' }, { mode: 'subscription' }, { client_reference_id: null }, { metadata: {} }]) {
        assert.equal((await hook(paid(over))).status, 200);
    }
    assert.equal(rpcs('credit_purchase').length, 0);
});

test('webhook: test money counts only for a tester', async () => {
    await hook(paid({}, false));
    assert.equal(rpcs('credit_purchase').length, 0);
    world.account = { balance: 0, tester: true };
    await hook(paid({}, false));
    assert.equal(rpcs('credit_purchase').length, 1);
});

const refund = { type: 'charge.refunded', livemode: true, data: { object: { id: 'ch_1' } } };
const dispute = (status) => ({ type: 'charge.dispute.closed', livemode: true, data: { object: { charge: 'ch_1', status } } });

test('webhook: refunds and lost disputes are added up from Stripe, in either order', async () => {
    const returned = () => rpcs('credit_reverse').map((a) => a.p_returned);
    world.charge.amount_refunded = 250;
    await hook(refund);
    Object.assign(world.charge, { disputed: true });
    world.disputes = [{ status: 'lost', amount: 300 }, { status: 'won', amount: 400 }];
    await hook(dispute('lost'));
    world.charge.amount_refunded = 700;
    await hook(refund);
    assert.deepEqual(returned(), [250, 550, 1000]);
    assert.deepEqual(rpcs('credit_reverse')[0], { p_payment: 'pi_1', p_returned: 250, p_total: 1000 });
    seen = [];
    await hook(dispute('won'));
    assert.equal(seen.length, 0);
});

test('webhook: a refund of an unknown purchase is tried again only if the payment is ours', async () => {
    world.rpcError.credit_reverse = 'SY404';
    assert.equal((await hook(refund)).status, 409);
    world.charge.metadata = {};
    assert.equal((await hook(refund)).status, 200);
    world.rpcError.credit_reverse = 'XX000';
    assert.equal((await hook(refund)).status, 500);
});

test('webhook: a failure is never answered ok, so Stripe sends it again', async () => {
    world.rpcError.credit_purchase = 'XX000';
    assert.equal((await hook(paid())).status, 500);
    delete process.env.STRIPE_SECRET_KEY;
    assert.equal((await hook(refund)).status, 500);
});

test('the page and the server agree: a price for every model in CONFIG.TIERS, one Supabase project, one worth of a credit', () => {
    const config = runInNewContext(readFileSync(new URL('../config.js', import.meta.url), 'utf8') + ';CONFIG', {});
    const used = JSON.stringify(config.TIERS).match(/[a-z]+\/[a-z0-9.-]+/g);
    for (const model of used) assert.ok(PRICES[model], model);
    assert.equal(config.AUTH.url, SUPABASE_URL);
    assert.equal(config.PROVIDERS.credits.perDollar * MICRO_PER_CREDIT, 1e6);
});

test('no server file holds a secret', () => {
    const dir = new URL('../api/', import.meta.url);
    for (const file of readdirSync(dir)) {
        assert.doesNotMatch(readFileSync(new URL(file, dir), 'utf8'), /sk_(live|test)_\w{8}|whsec_\w{8}|sb_secret_[\w-]{8}|sk-[\w-]{20}/, file);
    }
});
