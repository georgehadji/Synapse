# Review: fix the five review findings on the composer

Review of the uncommitted change 46. Outcome is filled in after the fixes: `fixed`, `skipped` (with the reason) or `no_change_needed`.

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 1 | Info | `style.css` | With `resize: vertical` back, the drag handle shows in the box's corner just above the Premium and send pills (seen in Chrome). It is the price of fix 1. | no_change_needed: the owner committed it as read ("Commit and push") |
| 2 | Info | `style.css` | Fixes 1, 2 and 4 cover browsers or modes the test browser does not reach (no `field-sizing`, no `:has()`, forced colours); they were checked by reading the computed rules, not by seeing them. | no_change_needed: the owner committed it as read ("Commit and push") |

Checks run:
- `node tests/engine.test.js`: all passed.
- Lint: 0 FAIL, 11 WARN (baseline). Inspect: 0 FAIL, 0 WARN.
- Mock browser (isolated context, OpenRouter, `mock-key`): the send button reads "Call the council" in Decide and Brainstorm and "Start the critique" in Critique, with no `aria-label` or `title` left; the button started Critique on Premium (gpt-6.3-astra and gemini-4-neon) and Enter started Decide (selection phase); Premium on is `rgb(38, 38, 38)` (`--raised`) and hover is the half-tint rule; the forced-colours rules for the pressed pill and its dot are in the sheet; the question field is `resize: vertical`; focus outlines the box and the field has no ring of its own; at 390px in Greek Critique ("Ξεκινήστε την κριτική") Premium and the send pill share one row with no horizontal scroll; no console errors.
- Not checked: real model replies; forced colours, no-`:has()` and no-`field-sizing` seen on screen.
