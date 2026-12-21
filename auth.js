/* ============================================
   SYNNOUS auth: who is using the page (changes/94_accounts, phase B1).
   A classic script: it shares the global scope with the other scripts (see index.html for the order).
   This is the core only: the state machine, the rules for what the page does when the account changes, and
   an adapter that says nobody can sign in yet. Sign-in itself (a Supabase adapter) comes in phase B2.
   ============================================ */

// An account state: { status, user }.
//   off            accounts are not available (no setup, or the page is a file); nobody can sign in
//   loading        an adapter is working out whether a session is stored; Run and Settings wait
//   anonymous      nobody is signed in
//   authenticated  user = { id, email }
const ANONYMOUS = Object.freeze({ status: 'anonymous', user: null });
const SESSION_EVENTS = ['INITIAL_SESSION', 'SIGNED_IN', 'TOKEN_REFRESHED', 'USER_UPDATED'];

// The pure part. `event` is { type, session }: the types supabase-js sends, plus TIMEOUT (the load limit ran out).
// Returns the new state and what the page must do about it:
//   ownerChanged  another person than the page's owner is now in charge: cancel the run and reload. The first
//                 answer while `loading` only says who the owner is, so it never asks for a reload.
//   leaving       the id of a user whose keys must go from this device (a sign-out, or a switch to another user)
//   wipeAll       no session at start: every user's keys left on the device must go
// An event that changes nothing returns the same `state` object. The same user again (a repeat SIGNED_IN, a
// token refresh when a tab regains focus) changes nothing.
function nextAuthState(state, event) {
    const same = { state, ownerChanged: false, leaving: null, wipeAll: false };
    if (state.status === 'off') return same;
    if (event.type === 'TIMEOUT') return state.status === 'loading' ? { ...same, state: ANONYMOUS } : same;
    const loading = state.status === 'loading';
    const was = state.user ? state.user.id : null;
    const user = event.session && event.session.user ? { id: event.session.user.id, email: event.session.user.email || '' } : null;
    if (event.type === 'SIGNED_OUT' || (event.type === 'INITIAL_SESSION' && !user)) {
        return { state: ANONYMOUS, ownerChanged: was !== null, leaving: was, wipeAll: loading };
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
    const listeners = new Set();
    function emit(event) {
        const result = nextAuthState(state, event);
        if (result.state === state && !result.ownerChanged && !result.wipeAll) return;
        state = result.state;
        if (timer !== null && state.status !== 'loading') { clearTimer(timer); timer = null; }
        listeners.forEach(listen => listen(state, result));
    }
    return {
        get state() { return state; },
        // listen(state, { ownerChanged, leaving, wipeAll }); returns a function that removes it.
        subscribe(listen) { listeners.add(listen); return () => listeners.delete(listen); },
        start() {
            if (!adapter.enabled) return;
            timer = setTimer(() => emit({ type: 'TIMEOUT' }), timeoutMs);
            adapter.start(emit);
        },
    };
}

// Accounts need a set-up project and an address a sign-in can return to, which a file has not.
function accountsAvailable(authConfig, protocol) {
    return Boolean(authConfig && authConfig.url && authConfig.publishableKey) && protocol !== 'file:';
}

const NullAuth = { enabled: false, start() {} };

// `adapters.mock` exists only where tests/mock-fetch.js was loaded (tests/ is not deployed); `adapters.supabase`
// arrives with phase B2. Without a usable adapter the page behaves as it did before accounts.
function pickAuthAdapter(authConfig, protocol, adapters) {
    if (adapters.mock) return adapters.mock;
    return accountsAvailable(authConfig, protocol) && adapters.supabase ? adapters.supabase : NullAuth;
}

const Auth = createAuth(pickAuthAdapter(CONFIG.AUTH, location.protocol, {
    mock: typeof MockAuth === 'undefined' ? null : MockAuth,
    supabase: typeof SupabaseAuth === 'undefined' ? null : SupabaseAuth,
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
