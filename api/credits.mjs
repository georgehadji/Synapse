// The balance and the packs (GET), and a Stripe Checkout address for one pack (POST { pack })
// (changes/109_credit-packs).
import { PACKS, MICRO_PER_CREDIT, APP, creditsOpen, json, fail, person, account, settling, stripe } from './_lib.mjs';

// Before opening, and in a copy of the site without the secrets, there is nothing to offer: the page then says nothing
// of credits. Once open, a missing secret is a failure like any other.
const SECRETS = ['OPENROUTER_API_KEY', 'SUPABASE_SECRET_KEY', 'STRIPE_SECRET_KEY', 'STRIPE_WEBHOOK_SECRET'];
const notSetUp = () => !creditsOpen() && !SECRETS.every((name) => process.env[name]);

export async function GET(request) {
    try {
        if (notSetUp()) return json(200, { open: false });
        const user = await person(request);
        if (!user) return fail(401, 'sign_in');
        const row = await account(user.id);
        if (!creditsOpen() && !row.tester) return json(200, { open: false });
        return json(200, {
            open: true,
            balance: Math.floor(row.balance / MICRO_PER_CREDIT),
            settling: await settling(user.id), // the balance will still go down
            packs: Object.entries(PACKS).map(([id, pack]) => ({ id, ...pack })),
        });
    } catch (error) {
        console.error(error.message);
        return fail(503, 'unavailable');
    }
}

export async function POST(request) {
    try {
        const user = await person(request);
        if (!user) return fail(401, 'sign_in');
        const id = (await request.json().catch(() => null))?.pack;
        if (!Object.hasOwn(PACKS, id)) return fail(400, 'bad_request');
        if (!creditsOpen() && !(await account(user.id)).tester) return fail(403, 'closed');

        const { cents, credits } = PACKS[id];
        const origin = new URL(request.url).origin;
        const item = 'line_items[0][price_data]';
        const session = await stripe('checkout/sessions', {
            mode: 'payment',
            'managed_payments[enabled]': 'true', // Stripe is the seller of record
            'line_items[0][quantity]': '1',
            [`${item}[currency]`]: 'eur',
            [`${item}[unit_amount]`]: String(cents),
            [`${item}[tax_behavior]`]: 'inclusive',
            [`${item}[product_data][name]`]: `Synnous: ${credits} credits`,
            [`${item}[product_data][tax_code]`]: 'txcd_10105001',
            client_reference_id: user.id,
            'metadata[credits]': String(credits),
            'payment_intent_data[metadata][app]': APP, // Stripe copies it to the charge (api/stripe.mjs)
            ...(user.email ? { customer_email: user.email } : {}),
            success_url: `${origin}/?credits=done`,
            cancel_url: `${origin}/?credits=cancel`,
        });
        if (!session.url) throw new Error('checkout: no address');
        return json(200, { url: session.url });
    } catch (error) {
        console.error(error.message);
        return fail(503, 'unavailable');
    }
}
