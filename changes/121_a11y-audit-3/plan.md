---
status: done   # planned | approved | done
commits: [d2366b1]
---

# The five gaps of the third accessibility audit

## Goal
People who use a screen reader or a keyboard learn that a result is ready, hear it in its own language, and are not left without a place on the page. The owner approved all five on 2026-12-22.

| | Severity | Gap | Fix |
|---|---|---|---|
| A1 | Medium | When a Critique, Refine or Brainstorm run ends, its status line only empties: nothing says that the result is there. | `endRun()` writes "The result is ready." in a hidden status line, `#run-ready`. Not after an error, which has its alert, nor for a result opened from History. |
| A2 | Medium | A result keeps its language when the page changes its own, or when it is opened from History, but is marked with the page's. | The steps, the result, the status line, the error and Socrates' turns carry the `lang` of what they hold. |
| A3 | Low | An error is not tied to its field: the email stays marked after it is corrected; the code and the source fields are never marked. | The field is marked, points at the message and takes the focus; typing clears the mark and the message. `normalizeSources()` names the row. |
| A4 | Low | "Start the dialogue" disappears when pressed and the focus is lost until Socrates answers. | The focus goes to the dialogue's heading, and back to the button if the first question fails. |
| A5 | Low | The verdict's chart is an image with no name. | Hidden from screen readers: the legend under it gives the same scores in words. |

## Not changed
- The question, in the person's own words, carries no language of its own: the page does not know it.
- A saved dialogue does not keep each turn's language: its turns get the verdict's.

## Verify
Tests in `tests/engine.test.js`; both suites; each case in headless Chrome with fake replies.
