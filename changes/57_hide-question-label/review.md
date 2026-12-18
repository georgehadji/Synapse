# Review: hide the "Enter your question" label

Review of commits <sha>. Outcome is filled in after the fixes: `fixed`, `skipped` (with the reason) or `no_change_needed`.

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|

Checks run:
- `node tests/engine.test.js`: all passed. Lint 0 FAIL, 11 WARN (baseline).
- Inspect: 0 FAIL, 1 WARN `[hero-void] @1440px 33% of the first screen is one empty block`. Kept: the owner asked
  for Grok's centred start screen, whose empty space around the chat box is the design; the block sits in the exact
  middle (446px of 446px).
- Local page, 1440px, English and Greek: label not shown (1px); the box's name is the label text in each mode.
