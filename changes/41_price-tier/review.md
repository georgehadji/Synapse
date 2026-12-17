# Review: change 41

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 1 | Low | `roster.js` | The tiers are fixed from 2026-12-17 prices; OpenRouter prices move. | no_change_needed: refresh with the model list (comment in `roster.js` says how) |
| 2 | Low | `app.js` | Model and tier show on OpenRouter only. | no_change_needed: elsewhere the thinker does not speak through that model |

## Checks
- `node tests/engine.test.js`: all passed (tier 1-5 for every thinker).
- Lint: 0 FAIL, 11 WARN (baseline).
- Local page, OpenRouter on: 25 cards show `<model> <tier>`, for example `claude-sonnet-5.5 $$$$`, `glm-5.4 $$$`, `claude-opus-5.5 $$$$$`; the tier reads "Cost 4 of 5".
