---
status: done   # planned | approved | done
commits: [232686d]
---

# The fixes of the second defect audit

## Goal
The defect audit of 2026-12-22 found four hidden defects, each reproduced. Each fix goes in the file that owns the rule.

| | Severity | Defect | Fix |
|---|---|---|---|
| D1 | High | The sign-in service cannot be reached when the page loads and the access token has run out: after 25 seconds supabase-js reports no session, though it keeps the stored one, and the page wipes that person's keys and models. | `auth.js`, the Supabase adapter: with a session still stored, report `TIMEOUT`, which wipes nothing. |
| D2 | Medium | Refine: the first answer is written, its grading ends the run (no credits, a refused key), and the page shows only the error. | `refine.js`: the answer is kept as an ungraded round, shown and saved. |
| D3 | Low | Another tab changes the provider or tier during a run: the next request takes the run's model to the other provider. | `beginRun()` keeps both; `getProvider()` and `getTier()` answer with them while the run is in flight. |
| D4 | Low | Socrates' reply fails: the answer put back overwrites what was typed meanwhile. | `debate.js`: both stay in the box, the answer first. |

## Not changed
- The state machine `nextAuthState()`: its rule (no session, so wipe) is right; only the event was wrong.
- The page still starts over when the service answers later, as after any late sign-in.

## Verify
A test for each in `tests/engine.test.js`, failing on the old code; the whole suite; a mock browser run of the modes.
