---
status: done  # planned | approved | done
commits: [c8510a8]
---

# Decide ranks fairly when one critic is strict

## Goal
A proposal wins in Decide because it is better, not because the model that wrote it gives low scores. The verdict says so when the result was close.

## The audit
All of Decide was read on 2026-12-29: `debate.js` up to the verdict, and the jury's prompts and rules in `engine.js`. The ranking was tried with made-up scores and in a simulation. No run of a real model was measured.

| # | Severity | Where | What | Why it matters |
|---|---|---|---|---|
| 1 | high | `juryRanking()` in `engine.js` | A model scores the other proposals and never its own, so a strict model lowers its rivals and not itself. In a trial with three equal proposals where A's model gave 4s and the others 7s, the ranking was A 7, B 5.5, C 5.5. | The strictest model tends to win, and the verdict is told to follow the winner. The judge's rating of each critic softens this but does not remove it. |
| 2 | medium | `buildJuryCritiqueMessages()` in `engine.js` | The four scores and the penalty go from 0 to 10, but the prompt does not say what the numbers mean. | Each model uses its own scale, which feeds fault 1. |
| 3 | low | `buildJuryVerdictMessages()` in `engine.js` | The verdict follows the first proposal, however small its lead. | 7.1 against 7.0 reads like a clear win. |

Found sound: names are hidden from critics and judge, the judge does not rate a critic from its own lab, claims are checked against the person's excerpts, what happens when a request fails, the rules for safety, and which models do which step.

## Scope
| # | Mends | What |
|---|---|---|
| 1 | 1 | The ranking estimates how strict each critic is from the proposals it shares with the others, and takes that out before the mean. The judge's rating still weighs each critic. With two proposals there is one score for each and nothing to compare, so the scores stay as they are. |
| 2 | 1 | One sentence under the ranking says that the scores are corrected for strict and lenient critics, because they are no longer the plain mean of the scores shown above. In English and Greek. |
| 3 | 2 | The prompt explains the scale: 9 or more, nothing material to change; 7, sound with real gaps; 5, significant problems. These are the words Refine's grader gets. |
| 4 | 3 | When the first two are less than half a point apart, the verdict calls the result close and says what would tip it. |

- Files: `engine.js`, `debate.js`, `i18n.js`, `tests/engine.test.js`, `map/architecture.md` (the Decide entry).
- What stays: the models, the number of requests, the cost, the judge, and saved runs, which keep the ranking they were saved with.

## What the simulation showed
How often the truly best of three proposals came first, in 40,000 made-up juries for each row. The units are those of the difference between proposals.

| Critics differ in strictness | Random error in a score | Today | Corrected |
|---|---|---|---|
| not at all | 0.5 | 84% | 82% |
| by 0.5 | 0.5 | 81% | 82% |
| by 1 | 0.5 | 75% | 82% |
| by 1.5 | 0.5 | 68% | 82% |
| by 1 | 1 | 67% | 69% |
| not at all | 1 | 72% | 69% |

## Risks
- When the critics are equally strict, the correction makes the ranking slightly worse (2 to 3 points in the simulation). How much the real models differ is not known; saved runs of real questions could show it.
- Half a point as the limit for a close result is a judgement, not a measurement.

## How it is checked
- Tests: equal proposals tie however strict one critic is; the best one wins against a strict critic's own; unequal ratings by the judge, a missing critic, two proposals and an unscored proposal; scores stay from 0 to 10; the prompts carry the scale and the rule for a close result.
- Browser check (mock mode): the sweep of the `verify` skill, and the ranking with its new sentence at 375 pixels and desktop width, in both themes and languages.
- With real models, by the owner and paid: the same question before and after.

## Out of scope
- The Android app. It gets the ranking and the prompts when it takes the new `engine.js`; the sentence under the ranking needs a change of its own there.
- The penalty for confident wrong claims, which can count the same fault twice. It needs real runs to judge.
