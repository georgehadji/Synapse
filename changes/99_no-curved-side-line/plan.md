---
status: done   # planned | approved | done
commits: [056283f]
---

# No curved side line

## Goal
The thick line down the side of a rounded box, which bends around its corners, is gone. The owner asked for this and picked option A of three drawings: status line, progress bar, note, and no box.

## Scope
- `style.css`: the banner of an unfinished run (`.run-banner`: Brainstorm, Critique, Refine, Pythia) loses its box. The status line is in medium weight, the bar runs under it, the note comes last. The bar uses the sweep of Decide's progress track, so the app has one loop; without motion it is a still half-tint.
- `style.css`: the notice (`.notice-toast`) keeps only its thin frame, and the conclusion of the Socratic dialogue (`.socratic-closing`) only its tint.
- `tests/engine.test.js`: a rounded rule may not draw a side line.
- `map/design.md`: the rule and the banner's new look.

## How it is checked
- Tests: the suite and lint.
- Browser check (mock mode): the banner while a run goes on and after it ends, a notice and a dialogue's conclusion; light and dark, phone and desktop, English and Greek.

## Out of scope
- Straight side lines, which say who speaks or what failed: critique steps, dialogue turns, errors, quotes, the PDF's recommendation.
