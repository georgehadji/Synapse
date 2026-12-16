---
status: done  # planned | approved | done
commits: [aa68c4a, 6ae3957]
---

# FreeLLMAPI: free models through your own router

## Goal
The owner (or any visitor who runs it) can use Synapse with free models: Settings offers a third provider, FreeLLMAPI, which sends every call to a FreeLLMAPI server running on the same computer. That server picks a free model from the providers whose keys it holds and switches provider when one hits its limit.

## Facts found (research, before)
FreeLLMAPI (`C:\Users\tesse\Documents\Vibe Coding\freellmapi`, read only, `.env` not read):
1. A Node server, not a library. It holds the keys of up to 87 free providers, encrypted, tracks each key's limits and cool-downs, and updates its model list from a signed feed. None of that can run in a static page, and most of those providers refuse calls from a browser, so Synapse uses the server instead of copying it.
2. It serves the OpenAI chat format at `POST <server>/v1/chat/completions` with `Authorization: Bearer <unified key>` (the one key shown on its Keys page): the call `api.js` already makes. Streaming and `stream_options.include_usage` are accepted (`server/src/routes/proxy.ts:789`).
3. `model: "auto"` follows the owner's fallback chain; `auto:smart`, `auto:fast`, `auto:reliable`, `auto:balanced` and `auto:<profile>` steer one request (`docs/en/api/01-rest-api.md`, "Routing strategies").
4. Address: `http://localhost:3001` (Docker, source run), `http://127.0.0.1:31415` (desktop app).
5. Browser calls are refused unless the page's origin is listed: CORS allows only its own dashboard origins plus `DASHBOARD_ORIGINS` (`server/src/app.ts:57`, `:195`). A refused call reaches Synapse as a network error, indistinguishable from a server that is not running.
6. Structured output is enforced only on non-streamed replies; Synapse streams everything, so a malformed verdict is possible. Synapse already checks it (`parseVerdict`) and falls back (`fallbackVerdictText`). With `model: "auto"`, `engine.js`'s rules already send `max_tokens` and `temperature` and put the schema in the prompt only (`supportsJsonSchema` is false): no change there.
7. `X-Routed-Via` (which model answered) is not exposed to pages (no `Access-Control-Expose-Headers`), so Synapse cannot show it.

## Scope
1. **`config.js`**: a `freellmapi` entry in `PROVIDERS`: `name: 'FreeLLMAPI'`, `url: 'http://localhost:3001/v1/chat/completions'` (the default address), `storage: { key, model, address }` (`synapse_freellmapi_*`), `model: 'auto'`, `models: ['auto', 'auto:smart', 'auto:fast', 'auto:reliable', 'auto:balanced']`. `address` in `storage` is what marks a provider whose server address can be changed.
2. **`engine.js`**: `localEndpoint(address, path)`, pure: accepts `http://localhost:<port>` or `http://127.0.0.1:<port>` (a trailing slash or `/v1` is tolerated), returns the chat URL, or `null` for anything else. Loopback only, because the site's policy (item 5) allows nothing else.
3. **`api.js`**: `getUrl(provider)`: the saved address through `localEndpoint()` when the provider has one, else `CONFIG.PROVIDERS[provider].url`. `openaiStream()` fetches `getUrl(provider)`. A network error on FreeLLMAPI shows `error_network_local` instead of the generic text: "Couldn't reach FreeLLMAPI at {address}. Is it running, and is this site in its DASHBOARD_ORIGINS?"
4. **`index.html` + `modals.js`**: the provider list gains FreeLLMAPI; a "Server address" field (with suggestions `http://localhost:3001` and `http://127.0.0.1:31415`) is shown only for a provider with `storage.address`, saved like the model field, refused with an inline message when `localEndpoint()` returns `null`. The key field is reused for the unified key.
5. **`vercel.json`**: `connect-src` gains `http://localhost:* http://127.0.0.1:*`. Chrome and Firefox do not treat calls to `localhost` or `127.0.0.1` as mixed content, so the HTTPS site may reach them (Safari unverified).
6. **`i18n.js`** (EN and GR): `provider_address_label`, `provider_address_invalid`, `error_network_local`, and `privacyTooltip` rewritten: with FreeLLMAPI the key goes to your own server, and your questions go on to whichever free providers you enabled there.
7. **`evals/socratic/run.js`**: `KEY_VARS.freellmapi = 'FREELLMAPI_API_KEY'`, so the Socratic eval can run at no cost (`--provider freellmapi`, default address). One line.
8. **`tests/mock-fetch.js`**: the URL match also takes `localhost` and `127.0.0.1`, so the browser check runs with FreeLLMAPI chosen.
9. **`map/architecture.md`** (API client: the third provider, the address, why loopback only; deploy: the policy line) and **`tests/CONTEXT.md`** (the mock with FreeLLMAPI).

Owner's one-time setup, written in `map/architecture.md` (the network error above points at it): in FreeLLMAPI's `.env`, `DASHBOARD_ORIGINS=https://synapse-beryl-nine.vercel.app,http://localhost:8000`, restart it, copy the unified key into Synapse.

## How it is checked
- `node tests/engine.test.js`, with new tests: `localEndpoint()` accepts the two loopback forms (with and without `/v1`, trailing slash) and refuses `https://example.com`, `http://192.168.1.5:3001`, `javascript:`, an empty string; the policy test (already tying `connect-src` to each provider's `url`) covers the new default; every provider with `storage.address` has a default `url` that `localEndpoint()` accepts.
- Browser, mock (FreeLLMAPI chosen, mock key): Settings shows the address field only for FreeLLMAPI and refuses a LAN address; a debate runs to the verdict; the Socratic dialogue and a brainstorm run; a call to a closed port shows `error_network_local` in EN and GR.
- Live, owner's machine, no spend (free models): FreeLLMAPI running with the origin set; one debate on the deployed site and one on `localhost:8000`. Chrome asks once for access to the local network; the answer is recorded in `review.md`. Safari and Firefox noted if tried.
- taste-skill lint and inspect: 0 FAIL.

## Out of scope
- Making free models available to every visitor: that needs the unified key off the page, so a server of Synapse's own (a proxy), which this static site does not have.
- Showing which model answered (`X-Routed-Via` is not exposed; needs a FreeLLMAPI change).
- A FreeLLMAPI server on another machine or domain (the policy allows loopback only; adding one origin to `vercel.json` is the path if it is ever wanted).
- Sending `response_format` to FreeLLMAPI (streamed replies are not enforced there; the prompt and `parseVerdict` already cover it).
