# Review: A passing API error degrades a Critique round

Review of the uncommitted change 22. Outcome is filled in after the owner's choice: `fixed`, `skipped` (with the reason) or `no_change_needed`.

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 1 | Minor | `app.js` `critiqueRound()` | Found while fixing: since change 21's cut-off retry loop, an unreadable revision that was not cut off fell through to a second attempt, so it sent one more paid request and could mark a readable reply as failed. | fixed: the loop stops once the round is marked failed. Checked: `badrevision` sends one revision request. |
| 2 | Minor | `critiqueSurvives()` | `network` also covers a stream cut off in transit, and FreeLLMAPI's `unreachable` (the server is not running) still ends the run at once: degrading it would only wait for the same failure twice. | no_change_needed |
| 3 | Minor | Live providers | Not checked against a real timeout or 5xx: only the mock's HTTP 500. | open: seen only with mock values |

Checks:
- `node tests/engine.test.js`: all passed, including the new `critiqueSurvives` test (it fails on the old code, which has no such function).
- Browser, mock values, OpenRouter: `critic500` → two degraded rounds, `critic_unavailable`, the result with the round-1 answer; `revision500` → the previous answer stands and the critic accepts it in round 3; `badrevision` → one revision request; `401` → the run ends with "OpenRouter rejected the API key".
