# Review: Delete with undo, a list that does not jump, messages that wait

Self-review of the uncommitted change (steps A, B and C), against the plan and in the browser.

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 1 | high | `history.js`, `showDeleted()` | After the keyboard left a deleted row, its time never started again, so the question was never deleted: browsers have no `onfocusout` property. The test page accepted it; the real keyboard did not. | fixed: real listeners; checked with the keyboard |
| 2 | medium | `history.js`, `finishDelete()` | When the time was up with the focus on Undo, disabling the button dropped the focus to the page. | fixed: it goes to the next row, or back to × if the delete failed |
| 3 | medium | `app.js`, `showStartError()` | Closing Settings gave the focus back to a button that was gone when the mode was applied again. | fixed: the focus goes to Send |
| 4 | low | `app.js`, `showNotice()` | A message inside a dialog stayed in it and would have been there when the dialog opened again. | fixed: it goes with the dialog |
| 5 | low | `history.js`, `initHistory()` | "Leaving the page" is read as the page being hidden, so going to another tab also deletes at once and Undo is gone. A phone may report nothing later than that. | skipped: the other way, a deleted question could come back |

## Different from the plan
- Two more messages leave by themselves, because they ask for nothing: that the provider changed to match a key, and that printing must wait for the final answer.
- On a touch screen the time does not stand still, because a tap leaves both the pointer and the focus on the row.

## Checked
`node tests/engine.test.js` (226 passed) and lint (0 FAIL). In mock mode:
- Delete with the mouse and with the keyboard: still there after 8 seconds on the row, deleted 6 seconds after leaving it. The row keeps its height and the rows below do not move. Undo, a second delete at the same time, a list read again, both languages, a failed delete, the last question.
- Page hidden (made up) and sign out: deleted before the sign-out request.
- Placeholders: none at 100ms, there at 300ms, and the first real row at the same height and place.
- Critique with one model: the chat box does not move; Settings from its button. Messages: one at a time, closed with × (44px), the focus goes back.
- 320px and 375px dark, 1280px light and dark: no sideways scrolling. Reduced motion (made up): the row goes at once.

## Not checked
- A real phone (including a tap on Undo), Safari, a screen reader, and the live database.
