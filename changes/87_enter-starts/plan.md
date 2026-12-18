---
status: done   # planned | approved | done
commits: [0be0dc3]
---

# Enter starts the run, and one home for each tier model

## Why
The owner asked that Enter starts the run (change 84 had made it a new line), and that the single-source-of-truth rule holds.

## What
- `app.js`: a `keydown` handler on the question box clicks the send button on Enter, except with Shift or while an IME is composing. The hint is `composer_hint` in every mode; `composer_hint_button` removed.
- `config.js`: each tier model is named once in `TIER_MODELS` (id and seat name); `CONFIG.TIERS` refers to it. The stale `TIERS` comment is rewritten.
- `map/architecture.md` points at `CONFIG.TIERS` and `TIER_MODELS` instead of copying model names and the Enter rule.
- A test checks that every council seat has its `--color-<n>` token in `style.css`.

## Check results
Tests all passed; lint 0 FAIL, 10 WARN. Browser (mock): Shift+Enter and an IME Enter did nothing; plain Enter moved to the debate phase. The `config.js` change is covered by the tests only.
