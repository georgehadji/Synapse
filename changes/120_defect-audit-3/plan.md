---
status: done   # planned | approved | done
commits: [c2142f7]
---

# The fixes of the third defect audit

## Goal
The defect audit of 2026-12-22 found four more defects, each reproduced in Chrome. Each fix goes in the file that owns the rule.

| | Severity | Defect | Fix |
|---|---|---|---|
| D1 | Medium | A provider fails after its reply has begun (OpenRouter sends the error, with its HTTP status in `code`, inside the stream): the page calls it unknown and never asks again, so a Decide run is lost at its verdict. | `engine.js` passes the status on, `api.js` names the error by it, and `openaiText()` asks once more after a 5xx. |
| D2 | Low | A new key pasted over the masked one is lost when the provider changes. | `modals.js`: only a field that still shows the mask is emptied, the rule Save already follows. |
| D3 | Low | After a run the person changes the provider and goes on with Socrates: his calls are added to the run's cost line, under the first provider's name. | The `synnous:usage` event names the provider; `app.js` counts only the run's own. |
| D4 | Low | Back from Stripe's page with a full page load: the browser puts the question back itself, so the kept draft is thrown away with its mode and sources. | `restoreDraft()` goes on when the question in the box is the same. |

## Not changed
- A rate limit inside a reply is named, but not asked again at once: it would only be met again.
- The dialogue still uses the provider chosen now, not the run's.

## Verify
A test for each in `tests/engine.test.js`, failing on the old code; both suites; the four cases in Chrome.
