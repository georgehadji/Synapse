# Review: four defects found by a hunt

Not committed yet. Checked while building; no separate review has run.

## Checks
- Four new tests, run against the old code first: all four failed there.
- `node tests/engine.test.js` and `node tests/credits.test.mjs` pass.
- Browser, mock replies, old and new: each defect shown on the old code and gone on the new, with New Inquiry, Back from a new result, a finished run and a normal verdict unchanged.

## Open
- Whether OpenRouter charges a call that breaks before its first word is unknown. `api/chat.mjs` settles it at zero, without a `MONEY:` line.

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
