# Review of change 146

Read again by the one who wrote it, on 2026-12-29. There was no independent reading.

## Findings

| # | Severity | Where | What | Outcome |
|---|---|---|---|---|
| 1 | medium | `buildRefineEvalMessages()` in `engine.js` | Whether real models now need fewer rounds, and whether a grader that is shown the old flaws becomes too kind, is not known: no real model was asked. | open: needs a paid run by the owner |
| 2 | low | `refineNext()` in `engine.js` | The best answer is the one with the highest grade, and a grade is a judgement that varies. After one lucky high grade the run builds on that answer and stops after two more that do not beat it. The answer shown at the end was always chosen this way. | open: accepted unless real runs show harm |

## What differs from the plan
- The mock has one more scenario, `gradedrop` (the grades 8, 6 and 9), so that the step back can be tried in the browser too.

## Checks
- `node tests/engine.test.js` and `node tests/credits.test.mjs`: all passed, with three new tests.
- The browser sweep with the mock model: 38 of 38, with `gradedrop` and an unread first grade among them.
- The requests of one Refine run with a Greek question and the grades 8, 6 and 9: six requests, all in Greek. The third round revised the first answer and was told the flaws of the second. The first grade was told of no earlier flaws, the other two were.
- **Not checked**: a real model, the cost and the waiting time.
