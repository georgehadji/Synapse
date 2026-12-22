---
status: done       # planned | approved | done
commits: [5e56865]
---

# One way out of a result

From the architecture audit of 2026-12-23: findings A05 and A06. One step. Comes before change 126, which touches the same functions.

## Goal
Leaving a run or a result is written once, so a new button or a new mode cannot forget to ask, or leave a paid request running. The user sees no difference.

## Today
"Ask, close the drawer, stop what is running, go" is written out in six places:

| Button | Where | What it does |
|---|---|---|
| Logo, twice | `app.js`, `init()` | ask, close the drawer, `resetApp()` |
| New Inquiry in the side panel | `sidebar.js` | the same; on the question screen it only closes the drawer |
| New Inquiry under a result, five buttons | `debate.js`, `initVerdictPhase()` | ask, `resetApp()` |
| Back in Decide and Brainstorm | `debate.js`, `initDebatePhase()` | ask, `cancelRun()`, `resetChat()`, empty `state.jury`, question screen |
| Back in Critique, Refine, Pythia | `debate.js`, `initDebatePhase()` | the same without `state.jury` |
| A saved question | `history.js`, `openSaved()` | ask, close the drawer, `showSaved()` |

- **What must stop** is also spread out: `cancelRun()` stops the run, `resetChat()` the chat, and `resetApp()` and `clearRun()` each stop the dialogue on their own line.
- **`debate.js` is Decide's file**, yet it holds the Back and New Inquiry buttons of all five modes, by list of ids. A new mode has to be added to both lists.

## Decision
1. **`cancelRun()` stops everything that is paid for:** the run, the dialogue and the chat. `resetApp()` and `clearRun()` lose their own lines. Every caller wants all three stopped; the sign-out path (`applyAuthChange()` in `auth.js`) reloads the page right after.
2. **`leaveTo(go)` in `app.js`:** asks (`confirmDiscard()`), closes the drawer, calls `go`. All six places use it.
3. **`backToQuestion()` in `app.js`:** the one Back: `cancelRun()`, `resetChat()`, `state.jury = null`, question screen. Emptying the jury in the other modes changes nothing: no way out of Decide leaves one behind.
4. **The buttons say what they do in `index.html`:** `data-leave="question"` on the five Back buttons, `data-leave="new"` on the two logos and the five New Inquiry buttons. One click listener in `init()` reads it. The two lists in `debate.js` go, and `initDebatePhase()` with them.

The side panel's New Inquiry keeps its own listener, because it first checks whether the question screen is already there.

### Not included
- **Run again** (`runAgain()` in `chat.js`): its question is a different one on purpose, because it takes the typed text along.
- **Account actions and buying credits:** they leave the page, not the result. They keep calling `confirmDiscard()`.
- `elements.debateBack` and ids nothing reads any more go only after a search in scripts, styles and tests.

## Files

| File | What |
|---|---|
| `app.js` | `leaveTo()`, `backToQuestion()`, the listener; `cancelRun()`, `resetApp()`, `clearRun()` |
| `debate.js` | `initDebatePhase()` goes; `initVerdictPhase()` keeps the PDF and the dialogue buttons |
| `sidebar.js`, `history.js` | use `leaveTo()` |
| `index.html` | `data-leave` on twelve buttons |
| `map/architecture.md` | Reset: the way out, once; the dialogue and chat entries point there |
| `tests/engine.test.js` | below |

## How it is checked
- **New, run against the old code first:**
  - `cancelRun()` stops a dialogue and a chat on their way (fails there).
  - Every `.btn-back`, `.logo-container` and New Inquiry button in the page has a `data-leave` (fails there).
  - `leaveTo()`: a "no" leaves everything as it was; a "yes" closes the drawer, then goes.
- **Changed, because they read the source text:** the Pythia wiring test (Back and New Inquiry in `debate.js`) and change 123's test that counts `confirmDiscard()` in `debate.js`. They check the new place instead. The side panel and History tests get `leaveTo()`.
- **Browser, mock replies, old and new side by side, EN 1100px and GR 390px:** in each menu mode Back and New Inquiry, during a run and after it; the logo with the drawer open; a saved question during a run; each once with "no" and once with "yes". Compared: the screen, the question asked, the focus, the question box and the requests stopped.

## Risks
- **A listener on the page instead of on each button:** a click that some other code stops on its way would not arrive. None of the twelve has such a parent today; the browser check presses all of them.
- **The order in `resetApp()` matters:** the requests stop at once, the texts go only after the fade. `cancelRun()` therefore stops the chat but does not empty it.

## Out of scope
- A01 and A02 (`app.js` as a hub, the shared `state`): accepted debt in the audit.
