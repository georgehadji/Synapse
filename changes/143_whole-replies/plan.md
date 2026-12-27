---
status: done   # planned | approved | done
commits: [9a1fac3]
---

# Keep a reply that came whole, and end one that never comes

## Goal
The code and performance review of 2026-12-27 found two defects of medium severity in `openaiStream()`. The owner chose both fixes and the limit of ten minutes.

| | Defect | Fix |
|---|---|---|
| RB-01 | The connection fails after the model said it has finished, but before the end of the stream: the whole reply is thrown away. A run asks and pays again, the chat shows an error. | A read that fails after the finish reason ends the stream as a normal end does. Stop still stops. |
| LI-01 | With the person's own OpenRouter key, a model hangs while OpenRouter sends keep-alive lines: each line restarts the timer, so the request never ends by itself. | `CONFIG.REQUEST_MAX_MS`: the timer never runs past it. |

## Not changed
- After a reply that came whole and then silence, the page still waits for the idle limit, since the price may yet come.
- `askTwice()` asks once more after a timeout, so one step can last twice the limit.
- The review's six findings of low severity.

## Verify
A test for each in `tests/engine.test.js`, failing on the old code; both suites; the mock browser sweep, and both cases in the page.
