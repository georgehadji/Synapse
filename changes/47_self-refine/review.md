# Review: Refine, a fourth mode with Reasoner's evaluator

Review of commit `094d279` (code review, high effort, 2026-12-17). Outcome is filled in after the fixes: `fixed`, `skipped` (with the reason) or `no_change_needed`.

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 1 | Important | `engine.js` `effectiveScore` | The grade is capped only beside a HIGH flaw. Reasoner caps beside any of CRITICAL, SEVERE, MAJOR, HIGH, MED, MEDIUM (`flows/self_refine.py` `_SERIOUS`), so Refine can stop at a self-graded 9 with Medium flaws open. | fixed in change 48 |
| 2 | Important | `engine.js` `parseRefineEval` | A severity outside HIGH/MED/LOW (CRITICAL, SEVERE, MAJOR) becomes MED: it is shown as Medium and never caps the grade. Models without strict JSON output send such labels. | fixed in change 48 |
| 3 | Nit | `refine.js` `refineGrade` | A grade is shown unrounded ("self-graded 8.333/10") when the model's score has many decimals or is out of 100. | fixed in change 48 |
| 4 | Nit | `refine.js` `startRefine` | A hard error mid-run (no credit, auth) shows the error and no best answer, though earlier rounds were graded. Critique has the same gap. | fixed in change 48 |
| 5 | Nit | `i18n.js` `refine_outcome_max_rounds` | "The model never graded its answer 9/10 or higher" is false when a 9 or more was capped to 8.9. | fixed in change 48 |
| 6 | Nit | `app.js` submit, Enter key | Enter starts a paid run of up to 10 requests with no confirm. Critique does the same. | fixed in change 48 |

Checks run:
- `node tests/engine.test.js`: all passed (before the review).
- Lint: 0 FAIL, 11 WARN (baseline). Inspect: 0 FAIL, 0 WARN.
- Mock browser (OpenRouter): target reached at round 3; one unread grade degrades a round; two stop the run; Premium sends `gpt-6.3-astra`; Back cancels; 390px Greek fits.
