/* ============================================
   SYNNOUS connect: a key from the person's own OpenRouter account, without copying one (changes/142_connect-openrouter).
   OpenRouter's way for apps, OAuth with PKCE: https://openrouter.ai/docs/guides/overview/auth/oauth
   A classic script: it shares the global scope with the other scripts (see index.html for the order). It stands before
   auth.js: a return from OpenRouter carries ?code= as a sign-in does, and must be out of the address when auth.js reads it.
   The button and what is said are in modals.js.
   ============================================ */

const Connect = (() => {
    const KEY = 'synapse_connect'; // in this tab only (sessionStorage)
    const WAIT_MS = 60 * 60 * 1000; // time to make an account there first
    const { connect } = CONFIG.PROVIDERS.openrouter;

    // { secret, state, user, at } of the try that is open; once OpenRouter answered also `code`, '' when it gave none.
    function read() {
        try { return JSON.parse(sessionStorage.getItem(KEY)); } catch (err) { return null; }
    }
    const keep = record => sessionStorage.setItem(KEY, JSON.stringify(record));
    const base64url = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    const random = () => base64url(crypto.getRandomValues(new Uint8Array(32)));

    let told = false; // a return comes with a page load, so it is told once in each

    // A return from OpenRouter, known by our own mark in the address or by the state we sent. Any other is left to auth.js.
    // It waits in the tab until the person is known, also over a reload.
    const params = new URLSearchParams(location.search), open = read();
    const ours = Boolean(open) && params.get('state') === open.state;
    if (params.has('connect') || ours) {
        // Without a code nobody approved, and OpenRouter sends no state either. A code with another state is not for us.
        try { keep({ ...open, code: ours ? params.get('code') || '' : '' }); } catch (err) { /* storage blocked: nothing was begun here */ }
        for (const name of ['connect', 'code', 'state', 'error', 'error_description']) params.delete(name);
        const rest = params.toString();
        history.replaceState(null, '', location.pathname + (rest ? '?' + rest : '') + location.hash);
    }

    return {
        // A file has no address to come back to, and a page without a secure connection no crypto.subtle.
        available: /^https?:$/.test(location.protocol) && Boolean(globalThis.crypto?.subtle),
        // The page where the person approves. Throws when the tab cannot keep the secret.
        async page(user) {
            const secret = random(), state = random();
            const challenge = base64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret)));
            keep({ secret, state, user, at: Date.now() });
            return connect.page + '?' + new URLSearchParams({
                callback_url: location.origin + location.pathname + '?connect=openrouter',
                code_challenge: challenge, code_challenge_method: 'S256', state,
                key_label: connect.label, limit: connect.limit,
            });
        },
        // What came back, told once: { code, secret }, with an empty code when it is worth nothing to `user`, and no secret when
        // no try was open here. `waits` instead while the sign-in service does not say who this is. Null when nothing came back.
        take(user) {
            const back = read();
            if (told || back?.code === undefined) return null;
            if (awaitsAccount(back.user)) return { waits: true };
            told = true;
            const good = back.user === user && Date.now() - back.at < WAIT_MS;
            if (good && back.code) keep({ ...back, code: '' }); // a reload before the key is here finds a try that failed
            else sessionStorage.removeItem(KEY);
            return { code: good ? back.code : '', secret: back.secret };
        },
        // The key for that code. Throws when there is none.
        async key({ code, secret }) {
            try { return await this.exchange(code, secret); }
            finally { if (read()?.secret === secret) sessionStorage.removeItem(KEY); } // not the record of a newer try
        },
        async exchange(code, secret) {
            const response = await fetch(connect.keys, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ code, code_verifier: secret, code_challenge_method: 'S256' }),
                signal: AbortSignal.timeout(20000),
            });
            const key = response.ok ? (await response.json()).key : null;
            if (typeof key !== 'string' || !key.trim()) throw new Error(`connect: HTTP ${response.status}`);
            return key.trim();
        },
    };
})();
