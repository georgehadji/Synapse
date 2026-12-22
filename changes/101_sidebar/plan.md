---
status: done   # planned | approved | done
commits: [bf18966]
---

# A sidebar for saved questions, after Reasoner's

## Goal
A signed-in person sees their saved questions beside the page, opens one from any screen, and starts a new one from the same place. Today History is a dialog that opens only from the question screen.

## What Reasoner's sidebar holds, and what fits here
Read in `Reasoner/ui-next/src/components/layout/Sidebar.tsx`, `NeuroPanel.tsx`, `app/chat/page.tsx`, `hooks/useConversationHistory.ts` and `lib/db.ts`.

| Part in Reasoner | Here | Why |
|---|---|---|
| Rail of 272px that opens and closes, remembered | Step A | |
| Drawer with a backdrop on a phone | Step A | A native `<dialog>` replaces its hand-written focus trap, Escape and focus return |
| "New problem" | Step A | Calls `resetApp()`, after `confirmDiscard()`, as the logo does |
| List grouped by Today, Yesterday, This week, Older | Step A | Synnous has the list already, without groups |
| Open row marked | Step A | |
| Delete on a row | Step A | Kept visible and with its confirm. Reasoner shows it on hover only and deletes without asking |
| Empty state in one line | Step A | Exists (`history_empty`) |
| Search in the questions | Step B | Needs a small database change |
| Filter by method | Step B | By mode: Decide, Brainstorm, Critique, Refine |
| Resume a stopped run | Left out | Reasoner's server keeps the run. Here it lives in the page, so there is nothing to resume |
| Latest turn of each thread | Left out | One row is one question here |
| Memory: recall, learn, recent, health | Left out | It needs a server with a memory store. Here the browser calls the models, and the saved answers are private |
| Key `b`, command palette | Left out | A single-letter shortcut must be possible to turn off (WCAG 2.1.4); the palette is a feature of its own |

Two faults in Reasoner not to copy, both found by reading the code:
- Its page never calls `loadMore`, so the sidebar and its search reach only the newest 50 conversations.
- Its `React.memo` compares the length of the list, so at 50 rows a new conversation does not appear until something else changes.

## Architecture
The layers stay as they are: pure logic, database, page. One new file, no new dependency, no framework.

| Module | Job | Paradigm and pattern | Why this one |
|---|---|---|---|
| `engine.js` | `dateGroup(iso, now)`; in step B `foldText(text)` | Pure functions; the clock is an argument | Tested in Node without a page |
| `inquiries.js` | Step B: `list({ after, limit, full, mode, text })` | Repository; one options object | Still the only code that names tables and columns |
| `sidebar.js` (new) | Where the panel is, open or closed, remembered | One small state (`open`, `wide`) and one `render()` that sets the page from it | Two booleans need no state library; one `render()` cannot leave the page half changed |
| `history.js` | Fills the panel: rows, groups, open row, messages | Functions that build DOM from rows; the existing `historyTurn` token drops late answers | Already there; the token also covers search |
| `store.js` | Remembers open or closed | Existing `UserStore.device` | Belongs to the device, like the theme |
| `history.js` to `sidebar.js` | Close the drawer after a row opens | Direct call | One caller and one receiver: an event bus would only hide it |

**One panel, two hosts.** The panel (New question, list, messages) is one element. On a wide screen it sits in `<aside id="sidebar">`; on a narrow one the same element moves into the existing `historyModal` dialog. A `matchMedia` listener moves it, so listeners are kept and nothing is drawn twice. The dialog brings the focus trap, Escape, the backdrop and focus return; the aside stays an ordinary landmark.

**Layout.** The aside is `position: fixed`, outside `.app-container`, which fades on every New Inquiry. While it is open on a wide screen, `body` gets `padding-inline-start: var(--sidebar-width)`. The rail starts at widths over 1080px (272px rail, 720px reading column, margins); below that it is the drawer.

## Step A: the sidebar
- `index.html`: the aside, the panel, a button at the start of the header (`aria-expanded`, `aria-controls`), `sidebar.js` before `history.js`. The History link under the question box goes; the line that says whether questions are saved stays.
- `sidebar.js`: as above. `config.js`: the storage key.
- `history.js`:
  - rows under date headings, the open one with `aria-current`; a finished run appears at the top once it is saved;
  - **opening from any screen.** `showSaved()` assumes the question screen is showing. The mode to return to becomes: the current mode on the question screen; the earlier `run.draftMode` when one saved question is opened after another; none after a fresh result, so New question starts empty. `openSaved()` stops relying on the dialog being open. `confirmDiscard()` still asks before a run in progress is left.
- `i18n.js`: new strings in EN and GR ("New question", "Open sidebar", "Close sidebar", the four date groups).
- `style.css`: rail, groups, open row; hidden in print; reduced motion and forced colours.
- `map/`: the new file, the script order, the design rules. Also a stale line from commit `09d0adf`: the Reset entry still says a new inquiry goes back to Decide; it goes to Refine.
- Signed out: no button and no sidebar, as History today.
- First visit: closed, so the question screen keeps its calm look; after that, as the person left it. On a narrow screen it always starts closed.

## Step B: search and mode filter
Search must cover every saved question, not only the rows already loaded, and a Greek word typed without accents must be found.
- `supabase/migrations/003_inquiry_search.sql`, run once by the owner in the SQL Editor **before** the page is pushed: a generated column with the first 2,000 characters of the question in lower case, without Greek accents and with ς as σ. The existing row rules cover it. No new index: an account has at most 500 rows.
- `foldText()` does the same to the typed text. A test keeps its letters equal to those in the SQL file.
- `list()` adds the mode and the text to today's cursor. `%`, `_`, `*` and `\` in the text are taken literally.
- One search field (waits 250ms after typing) and four mode buttons with `aria-pressed`. No hits says "Nothing matches", not "Nothing saved yet".
- `userdata.js` and `tests/mock-fetch.js`: the new form of `list()`.

## How it is checked
- Tests: date groups at midnight, on a Monday and across a year; folding in both languages; the query `list()` builds; late answers dropped; the return mode in its three cases; sidebar state on wide, narrow and signed-out pages; every string in both languages.
- Browser, mock mode, 375, 1024 and 1440px, both themes and languages: open, close, reload, resize across 1080px while open, keyboard only, delete the open question, open one during a run, sign out.
- Step B on the live database: a Greek search with and without accents, and a second account that must see none of the first one's rows.

## Known effect
On a wide screen with the sidebar open, the titles of past questions stay in view to anyone looking at the screen.

## Out of scope
Renaming, pinning and folders; saving Pythia; memory; a command palette.
