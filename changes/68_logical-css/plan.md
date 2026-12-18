---
status: done   # planned | approved | done
commits: [32351a3]
---

# Change 68: logical properties in style.css

## Goal
`style.css` places things by writing direction, not by screen side, and drops one fallback no supported browser
needs. Nothing looks different in English or Greek. Found by a `/modern-css` audit of `style.css`.

## What the audit found
The sheet is already modern: every rule sits in `@layer app` or `@layer print`, colours are `light-dark()` and
`oklch()` tokens, the page height uses `dvh`, headings balance with `text-wrap`, forced colours and reduced motion
have their own blocks. Two things are left:

1. **Physical sides** on screen rules (about 25 declarations): `margin-left`, `margin-right`, `padding-left`,
   `border-left`, `border-left-color`, `left: 0` / `right: 0`, `right: 0.75rem`. A browser translation into Arabic
   or Hebrew flips the text but not these, so bullets, markers and the close button land on the wrong side.
   Fix: the logical form, one for one: `margin-inline-start`/`-end`, `padding-inline-start`,
   `border-inline-start`, `border-inline-start-color`, `inset-inline-start: 0`, `inset-inline: 0`,
   `inset-inline-end: 0.75rem`; `margin-left: auto; margin-right: auto` becomes `margin-inline: auto`.
   `text-align: left` becomes `text-align: start`.
2. **`min-height: 100vh`** before `min-height: 100dvh` in `.app-container`. Every browser the app supports reads
   `dvh`, so the fallback line is dead. Fix: delete it.

## Kept as they are
- The print layer's physical sides and plain hex colours: paper has one direction and prints black on white.
- `.consensus-bar-fill` (`left: 0`) and the track sweep (`translate`, `inset: 0 auto 0 0`): the bar shows a
  quantity, which reads left to right like a chart axis. The fill becomes `inset-inline-start` only if the sweep
  is changed with it; both stay physical.
- The `::-webkit-scrollbar` rules next to `scrollbar-width`/`scrollbar-color`: Chromium ignores them, but Safari
  versions without `scrollbar-color` still use them.
- The reduced-motion block's `!important` and its `*` selector: it already lets the screens, dialogs and the wait
  bar keep their meaning, so rewriting it would change behaviour for no gain.
- The old token names (`--bg-elevated`, `--text-primary`, …) that point at the new ones: renaming 69 uses is a
  refactor of its own, not part of this change.

## Scope
- `style.css` only, screen rules in `@layer app`. `tests/engine.test.js`: one test that the screen layer has no
  `margin-left|margin-right|padding-left|padding-right|border-left|border-right` and no `100vh` outside print.

## How it is checked
- Tests; lint 0 FAIL (11 WARN baseline); inspect 0 FAIL (1 accepted WARN), and its screenshots compared with the
  last run at 1440, 768 and 390: no visible change.
- Browser: set `dir="rtl"` on `<html>` once and look at the Jury screen, the Idea Map, About and Settings: the
  markers, rules and close button follow the text. Then back to `ltr`. English and Greek.

## Out of scope
- An Arabic or Hebrew translation of the app.

## Changes during the work
- 34 declarations converted (more than the "about 25" estimated: `text-align: left` and the two other close
  buttons' `right: 1rem` counted too); `left/right: 10%` on `.seats::after` became `inset-inline: 10%`.

## Check results
- `node tests/engine.test.js` all passed; lint 0 FAIL, 11 WARN; inspect 0 FAIL, 1 WARN (`hero-void` at 1440px).
- The inspector's six screenshots (fold and page at 1440, 768, 390) are byte-identical to change 67's run.
- Browser, `dir="rtl"` on `<html>`: the Settings and About close buttons move from `right: 16px` to
  `left: 16px`, and back with `ltr`. No console errors.
