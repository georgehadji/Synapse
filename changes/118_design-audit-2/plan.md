---
status: done   # planned | approved | done
commits: [ca4c01b]
---

# Second design audit: findings and a phased plan

Walked on 2026-12-22 with the mock, in Chrome: 1440px light, 768px light and Greek, 375px dark with touch. Question screen (signed in and out, and with no key), mode menu, a run in progress, a failed run, the four results, the Socratic dialogue, sidebar, Settings, About. Rules: `map/design.md`. Nothing here is built until the owner approves a phase.

## Overall
The ledger look holds. No text under 4.5:1 and no sideways scrolling on any screen measured. What is left is one broken part (the chart), one ring that should not be seen, and small differences between Decide and the other three results.

## Phase 1: Critical
1. **Analytical dimensions chart.** Drawn 300px wide in a 500px box on a desktop, with a large empty space round it. It gets smaller when the window narrows and never grows back (measured: 300, 260, then 260 again in a 500px box; once 91px with its labels cut). Cause: Chart.js subtracts the canvas's own `margin: 0 auto` from the room it has. Fix in `style.css`: `#insightChart { position: absolute; inset: 0; margin: 0; }`; `.chart-container` keeps the shape.
2. **A blue ring round the result's heading.** Whoever starts with Enter, the way the page itself suggests, gets a full-width focus ring round "Critique", "Final verdict" and so on. The heading takes focus for screen readers; it is not a control. Fix: no outline on `.phase-title:focus-visible`. Controls keep theirs.
3. **The best round is tagged "Earlier version".** In Refine, when the last round is the best answer, its card says "Earlier version" although the same text stands below as "Best answer". Fix: `endRun()` leaves the tag off the round that became the answer. This touches a script, not only the style.

## Phase 2: Refinement
4. **Copy sits differently.** 24px from the top of Decide's sheet, 8px in the other three, where it takes a row of its own with the heading 69 to 85px down. Fix: `--space-5` on top everywhere, and Copy on the heading's line.
5. **The way to the answer.** After a Critique or Refine run, who took part stands above the answer (30px on a desktop in Critique, 85px in Refine). It belongs to the steps. Fix: `#critique-pair` and `#refine-seat` move inside `.run-steps`, under its summary: seen during the run, folded with the steps.
6. **Centred lines in left-aligned sheets.** The thinkers' line, the cost and the pair are centred; all else keeps the left edge. Fix: `text-align: start`.
7. **The stop reason is louder than the answer.** "Stopped at round 3…" is 16px, semibold and green under a regular-weight answer. Fix: `--fs-sm`, regular weight, `--muted`. A run stopped by a failure keeps its place above the answer and its ink.
8. **Brainstorm's headings are upside down.** "Shortlist" and "Themes" are 16px; the idea titles inside them are 20px, and a theme's name looks the same as "Themes". Fix: section headings `--fs-lg` at 600, idea titles and theme names `--fs-base` at 600.
9. **The Socratic answer box.** 20px text with 24px padding, from the time the question was a large sheet: the placeholder wraps to two lines on a phone. Fix: `--fs-base` and `--space-3`.

## Phase 3: Polish
10. **A light ring round the whole Settings and About window** when a script or the keyboard opens it (open in the review of change 113). Fix: no outline on the window and its scrolling box.
11. **Box in a box.** "Final answer: not ready yet" is a dashed box inside a white sheet in Critique and Refine. Change 92 took it out of Brainstorm; do the same here.
12. **Small folds.** "Flaws found", "Key claims" and "The check of its claims" are 22px tall; the rule is 44px. Fix: padding, or a 44px `::after` as on the links.
13. **Tablet buttons.** At 768px "Question it with Socrates" and "New inquiry" are 720px wide. Fix: side by side from the 480px tier.
14. **The footer on a phone** ends its first line in a stray "|". Fix: no separators; the gap does the work.

## Not in this plan (words, not design)
- "Benjamin Franklin is grading its answer" contradicts the note above it, which says a second model grades (`status_grading`, English).

## Design system updates
No new tokens. `map/design.md` changes with each phase: focus (2, 10), Critique and Refine (5, 6, 7, 11), Results (4).

## How it is checked
- `tests/engine.test.js`: the chart's canvas has no margin, no ring on `.phase-title`, Copy's row the same in all four sheets, the best round without the tag.
- Mock browser run at 375, 768 and 1440px, both themes, and the chart's size after narrowing and widening.

## Not checked in this audit
A real phone, Safari and Firefox, a long answer from a real model, higher contrast and forced colours, print.
