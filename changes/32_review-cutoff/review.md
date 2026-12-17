# Review: A cut-off review is asked again with more room

Review of the uncommitted change 32. Outcome is filled in after the owner's choice: `fixed`, `skipped` (with the reason) or `no_change_needed`.

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 1 | Minor | Cost | A cut-off review now costs a second, larger request. With Opus 5 at about $0.027 per 800-token try, a retry adds about $0.05. | no_change_needed: the alternative is a run that stops unreviewed |
| 2 | Minor | Check | Not checked with the real model: whether 1600 tokens is enough for Opus 5. A review cut off at 1600 still fails as before. | open: confirm with a real run |

Checks:
- `node tests/engine.test.js`: all passed.
- Browser, mock values, OpenRouter, critic `anthropic/claude-opus-5`:
  - `cutreview`: the review budgets were 800, then 1600, and the run ended `critic_accepted` with no degraded round;
  - `cutreviewalways`: 800 then 1600 in each round, two degraded rounds, `critic_unavailable`, as before;
  - `ok`: 800 per review, one request each, `critic_accepted`.
  - The owner's settings in the tab were saved before and restored after.
- Lint (`--app`): 0 FAIL, 11 WARN, as before. Inspect: 0 FAIL, 0 WARN.
