---
status: done   # planned | approved | done
commits: [c4dd6c7]
---

# A passing API error degrades a Critique round

## Goal
A request that fails in passing (a timeout, a 5xx or 429 after its one retry, a dropped connection) no longer ends a Critique run and loses its result: the round is degraded like an unreadable reply, and two degraded rounds in a row stop the run with its result shown. From the code and performance audit, finding RB-01; the owner chose "Fix RB-01".

## Scope
- `engine.js`: `critiqueSurvives(error)` and `CRITIQUE_PASSING_ERRORS`, the one rule for which errors degrade a round.
- `app.js` `critiqueRound()`: uses it for the proposer and the critic; notes say a request failed rather than "could not be read".
- `i18n.js`: two notes (EN, GR); the `critic_unavailable` outcome also covers a reply that did not arrive.
- `tests/engine.test.js`: a test of `critiqueSurvives`. `tests/mock-fetch.js`: modes `critic500`, `revision500`.
- `map/architecture.md`: the Critique bullet.

## Not in scope
Retrying a failed request more than `openaiStream` already does; the other modes.

## Check
Tests; mock modes `critic500` (two degraded rounds, `critic_unavailable`, result shown), `revision500` (previous answer stands), `badrevision`, `401` (the run still ends with the key error).
