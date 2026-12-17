---
status: done   # planned | approved | done
commits: [da77554]
---

# Fixes from the review of changes 22-25

## Goal
Fix the seven findings of the code review of changes 22-25 (`/code-review`, high). The owner chose "Fix all", which also approves this plan. The record is written with the work.

## Scope
- Files touched, and why each:
  - `engine.js` `critiqueConvergence()`: two degraded rounds in a row stop as `proposer_unavailable` when only the proposer failed in them (finding 1). A round where the proposer failed but the critic accepted the answer that stands is an ACCEPT (finding 2).
  - `critique.js` `critiqueRound()`: a failed fresh answer after a REJECT skips the review, and the REJECT and its flaws stand (finding 3). Its comment names `critiqueSurvives()` (finding 4). The proposer's note on a failed fresh answer.
  - `debate.js`, `brainstorm.js`, `critique.js`: the file header says top-level code may use only earlier scripts (finding 5).
  - `tests/engine.test.js`: convergence cases for the new rules; the script test also catches a top-level `const`, `let` or `class` declared twice (finding 6).
  - `i18n.js`: `outcome_proposer_unavailable` and `regenerate_failed_note`, in English and Greek.
  - `tests/mock-fetch.js`: mode `regen500`.
  - `map/design.md`: the Greek coverage of the font (finding 7). `map/architecture.md`: the Critique bullet.
- Behaviour that changes: Critique's stop reason and notes when the proposer fails; one paid request fewer in both cases (finding 2 skips a recheck, finding 3 skips a review of the rejected answer).

## How it is checked
- Tests: `node tests/engine.test.js`.
- Browser check (mock mode, OpenRouter): `regen500`, `revision500`, `critic500`, `critiquereject`, `ok`.

## Out of scope
Other Critique rules; Decision and Brainstorm.
