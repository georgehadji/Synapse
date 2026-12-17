# Review: Modern CSS, second pass

Review of the uncommitted change 20. Outcome is filled in after the fixes: `fixed`, `skipped` (with the reason) or `no_change_needed`.

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 1 | Major | `app.js` `showNotice()` | Deviation from the plan, as the plan foresaw. The popover alone opened in the top layer, but under a modal dialog it stayed inert: the browser's hit test at its centre returned the dialog, so it could not be clicked and may not be announced. | fixed: the toast is placed inside the open dialog (`dialog[open]`, else `body`) and is still a manual popover. Checked: with Settings open, with About open and with none open, the toast is the element hit at its centre, at the bottom centre of the screen; a screenshot shows it over Settings. |
| 2 | Minor | `app.js` `showNotice()` | A notice shown inside Settings closes with the dialog if the user closes it within the notice's 4 s. Notices raised by the close itself (the refused address) go to `body`, since the dialog is no longer open when they are shown. | skipped: the notice describes the dialog the user just left. |
| 3 | Minor | `style.css` forced-colours block | Not seen in a forced-colours rendering: neither browser tool available here can emulate `forced-colors`. The browser parsed both rules (selector list with `::before`, outside `:is()`, which cannot hold a pseudo-element). | skipped: check by hand in Chrome DevTools > Rendering > Emulate CSS media feature forced-colors. |
| 4 | Minor | `.notice-toast` | The popover's default box (`inset: 0; margin: auto; overflow: auto`) is reset in the class rule. Its padding, border, background and colour are already set there. | no_change_needed |
| 5 | Minor | Range queries | `(width > 480px)` differs from `(min-width: 481px)` only for fractional widths between 480 and 481 px. The phone layout at 375 px and the desktop layout are unchanged. | no_change_needed |

Checks:
- `node tests/engine.test.js`: all passed. The new test fails on the old `style.css`.
- lint: 0 FAIL, 11 WARN (as before).
- inspect: 0 FAIL, 0 WARN.
