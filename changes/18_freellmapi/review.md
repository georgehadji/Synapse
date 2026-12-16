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

## Code review (after aa68c4a)
| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 5 | Important | `api.js` errorMessage | A reply cut off mid-stream showed the "can't reach / DASHBOARD_ORIGINS" text. | fixed: only a fetch with no response raises the new `unreachable` code (for address providers); a broken stream keeps `network`. |
| 6 | Important | `config.js` default address | With no address saved, the key and question went to whatever listened on `localhost:3001` (another program here). | fixed: no default (`url` removed for FreeLLMAPI); `getUrl()` is null and calls stop with `no_address` until one is saved; the eval needs `--address`. Supersedes finding 2. |
| 7 | Important | `evals/socratic/run.js` | `auto` as dialogue and judge model made scores belong to no model. | fixed: with an address provider, `--model` and `--judge-model` must be model ids, not `auto`. |
| 8 | Nit | `config.js` timeout | 90 s idle limit could cut FreeLLMAPI's failover. | fixed: `idleTimeoutMs: 180000` on the provider, used by `api.js`. |
| 9 | Nit | Settings spacing | The address field lost the 0.75rem gap. | fixed: `#address-field:not([hidden])` is a flex column with the same gap (measured 20px, as Model and Provider). |
| 10 | Nit | Copied values | Example address in both message strings; site URL in the map. | fixed: the message fills `{address}` from `addresses[0]`; the map points at the canonical URL in `index.html`. |
| 11 | Nit | `localEndpoint()` | Full `/v1/chat/completions` path or no scheme was refused. | fixed: both accepted (tests added); the message names the `http://localhost` / `http://127.0.0.1` start. |
| 12 | Nit | `vercel.json` connect-src | Every local port allowed. | skipped: the owner must be able to pick a free port (3001 is taken here); script-src still blocks injected script. |

Checked: tests all pass; lint 0 FAIL, inspect 0 FAIL 0 WARN; browser: `no_address` message before an address is saved, `unreachable` with the address in EN and GR for a closed port, the generic network text for a stream cut without finish, `localhost:59999/v1/chat/completions` saved as `http://localhost:59999`, the invalid message names the example, a mock debate to the verdict through `http://127.0.0.1:31415`; eval refuses `auto` and a missing `--address`.
