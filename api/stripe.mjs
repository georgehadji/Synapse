// Stripe's webhook (changes/109_credit-packs): check the signature, then add or take back credits.
// Anything but a 2xx makes Stripe send the event again, so a failure is never answered "ok".
import { createHmac, timingSafeEqual } from 'node:crypto';
import { MICRO_PER_CREDIT, APP, secret, json, fail, rpc, account, stripe } from './_lib.mjs';

const TOLERANCE_S = 300; // Stripe's own default: an older signature is refused

// Stripe signs "<time>.<raw body>" with the endpoint's secret; the header may carry several signatures.
function signed(header, body, key) {
    const parts = header.split(',').map((p) => p.split('='));
    const time = parts.find(([k]) => k === 't')?.[1];
    if (!(Math.abs(Date.now() / 1000 - Number(time)) <= TOLERANCE_S)) return false; // a time that is no number too
    const expected = createHmac('sha256', key).update(`${time}.${body}`).digest();
    return parts.some(([k, v]) => {
        if (k !== 'v1') return false;
        const given = Buffer.from(v || '', 'hex');
        return given.length === expected.length && timingSafeEqual(given, expected);
    });
}

async function purchase(session, live) {
    const user = session.client_reference_id;
    const credits = Number(session.metadata?.credits);
    if (session.mode !== 'payment' || session.payment_status !== 'paid') return; // a delayed payment comes later
    if (!user || !Number.isInteger(credits) || credits <= 0) return; // not a checkout of ours
    // Test cards cost nothing: they buy credits only for a tester.
    if (!live && !(await account(user)).tester) {
        console.error('test purchase by a non-tester ignored', session.id);
        return;
    }
    await rpc('credit_purchase', {
        p_user: user, p_amount: credits * MICRO_PER_CREDIT, p_ref: session.id, p_payment: session.payment_intent,
    });
}

// Money given back: refunds and lost disputes, which Stripe counts apart. The event only says which charge
// to look at; the totals are read from Stripe, so the order and number of events do not matter.
async function takeBack(chargeId) {
    const id = encodeURIComponent(chargeId);
    const charge = await stripe(`charges/${id}`);
    const disputes = charge.disputed ? (await stripe(`disputes?charge=${id}&limit=100`)).data : [];
    const lost = disputes.filter((d) => d.status === 'lost').reduce((sum, d) => sum + d.amount, 0);
    try {
        await rpc('credit_reverse', { p_payment: charge.payment_intent, p_returned: charge.amount_refunded + lost, p_total: charge.amount });
    } catch (error) {
        // SY404, no such purchase: ours may still be on its way, so Stripe must try again; another product's never comes.
        if (error.code !== 'SY404' || charge.metadata?.app === APP) throw error;
    }
}

export async function POST(request) {
    let key;
    try { key = secret('STRIPE_WEBHOOK_SECRET'); } catch (error) {
        console.error(error.message);
        return fail(503, 'unavailable');
    }
    const body = await request.text();
    if (!signed(request.headers.get('stripe-signature') || '', body, key)) return fail(400, 'bad_signature');

    try {
        const event = JSON.parse(body);
        const object = event.data.object;
        switch (event.type) {
            case 'checkout.session.completed':
            case 'checkout.session.async_payment_succeeded':
                await purchase(object, event.livemode);
                break;
            case 'charge.refunded':
                await takeBack(object.id);
                break;
            case 'charge.dispute.closed':
                if (object.status === 'lost') await takeBack(object.charge);
                break;
        }
        return json(200, { received: true });
    } catch (error) {
        console.error(error.message);
        return fail(error.code === 'SY404' ? 409 : 500, 'retry');
    }
}
