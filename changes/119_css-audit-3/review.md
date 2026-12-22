# Review of change 119

| # | Severity | Where | What | Outcome |
|---|---|---|---|---|
| 1 | medium | `style.css`, print layer | The first form printed the chart on a black box: print's white background was inverted with the canvas. | fixed: that canvas has no background on paper |
| 2 | low | `style.css`, print layer | An open "Analytical dimensions" can be cut by a page break in the middle of the chart. The same before this change. | open: older, outside the plan |

## Checked
- `node tests/engine.test.js` (274) and `node tests/credits.test.mjs` (27) pass.
- In headless Chrome with the mock, old stylesheet against new: place and size of every element on the four results, at 320px and 1100px. The same, but for the chart's canvas at 1100px, which measures 499px or 500px from run to run.
- A long link added to every text at 320px: nothing runs past the screen in Critique, Refine and Brainstorm (12, 15 and 15 texts did before). In Decide only the agreement line's fixed label and percentage do, which never hold a link.
- `prefers-contrast: more` and forced colours, emulated: the question box has the outline with focus and not without it. The rail's name has a 1px edge instead of the 8px bar.
- Decide printed to PDF from the dark theme and from the light one: the charts look the same.

## Not checked
- A real phone, Safari, Firefox, Windows' own high contrast setting, the label of the Settings buttons by eye, the live site.
