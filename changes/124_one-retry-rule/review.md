# Review: one rule for a second try, and no release before the tests pass

Not committed yet. Checked while building; no separate review has run.

## Checks
- New tests were run against the old code first: the table test failed exactly on the changed behaviour, and the loop check failed. The shortlist join and the verdict's cases that stay passed there.
- `node tests/engine.test.js` and `node tests/credits.test.mjs` pass.
- Browser, mock replies, old and new side by side: Decide, Critique, Refine and Brainstorm (EN 1100px, GR 390px) and `ideasfail`, `badmap`, `429rate`, `droplastonce`. Only Brainstorm with `droplastonce` differs: all 12 ideas and the 3 developments arrive; before, 8 ideas and none.

## Open
- Step B needs the owner's two settings in the Vercel dashboard (plan, step B).
- Step B's check (live files change only after `engine` ends) is for the next push.
- `tests/credits-sql.sh` was not run here (CI runs it; no SQL changed).

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
