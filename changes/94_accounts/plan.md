---
status: done       # planned | approved | done
commits: [77a002b, 0fa29f3, a6ccb84, d2edf67, 85b2eb3, e8558a2, 1ff21c2, e427b58]   # phase D (settings sync) was not built
---

# Accounts and per-user settings

## Goal
A person can sign in to Synnous with an email code or Google. What they set up (provider, key, models, tier) then belongs to them: someone else on the same browser does not see it, and signing out takes it off the device. Using Synnous without an account keeps working exactly as today.

## What changed in this revision (audit of the first draft)
Checked against the code, `vercel.json`, the tests and the current Supabase docs.

| # | Was | Now | Why |
|---|---|---|---|
| 1 | `anonKey`, with a test that decodes it as a JWT | `publishableKey` (`sb_publishable_...`); the test checks the prefix | Supabase retires the `anon` and `service_role` keys in early 2027. A new project should start on the new keys. |
| 2 | "Set a custom SMTP sender before launch" | An owner step that blocks phase B2 | The built-in sender mails only the project's own team members, 2 messages an hour. No outside user could sign in. |
| 3 | Email link first, code as a fallback | Code first, link second | With PKCE the link works only in the browser that asked for it. A link opened in a phone mail app fails. The code works anywhere. |
| 4 | Any auth event cancels the run and switches owner | Only a change of user id does | supabase-js can send `SIGNED_IN` again when a tab regains focus. The first draft would have stopped a running council on every tab switch. |
| 5 | Sign-out cancels the run and wipes storage | Sign-out wipes storage, then reloads the page | The first draft left the last person's dilemma and verdict on screen. A reload clears everything with one rule and no reset code. |
| 6 | Nothing about a session that ends while the tab is closed | At start with no stored session, every per-user key is removed | A revoked session would have left that user's key on the device for good. |
| 7 | Nothing about the time before the session is known | State `loading` blocks Run and Settings, with a time limit | A stored session takes a moment to confirm. A run started in that moment would have used the anonymous key. |
| 8 | "The existing storage tests pass unchanged" | Their assertions stay; their setup loads `store.js`; the test at line 1620 is rewritten | The tests run `api.js` in `node:vm` with a bare `localStorage`. The line-1620 test matches the exact `localStorage.setItem(slot, key)` text. |
| 9 | 27 calls to move | 25 lines to move, 2 stay | Of 27 lines in `api.js`, `app.js`, `modals.js`, two in `app.js` write theme and language, which are device keys. |
| 10 | A one-time "Use the settings saved on this browser" offer | A button shown whenever it applies, with no stored flag | A "shown once" flag would be wiped at sign-out anyway. |
| 11 | Phase D merge by newest `updated_at` | Pull at sign-in, push on change | Sign-out empties the local copy, so at sign-in there is nothing local to merge. Two clocks never need comparing. |
| 12 | A new header button | Decision 9: Account lives in Settings | The header was just trimmed. Accounts are optional and rare. |
| 13 | About and README privacy lines "if the owner wants" | Must change in phase B2 | `README.md` says "There is no backend". With accounts, an email address is stored at Supabase. |
| 14 | Delete account, then sign out | Delete, then sign out with `scope: 'local'` | A normal sign-out calls the server with a user that no longer exists. |
| 15 | Nothing on the cost of running it | Operations section | A free Supabase project pauses after about a week without use; sign-in then fails until someone restores it. |
| 16 | One large phase B | B1 (core, no visible change) and B2 (sign-in) | B1 needs nothing from the owner and can be reviewed before any Supabase project exists. |

Also added: a static test that no served file holds a secret key, a pinned hash for the vendored SDK, the error return from the sign-in redirect, behaviour across tabs, the form and popup limits set by the existing headers, and accessibility of the sign-in fields.

