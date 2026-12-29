# Review of change 148

Read again by the one who wrote it, on 2026-12-29. There was no independent reading.

## Findings

| # | Severity | Where | What | Outcome |
|---|---|---|---|---|
| 1 | medium | `juryRanking()` in `engine.js` | How much real models differ in strictness is not known. If they hardly differ, the correction makes the ranking slightly worse, as the plan says. | open: needs real runs; the scores of saved Decide questions could show it without a new cost |
| 2 | low | `renderJuryRanking()` in `debate.js` | Real scores are never perfectly even, so the sentence about the correction will show under almost every new ranking. | open: accepted, it is true each time |

## What differs from the plan
- The penalty has its measure in the prompt too: 1 to 3 when a wrong claim is a side point, 4 or more when the answer rests on it.
- The code decides whether a result is close and says so in the record. The verdict only has to follow it.
- The mock has one more scenario, `strictcritic`.

## Checks
- `node tests/engine.test.js` and `node tests/credits.test.mjs`: all passed, with new tests for the ranking, the sentence, the scale and a close result. The older test of the weights now runs without the correction.
- The browser sweep with the mock model, together with change 147: 42 of 42.
- The ranking with its sentence: in Greek, dark, at 375 pixels, and in English, light, at desktop width. Nothing is wider than the page. It is absent when the critics are equally strict. The rule that decides it also leaves it out for the ranking of a run saved before this change, and a ranking of that kind, drawn on the page, had no sentence.
- The other pairs of theme, language and width were not looked at. The sentence uses the same style as the notes around it.
- **Not checked**: a real model.
