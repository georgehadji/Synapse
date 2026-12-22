# Review: Simplicity audit, findings 1 to 10

Self-review of the working tree before its commit. Outcome is filled in after the fixes: `fixed`, `skipped` (with the reason) or `no_change_needed`.

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 1 | low | `style.css`, `--above-middle` | The new line moved the chat box by 4px on a wide screen. | fixed |
| 2 | low | `style.css`, `.analytical-dimensions` | The closed fold was a tall, empty sheet. | fixed |
| 3 | low | `debate.js`, `renderJurySteps()` | When a juror drops out, the fold names it but not the reason, which only the run's own screen gives: a saved inquiry does not hold it, and the two are to show the same. | skipped: by design |

## Checked
- `node tests/engine.test.js`; the requests of every mode are the same in 2,616 cases; lint 0 FAIL.
- Mock browser: a first visit without a key, then a saved key and Send; the four modes; the verdict's folds, one opened by keyboard; the chart after closing, opening again and a theme switch in both states; a failed relay; a saved Decide inquiry; History with 4 and with 24 questions; FreeLLMAPI chosen and left; About; Greek at 375px in the light theme; the PDF's page from the button's new place.

## Not checked
- A screen reader, a real model's long answers, and the print window itself.
