# Review: the Premium note no longer moves the chat box

Review of commits <sha>. Outcome is filled in after the fixes: `fixed`, `skipped` (with the reason) or `no_change_needed`.

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|

Checks run:
- `node tests/engine.test.js`: all passed. Lint 0 FAIL, 11 WARN (baseline). Inspect 0 FAIL, 1 WARN (the accepted
  `hero-void` of change 57).
- Local page with a mock OpenRouter key, 1440px dark (EN, GR) and 390px light touch (GR): mode buttons and chat box
  at the same place with Premium off and on (0px); note centred under the hint (desktop) or the box (phone), clear of
  the footer; no overflow, no console errors.
