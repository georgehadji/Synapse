---
status: done   # planned | approved | done
commits: [eec759f]
---

# Third style audit: two bugs and three small repairs

## Goal
An audit of `style.css` (2026-12-22) found two bugs a user can see and three smaller items. The owner asked for all five.

1. **Long links on phones.** In Brainstorm, Critique and Refine a long link or word widens its sheet past the screen, and the page clips it, so the end of every line in that sheet is lost. Decide's `overflow-wrap: anywhere` moves to `.phase`, for every screen. This closes row 2 of the review of change 114.
2. **The question box in higher contrast.** Its focus shows by a darker edge, and with `prefers-contrast: more` both edge colours are the same; forced colours replace both too. There the box takes the focus outline of the other controls.
3. **The chart on paper.** The canvas keeps the colours of the theme it was drawn in, so from the dark theme its labels are pale on white. `createInsightChart()` notes the theme on the canvas (`data-theme`), and the print layer inverts a dark one, keeping the hue.
4. **The rail's names in forced colours.** Their transparent start border, which bridges the gap to the icon, becomes a thick bar. There they get a 1px edge all round, with no gap to bridge.
5. **Rules written twice.** Merged: `.history-mode[aria-pressed]`, the notes under the question box, the start alignment of Decide's two screens, the scrollbar declarations of About and Settings. `.btn-settings` takes `--on-accent` for its label. **Visible:** in the light theme that label goes from `#f4f3f1` to white.

## Files
`style.css`, `debate.js` (one line), `tests/engine.test.js`, `map/design.md`.

## Checks
Both test suites. In Chrome with the mock: the place and size of every element on the four results, old against new, at 320px and 1100px; a long link in every text at 320px; the real media settings for higher contrast, forced colours and print.

## Out of scope
What changes 113 and 114 left out for a reason (the reduced-motion block, the double theme icon rules, second names of tokens).
