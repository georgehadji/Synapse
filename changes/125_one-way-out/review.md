# Review: one way out of a result

Not committed yet. Checked while building; no separate review has run.

## Checks
- The new tests were run against the old code first and failed there: `cancelRun()` stops all three, every button says where it leads, Pythia's wiring.
- `node tests/engine.test.js` and `node tests/credits.test.mjs` pass.
- Browser, mock replies, old and new side by side (EN 1100px, GR 390px), together with changes 126 and 127: in Decide, Critique, Refine and Brainstorm, Back and the logo during a run, New Inquiry after a run and while a chat reply is on its way, each with "no" and "yes"; a saved question opened during a run; Pythia's Back and New Inquiry. The question asked, the screen, the focus, the box and the stopped requests are the same.
- One difference, which only a script can reach: New Inquiry under a result, pressed while the narrow drawer is open, now closes the drawer. A person cannot press it, because the open drawer covers the page.

## Open
None.

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
