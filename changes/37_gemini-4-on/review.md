# Review: Gemini 4 and on only

Review of the uncommitted change 37. Outcome is filled in after the owner's choice: `fixed`, `skipped` (with the reason) or `no_change_needed`.

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 1 | Minor | `config.js` | Gemma 4 and Gemma 3 stay: they are Google's open-weight models, not Gemini. Gemma 3 would go if the rule covers them too. | no_change_needed: the owner committed it as read ("Commit and push") |
| 2 | Minor | `engine.js` | `isThinkingModel()` matches `gemini-N-pro` names; the Gemini 4 names (neon, hydrogen, carbon, argon) are not on it, so they get no reasoning headroom. | no_change_needed until one returns empty; a cut-off Critique reply is retried with twice the budget |

Checks:
- `node tests/engine.test.js`: all passed.
- Lint (`--app`): 0 FAIL, 11 WARN, as before.
