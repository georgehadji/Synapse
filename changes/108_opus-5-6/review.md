# Review: Switch Claude Opus 5.5 to Claude Opus 5.6 in Premium

Review of the working tree before its commit. Outcome is filled in after the fixes: `fixed`, `skipped` (with the reason) or `no_change_needed`.

Checked: 238 tests; in the browser with the mock, Premium: Decide, Brainstorm and the Socratic dialogue send `anthropic/claude-opus-5.6` in every Claude step. No real model call.

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 1 | nit | `api.js`, `classifyHttpError()` | With an OpenRouter account that allows only zero-retention hosts, Premium's Claude steps fail as an unavailable model; the message does not say why. Accepted in the plan. | `skipped` (accepted when the plan was approved) |
| 2 | unverified | a real call | A reply from Opus 5.6 through OpenRouter, and its Greek, were not tried (it needs a paid run). | `skipped` (not picked before the commit) |
