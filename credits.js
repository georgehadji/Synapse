/* ============================================
   SYNNOUS credits: the signed-in person's balance, the packs on sale and purchases on their way
   (changes/109_credit-packs). It talks to api/credits.mjs and reads the person's own rows of credit_ledger; what it
   knows is drawn by modals.js and app.js.
   A classic script: it shares the global scope with the other scripts (see index.html for the order).
   ============================================ */

// Where a purchase waits while the person is on Stripe's page, in this tab only (sessionStorage).
const PURCHASE_KEY = 'synapse_purchase';
const PURCHASE_WAIT_MS = 60 * 60 * 1000; // after this nothing more is said of it; the credits still come

// An amount of the database, in millionths of a dollar (supabase/migrations/004_credits.sql), as credits.
function creditsFromMicro(micro) {
    return micro * CONFIG.PROVIDERS.credits.perDollar / 1e6;
}

const Credits = (() => {
    // { open, balance, settling, packs: [{ id, cents, credits }] } from the server, or null until it answered.
    // settling: some calls are not charged yet, so the balance will still go down.
    let state = null;
    // { user, after: the id of the newest purchase before this one, paid: how many paid ones are not reported yet,
    //   at: when it was last touched, back: 'done' | 'cancel' until the page has said it }, or null.
    let purchase = null;
    try { purchase = JSON.parse(sessionStorage.getItem(PURCHASE_KEY)); } catch (err) { /* blocked: this page still knows */ }
    function keep(value) {
        purchase = value;
        try {
            if (value) sessionStorage.setItem(PURCHASE_KEY, JSON.stringify(value));
            else sessionStorage.removeItem(PURCHASE_KEY);
        } catch (err) { /* see above */ }
    }

    async function ask(options) {
        const token = await Auth.accessToken();
        if (!token) throw new Error('credits: signed out');
        const response = await fetch('/api/credits', { ...options, headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(20000) });
        if (!response.ok) throw new Error(`credits: HTTP ${response.status}`);
        return response.json();
    }

    const me = () => Auth.state.user?.id;
    // Not another person's, who used this tab before, and not one waited for too long
    const current = () => Boolean(purchase?.paid) && (!purchase.user || purchase.user === me()) && Date.now() - purchase.at < PURCHASE_WAIT_MS;
    const purchases = db => db.from('credit_ledger').select('id, amount').eq('kind', 'purchase');

    return {
        get state() { return state; },
        // Reads the balance and the packs. During a run spend() keeps the balance instead: it hears of a call's price
        // before the server has charged it.
        async load() {
            state = await ask();
            return state;
        },
        // A call was paid: its price in dollars leaves the balance shown, until the next load() brings the server's own.
        spend(dollars) {
            if (state?.open) state.balance -= dollars * CONFIG.PROVIDERS.credits.perDollar;
        },
        // The address of Stripe's payment page for a pack.
        async buy(pack) {
            const [{ url }, [last]] = await Promise.all([
                ask({ method: 'POST', body: JSON.stringify({ pack: pack.id }) }),
                Auth.request(db => purchases(db).order('id', { ascending: false }).limit(1)),
            ]);
            keep(current() ? { ...purchase, at: Date.now() } : { user: me(), after: last?.id ?? 0, paid: 0, at: Date.now() });
            return url;
        },
        // Stripe sent the person back: how is 'done' (paid) or 'cancel'. The person is not known yet.
        // Without a record (another tab, storage blocked) the newest purchase of the last quarter of an hour is taken for this one.
        returned(how) {
            const at = Date.now();
            const known = purchase || { since: new Date(at - 15 * 60 * 1000).toISOString(), paid: 0 };
            keep({ ...known, at, paid: known.paid + (how === 'done' ? 1 : 0), back: how });
        },
        // That return, told once; null when there was none.
        takeReturn() {
            const how = purchase?.back ?? null;
            if (how) keep(purchase.paid ? { ...purchase, back: undefined } : null);
            return how;
        },
        // How many credits paid purchases brought, told once; 0 while Stripe has not reported any; null when none is on its way.
        async arrived() {
            if (!current()) {
                if (purchase?.paid) keep(null);
                return null;
            }
            const waiting = purchase;
            let rows = await Auth.request(db => (waiting.since ? purchases(db).gt('created_at', waiting.since) : purchases(db).gt('id', waiting.after)).order('id'));
            if (waiting.since) rows = rows.slice(-waiting.paid); // an earlier one of the same minutes was told before
            if (!rows.length) return 0;
            const left = waiting.paid - rows.length;
            keep(left > 0 ? { ...waiting, since: undefined, after: rows.at(-1).id, paid: left } : null);
            return creditsFromMicro(rows.reduce((sum, row) => sum + row.amount, 0));
        },
    };
})();
