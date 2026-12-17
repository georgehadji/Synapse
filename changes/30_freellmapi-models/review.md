# Review: FreeLLMAPI's model names in Settings

Review of the uncommitted change 30. Outcome is filled in after the owner's choice: `fixed`, `skipped` (with the reason) or `no_change_needed`.

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 1 | Minor | Check | The shape of FreeLLMAPI's real `/v1/models` reply was not seen: the owner's server needs the key, which was not used. The code reads the OpenAI-style `data[].id`, and an unknown shape adds nothing. | open: confirm with the real server |
| 2 | Minor | `modals.js` | An unreachable address logs the browser's own network error in the console (for example `ERR_CONNECTION_REFUSED`); the page shows nothing. | no_change_needed |
| 3 | Minor | `modals.js` | The list is read again each time Settings opens. It is one local request. | no_change_needed |

Checks:
- `node tests/engine.test.js`: all passed.
- Browser, mock values (`http://localhost:8001`):
  - with no key, opening Settings sent no request, and the list held the five `auto` options;
  - saving a key read the list once: `meta/llama-3.3-70b` and `google/gemini-2.5-flash` joined, without a second `auto`, and stayed after reopening;
  - with those two set as Model and Critic model, Critique ran to the end with requests on both models;
  - with an address no server answers, the list stayed at the five `auto` options, and the page showed no error.
- Lint (`--app`): 0 FAIL, 11 WARN, as before. Inspect: 0 FAIL, 0 WARN.
