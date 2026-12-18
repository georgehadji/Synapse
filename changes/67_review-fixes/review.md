# Review: Change 67, fixes from the review of changes 62 to 66

Review of commits ce0f619..fb16d38 (changes 62 to 66), by /code-review at high effort. Outcome is filled in after the fixes: `fixed`, `skipped` (with the reason) or `no_change_needed`.

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 1 | important | `app.js` `applyModes()` | A provider switch re-picks the mode on the council screen or mid-run, so Proceed can start Brainstorm after Decide was chosen. | fixed: re-picked only on the question screen; `showPhase('question')` re-applies |
| 2 | important | `engine.js` `juryLetter()` | Takes the last single-letter word: "B (a clear plan)" reads as A. | fixed: the letter at the start, after an optional Proposal/Critic |
| 3 | nit | `index.html` mode `fieldset` | `setLanguage()` sets `title` too, so the removed question shows as a hover tooltip. | fixed: `title` on buttons only |
| 4 | nit | `app.js` `init()` | A `?api_key` key is stored after the modes are filtered. | fixed: `applyModes()` after the store |
| 5 | nit | `debate.js` `juryDropped()` | Stale duplicate comment ("No proposal from 1."). | fixed: removed |
| 6 | nit | `map/architecture.md` | Restates `MODE_MIN_LLMS` and `llms` values (CLAUDE.md: one home per fact). | fixed: points at them |
