# tests/ — automated and mock checks

One job: check Synnous without a real OpenAI key or paid calls.

## Inputs
- `../engine.js`, `../personas.js` and `thinkers.fixture.js` (loaded with `require`)
- `../evals/socratic/rubric.js` and `scenarios.js`: their pure checks and data are tested here; the paid eval itself is in `evals/CONTEXT.md`

## Process
1. `node tests/engine.test.js` — pure logic in `engine.js`; prints `all passed` or the failing test, and exits 1 on a failure. GitHub runs it on every push and pull request (`.github/workflows/tests.yml`).
2. `node tests/credits.test.mjs` — the server functions in `api/`, with Supabase, OpenRouter and Stripe faked; run by the same workflow. The money rules in `supabase/migrations/004_credits.sql`, the limits of saved inquiries in `005_inquiry_size.sql` and the reports of `006_answer_reports.sql` have their own: `bash tests/credits-sql.sh`, in a throwaway Postgres (Docker must be running; about 15 s).
3. Browser check: serve the repo (`python -m http.server 8000`), run `localStorage.setItem(CONFIG.PROVIDERS.openai.storage.key, 'mock-key')` in the page console (for OpenRouter also `localStorage.setItem(CONFIG.STORAGE.provider, 'openrouter')` and `localStorage.setItem(CONFIG.PROVIDERS.openrouter.storage.key, 'mock-key')`), then run `tests/mock-fetch.js` in the page console. With FreeLLMAPI also `localStorage.setItem(CONFIG.STORAGE.provider, 'freellmapi')` and `localStorage.setItem(CONFIG.PROVIDERS.freellmapi.storage.key, 'mock-key')` and an address, `localStorage.setItem(CONFIG.PROVIDERS.freellmapi.storage.address, 'http://localhost:3001')`; the mock answers calls to `localhost` and `127.0.0.1` too. `__mock.mode` selects a scenario; the modes are listed at the top of the file. Remove the mock key afterwards. The local server sends none of the headers in `vercel.json`: to check the Content-Security-Policy, serve a temporary copy of `index.html` with the policy as a `<meta http-equiv>` (all but `frame-ancestors`) and `tests/mock-fetch.js` as a `<script>` before `personas.js` (the policy blocks running it from the console with `eval`), then delete the copy. Accounts (change 94): in the same temporary copy load `tests/mock-fetch.js` as a `<script>` before `auth.js` (it also provides `MockInquiries`, the saved inquiries in memory; `MockInquiries.fail = true` makes them fail); until the first `MockAuth.send('INITIAL_SESSION', null)` (or an id instead of `null`) Run and Settings wait, and `MockAuth.send('SIGNED_IN', 'b')` or `('SIGNED_OUT', null)` stops the run and reloads the page. The Account section in Settings works against it too: any address signs in with the code `123456`, an address starting with `bad` is refused, and Continue with Google signs in as `google`. For the account controls, `signOutEverywhere()` signs out, `accountInfo()` returns the email and dates, and `deleteAccount()` signs out (it rejects while `MockAuth.failDelete` is true).

## Outputs
- Pass or fail in the console. Nothing is written to disk.

## Human check
Before a commit, the owner (or the agent, reporting to the owner) confirms both checks pass, and names any part not checked in a real browser or with a real model.
