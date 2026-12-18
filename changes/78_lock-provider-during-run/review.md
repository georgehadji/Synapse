# Review: Keep the provider stable during a run

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 1 | Medium | `modals.js` provider switching | A provider change during an active mode run could route later requests to a different endpoint and key than the captured model expects. | fixed |

Checks: traced the provider selector and key-prefix auto-switch through `setProvider()`; both now refuse provider changes during `debating` or `judging`, and the selector returns to the active provider. Confirmed the notice exists in English and Greek. Tests were not added or run, as specified in the approved plan.
