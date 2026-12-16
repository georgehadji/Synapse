---
status: done   # planned | approved | done
commits: [cbd55ca]
---

# Audit fixes: brainstorm phase stays visible, dead code

## Goal
The six findings of the whole-repo audit (`/ponytail-audit`, 2026-12-16), approved by the owner as "Fix all 6": the Brainstorm screen no longer stays on screen after "Change council" or New Inquiry, and code that did nothing is gone.

## Findings
| # | Where | Now | Change |
|---|---|---|---|
| 1 | `app.js` `showPhase()` | Removes `active` from four hard-listed phases, never from `brainstorm-phase`: after a brainstorm, "Change council" and New Inquiry show its results too | One loop over every `.phase`: `active` only on `<name>-phase` |
| 2 | `app.js` `resetApp()` | Resets inline styles nothing sets (phase `display`, grid `display`, card styles on cards `renderThinkers()` redraws), a `complete` class that lives on another element, and the progress bar and Analyze button that `updateConsensus(0)` and `updateSelectionCounter()` reset anyway | Those lines removed |
| 3 | `app.js` `setLanguage()` | Sets the privacy tooltip a second time, after the `data-i18n` loop already did | Block removed |
| 4 | `pdf.js` | Four copies of the delayed `print()`; a chart fallback (`toBase64Image()`) that repeats `canvas.toDataURL()` | One `print` function; one `toDataURL()` call |
| 5 | `app.js` | The debate's error box rebuilt the arena with `innerHTML +=`; brainstorm built the same box with `el()` | One `errorBox(error, lang)` for both |
| 6 | `app.js` `elements` | `verdictExport` never used (and, after 1 and 2, `questionPhase`, `debatePhase`, `verdictPhase`) | Removed |

## Scope
- Files touched: `app.js`, `pdf.js`.
- Behaviour that changes: only finding 1. `map/` unchanged (it already says five phases switched by `showPhase()`).

## How it is checked
- `node tests/engine.test.js`: all pass. No new test: `showPhase()` is DOM code, which the node tests do not load.
- Browser (mock mode):
  - a brainstorm, then "Change council": only `selection-phase` active; New Inquiry: only `question-phase`.
  - No key: the debate and brainstorm error boxes show the no-key message with `role="alert"`.
  - Full debate, then Export with `window.open` stubbed: one `print()`, chart image present.
  - Reset after it: 0% progress, no card selected, Analyze disabled.
  - Privacy tooltip follows EN/GR.

## Out of scope
- Everything the audit did not list.
