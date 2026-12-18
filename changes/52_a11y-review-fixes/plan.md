---
status: done  # planned | approved | done
commits: [0456dcf]
---

# Change 52: fix the three review findings on change 51

## Goal
The code review of change 51 (commit `843c956`, findings in `changes/51_a11y-focus-and-errors/review.md`) found one
important issue and two nits; the owner asked (2026-12-18): "Plan the fixes".

## The fixes

| # | Finding | Fix | Where |
|---|---|---|---|
| 1 | Back opens the phone keyboard | In `showPhase()`, the question screen on a touch screen (`matchMedia('(pointer: coarse)')`, the query `style.css` already uses) focuses `#main` (already `tabindex="-1"`) instead of the question box. Focus still leaves the hidden button; no keyboard opens. With a mouse or keyboard nothing changes. | `app.js` |
| 2 | The same error is not announced twice | `saveAddress()` empties the error, then sets the message on the next frame (`requestAnimationFrame`), so the text always changes. The message comes from one small function, `addressInvalidText()`, which the Settings close handler also uses for its notice (today it reads the error's text, which would be empty during that frame). | `modals.js` |
| 3 | The hidden alert may not be announced | `#address-error` stays rendered: no `hidden` in the markup or in `modals.js`; "no error" is empty text. `.settings-error:empty { margin-top: 0 }` so the empty paragraph takes no space. | `index.html`, `modals.js`, `style.css` |

## Change during the work
Fix 2 uses `setTimeout(…, 100)` instead of `requestAnimationFrame`: in the test page the frame callback never ran,
and a browser skips frames for a page it does not paint. The callback sets the text only while the field is still
marked invalid, so a valid address entered within those 100 ms is not shown as an error.

## Not in scope
`resetApp()` (New Inquiry) has focused the question box since before change 51, so on a phone it opens the keyboard
too. That is older behaviour and stays; change it only if asked.

## Checks
- Tests in `tests/engine.test.js`: `showPhase` checks `(pointer: coarse)`; `#address-error` has no `hidden`;
  the close handler uses `addressInvalidText()`. `node tests/engine.test.js` all passed; lint 0 FAIL (11 WARN baseline);
  inspect 0/0.
- Local page with the mock: at 390px with touch emulated, Back from the selection screen and from Critique leaves focus
  on `#main`, not the question box; at desktop width it is the question box. Two invalid addresses in a row: the error
  text is emptied and set again each time; a valid address empties it and the Settings layout does not shift. Closing
  Settings with an invalid address shows the notice with the full message. No console errors.
