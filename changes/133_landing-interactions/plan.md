---
status: done  # planned | approved | done
commits: [5752b93]
---

# The landing page shows what a choice did

Found by reading `welcome.css`, `welcome.js` and both pages, and by one measurement in Chrome, on 2026-12-23. Presses, the menu, folding, entrances and the cross-fade into the app exist since changes 129 to 132 and stay as they are.

## Goal
Each control on the landing page shows what it does before it is used and what it did after. Every movement carries information: a score, an order, a place, a state.

## Scope
| # | Gap | Change |
|---|---|---|
| 1 | **Defect.** "Read the verdict" goes to "What comes back" but shows whichever picture was picked there last: with "Harder questions" picked, it showed the dialogue (measured) | the link also picks "A verdict" |
| 2 | On a phone the picture stands below the three choices (change 129, review row 1), so a tap can change a picture that is out of sight | after a tap, not after an arrow key, the page scrolls just far enough to show the picture's top, if it is out of sight |
| 3 | The vote ends with three numbers that appear at once | a ring around each letter fills up to its score, A, then B, then C, in about 0.7s. The numbers are there from the start, so nothing waits for the movement |
| 4 | The four modes do not show that they open: they have no sign, and a phone has no hover | the plus of the questions, on the modes too |
| 5 | The plus of a question becomes a minus at once | its upright stroke turns until it lies on the other. The movement can be reversed midway |
| 6 | The marking of "A verdict / The scores / Harder questions" jumps from row to row | it slides to the picked row, where the browser has anchor positioning; elsewhere it changes as now |
| 7 | "Eight calls": the four bars rise like any other part, though they stand for an order | each bar fills from its start, one after the other, in the order in which the calls run |

- Files: `welcome.html`, `welcome-el.html` (4, 5: the same markup in both, which a test compares), `welcome.css`, `welcome.js` (1, 2), `tests/engine.test.js`, `map/design.md`.
- No library. Movement is `transform`, `translate`, `scale`, `clip-path` or `opacity`; three exceptions, each on one small part: the length of the ring (an SVG stroke), the turn of the plus and the place of the marking.
- 120 to 300ms for an answer to a press, up to 700ms for the ring and the bars.
- With `prefers-reduced-motion` the end state shows at once: full ring, full bar, plus or minus. Without script everything but 1 and 2 works.

## How it is checked
- Tests, written first: the link picks the verdict; a mode and a question carry the sign; the rings hold the same scores as the words beside them, in both languages; the movements stand inside the `prefers-reduced-motion: no-preference` block.
- Browser: both languages at the 13 sizes, the 19 phone checks, a vote changed midway, a question opened and closed midway, light, dark, reduced motion, high contrast, print, and frames of 3, 6 and 7 during the movement.

## Out of scope
- The app itself.
- Movement that carries no information: parallax, tilting, sound, vibration, a pointer that draws, a placeholder that types itself.
- An empty "Ask" keeps opening the app, as now.
