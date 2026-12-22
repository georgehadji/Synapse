# Review: Settings and the rest of the header move into the sidebar

Self-review of the uncommitted change (steps A and B), against the plan and in the browser.

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 1 | high | `style.css`, `.app-container` | Without the header the page and the footer would each move up one row of the grid, and the footer would stretch instead of the page. | fixed: each names its row |
| 2 | medium | `sidebar.js` | A press on Settings from an error, with the drawer closed, would have moved the focus to the sidebar's button. | fixed: only an open drawer is closed; tested |
| 3 | low | `style.css`, dialogs | Settings and About grew from the top right, where their buttons used to be. | fixed: from the bottom left |
| 4 | low | `critique.js` | Critique's "two different models" message also names Settings, but it is a notice that leaves after 4 seconds, so it has no button. | skipped: a button that disappears is worse than none; Settings is two presses away |
| 5 | low | `index.html` | On a first wide visit the sidebar appears with the scripts, at the end of the page, so the page can be seen without it for a moment on a slow line. | skipped: not seen here; the same was true of a remembered sidebar |

## Checked
`node tests/engine.test.js` (221 passed) and lint (0 FAIL). In mock mode:
- Signed out at 1440px: open on a first visit, "Sign in", the line in place of the list. Button and name in the same place open and closed; the question box moves by at most 1px up or down.
- No key: the error's Settings button opens Settings, and closing it gives the focus back.
- 375px: Settings and About from the drawer, focus back on its button, language change with the drawer open, the name goes home.
- 320px, dark: the foot in view with 30 questions, a long address cut with dots, no sideways scrolling; a flick that starts on a row or on the account button closes the drawer and opens nothing.
- 812x375 (a phone on its side): the foot in view and 215px left for the list.
- 1081px, the narrowest rail: the closed sidebar's name ends 12px before the text begins.

## Not checked
- A real phone, Safari, a screen reader, a whole pass with the keyboard only, and paper (the sidebar and the header are left out of print by the same rule as before).
- Saving a real key from the new place: the Settings dialog itself did not change.
