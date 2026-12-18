---
status: done  # planned | approved | done
commits: [126d1fd]
---

# Change 53: focus by how the user acted; a test for the error timer

## Goal
The code review of change 52 (commit `0456dcf`, findings in `changes/52_a11y-review-fixes/review.md`) found three
nits; the owner asked (2026-12-18): "Plan the fixes".

## The fixes

| # | Finding | Fix | Where |
|---|---|---|---|
| 1 | A tablet with a keyboard loses focus in the question box | On the question screen, `showPhase()` focuses the question box when the user acted from the keyboard (the element that had focus matches `:focus-visible`) or the device's main pointer is fine (not `(pointer: coarse)`). Only a tap on a touch screen takes the other target (fix 2). Page load and New Inquiry are unchanged: the box already has focus there, and a text box always matches `:focus-visible`. | `app.js` |
| 2 | `<main>` is a noisy focus target for screen readers | That other target is the question's own label (`<label for="question-input">`), given `id="question-label"` and `tabindex="-1"`: a reader says the question prompt, and no keyboard opens. `#main` is no longer used for this. | `index.html`, `app.js` |
| 3 | No test for the timer's guard | The change-51 test also checks that the 100 ms timer in `saveAddress()` sets the text only `if (addressInput.hasAttribute('aria-invalid'))`. | `tests/engine.test.js` |

## Not in scope
A DOM test that runs the timer: `modals.js` needs a full page, and the tests here run in Node without one. The
source check catches the regression named in the finding.

## Checks
- `node tests/engine.test.js` all passed (the test also checks `question-label` has `tabindex="-1"` and that
  `showPhase` checks `:focus-visible`); lint 0 FAIL (11 WARN baseline); inspect 0/0.
- Isolated page with the mock: at 390px with touch, a tap on Back (selection, Critique) focuses `#question-label`;
  Enter on a focused Back button there focuses the question box; at 1440px a click on Back focuses the box. A label
  focused after a tap shows no focus ring. No console errors.
- `map/architecture.md` updated to match.
