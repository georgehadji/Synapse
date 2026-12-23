/* ============================================
   SYNNOUS auth: who is using the page (changes/94_accounts, phase B1).
   A classic script: it shares the global scope with the other scripts (see index.html for the order).
   The state machine, the rules for what the page does when the account changes, and the adapters: NullAuth
   (nobody can sign in) and the Supabase one (phase B2), which loads vendor/supabase.js only when it is needed.
   ============================================ */

// An account state: { status, user }.
//   off            accounts are not available (no setup, or the page is a file); nobody can sign in
//   loading        an adapter is working out whether a session is stored; Run and Settings wait
//   anonymous      nobody is signed in
//   authenticated  user = { id, email, photo }: the photo's address, '' for one who did not sign in with Google
const ANONYMOUS = Object.freeze({ status: 'anonymous', user: null });
const SESSION_EVENTS = ['INITIAL_SESSION', 'SIGNED_IN', 'TOKEN_REFRESHED', 'USER_UPDATED'];

// Google's profile photo of a supabase-js user, or ''. A person can write anything in their own metadata, so only
// Google's image host counts; the page policy (vercel.json) allows no other.
function googlePhoto(user) {
    const url = String(user.user_metadata?.avatar_url || '');
    return url.startsWith('https://lh3.googleusercontent.com/') ? url : '';
}

// The pure part. `event` is { type, session }: the types supabase-js sends, plus TIMEOUT (the load limit ran out).
// Returns the new state and what the page must do about it:
//   ownerChanged  another person than the page's owner is now in charge: cancel the run and reload. The first
//                 answer while `loading` only says who the owner is, so it never asks for a reload.
//   leaving       the id of a user whose keys must go from this device (a sign-out, or a switch to another user)
//   wipeAll       no session at start (or after the load limit, when nobody was signed in): every user's keys
//                 left on the device must go
// An event that changes nothing returns the same `state` object. The same user again (a repeat SIGNED_IN, a
// token refresh when a tab regains focus) changes nothing.
function nextAuthState(state, event) {
    const same = { state, ownerChanged: false, leaving: null, wipeAll: false };
    if (state.status === 'off') return same;
    if (event.type === 'TIMEOUT') return state.status === 'loading' ? { ...same, state: ANONYMOUS } : same;
    const loading = state.status === 'loading';
    const was = state.user ? state.user.id : null;
    const user = event.session && event.session.user ? { id: event.session.user.id, email: event.session.user.email || '', photo: googlePhoto(event.session.user) } : null;
    if (event.type === 'SIGNED_OUT' || (event.type === 'INITIAL_SESSION' && !user)) {
        return { state: ANONYMOUS, ownerChanged: was !== null, leaving: was, wipeAll: loading || (event.type === 'INITIAL_SESSION' && was === null) };
    }
    if (!SESSION_EVENTS.includes(event.type) || !user || was === user.id) return same;
    return { state: { status: 'authenticated', user }, ownerChanged: !loading, leaving: loading ? null : was, wipeAll: false };
}

// The account state for one adapter. An adapter is { enabled, start(emit) }: start() reports to emit() the
// events nextAuthState reads. A disabled adapter leaves the state `off`. An enabled one starts `loading` and
// gives up after `timeoutMs` (the SDK may not load): the state becomes anonymous and nothing is wiped.
function createAuth(adapter, { timeoutMs = 5000, setTimer = setTimeout, clearTimer = clearTimeout } = {}) {
    let state = { status: adapter.enabled ? 'loading' : 'off', user: null };
    let timer = null;
    let unavailable = false;
    const listeners = new Set();
    const call = name => (...args) => adapter[name](...args);
    function emit(event) {
        const result = nextAuthState(state, event);
        if (result.state === state && !result.ownerChanged && !result.wipeAll) return;
        if (event.type === 'TIMEOUT') unavailable = true;
        state = result.state;
        if (timer !== null && state.status !== 'loading') { clearTimer(timer); timer = null; }
        listeners.forEach(listen => listen(state, result));
    }
    return {
        get state() { return state; },
        // true once the adapter gave up (the SDK did not load): the Account section says sign-in is unavailable
        get unavailable() { return unavailable; },
        // listen(state, { ownerChanged, leaving, wipeAll }); returns a function that removes it.
        subscribe(listen) { listeners.add(listen); return () => listeners.delete(listen); },
        start() {
            if (!adapter.enabled) return;
            timer = setTimer(() => emit({ type: 'TIMEOUT' }), timeoutMs);
            adapter.start(emit);
        },
        // Only an enabled adapter has these (the Account section is hidden while the state is `off`).
        requestCode: call('requestCode'),
        verifyCode: call('verifyCode'),
        signInWithGoogle: call('signInWithGoogle'),
        signOut: call('signOut'),
        signOutEverywhere: call('signOutEverywhere'),
        accountInfo: call('accountInfo'),
        accessToken: call('accessToken'),
        deleteAccount: call('deleteAccount'),
        request: call('request'),
    };
}

