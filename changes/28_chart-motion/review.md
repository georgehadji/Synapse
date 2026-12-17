# Review: The verdict chart keeps its place and respects reduced motion

Review of the uncommitted change 28. Outcome is filled in after the owner's choice: `fixed`, `skipped` (with the reason) or `no_change_needed`.

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 1 | Minor | `debate.js` | The reduced-motion setting is read when the chart is drawn. A change of the system setting while a chart is on screen applies at the next draw (a theme change or the next verdict). | no_change_needed |
| 2 | Minor | Check | Reduced motion was tested with a stubbed `matchMedia`, not the system setting. | no_change_needed: the code reads the same query |

Checks:
- `node tests/engine.test.js`: all passed.
- Browser, mock values:
  - Before Chart.js arrived (`Chart` undefined), the chart box was already 352px high and the legend stood at 1318px. After the chart was drawn it stood at 1318px: no shift.
  - With reduced motion, the redraw had `animation: false`.
  - With the file missing (404), the verdict showed with its legend and the box was hidden. The next verdict, with the file back, showed the box and drew the chart.
- Lint (`--app`): 0 FAIL, 11 WARN, as before. Inspect: 0 FAIL, 0 WARN.
