# Review of change 145

Read again by the one who wrote it, on 2026-12-29. There was no independent reading.

## Findings

| # | Severity | Where | What | Outcome |
|---|---|---|---|---|
| 1 | medium | `buildCritiqueRelayMessages()` in `engine.js` | Whether real models now stop earlier, and whether they stop too early, is not known: no real model was asked. The prompt is a judgement until two questions are compared, as the plan says. | open: needs a paid run by the owner |
| 2 | low | The same prompt | "A claim without support" can be read strictly: an ordinary answer rarely gives sources, so a strict reviewer may call many of its claims unsupported and go on to the limit. If real runs show it, limit it to claims the answer rests on. | open: decide after the paid run |

## What differs from the plan
- Something the reader needs to be safe is named among the real faults. Without it, the higher bar could have let a reviewer pass an answer that does not point someone in danger to help.

## Checks
- `node tests/engine.test.js` and `node tests/credits.test.mjs`: all passed, with one new test for the prompt.
- The browser sweep with the mock model: 41 of 41, five of them Critique's own failures (the limit of reviews, a server error, replies without markers once and always, an empty first answer).
- The requests of one Critique run with a Greek question, to the limit: five requests, all in Greek. The first review carries no earlier one, the second one, the third two and the fourth three, oldest first.
- **Not checked**: a real model, the cost and the waiting time.
