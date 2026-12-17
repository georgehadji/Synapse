---
status: done   # planned | approved | done
commits: [ec92aff]
---

# A cut-off review is asked again with more room

## Goal
The owner's Critique run on OpenRouter stopped in round 2 with "critic unavailable":
- The critic, `anthropic/claude-opus-5`, ended both reviews at exactly 800 completion tokens (`outcome: "length"`, the English review budget in `planCritique()`).
- So the review JSON was cut off and could not be read, and two degraded rounds ended the run.
- The proposer's answer path already asks a cut-off reply once more with twice the budget; the review path did not.

## Scope
- `critique.js`: the review request runs in the same two-attempt loop as the answer. When the review is unreadable and cut off (`finish_reason` `length`), it is asked once more with twice the budget. Any other failure marks the round `criticFailed`, as before.
- `tests/mock-fetch.js`: two modes, `cutreview` (every first try at a review is cut off) and `cutreviewalways` (every review is cut off).
- `map/architecture.md`: the sentence on cut-off replies.

## How it is checked
Tests, lint and inspect. Browser, mock values, OpenRouter with `anthropic/claude-opus-5` as the critic:
- `cutreview`: the retry gets 1600 tokens, and the run ends accepted;
- `cutreviewalways`: two degraded rounds still stop with `critic_unavailable`;
- `ok`: one request per review, with the 800 budget.

## Out of scope
Raising the base review budget, which would cost every review more.
