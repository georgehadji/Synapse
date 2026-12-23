# Review: one rule for a second try, and no release before the tests pass

Commit 14c5256. Checked while building; no separate review has run.

## Checks
- New tests were run against the old code first: the table test failed exactly on the changed behaviour, and the loop check failed. The shortlist join and the verdict's cases that stay passed there.
- `node tests/engine.test.js` and `node tests/credits.test.mjs` pass.
- Browser, mock replies, old and new side by side: Decide, Critique, Refine and Brainstorm (EN 1100px, GR 390px) and `ideasfail`, `badmap`, `429rate`, `droplastonce`. Only Brainstorm with `droplastonce` differs: all 12 ideas and the 3 developments arrive; before, 8 ideas and none.

## Open
- Step B: on 2026-12-23 the owner added `engine` under Deployment Checks for Production, as Blocking. Before that, Vercel released without waiting (22 seconds before `engine` ended at 7e75d06, 17 at 72b21af). The push of this line is the first one it applies to.
- `tests/credits-sql.sh` was not run here (CI runs it; no SQL changed).

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
