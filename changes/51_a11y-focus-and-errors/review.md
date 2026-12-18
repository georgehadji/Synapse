# Review: move focus on a screen change; announce the address error

Review of commit `843c956` (code review, high effort, 2026-12-18). Outcome is filled in after the fixes: `fixed`, `skipped` (with the reason) or `no_change_needed`.

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 1 | Important | `app.js` `showPhase()` | On the question screen focus goes to the question box. The selection screen's Back and the Critique and Refine Back buttons call it from a tap, so on a phone the keyboard opens and covers half the screen. Before, only `resetApp()` focused the box. | fixed in change 52 |
| 2 | Nit | `modals.js` `saveAddress()` | A second invalid address with the same message sets the same text on the visible `role="alert"` region, so screen readers say nothing the second time. | fixed in change 52 |
| 3 | Nit | `index.html` `#address-error` | The error is `hidden` until needed and its text is set while hidden. Some screen readers (VoiceOver, some NVDA builds) announce only text changes in a region that is already rendered. Not tested with a screen reader. | fixed in change 52 |

Checks run:
- `node tests/engine.test.js`: all passed. Lint 0 FAIL, 11 WARN (baseline). Inspect 0/0.
- Local page with the mock, keyboard run in every mode: focus lands on each screen's heading; New Inquiry on the question box. An invalid address sets `aria-invalid`, a valid one clears it.
