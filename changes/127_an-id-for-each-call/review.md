# Review: an id for each call

Not committed yet. Checked while building; no separate review has run.

## Checks
- The new tests were run against the old code first and failed there: the header after the hold and not before it, both server lines, the reply's id in the decoder, both ids in the page's line.
- `node tests/engine.test.js` and `node tests/credits.test.mjs` pass.
- Browser, mock replies: a Refine run with a key logs `call: null` and a `reply_id` for each request; one with credits logs both.

## Open
- Live, by the owner, once credits work in production: after one paid question, the `call` in the console is a row in `credit_calls`.

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
