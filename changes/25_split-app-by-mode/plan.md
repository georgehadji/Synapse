---
status: done   # planned | approved | done
commits: [98ab31f]
---

# Split app.js by mode

## Goal
`app.js` (2,079 lines) holds the shell and all three modes, so a change to one mode means reading through the other two. After this change, each mode lives in its own file and `app.js` keeps only what all modes share. Behaviour does not change: this only moves code. From the code and performance audit, finding MO-01. The owner chose "Fix the app.js modularity finding".

## Scope
- Files touched, and why each:
  - `debate.js` (new, about 790 lines): the Decision mode. It holds the debate phase (`startDebate`, the two debate strategies, `renderDebate`, `requestVerdict`, `initDebatePhase`), the verdict (`verdictLabels`, the chart, `renderVerdict`) and the Socratic dialogue (`askSocrates` … `initVerdictPhase`).
  - `brainstorm.js` (new, about 220 lines): from `startBrainstorm` to `triggerBrainstormStart`.
  - `critique.js` (new, about 270 lines): from `startCritique` to `triggerCritiqueStart`.
  - `app.js` (about 800 lines): keeps language and theme, `state`, `elements`, shared helpers (`el`, `i18nEl`, `errorBox`, `copyButton`, `showNotice`, `sleep`, `waitForResume`, the era and consensus display), the question and selection phases, `resetApp`, `RUNS`, `applyMode` and `init`.
  - `index.html`: load `debate.js`, `brainstorm.js` and `critique.js` after `modals.js` and before `app.js`. `app.js` builds `RUNS` from their start functions when it loads, so they must come first. Their own top-level code uses only the earlier scripts, so this order is safe.
  - `map/architecture.md`: the load order, and the file named for Socratic, Brainstorm and Critique.
  - `tests/engine.test.js`: a test that every script in `index.html` exists, the three mode files load before `app.js`, and no function is declared in two scripts (two declarations would silently replace one another).
- Behaviour that changes: none.

## How it is checked
- Tests added or changed: the load-order and duplicate-declaration test above. `node tests/engine.test.js` must pass.
- Browser check (mock mode): one run of each mode (Decision with verdict and one Socratic turn, Brainstorm with its Idea Map, Critique to an accept). Also check Back and Home during a run, switching language, and that the console shows no errors. The `tests/CONTEXT.md` check under the production CSP covers the new files too.
- The lint and inspect gates, with the new files added to the lint list.

## Out of scope
- Changing any function, name or behaviour while moving it: functions move unedited.
- ES modules or a build step. Classic scripts keep `file://` working (`map/architecture.md`).
- Splitting `engine.js` (1,533 lines). It is pure and tested, and the audit did not flag it.
