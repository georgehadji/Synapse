---
status: done  # planned | approved | done
commits: [8814732]
---

# Modern CSS, second pass: top layer, forced colours, query syntax

## Goal
Change 10 modernised `style.css`. Since then the modals became `<dialog>` (top layer) and a dark theme arrived. This pass fixes what those changes left behind:
- Notices are hidden while Settings is open. That includes the provider-switch notice from change 19.
- High-contrast (forced colours) users cannot see which thinkers are selected or how far the debate has got.

It is mostly a refactor: the screen looks the same except in the rows marked visible.

Browser bar: evergreen. Popover is Baseline *Widely available* (2025). `forced-colors` and range media syntax are *Widely available*.

## Findings
| # | Area | Now | Change | Visible? |
|---|---|---|---|---|
| 1 | Top layer | `showNotice()` appends a `div` to `body` with `z-index: 10010` ("above the settings/about modals"). A modal `<dialog>` sits in the top layer, which no z-index can beat. Checked in the browser with Settings open: the point at the centre of the toast hits `DIALOG#settingsModal`, so the toast is under it. The page outside a modal dialog is also inert, so `role="alert"` there may not be announced. Notices shown inside Settings are affected: invalid key, invalid model, save failed, and the provider switch. | The toast gets `popover="manual"` and `showPopover()` (`app.js`, 2 lines), so it opens in the top layer above the dialog. CSS: reset the UA popover box (`margin: 0; inset: auto auto 1.5rem 50%`) and drop the z-index. If the browser check shows the popover still inert under a modal, fall back to appending the toast inside the open dialog (`document.querySelector('dialog[open]') ?? document.body`). | Yes: notices show over Settings |
| 2 | Dead rules | `z-index: 10001` on both dialogs (lines 1841, 2305) does nothing in the top layer, and the toast comment says something false | Removed | No |
| 3 | Forced colours | No `@media (forced-colors: active)` block. A selected thinker card is marked only by `background` (and its dot by `background`), and the progress fills (`.consensus-bar-fill`, `.verdict-agreement-fill`, the waiting sweep) are backgrounds too. Forced colours replace all of these, so the selection and the bars vanish. Seats, mode pills and the language toggle use borders, outlines or weight, so they survive. | One block: `.thinker-card.selected { outline: 2px solid Highlight }` and dot `background: Highlight`; fills `background: Highlight` with `forced-color-adjust: none` on the fill only | Forced colours only |
| 4 | Query syntax | `@media (min-width: 481px)`, `(min-width: 769px)`, `(max-height: 700px)` (×2) next to one `(width < 400px)` | Range syntax: `(width > 480px)`, `(width > 768px)`, `(height <= 700px)`. Same breakpoints. | No |

## Checked and left alone
- 16 ID selectors (`#question-phase.active` …): there are no specificity fights; `@layer` already orders the cascade.
- Physical `left/right` (20): EN and GR are both left-to-right (as decided in change 10).
- The theme-icon and logo rules are written twice, for `[data-theme="dark"]` and for the device's dark setting without a saved choice. `light-dark()` takes only colours, not `display` or `filter`, and a style query would add more code than it saves.
- One `rgba(0,0,0,.5)` toast shadow: a one-off (change 10 rule: one-offs stay).
- The reduced-motion block: it is the documented policy (change 10 decision).

## Scope
- Files touched:
  - `style.css` (rows 1–4);
  - `app.js` `showNotice()` (row 1);
  - `map/design.md`: the toast is in the top layer, and the forced-colours rules;
  - `tests/engine.test.js`: see checks.
- Behaviour that changes: rows 1 and 3 only.

## How it is checked
- Tests:
  - `style.css` has no `z-index` on `.settings-modal` / `.about-modal`;
  - it has a `forced-colors` block;
  - it has no `min-width`/`max-height` media syntax left;
  - `showNotice` uses `showPopover`.
- Browser (mock values):
  - With Settings open, a notice is the element hit at its own centre and sits above the dialog. The same check runs with About open, and with no dialog open.
  - Toast entry and exit look as before.
  - Forced colours emulated (DevTools): selected cards and both bars are visible.
  - Every phase at 375px and desktop looks the same as before.
  - lint: 0 FAIL; inspect: 0 FAIL / 0 WARN.

## Out of scope
- `@starting-style` entry/exit for the toast in place of the `.show` class. That is a timing rewrite and nothing is broken.
- Logical properties, native nesting, container queries.
