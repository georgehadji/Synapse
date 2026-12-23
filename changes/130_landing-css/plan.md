---
status: done  # planned | approved | done
commits: [4ec6117]
---

# Six repairs in the landing page's styles

Found by an audit of `welcome.css` on 2026-12-23. The owner approved all six on the same day.

## Goal
The landing page prints whole, keeps its choices visible in Windows high contrast, and shows one chosen ballot, never two.

## Scope
`welcome.css`, and two tests in `tests/engine.test.js`.

| # | Defect, as measured in Chrome | Repair |
|---|---|---|
| 1 | Printed without scrolling first, 8 of 12 pages had no text: the 40 parts that rise as they enter were still hidden | they start hidden on a screen only; the dark sections, whose light text came out pale grey on paper, print dark |
| 2 | With forced colours, the chosen row of "What comes back" looked like the others, and buttons, ballots and bars had no edge | a `forced-colors` block: edges, and the system's highlight on what is chosen |
| 3 | After a vote, a ballot under the pointer turned white like the chosen one | the pointer changes a ballot only before the vote |
| 4 | The entrance was a `transition` and replaced each part's own: a button's press and a mode's colour jumped | the entrance is an `animation` |
| 5 | Six `left` and `right` margins and paddings, against the rule of change 68 | logical properties; the test of change 68 reads this file too |
| 6 | The 12 columns, the bar's height and the open mode's foot were each written two or three times | one custom property each |

## How it is checked
- Tests: one for the entrance, high contrast and the vote; the test of change 68, extended.
- Browser: the measurements above again, the 11 screen sizes, the 19 phone checks, and a comparison of the page before and after at four widths.

## Out of scope
- The reveal script stays: `animation-timeline` would tie the entrance to the speed of the scroll.
