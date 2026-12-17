# Review: change 39

| # | Finding | Outcome |
|---|---|---|
| 1 | `isThinkingModel` names `moonshotai/kimi-k2-thinking`, which is no longer on the curated list. It still matches if picked from the catalogue tail. | no_change_needed: the regex covers catalogue picks too |
| 2 | `tests/engine.test.js` uses `xiaomi/mimo-v2.5` in a `critiquePair` test. It tests lab matching, not the list. | no_change_needed |

## Checks
- `node tests/engine.test.js`: all passed.
- Lint: 0 FAIL, 11 WARN (baseline).
