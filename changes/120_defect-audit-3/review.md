# Review of change 120

| # | Severity | Where | What | Outcome |
|---|---|---|---|---|

Nothing was found to fix.

## Checked
- `node tests/engine.test.js` (278) and `node tests/credits.test.mjs` (27) pass. The four new tests fail on the old code.
- In headless Chrome, the old page against the new, with fake replies and made-up keys: a Refine run whose grading breaks off with a 502 now finishes; a reply that breaks off twice says the provider had a server problem; a key typed over the masked one stays; the cost line keeps the run's own amount; the draft's mode and sources come back.

## Not checked
- A real provider failure inside a reply: the format is the one in OpenRouter's documentation.
- D4 with the real payment page. The browser's page cache was off in the check; with it on, Back usually shows the page as it was left.
