# Review of change 143

| # | Severity | Where | What | Outcome |
|---|---|---|---|---|

Nothing was found to fix.

## Checked
- `node tests/engine.test.js` (343) and `node tests/credits.test.mjs` (28) pass. The two new tests fail on the old code.
- The mock browser sweep: 16 of 16, with a dropped connection in Critique and Brainstorm and a late 401 in Decide added.
- In the page, against a local server that really breaks the connection, with both limits shortened: a reply that breaks off or goes silent after its finish reason is kept, with one request; half a reply is still a network error; endless keep-alive lines end at the limit as a timeout; Stop still stops.

## Not checked
- A real provider: neither failure can be brought about there. Whether OpenRouter ends a hung request by itself is not known.
- `tests/credits-sql.sh`: Docker was not running, and nothing in the database or `api/` changed.