// Accounts need a set-up project and an address a sign-in can return to, which a file has not.
function accountsAvailable(authConfig, protocol) {
    return Boolean(authConfig && authConfig.url && authConfig.publishableKey) && protocol !== 'file:';
}

const NullAuth = { enabled: false, start() {} };

// A sign-in that returns to the page (Google, an emailed link) puts `code` (or `error`, `error_description`) in the
// address. Returns { returned, failed }. The text of an error is never shown: the address is anyone's to write.
function readAuthReturn(search, hash) {
    const params = [new URLSearchParams(search), new URLSearchParams(String(hash).replace(/^#/, ''))];
    const has = name => params.some(p => p.has(name));
    return { returned: has('code') || has('error') || has('error_description'), failed: has('error') || has('error_description') };
}

// The address without the sign-in return parameters (and without a hash that carries them).
function cleanAuthAddress(pathname, search, hash) {
    const params = new URLSearchParams(search);
    for (const name of ['code', 'error', 'error_code', 'error_description']) params.delete(name);
    const rest = params.toString();
    const keepHash = !/(^#|&)(code|error|error_code|error_description|access_token)=/.test(hash);
    return pathname + (rest ? '?' + rest : '') + (keepHash ? hash : '');
}

// The tr() key for what went wrong, from a supabase-js error ({ code, status, name }).
function authErrorKey(error) {
    const code = error && error.code ? String(error.code) : '';
    const status = error && error.status;
    if (status === 429 || /rate_limit/.test(code)) return 'auth_err_rate';
    if (code === 'otp_expired' || code === 'otp_disabled') return 'auth_err_code';
    if (code === 'email_address_invalid' || code === 'validation_failed') return 'auth_err_email';
    if (status === 0) return 'auth_err_network';
    if (status >= 500) return 'auth_err_server';
    if (error && error.name === 'AuthRetryableFetchError') return 'auth_err_network';
    return 'auth_err_generic';
}

// The tr() key for why a database call failed: the reason only, since the same call reads, saves and deletes; the page
// says what failed. `status` is the HTTP status: 0 when no answer came, 401 when nobody is signed in any more. The codes
// are Postgres's (42501: a row-level security rule said no; 23514: a check, so too big) and SY501, our own limit
// (supabase/migrations/002_inquiries.sql).
function dbErrorKey(error, status) {
    const code = error && error.code ? String(error.code) : '';
    if (status === 0) return 'inquiry_err_network';
    if (status === 401) return 'inquiry_err_signin';
    if (code === 'SY501') return 'inquiry_err_full';
    if (code === '23514') return 'inquiry_err_too_big';
    if (code === '42501') return 'inquiry_err_refused';
    if (status >= 500) return 'inquiry_err_server';
    return 'inquiry_err_generic';
}

// The Supabase adapter. `deps` carries what touches the page, so tests can fake it: config ({ url, publishableKey }),
// storageKey, returned (the address came back from a sign-in), loadSdk() -> the supabase-js namespace,
// hasStoredSession(), forgetSession() (removes the stored session), onSessionStored(fn) (another tab stored a session),
// cleanAddress(), redirectTo().
// The SDK loads only when it is needed: a stored session, a sign-in returning to the page, or the person opening
// Sign in. Without any of those the page is anonymous at once and downloads nothing.
// supabase-js holds a lock while it runs the listener, so the listener below only reports: no call back into it.
function createSupabaseAdapter(deps) {
    let emit = null;
    let connecting = null;
    function connect() {
        if (!connecting) {
            connecting = deps.loadSdk().then(sdk => {
                const client = sdk.createClient(deps.config.url, deps.config.publishableKey, {
                    auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: deps.storageKey },
                });
                client.auth.onAuthStateChange((type, session) => {
                    // No session, yet one is still stored: the server could not be asked. Nobody signed out, so nothing is wiped.
                    const unknown = type === 'INITIAL_SESSION' && !session && deps.hasStoredSession();
                    emit(unknown ? { type: 'TIMEOUT' } : { type, session });
                    if (type === 'INITIAL_SESSION') deps.cleanAddress();
                });
                return client;
            });
            connecting.catch(() => { connecting = null; }); // the next try loads it again
        }
        return connecting;
    }
    async function sdkClient() {
        try { return await connect(); } catch (err) { throw Object.assign(new Error('sdk'), { key: 'auth_err_network' }); }
    }
    async function run(action) {
        const { error } = await action(await sdkClient());
        if (error) throw Object.assign(new Error(error.message), { key: authErrorKey(error) });
    }
    return {
        enabled: true,
        start(emitEvent) {
            emit = emitEvent;
            // A tab that never loaded the SDK learns of another tab's sign-in here, loads it, and so follows.
            deps.onSessionStored(() => connect().catch(() => {}));
            if (!deps.hasStoredSession() && !deps.returned) { emit({ type: 'INITIAL_SESSION', session: null }); return; }
            connect().catch(() => emit({ type: 'TIMEOUT' }));
        },
        // A 6-digit code by email: it proves the address, so there are no passwords.
        requestCode: email => run(c => c.auth.signInWithOtp({ email, options: { shouldCreateUser: true } })),
        verifyCode: (email, token) => run(c => c.auth.verifyOtp({ email, token, type: 'email' })),
        // A full-page redirect (a popup could not report back under Cross-Origin-Opener-Policy: same-origin).
        signInWithGoogle: () => run(c => c.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: deps.redirectTo() } })),
        // This device only: the other devices stay signed in.
        signOut: () => run(c => c.auth.signOut({ scope: 'local' })),
        // Every device: their refresh tokens are revoked, and each one signs out when its current token runs out.
        signOutEverywhere: () => run(c => c.auth.signOut({ scope: 'global' })),
        // The signed-in person's email and dates, read from the stored session (no network call).
        async accountInfo() {
            const { data } = await (await sdkClient()).auth.getSession();
            const user = data && data.session && data.session.user;
            return user ? { email: user.email || '', createdAt: user.created_at || null, lastSignInAt: user.last_sign_in_at || null } : null;
        },
        // What proves the person to our own server (api/), renewed when it has run out; null when nobody is signed in.
        async accessToken() {
            const { data, error } = await (await sdkClient()).auth.getSession();
            if (error) throw Object.assign(new Error(error.message), { key: authErrorKey(error) });
            return data.session ? data.session.access_token : null;
        },
        // One database call as the signed-in person: action(db) builds a supabase-js query from db.from(table), the
        // only part of the client it gets. Resolves to the data; rejects with .key (for tr()) and .code.
        async request(action) {
            const client = await sdkClient();
            const { data, error, status } = await action({ from: table => client.from(table) });
            if (error) throw Object.assign(new Error(error.message), { key: dbErrorKey(error, status), code: error.code });
            return data;
        },
        // delete_account() (supabase/migrations/001_accounts.sql) removes the identity; then this device signs out
        // locally. A local sign-out still calls the server, which may answer that the user is gone; supabase-js
        // accepts that answer.
        async deleteAccount() {
            await run(c => c.rpc('delete_account'));
            try { await run(c => c.auth.signOut({ scope: 'local' })); }
            catch (err) {
                // The identity is gone but the sign-out failed (offline, say): drop the stored session here and
                // report the sign-out, so the page wipes this user and starts over instead of waiting.
                deps.forgetSession();
                emit({ type: 'SIGNED_OUT', session: null });
            }
        },
    };
}

