---
status: done  # planned | approved | done
commits: [d751a74]
---

# Change 48: fix the six review findings on Refine

## Goal
The code review of change 47 (commit `094d279`, findings in `changes/47_self-refine/review.md`) found two important
issues and four nits; the owner asked (2026-12-17): "Plan the fixes".

## The fixes

| # | Finding | Fix | Where |
|---|---|---|---|
| 1 | The cap fires only beside a HIGH flaw | Cap a grade at or above the target to 8.9 beside any HIGH or MED flaw, as Reasoner's `_SERIOUS` does. Only LOW flaws let a 9 stand | `engine.js` `effectiveScore`; `map/architecture.md`; `changes/47_self-refine/plan.md` says HIGH only, so its line is corrected |
| 2 | CRITICAL, SEVERE, MAJOR become Medium | Read CRITICAL, SEVERE and MAJOR as HIGH and MEDIUM as MED; anything else unknown stays MED | `engine.js` `parseRefineEval` |
| 3 | Grades show many decimals | `refineScore` rounds to one decimal, so every grade (title, result, Copy, revision prompt) reads like 8.3 | `engine.js` |
| 4 | A hard error mid-run hides the best answer | When at least one round (Refine) or one answer (Critique) exists, the catch shows the error box and still renders the result, with a new outcome "Stopped after round/step {n}: the next request failed (see above)"; the error text stays in the error box above, not repeated | `refine.js`, `critique.js`, `i18n.js` (EN, GR) |
| 5 | The max_rounds outcome can be false | Reword to "Stopped after {n} rounds, the most allowed. The answer never reached the target grade of {target}/10." (Greek too) | `i18n.js` |
| 6 | Enter starts a paid run | In Critique and Refine, Enter adds a new line and only the send button starts the run; Decide and Brainstorm keep Enter (they go to the free selection step first). The hint under the box says so per mode ("Press the button to start · Enter for a new line") | `app.js` keydown, `applyMode()`; `i18n.js`; `map/design.md` |

`tests/mock-fetch.js`: the 9/10 grade lists a LOW flaw (today it lists a MED one, which fix 1 would cap, so the
mock run would never reach the target). A new mode `revise401` answers the 2nd revision (Refine) or the 2nd relay step (Critique)
with HTTP 401, for fix 4.

## Not in scope
The other open nits from the change 43-44 review; real model replies.

## Checks
- `node tests/engine.test.js` with new cases: MED caps and LOW does not; CRITICAL/SEVERE/MAJOR read as HIGH and
  MEDIUM as MED; `refineScore` rounds (8.333 to 8.3, 83.3 to 8.3).
- Lint 0 FAIL (11 WARN baseline); inspect 0/0.
- Mock browser: the ok run still reaches the target at round 3; `revise401` shows the error and the
  round-1 best answer (Refine) and the first answer (Critique); Enter in Refine and Critique adds a line and starts
  nothing, the button starts the run; Enter in Decide still opens the selection; the hint text per mode in EN and GR.
