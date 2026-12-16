---
status: done  # planned | approved | done
commits: [cd67f42]
---

# Defect audit fixes

## Goal
Fix the five defects that the `/defect-audit` of 2026-12-17 found. The owner approved all five ("Apply all five").

## Scope
- `modals.js`:
  - F1: a key whose prefix names a provider (`sk-or-` OpenRouter, `freellmapi-` FreeLLMAPI), saved under another provider, switches to its own provider first. Before this fix, a FreeLLMAPI key could be sent to api.openai.com.
  - F2: closing Settings with a refused server address shows the error in a notice. Before this fix, the address was dropped without a word.
  - F5: the comment "empty means its default" now says there is no default.
- `engine.js`:
  - F3: `withoutRejectedParam()` checks the body's own keys (`Object.hasOwn`), so an inherited name such as `constructor` cannot cause identical repeat requests.
  - F4: `parseIdeas()` reads a probability above 1 and up to 100 as a percent (5 means 0.05), so the rare badge is right.
- `i18n.js`: `notice_switched_openrouter` becomes `notice_switched_provider` with `{provider}` (EN and GR).
- `map/architecture.md`: the key-prefix switch and the address notice.

## How it is checked
- Tests changed:
  - `withoutRejectedParam` returns null for `'constructor'`;
  - `parseIdeas` reads 5 as 0.05, keeps 1 as 1, and clamps 150 to 1 (this replaces the old 1.7 → 1 case).
- Browser check (mock values, localhost):
  - F1: saving `freellmapi-…` under OpenAI switched the provider to FreeLLMAPI and stored the key there. The OpenAI slot stayed empty and the notice was right.
  - F2: closing with `example.com:80` showed the notice; closing with `127.0.0.1:31415/v1` saved `http://127.0.0.1:31415`.
  - The hidden browser pane does not fire native dialog `close` events, so the close handler was triggered with a dispatched `close` event.

## Out of scope
- A live FreeLLMAPI run, and production reaching localhost (`upgrade-insecure-requests`, Chrome's local network permission).
