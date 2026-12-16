# Review: FreeLLMAPI provider (change 18)

The owner accepted every finding as it stands.

## What was built
- `config.js`: `PROVIDERS.freellmapi` (default `http://localhost:3001/v1/chat/completions`, model `auto`, the `auto:*` suggestions, `storage.address`, and `addresses`: the two usual server addresses, offered in Settings).
- `engine.js`: `localEndpoint(address)`: `http://localhost:<port>` or `http://127.0.0.1:<port>` (trailing slash or `/v1` tolerated, case-insensitive) to the chat URL, else `null`.
- `api.js`: `getUrl()` (saved address through `localEndpoint()`, else the provider's `url`); a network error on FreeLLMAPI reads "Couldn't reach FreeLLMAPI at <address>. Is it running, and is this site listed in its DASHBOARD_ORIGINS?"
- Settings (`index.html`, `modals.js`, `style.css`): FreeLLMAPI in the provider list; a Server address field shown only for it, saved as an origin on change, on provider switch and on close; a refused address shows an inline message and the saved one stays.
- `vercel.json`: `connect-src` adds `http://localhost:* http://127.0.0.1:*`.
- `i18n.js` (EN, GR): the address label and message, `error_network_local`, the privacy note naming FreeLLMAPI.
- `evals/socratic/run.js` and `evals/CONTEXT.md`: `--provider freellmapi` with `FREELLMAPI_API_KEY`.
- `tests/mock-fetch.js` answers `localhost`/`127.0.0.1` calls; `tests/CONTEXT.md`, `map/architecture.md` (API client card with the owner's setup, the policy line).
- Tests: `localEndpoint()` accepts the loopback forms and refuses a LAN address, another host, `https:`, no port, port 0 and 70000, `javascript:`, `localhost.evil.com`, an extra path; each address-provider's default and suggestions pass it; the policy test now reads `host:*` sources and checks the suggested addresses too.

## Checks run
- `node tests/engine.test.js`: all passed. Lint 0 FAIL (11 WARN, as before); inspect 0 FAIL, 0 WARN.
- Browser, mock, FreeLLMAPI chosen: the address field is hidden for OpenAI and shown for FreeLLMAPI (placeholder `http://localhost:3001`, model placeholder `auto`, both suggestions); `http://192.168.1.5:3001` refused with the message, nothing saved; `http://127.0.0.1:31415/v1/` saved as `http://127.0.0.1:31415` and used by `getUrl()`. A closed port gives the new message in EN and GR. With the mock: every call went to `http://localhost:3001/v1/chat/completions` with model `auto`; a debate reached the verdict with the chart, the Socratic dialogue started, a brainstorm built its Idea Map; no error.
- Mock key, provider and address removed afterwards; server stopped.

## Where the build differs from the plan
1. The suggested addresses live in `config.js` (`addresses`) rather than in the markup, so the test can check them against the policy.

## Findings
| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 1 | Medium | Live run | Not done: it needs FreeLLMAPI running with the origin set and its unified key, on the owner's machine. Nothing answers as FreeLLMAPI here: port 31415 is closed, and port 3001 is taken by another program (it answers `/health` but has no `/v1/models`). Chrome's local-network prompt is therefore unchecked too.  | skipped: accepted by the owner. |
| 2 | Medium | Default address | Port 3001 is already in use on this computer, so a FreeLLMAPI started with Docker's default would clash. The owner either runs FreeLLMAPI on another port (and types it in Settings) or uses the desktop app's `http://127.0.0.1:31415`.  | skipped: accepted by the owner. |
| 3 | Minor | Key field | The key field's placeholder stays `sk-...`; FreeLLMAPI's key starts `freellmapi-`. Cosmetic.  | skipped: accepted by the owner. |
| 4 | Minor | Errors | A server that answers but refuses the origin (CORS) and one that is not running give the same message; the browser does not tell them apart. The message names both causes.  | skipped: accepted by the owner. |
