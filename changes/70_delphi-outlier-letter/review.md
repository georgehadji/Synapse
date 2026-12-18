# Review: Change 70, the Pythia outlier letter

Review of the parsers by /defect-hunt (D1). Outcome is filled in after the fixes: `fixed`, `skipped` (with the reason) or `no_change_needed`.

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 1 | Medium | `engine.js` `parseDelphiSummary()` | The outlier is the last single-letter word: "B (a high outlier)" reads as A, so the wrong expert writes the minority report. | fixed: the letter at the start, after an optional Expert/Estimate |
