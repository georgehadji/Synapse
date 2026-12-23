---
status: done  # planned | approved | done
commits: [4ec6117]
---

# Six accessibility repairs on the landing page

Found by an audit of `welcome.html` on 2026-12-23. The owner approved all six on the same day.

## Goal
Someone who listens to the page, uses only the keyboard, or widens the spacing of text gets the same page as everyone else.

## Scope
`welcome.html`, `welcome.css`, and one test in `tests/engine.test.js`.

| # | Defect, as measured in Chrome | Repair |
|---|---|---|
| 1 | The names of the three answers left out their letters, but the result speaks of "B" | the letter is part of the name |
| 2 | A question near the foot of the screen took the keyboard's focus while still hidden | what holds the focus is never hidden |
| 3 | With wider letter spacing (WCAG 1.4.12) the title ran to 514px on a 390px screen and was cut | its lines may wrap |
| 4 | The chosen row of "What comes back" differed from the others by 1.29:1; a state needs 3:1 | a blue edge on the chosen row |
| 5 | "+" and "−" were read as part of each question, and a whole paragraph as the name of a choice | the sign is silent; the paragraph is a description |
| 6 | The field "Should I" did not say that nothing is sent yet | the note under it describes it |

## How it is checked
- One test for all six; the audit's measurements again; the 11 screen sizes and the 19 phone checks.

## Out of scope
- `index.html`, `privacy.html` and `terms.html`: the app had its own audits (changes 119, 121).
