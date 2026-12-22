---
status: done       # planned | approved | done
commits: [5e56865]
---

# One table for the modes

From the architecture audit of 2026-12-23: finding A03. One step, after change 125.

## Goal
What the page must know about a mode is one row. Adding or removing a mode no longer means finding eleven places in three shared files. The user sees no difference.

## Today
The same mode keys are listed again and again:

| What | Where |
|---|---|
| What starts it, what draws a saved one, how many models it needs | `RUNS`, `REOPEN`, `MODE_MIN_LLMS` in `app.js` |
| Its name | `MODE_NAMES` in `history.js`, and once more in `applyMode()` |
| Its "Saved" line, which also places the chat | `SAVE_LINES` in `history.js` |
| What of `state` is saved | `runOf()` in `history.js` |
| Its result as text, for the chat | `chatResult()` in `chat.js` |
| What empties its screen | `clearRun()` in `app.js`: a function call for three modes, inline lines for Decide and Brainstorm |
| Whether it takes sources | two comparisons with `'debate'` in `app.js` |

`runOf()` and `chatResult()` end in a fallback instead of a check: an unknown mode is treated as Refine in the first and as Decide in the second.

## Decision
One table, `MODES`, in `app.js` where `RUNS` is now:

| Field | Decide | Brainstorm | Critique | Refine | Pythia |
|---|---|---|---|---|---|
| `name` | `mode_decide` | `mode_brainstorm` | `mode_critique` | `mode_refine` | `mode_delphi` |
| `start`, `clear` | yes | yes | yes | yes | yes |
| `minLlms` | 2 | | 2 | | 2 |
| `sources` | yes | | | | |
| `reopen`, `savedLine`, `saved`, `text` | yes | yes | yes | yes | none: it is not saved |

- **The functions stay in the mode's own file.** The table only names them. New there: `clearDebatePhase()` and `clearBrainstormPhase()` (the lines from `clearRun()`), and each mode's `saved` and `text` function (from `runOf()` and `chatResult()`).
- `clearRun()` calls every row's `clear`, which empties the screen only. The mode's part of `state` is still emptied in `clearRun()`: `startCritique()` and the others fill `state` first and then call the same `clear`, so a `clear` that emptied it would lose the run. `state.verdictResult`, which nothing emptied, is added there.
- `history.js` and `chat.js` read the table only inside functions, so the script order does not change.
- `leaveRunText()` (`brainstorm.js`) goes: both its branches already give `'confirm_leave_' + state.mode`.

**Why not a row in each mode's file:** it would need an empty table in a script loaded earlier, and the rows would depend on the load order. With five modes one table is easier to read.

### Stays as it is
- **`PACK` and `SAVED_RESULTS` in `engine.js`:** they check stored data, run without a page, and are tested alone. A test ties their keys to the rows that have `reopen`.
- **`CONFIG.TIERS`:** the models, a different subject.
- **`index.html` and `i18n.js`:** a mode still needs its section and its texts.
- The text keys of Decide, which have no ending (`questionLabel`, not `questionLabel_debate`): one comparison in `applyMode()`.

## Files

| File | What |
|---|---|
| `app.js` | `MODES`; `RUNS`, `REOPEN`, `MODE_MIN_LLMS` go; `clearRun()`, `applyMode()`, `shownModes()`, `confirmDiscard()` |
| `history.js` | `SAVE_LINES`, `MODE_NAMES`, `runOf()` go |
| `chat.js` | `chatResult()` goes |
| `debate.js`, `brainstorm.js`, `critique.js`, `refine.js`, `delphi.js` | their functions; five comments that name `RUNS` |
| `map/architecture.md` | the table once; "A new mode needs …" gets shorter |
| `tests/engine.test.js` | below |

No stored data changes: saved questions keep their format.

## How it is checked
- **New, run against the old code first:**
  - Every mode of the menu has a row with every field a saved mode needs, and `PACK` and `SAVED_RESULTS` have the same keys as the rows with `reopen`.
  - No other script holds a list of mode keys (a search for objects with `critique:` and `refine:` as keys, outside `MODES`, `engine.js` and `config.js`).
  - After `clearRun()` every mode's part of `state` is empty.
- **Kept:** the tests of saving, reopening, the chat's request and the modes shown for each provider. Those that read `RUNS` or `REOPEN` from the source read `MODES`.
- **Same output:** for one finished run of each saved mode, the packed row and the chat's text are compared between the old and the new code, character for character.
- **Browser, mock replies, old and new side by side, EN 1100px and GR 390px:** each menu mode run, chat, New Inquiry, reopened from History, then another mode on the same page, so that anything left behind shows.

## Risks
- **Something in `clearRun()` is dropped in the move.** Its lines have no pattern. They are moved one by one, and the last browser check looks for leftovers.
- **Saving uses the table.** An error there would lose a paid answer from the account; the row comparison guards it.

## Out of scope
- Removing Pythia's code.
- A shared run function for all modes: their steps differ, only the frame is alike.
