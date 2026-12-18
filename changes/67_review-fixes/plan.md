---
status: done   # planned | approved | done
commits: [abb92eb]
---

# Change 67: fixes from the review of changes 62 to 66

## Goal
The six findings of the `/code-review` of `ce0f619..HEAD` are fixed.

## Fixes
1. **A provider switch changes the mode after the question screen** (important, change 65). `applyModes()` re-picks
   the mode whenever the chosen one is hidden, also on the council screen or mid-run, so Proceed can start Brainstorm
   after the user chose Decide. Fix in `app.js`: `applyModes()` always hides the buttons, but re-picks the mode only
   while the question phase is active. `showPhase('question')` calls `applyModes()`, so a return to the question
   screen (Change question, critique/refine Back) re-picks it there. A run started on the council screen keeps its
   mode and runs through the new provider's model, as any run does after a provider switch.
2. **`juryLetter()` takes the last single-letter word** (important, change 62). "B (a clear plan)" reads as "A".
   Fix in `engine.js`: read the letter at the start, after an optional "Proposal" or "Critic":
   `/^\s*(?:proposal|critic)?\s*([A-J])\b/i`. "B", "b", "Proposal B", "Critic C:" and "B (a clear plan)" give the
   letter; "the best is A" gives none (the entry is skipped, as an unknown letter is now).
3. **Tooltip on the mode buttons** (nit, change 64). `setLanguage()` sets `title` with `aria-label` for every
   `data-i18n-aria` element; on the mode `fieldset` that shows the removed question on hover. Fix in `app.js`: set
   `title` on buttons only (every other `data-i18n-aria` element is a button, so they keep their tooltip).
4. **`?api_key=` is stored after the modes are filtered** (nit, change 65). Fix in `app.js`: call `applyModes()`
   right after the development key is stored.
5. **Stale comment above `juryDropped()`** (nit, change 62). Delete the "No proposal from 1." line in `debate.js`.
6. **The map copies code values** (nit, change 65; CLAUDE.md "Every fact has one home"). Fix in
   `map/architecture.md`: point at `MODE_MIN_LLMS` (`app.js`) and `PROVIDERS[].llms` (`config.js`) and drop the
   listed outcomes per provider; add the `showPhase('question')` call.

## Scope
- `app.js` (fixes 1, 3, 4), `engine.js` (2), `debate.js` (5), `map/architecture.md` (6), `tests/engine.test.js`,
  `changes/67_review-fixes/review.md` (the six rows, closed with their outcome).

## How it is checked
- Tests: `parseJuryCritique` with "B (a clear plan)", "Proposal B", "b" and "the best is A"; `parseJuryJudge` with
  "Critic C:"; `applyModes()` re-picks only on the question phase; `showPhase` calls it for 'question';
  `setLanguage` sets `title` on buttons only; `applyModes()` follows the `?api_key` store.
- Gates: `node tests/engine.test.js`; lint 0 FAIL (11 WARN baseline); inspect 0 FAIL (1 accepted WARN).
- Browser (mock keys, no paid calls): OpenRouter key, Decide, council chosen, switch to OpenAI in Settings → still
  Decide on the council screen, and Back to the question screen picks Brainstorm; on the question screen the same
  switch picks Brainstorm at once; no tooltip over the mode buttons, the icon buttons keep theirs; English and
  Greek; no console errors.

## Out of scope
- Delphi's own letter reading.

## Changes during the work
- `elements` had no `questionPhase`; it now holds `#question-phase` for `applyModes()`.

## Check results
- `node tests/engine.test.js` all passed; lint 0 FAIL, 11 WARN; inspect 0 FAIL, 1 WARN (`hero-void` at 1440px).
- Browser (mock keys, no requests): OpenRouter, Decide, question sent → council screen; switch to OpenAI there →
  still Decide, buttons Brainstorm and Refine; Back to the question → Brainstorm chosen. On the question screen a
  chosen Pythia with a switch to OpenAI → Brainstorm at once. The mode fieldset has no `title` and keeps its
  `aria-label` in English and Greek; the logo and send buttons keep their tooltips. No console errors.
