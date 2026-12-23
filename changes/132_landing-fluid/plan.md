---
status: done  # planned | approved | done
commits: [4ec6117]
---

# The landing page answers the hand, loads less, and follows the theme

Found by an audit of `welcome.html` against Apple's interface principles on 2026-12-23. The owner approved all eleven points on the same day.

## Goal
What a visitor presses answers at once and stays where it was; the page shows its words and its button sooner, loads less, and moves into the app without a jolt, in the theme the visitor uses there.

## Scope
| # | Defect or gap, as measured in Chrome | Change |
|---|---|---|
| 1 | Opening a mode closed the one above it: the row just pressed went to 142px above a phone's screen (48px on a desktop) | each mode opens and closes by itself |
| 2 | Only the buttons and the ballots answered a press | the choices, modes, questions, Menu and links do too, on the press |
| 3 | The first button could be seen 0.8s after the first paint on a slow phone, because it waited for its entrance | only the title moves on the first screen |
| 4 | The form did not say that the app asks for a key | the note under it says so |
| 5 | 1012KB before any scroll on a phone, of it about 370KB of pictures not shown; the ballot beside "$0" was a 364KB photograph | pictures wait for their section; the ballot is its own small file; the first photograph has a WebP |
| 6 | The phone menu appeared at once, and 57px from its button after a little scroll | it hangs from its button and grows out of it, and goes back the same way |
| 7 | 7,300px on a phone without a way to ask | a button after "What comes back" |
| 8 | Modes and questions opened and closed at once | they unfold and fold |
| 9 | The step into the app was a hard cut | the two pages cross-fade |
| 10 | The page was light only; the app follows the device or the saved choice | the light sections have a dark version |
| 11 | Nothing in the app led to the page (change 129, review row 2) | a link in About |

- Files: `welcome.html`, `welcome.css`, `welcome.js`, `welcome/`; `style.css` (9); `index.html`, `i18n.js` (11); `tests/engine.test.js`; `map/architecture.md`, `map/design.md`.
- The theme comes from `config.js` and `theme.js` in the head, as on `privacy.html` and `terms.html`: the saved choice has one reader. Without script the device decides.
- Motion stays out of the way of `prefers-reduced-motion`, and everything still works without script.

## How it is checked
- Tests: one for the page, one for the link and the cross-fade; the tests of changes 129 to 131 where a fact moves.
- Browser: the audit's measurements again, in both themes, at 11 sizes, with the 19 phone checks, print and forced colours; the light page compared with the one before, pixel by pixel.

## Out of scope
- A Greek version of the page (step C of change 129), and new pictures of the app in its dark theme: the light ones are turned dark by a filter.
