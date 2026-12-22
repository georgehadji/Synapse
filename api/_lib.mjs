// Shared by the server functions (changes/109_credit-packs). Vercel makes no function of a file that
// starts with "_". The one home of the credit packs and of the model prices: the page asks for them.

export const SUPABASE_URL = 'https://odlqbpxqtqfwggpvcids.supabase.co'; // tests keep it equal to CONFIG.AUTH.url

export const MICRO_PER_CREDIT = 1000; // money is counted in millionths of a US dollar; 1 credit = $0.001

// Price in euro cents (VAT included) and the credits it buys.
export const PACKS = {
    small: { cents: 500, credits: 2500 },
    medium: { cents: 1000, credits: 5500 },
    large: { cents: 2500, credits: 15000 },
};

// OpenRouter's price in US dollars per million tokens, [input, output]. Only these models are served.
// Used to size a hold; a call is charged the cost OpenRouter reports for it.
export const PRICES = {
    'anthropic/claude-sonnet-5.6': [2, 10],
    'anthropic/claude-opus-5.6': [4, 20],
    'google/gemini-4-hydrogen': [1.5, 7.5],
    'google/gemini-4-neon': [3, 15],
    'openai/gpt-6.2-sol': [2, 10],
    'openai/gpt-6.3-astra': [8, 40],
    'anthropic/claude-sonnet-5.5': [2, 10],
    'openai/gpt-6.1-sol': [2, 10],
};

export const creditsOpen = () => process.env.CREDITS_OPEN === 'true'; // until then only tester accounts may buy

// A secret from Vercel's settings. A missing one stops the request before anything is spent.
export function secret(name) {
    const value = process.env[name];
    if (!value) throw new Error(`missing setting ${name}`);
    return value;
}

export const json = (status, body) =>
    new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

export const fail = (status, code, message = code) => json(status, { error: { code, message } });

// The signed-in person behind a request's token ({ id, email }), or null. Throws when Supabase cannot answer.
export async function person(request) {
    const token = /^Bearer (\S+)$/.exec(request.headers.get('authorization') || '')?.[1];
    if (!token) return null;
    const response = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
        headers: { apikey: secret('SUPABASE_SECRET_KEY'), Authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(10000),
    });
    if (response.status === 401 || response.status === 403) return null;
    if (!response.ok) throw new Error(`sign-in check: HTTP ${response.status}`);
    const user = await response.json();
    return user?.id ? { id: user.id, email: user.email } : null;
}

// One call to Supabase's REST API as the server. A failure carries the database's error code in `code`.
async function database(path, body) {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
        method: body ? 'POST' : 'GET',
        headers: { apikey: secret('SUPABASE_SECRET_KEY'), 'Content-Type': 'application/json' },
        body: body && JSON.stringify(body),
        signal: AbortSignal.timeout(5000), // api/chat.mjs counts on this for its time budget
    });
    const text = await response.text();
    const data = text ? JSON.parse(text) : null;
    if (!response.ok) throw Object.assign(new Error(data?.message || `database: HTTP ${response.status}`), { code: data?.code });
    return data;
}

export const rpc = (name, args) => database(`rpc/${name}`, args);

// Marks our payments, for a Stripe account that sells other things too.
export const APP = 'synnous';

// One call to Stripe: a GET, or a POST when `form` (the fields) is given.
export async function stripe(path, form) {
    const response = await fetch(`https://api.stripe.com/v1/${path}`, {
        method: form ? 'POST' : 'GET',
        headers: { Authorization: `Bearer ${secret('STRIPE_SECRET_KEY')}`, 'Stripe-Version': '2025-03-31.basil' },
        body: form && new URLSearchParams(form),
        signal: AbortSignal.timeout(15000),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(`stripe: ${data.error?.message || response.status}`);
    return data;
}

// The person's account row; a person who never bought or was marked has none.
export async function account(userId) {
    const rows = await database(`credit_accounts?select=balance,tester&user_id=eq.${encodeURIComponent(userId)}`);
    return rows[0] || { balance: 0, tester: false };
}

// Whether some of a person's calls are not charged yet. Older ones belong to a function that died (credit_hold).
export async function settling(userId) {
    const since = new Date(Date.now() - 10 * 60 * 1000).toISOString();
    const rows = await database(`credit_calls?select=id&cost=is.null&limit=1&user_id=eq.${encodeURIComponent(userId)}&created_at=gt.${since}`);
    return rows.length > 0;
}