## Where the design comes from
Studied in `../Reasoner` (the owner's own project, which already runs Supabase accounts). Read only; not run.

| Reasoner piece | Where | What Synnous takes |
|---|---|---|
| `AuthPort` protocol with a Supabase adapter and a local test adapter, picked by a factory that refuses the test adapter in production | `src/reasoner/core/ports/auth_port.py`, `infrastructure/auth/` | The same port and adapter split, in the browser: `SupabaseAuth`, `NullAuth` (accounts off), `MockAuth` (tests only, lives in `tests/`, which is not deployed). |
| Browser client with `persistSession`, `autoRefreshToken`, `detectSessionInUrl`, and a `toAuthError` that turns provider errors into one shape | `ui-next/src/lib/supabase.ts`, `lib/auth.ts` | Same options, plus `flowType: 'pkce'` and a fixed `storageKey`. One error mapper, keyed to `tr()` strings. |
| One `onAuthStateChange` listener that switches the data owner before the UI hears about the new user, and on `SIGNED_OUT` clears what the next person must not see | `ui-next/src/app/providers.tsx` | Same order: owner first, then UI. Clearing is done by a page reload. |
| One IndexedDB per user, the owner pinned for a run in flight, the old shared database cleared, not migrated | `ui-next/src/lib/db.ts`, `db.owner.test.ts` | One `localStorage` namespace per user. The anonymous namespace is today's keys, so nobody is migrated. A run is stopped, not pinned, when the owner changes. |
| A registry of every store holding a user's data, used by export and by both erase routes, in a fixed order, identity last, a failed erase stops the run | `src/reasoner/api/user_data.py`, `ui-next/src/lib/user-data-stores.ts`, `tests/architecture/test_user_data_registry.py` | The same registry in `userdata.js`, pinned by a test. |
| Ownership read that failed open (a missing owner meant "allow") | `docs/plans/pipeline-ownership-authz-hardening.md` | Deny by default, in three places: row-level security with no policy means no access; state `loading` allows nothing; `wipe(null)` is refused. |
| Not taken: FastAPI JWT verification with token caches, API keys, quotas, billing, email and password with forgot and reset pages, the email-verification gate | | Synnous has no server. A code sent by email verifies the address by itself, and needs no password pages. |

## Decisions for the owner (recommendation first)
1. **Provider: Supabase Auth, called from the browser.** No server of ours: Postgres row-level security does the separation a backend did in Reasoner. Alternatives: Vercel Functions with Auth.js (adds a server to run and secure), Clerk (a second vendor, heavier script). Create the project in an EU region.
2. **Sign-in: a 6-digit code by email, and Google.** The email also carries a link; it works only in the browser that asked for it, so the page asks for the code. No passwords, nothing to reset.
3. **Accounts stay optional.** Without sign-in, nothing changes.
4. **Provider API keys never leave the device.** They are stored per user on this browser and removed at sign-out. The cost: after signing out, the person types their key again at the next sign-in. On a personal device nobody needs to sign out.
5. **A browser that already has a key: offer, do not copy.** The account starts empty. While it has no key and the browser has one, Settings shows "Use the settings saved on this browser". Copying silently would hand one person's key to the next person who signs in.
6. **Theme and language stay per device.** `theme.js` runs before the first paint, before any account is known.
7. **Settings sync (phase D) is optional.** Phases A to C store nothing remote but the identity. Do D only if the same settings on two devices are wanted.
8. **Is it worth it?** Without phase D, an account gives one thing: a setup that goes away at sign-out, for shared computers. It adds a vendor, an email sender to run, a privacy notice, and a step for the user. For one person on their own device it gives nothing. Approving this plan means accepting that trade. Phases A and B1 are safe to do either way: they change nothing a user sees.
9. **Where the account lives: inside Settings.** An Account section at the top of the Settings box holds Sign in, and when signed in the address and the account actions. The Settings button carries a small mark while someone is signed in, so a person on a shared computer can see it. Alternative: a separate header button (more visible, one more control in a header that was just trimmed).
10. **Sign-in email language.** Supabase sends one template. Recommendation: one short email with English and Greek text. Alternative: English only.

## Design by module
Synnous is classic scripts in one global scope (`map/architecture.md`, Runtime). Each new file is a small module object on that scope, testable in `node:vm` like `i18n.js`.

| Module | Job | Paradigm and pattern | Why this one |
|---|---|---|---|
| `store.js` (new) | Every per-user setting read and write. `storageKey(base, owner)` is pure: `owner` null returns `base` unchanged; a user id returns `base + '__u_' + id`. `UserStore.get/set/remove(base)` use the current owner. `UserStore.setOwner(owner)`; `UserStore.wipe(owner)` removes that user's keys and throws for `null`; `UserStore.wipeAllUsers()` removes every key holding `__u_`; `UserStore.device.get/set` for theme, language and the stored session check. | Repository over `localStorage`; a pure key function; the owner injected, not read from `Auth`. | One seam replaces the 25 direct per-user `localStorage` lines in `api.js` (6), `modals.js` (15) and `app.js` (4). `store.js` does not know `auth.js` exists, so it is tested alone. Anonymous keys stay byte-for-byte today's `synapse_*` keys. |
| `auth.js` (new) | Session state and sign-in. `Auth.state` is one of `off`, `loading`, `anonymous`, `authenticated`; `Auth.user`; `Auth.subscribe(fn)`; `requestCode(email)`, `verifyCode(email, code)`, `signInWithGoogle()`, `signOut()`, `signOutEverywhere()`, `deleteAccount()`. | Port and adapters (`SupabaseAuth`, `NullAuth`) chosen by a factory; state as a finite state machine with a pure `nextAuthState(state, event)` reducer that returns the new state and whether the owner changed; observer for listeners. | Mirrors Reasoner's `AuthPort`. The reducer holds all the logic worth testing and has no DOM. `NullAuth` keeps `file://` and copies without setup working. |
| SDK loader (in `auth.js`) | Loads `vendor/supabase.js` only when needed: the stored session key exists, the address carries `code` or `error_description`, the user opens Sign in, or a `storage` event shows another tab signed in. | Lazy loading proxy, as `loadChart()`. | A visitor without an account downloads nothing new. |
| `userdata.js` (new) | `USER_DATA_STORES`: ordered list of `{ name, export(owner), erase(owner) }`: local settings, remote settings (phase D), identity last. `exportUserData()`; `eraseUserData()` stops at the first failure and reports which store failed. | Registry and iterator, as Reasoner's `user_data_stores()`. | A store added later cannot be exported but not erased. A test pins the names and the order. |
| `modals.js` (changed) | Settings reads and writes through `UserStore`. New Account section in Settings: sign-in (email, code, Google), or the signed-in address with Sign out, Sign out everywhere, Download my data, Delete account. | The `<dialog>` the Settings box already is. | No new UI system, no second dialog. |
| `app.js` (changed) | One `Auth.subscribe` handler. While `loading`: Run and Settings are disabled. On an owner change: `cancelRun()`, wipe if it was a sign-out, `location.reload()`. The local `?api_key=` seeding writes to the anonymous namespace. The Settings button shows the signed-in mark. | Event-driven, fail closed. | One rule for every way the owner can change, in this tab or another. |
| `supabase/migrations/001_accounts.sql` (new, not served) | `delete_account()` and, in phase D, `user_settings`. | Declarative SQL, row-level security, deny by default. | See Security. |

Load order: `store.js` after `config.js` and before `i18n.js` and `api.js`; `auth.js` after `store.js` and before `modals.js`. `theme.js` (in the head) keeps reading its device key directly.

### Rules the handler follows
- **Owner changes only when the user id changes.** `SIGNED_IN` or `TOKEN_REFRESHED` for the same id is ignored.
- **Every `SIGNED_OUT` wipes that user's namespace**, whether the person pressed Sign out, another tab did, or the server revoked the session. A network error is not a sign-out: supabase-js keeps the session and tries again.
- **Start with no stored session: `wipeAllUsers()`.** This covers a session that ended while the tab was closed.
- **`loading` has a time limit (5 seconds).** If the SDK does not load, the state becomes `anonymous`, nothing is wiped, and a line says sign-in is unavailable.
- **The listener does no awaited Supabase calls.** supabase-js holds a lock while it runs listeners; a call inside one can hang. Follow-up work is deferred with `setTimeout`.
- **Another tab:** supabase-js passes sign-in and sign-out between tabs that have it loaded. A tab that never loaded it sees the session key change through the `storage` event and loads it then.

## Security
- **The publishable key is public by design.** It goes in `CONFIG.AUTH = { url, publishableKey }`. Safety comes from row-level security, so every table has `enable row level security` and `force row level security`, and policies `to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))`. No policy means no access.
- **No secret key anywhere near the page.** Tests: `CONFIG.AUTH.publishableKey` is empty or starts with `sb_publishable_`; no served file contains `sb_secret_` or `service_role`. The commit-time secret scan gains `sb_secret_[A-Za-z0-9_-]{10,}`.
- **Delete account** without a server: `delete_account()` is `security definer`, `set search_path = ''`, deletes `auth.users where id = (select auth.uid())`, with `revoke all ... from public, anon` and `grant execute ... to authenticated`. Rows keyed on the user go with it (`on delete cascade`). The page asks the person to type their email first, then wipes the local namespace, then calls `signOut({ scope: 'local' })`.
- **Sign-in flow:** PKCE, so Google and the email link return a one-time `code`, not tokens. The page removes `code`, `error` and `error_description` from the address bar with `history.replaceState`, as it already does for `?api_key=` (`app.js:816`), and shows a returned error as a line in the Account section. `redirectTo` is always `location.origin + location.pathname`. Redirect URLs allowed in Supabase: production, the local test address in `tests/CONTEXT.md`, and the Vercel preview pattern.
- **Headers already in `vercel.json` that shape the build:**
  - `connect-src` gains `https://<ref>.supabase.co`. The test at `tests/engine.test.js:811` is extended to tie it to `CONFIG.AUTH.url`.
  - `script-src` stays `'self'` plus Chart.js. The SDK is vendored at one pinned version; a test pins its SHA-256, so the file cannot change without the test changing.
  - `form-action 'none'`: the sign-in form never submits; its handler calls `preventDefault()`, like `#socratic-form`.
  - `Cross-Origin-Opener-Policy: same-origin`: Google sign-in is a full-page redirect, never a popup. A popup could not report back.
  - `Referrer-Policy: no-referrer`: the one-time `code` is not sent on to anyone.
- **What the namespaces do not protect.** They separate people in the interface. Someone using the same operating-system account can open developer tools and read `localStorage`. The protection for a key is its removal at sign-out. The Supabase session also sits in `localStorage`: a script injection could take it, the same exposure the API keys already have, which the strict policy above addresses. The README says this plainly.
- **Sign out everywhere** revokes the refresh tokens. Another device stays signed in until its current token runs out, up to an hour by default, and then wipes itself (rule above).
- **Abuse:** Supabase's limits stay on (one code per address per minute by default). Anyone can make the project send a sign-in email to any address, within those limits. A CAPTCHA is out of scope (it needs new policy origins); add it if the mail sender reports abuse.

## Operations (new duties for the owner)
- **Mail sender.** Required before any outside person can sign in. A provider account, DNS records for the sending domain, and its SMTP details entered in the Supabase dashboard.
- **Email template.** Must contain `{{ .Token }}` (the code); wording per decision 10.
- **Project uptime.** A free Supabase project pauses after about a week without use (check the current plan limits when creating it). While it is paused, sign-in fails and the page falls back to anonymous use. A paid plan removes this.
- **Privacy.** Synnous now stores email addresses at Supabase. The About box and README say so, name Supabase and the region, and say how to delete the account. Accept Supabase's data processing terms in the dashboard.

## Phases
Each phase ends green (`node tests/engine.test.js`, lint, mock browser check), updates the `map/` facts it changes, and is committed separately.

**A. Storage seam (small, no visible change).** Add `store.js`; route the 25 per-user lines through it; the owner is always `null`. `theme.js` and `i18n.js` keep their own read; the theme and language writes in `app.js` go through `UserStore.device`.
Tests:
- `storageKey(base, null) === base`; two owners never share a key.
- `wipe(owner)` leaves other owners, the anonymous keys and device keys alone; `wipe(null)` throws.
- `wipeAllUsers()` removes only keys holding `__u_`.
- Static: `localStorage` appears only in `store.js`, `theme.js`, `i18n.js` and `vendor/`.
- Existing storage tests keep their assertions; each `node:vm` context that runs `api.js` or `modals.js` now loads `store.js` first. The test at line 1620 is rewritten for the new call.

**B1. Auth core (medium, no visible change).** `auth.js` with `NullAuth`, the reducer, the subscribe handler in `app.js`, the `loading` gate, `MockAuth` in `tests/mock-fetch.js`. `CONFIG.AUTH` stays empty, so the factory picks `NullAuth` and state is `off`.
Tests:
- Reducer table: `INITIAL_SESSION` with and without a session; `SIGNED_IN` new id; `SIGNED_IN` same id (no owner change); `TOKEN_REFRESHED` (no change); `SIGNED_OUT`; load time limit to `anonymous`.
- `NullAuth` when `CONFIG.AUTH` is empty or the page is on `file:`.
- Owner change with a run in flight: the run is cancelled and the reload is requested (reload passed in as a function, so the test can see it).
- Start with no stored session and leftover `__u_` keys: they are removed.

**B2. Sign-in (large).** Owner steps first: create the Supabase project (EU), enable Email and Google, set the redirect URLs, the mail sender and the email template, give the URL and the publishable key. Then: `vendor/supabase.js`; `SupabaseAuth`; the Account section; the signed-in mark; the "Use the settings saved on this browser" button; `CONFIG.AUTH`; `connect-src`; EN and GR strings; About and README privacy lines. Fields: a labelled email input with `autocomplete="email"`; a labelled code input with `inputmode="numeric"` and `autocomplete="one-time-code"`; errors in an `aria-live` line; all usable by keyboard.
Tests: publishable key prefix; no secret key in served files; `connect-src` holds the `CONFIG.AUTH.url` origin; vendored SDK hash; every new `tr()` key exists in EN and GR.

**C. Account control (medium).** `userdata.js`; Download my data (a JSON file built in the page: settings without the API key, account email and dates); Delete account; Sign out everywhere (`signOut({ scope: 'global' })`). Migration `001_accounts.sql`.
Tests: registry names and order, identity last; erase stops at the first failing store and names it; the export never contains a key.

**D. Settings sync (optional, medium).** Table `user_settings (user_id uuid primary key references auth.users on delete cascade, settings jsonb not null, updated_at timestamptz not null default now())`, row-level security as above. Synced: provider, model, critic model, tier. Never synced: API keys, the FreeLLMAPI address. At sign-in: pull the row into the empty local namespace. On change: push the whole row, debounced. No merge. Added to the registry before the identity.
Tests: the payload builder returns only the four synced fields, whatever is in storage.

**E. Docs sweep (small).** Check `map/architecture.md` holds: Runtime (new scripts, load order, vendored SDK, `connect-src`), and entries for User storage, Accounts, User data registry, Sign-out. `README.md`: Supabase setup for a self-hosted copy. `tests/CONTEXT.md`: mock auth. `.vercelignore`: `supabase/`.

## Scope
- New: `store.js`, `auth.js`, `userdata.js`, `vendor/supabase.js`, `supabase/migrations/001_accounts.sql`.
- Changed: `config.js` (`AUTH`, `STORAGE.auth`), `api.js`, `modals.js`, `app.js`, `index.html` (script tags, Account section), `i18n.js`, `style.css` (per `map/design.md`), `vercel.json`, `.vercelignore`, `tests/engine.test.js`, `tests/mock-fetch.js`, `map/architecture.md`, `README.md`, `tests/CONTEXT.md`.
- Unchanged on purpose: `theme.js`, the `synapse_*` key names, `engine.js`, the mode files, the header layout.
- Behaviour that changes: an Account section in Settings; per-user settings when signed in; sign-out removes that user's settings and key from the device and reloads the page; the privacy text names Supabase.

## How it is checked
- Tests added or changed: listed per phase above.
- Browser check (mock mode, `MockAuth`):
  - Sign in as A, save a key, sign out: the page reloads; anonymous Settings show the anonymous key.
  - Sign in as B: Settings are empty. Sign in as A again: Settings are empty (the key was removed).
  - Start a council, sign out: it stops and nothing of it is on screen after the reload.
  - Switch to another tab and back during a council: it keeps running.
  - Reload while signed in: Run is disabled until the session is confirmed, then uses A's key.
  - Delete account clears the namespace.
- Content-Security-Policy check with the temporary `<meta>` copy (`tests/CONTEXT.md`): sign-in works, no policy errors in the console.
- Real check on a Supabase test project with two accounts: code sign-in from a phone mail app; Google sign-in; a request with the publishable key alone reads nothing; each account reads only its own `user_settings` row (phase D); `delete_account()` removes the identity and the rows.
- Lint 0 FAIL; deploy check as usual, with the live policy checked for the Supabase origin.

## Not checked while writing this plan
- Reasoner was read, not run. No Supabase project was created; the behaviour of supabase-js (repeat `SIGNED_IN`, the listener lock, events across tabs, the PKCE link limit) comes from its docs and is confirmed in phase B2 on the test project.
- Whether a smaller build (`@supabase/auth-js` alone, with plain `fetch` for the one RPC and one table) fits the no-build setup. If it does, B2 vendors that instead; the port hides the choice.
- The free-plan pause rule and the default token lifetime: read the current values when creating the project.

## Out of scope
- Syncing or storing provider API keys on a server.
- Saved councils and history (the registry and namespaces are built so they can be added).
- Passwords, Apple sign-in, CAPTCHA, teams or shared accounts, billing.
- Any server code of our own.
