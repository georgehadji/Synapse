# Review of change 147

Read again by the one who wrote it, on 2026-12-29. There was no independent reading.

## Findings

| # | Severity | Where | What | Outcome |
|---|---|---|---|---|
| 1 | medium | `buildConvergeMessages()` in `engine.js` | Whether real models put alike ideas in one theme, and spread their scores better with the scale explained, is not known: no real model was asked. | open: needs a paid run by the owner |
| 2 | low | `topIdeas()` in `engine.js` | When the map has only two themes, the third place goes to a model that has none yet. That idea can still be an alike one. | open: accepted, the plan's rule; a third theme avoids it |

## What differs from the plan
- The mock has two more scenarios: `alikeideas` and `mapgaps`.

## Checks
- `node tests/engine.test.js` and `node tests/credits.test.mjs`: all passed, with new tests for the shortlist, a saved run, a map with missing scores and the prompts.
- The browser sweep with the mock model, together with change 148: 42 of 42.
- One run where each model's first idea was alike: it took one place, and the other two went to different ideas. One run with a map that left out scores: it was asked for once more, and three ideas were shown and developed.
- **Not checked**: a real model, the cost and the waiting time.
