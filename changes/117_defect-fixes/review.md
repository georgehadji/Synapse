# Review of change 117

| # | Severity | Where | What | Outcome |
|---|---|---|---|---|

Nothing was found to fix.

## Checked
- `node tests/engine.test.js` (270) and `node tests/credits.test.mjs` (27) pass. The four new tests fail on the old code.
- The real `vendor/supabase.js` with a stored session whose access token has run out: offline, and with a 503, it reports no session after 25 seconds and keeps the stored one; a revoked session it drops first, so that one is still wiped.
- Mock browser run, OpenRouter: Decide, Brainstorm, Critique and Refine finish without an error while the saved provider changes to OpenAI during the run. After the run the new provider counts.
- Refine with the grading refused (402): the error, then the answer, marked as not graded, its round in the list, and Saved.

## Not checked
- D1 on the live site with the sign-in service blocked, and D3 with two real tabs.
- D4 in the browser: its test covers it.
