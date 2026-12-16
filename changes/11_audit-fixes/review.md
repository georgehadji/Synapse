# Review: audit fixes

Review of the working-tree diff (`app.js`, `pdf.js`; not yet committed). Outcome is filled in after the fixes: `fixed`, `skipped` (with the reason) or `no_change_needed`.

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|

No findings. Checked:
- Every `<section class="phase">` in `index.html` has an id `<name>-phase` matching a `showPhase()` caller.
- Each line removed from `resetApp()` is either never set elsewhere (grep) or set again by `updateConsensus(0)` / `updateSelectionCounter()` / `renderThinkers()`, which still run.
- The removed `elements` entries have no other use (grep of all scripts).
