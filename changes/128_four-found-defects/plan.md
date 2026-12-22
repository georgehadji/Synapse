---
status: done       # planned | approved | done
commits: [5e56865]
---

# Four defects found by a hunt

Found on 2026-12-23 in leaving, the chat, History, the four modes and the API client. All four are older than changes 125 to 127. The owner approved the fixes on the same day.

| # | Where | Defect | Fix |
|---|---|---|---|
| 1 | `app.js`, `backToQuestion()` | Back from a saved inquiry left the draft of the question screen in the saved one's mode, or an empty box under "Change question" | the draft goes back to its own mode; without one, the saved question goes in the box |
| 2 | `app.js`, `keepDraft()` | A question waiting behind a saved inquiry was lost, unasked, on the way to the payment page | it is kept, in its own mode |
| 3 | `debate.js`, `requestVerdict()` | An empty last reply became a blank verdict, and hid an earlier reply that could be shown | an empty reply never replaces a readable text; with nothing to show, the run ends with an error and the jury's work stays on screen |
| 4 | `api.js`, `openaiStream()` | With credits, a call lost before our server answered was not counted, although it may be charged | it counts as a call without a price: the line says "at least" and the balance is read again |

## Risks
- 1: a saved inquiry opened over a new result, then Back: the saved question replaces the one of that result in the box.
- 4: a person who was only offline may read "at least" although nothing was charged.
