# Review of change 118

| # | Severity | Where | What | Outcome |
|---|---|---|---|---|
| 1 | low | `app.js`, `endRun()` | The first form looked up the list on every run, also when no step became the answer; a test of change 100 failed on it. | fixed |
| 2 | low | `critique.js`, `renderCritiqueStep()` | Critique had the same wrong tag as Refine, and a step that only says "nothing to improve" was tagged as a version too. Not in the plan. | fixed |
| 3 | low | `style.css`, `.draft-tag` | On a phone in Greek the tag wraps to its own line and stands 8px in. The same before this change. | fixed later, on its own |

## Checked
- `node tests/engine.test.js` (272) and `node tests/credits.test.mjs` (27) pass.
- Mock browser run in Chrome: 1440px light, 768px light and Greek, 375px dark, touch and Greek. All four results, a Critique in progress, a Refine whose grading failed, the Socratic dialogue, Settings. No contrast under 4.5:1, no target under 44px, no sideways scrolling, no console errors.
- The chart: 499px in a 500px box at 1440 and 768px, 260px in 261px when narrowed, and back to 499px.
- The heading takes the focus and shows no ring; in Settings the first Tab shows the ring on Close.
- In Critique the pair shows before the first step and folds with the steps at the end.

## Not checked
- A real phone, Safari and Firefox, print, forced colours, a long answer from a real model, the live site.
- Pythia (hidden from the menu), which shares these sheets.
- The About window by eye: it has the same rule as Settings.
