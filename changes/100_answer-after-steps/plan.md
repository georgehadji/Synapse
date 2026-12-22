---
status: done   # planned | approved | done
commits: [5b250c6]
---

# The final answer comes after the steps

## Problem
In Brainstorm, Critique, Refine and Pythia the models' text is added downwards, but the final answer is written above it. A reader who follows the text to the bottom does not see the answer arrive. Measured in mock mode at 375 x 812, with the page kept at its end: when the run finished, the answer began 2,782px above the screen in Brainstorm, 1,179px in Pythia and 840px in Critique. In Refine, whose run was short, it was in view.

## Goal
Everything is read in one direction. The answer appears where the reader already is, right after the last step, and nobody has to scroll past the steps to find it.

## Scope
- **Order** (`index.html`, the four phases): question, steps, progress banner, final answer. While a run goes on, the banner and the box "Final answer: not ready yet" stay right under the newest step, and the answer fills that same box.
- **The steps fold.** They sit in a `<details>` whose summary is today's heading ("The steps", "All ideas"). It is open during a run. When the run ends:
  - a reader who has not scrolled gets the steps folded, so the answer is at once near the top;
  - a reader who has scrolled keeps them open, so nothing moves under their eyes.
- **History** opens an inquiry with the steps folded: the answer first, the steps one press away.
- **After an error** the steps stay open, since they may be all there is.
- `app.js`: one helper that opens or folds the steps, called from the shared `pendingFinal()` and `endRun()`; the mode files keep their render functions.
- `i18n.js` (EN and GR): the banner's note says "below the steps", not "above".
- `style.css`: the summary looks like today's heading, with a 44px target.
- `map/design.md`: the new order and the folding rule.

## How it is checked
- Tests: in all four phases the steps come before the banner and the banner before the answer; the helper folds only for a reader who has not scrolled; the note's text in both languages.
- Browser check (mock mode), for each of the four modes: following to the end, staying at the top, reading in the middle, an error, a cancelled run, reopening from History; 375px and 1280px, light and dark, by keyboard.

## Known effect
Printing the page (Ctrl+P) prints the steps only while they are open.

## Out of scope
Decide, whose verdict opens on its own screen; automatic scrolling while a model writes, which would take the page from someone who is reading.
