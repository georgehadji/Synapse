# Review: one table for the modes

Not committed yet. Checked while building; no separate review has run.

## Checks
- The new tests were run against the old code first and failed there: every mode has a full row, the engine saves the same modes, no other script lists them, and `clearRun()` empties what every mode left.
- `node tests/engine.test.js` and `node tests/credits.test.mjs` pass.
- Browser, mock replies, old and new side by side (EN 1100px, GR 390px), in Decide, Critique, Refine and Brainstorm: the saved row before and after a chat question, the request of the chat with the result's text, the text of every screen after a run, after New Inquiry, after reopening from History and after another mode, and the emptied `state`. All the same, character for character.

## Notes
- `clearRun()` now also empties `state.verdictResult`, which it used to leave behind. Nothing read it after a reset.
- Brainstorm's start uses the same `clearBrainstormPhase()` as the reset. It also empties the status line, which the start writes again at once.

## Open
None.

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