const authReturn = readAuthReturn(location.search, location.hash);

const SupabaseAuth = createSupabaseAdapter({
    config: CONFIG.AUTH,
    storageKey: CONFIG.STORAGE.auth,
    returned: authReturn.returned,
    loadSdk: () => new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = trusted.createScriptURL('vendor/supabase.js');
        script.integrity = CONFIG.AUTH.sdkIntegrity; // the browser refuses a file that is not the pinned one
        script.onload = () => resolve(window.supabase);
        script.onerror = () => reject(new Error('sdk'));
        document.head.append(script);
    }),
    hasStoredSession: () => UserStore.device.get(CONFIG.STORAGE.auth) !== null,
    forgetSession: () => UserStore.device.remove(CONFIG.STORAGE.auth),
    onSessionStored: fn => window.addEventListener('storage', e => { if (e.key === CONFIG.STORAGE.auth && e.newValue) fn(); }),
    cleanAddress: () => history.replaceState(null, '', cleanAuthAddress(location.pathname, location.search, location.hash)),
    redirectTo: () => location.origin + location.pathname,
});

// `adapters.mock` exists only where tests/mock-fetch.js was loaded (tests/ is not deployed). Without accounts set up
// (or on a file) the page behaves as it did before accounts.
function pickAuthAdapter(authConfig, protocol, adapters) {
    if (adapters.mock) return adapters.mock;
    return accountsAvailable(authConfig, protocol) && adapters.supabase ? adapters.supabase : NullAuth;
}

const Auth = createAuth(pickAuthAdapter(CONFIG.AUTH, location.protocol, {
    mock: typeof MockAuth === 'undefined' ? null : MockAuth,
    supabase: SupabaseAuth,
}));

// What the page does when the account changes: the owner first, then the screen.
// `page` holds the parts that touch the screen: cancelRun(), reload(), refresh(state).
function applyAuthChange(state, { ownerChanged, leaving, wipeAll }, page) {
    if (ownerChanged) {
        // Another person, or none: stop what is running, take the leaving user's keys off the device, and start the
        // page over so nothing of the last person stays on screen. The reload happens even if the wipe fails.
        try {
            page.cancelRun();
            if (leaving) UserStore.wipe(leaving);
        } finally {
            page.reload();
        }
        return;
    }
    UserStore.setOwner(state.user ? state.user.id : null);
    if (wipeAll) UserStore.wipeAllUsers();
    page.refresh(state);
}

// Called once by init() in app.js, after everything that reads settings before the account is known.
function startAccounts(auth, page) {
    auth.subscribe((state, effects) => applyAuthChange(state, effects, page));
    // With accounts off, a user's keys can only be left over from an earlier setup: nobody can own them.
    if (auth.state.status === 'off') UserStore.wipeAllUsers();
    page.refresh(auth.state);
    auth.start();
}
