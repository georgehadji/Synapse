---
status: done  # planned | approved | done
commits: [6ff40f7]
---

# Refine builds on its best answer

## Goal
A Refine run improves the best answer it has, is graded by the same measure in every round, and stops when no fault that matters is left. Fewer wasted rounds mean less waiting and a lower cost.

## The audit
All of Refine was read on 2026-12-29: `refine.js`, its prompts and rules in `engine.js`, and `CONFIG.REFINE`. No run of a real model was measured.

| # | Severity | Where | What | Why it matters |
|---|---|---|---|---|
| 1 | medium | `refineRound()` in `refine.js` | A revision always starts from the last answer, even when the last one was graded lower than the one before. | After a step back, the next round repairs the worse answer. The best one is shown at the end, but no round builds on it again. |
| 2 | medium | `buildRefineEvalMessages()` and `effectiveScore()` in `engine.js` | The grader is told that only a HIGH flaw rules out a 9. The app also lowers a 9 to 8.9 beside a MED flaw. | A grader that follows its prompt can give 9 with a MED flaw, and the run goes on without the grader having meant it. |
| 3 | medium | The same prompt | HIGH, MED and LOW are never explained, and only LOW lets a run stop. | A strict grader can call a matter of taste MED, and the run probably goes on to its limit: 5 rounds, 10 requests. |
| 4 | medium | The same prompt | Each grade starts from nothing. The grader does not see which flaws the revision was meant to fix. | It can miss that a flaw is still there, or measure each round differently, so the grades are hard to compare. |
| 5 | low | `buildRefineReviseMessages()` | Nothing asks the revised answer to stay as long as the question needs. | It can grow with every round, as Critique's did before change 145. |

Found sound: how a grade is read, the cap itself, the stop rules, the time limit, what happens when a request fails, what is shown and saved, and the instruction that a missing pointer to help is a HIGH flaw.

## Scope
| # | Mends | What |
|---|---|---|
| 1 | 1 | A revision starts from the best graded answer and its flaws. When the last grade could not be read, it starts from the last answer, as today. When a later attempt was worse, the prompt also carries that attempt's flaws, so that it is not repeated. |
| 2 | 2, 3 | The prompt explains the three words. HIGH: wrong, unsafe or misleading. MED: something missing or unclear that would change what the reader does or believes. LOW: the rest, such as wording, order or further detail. A 9 or more is ruled out by a HIGH or a MED flaw, as in the code. |
| 3 | 4 | From the second round on, the grader gets the flaws the revision worked on, without the earlier grade. It checks them first, and lists again any that is still there. |
| 4 | 5 | The revised answer is no longer than the question needs. |

- Files: `engine.js` (the two prompts, and a small rule for which round to revise), `refine.js`, `tests/engine.test.js`, `map/architecture.md` (the Refine entry).
- What stays: the models, the target of 9, the limit of 5 rounds, the time limit, the level of thinking, the screens and their texts, and saved runs.

## Risks
- A grader that is shown the old flaws may be too pleased that they are gone and miss new ones. The prompt asks for new ones too.
- With LOW explained, a run may stop at a 9 that a stricter grader would have refused. That is the intent, but only real runs show whether it goes too far.

## How it is checked
- Tests: after the grades 8 and 6, the third round revises the first answer and is told the flaws of the second; after a grade that could not be read it revises the last one; the first grade is told of no earlier flaws, later ones are, fenced against markup; the three words are explained and the prompt agrees with `effectiveScore()`; calls without the new inputs still work, as the Android app makes them.
- Browser check (mock mode): the sweep of the `verify` skill, and the requests of one Refine run.
- With real models, by the owner and paid: the same question before and after. Compare the rounds, the grades, the cost line and the answers.

## Out of scope
- The Android app. It gets parts 2 and 4 when it takes the new `engine.js`; parts 1 and 3 need a change of their own there.
- The target and the limits. They are single numbers in `CONFIG.REFINE`, to be decided on real runs.
