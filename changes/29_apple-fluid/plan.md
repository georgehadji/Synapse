---
status: done   # planned | approved | done
commits: [47e212b]
---

# Five gaps from the Apple fluid-interface audit

## Goal
An audit against Apple's fluid-interface principles found five gaps; the owner chose "Fix all five".
1. The theme switch changed the whole page's brightness in one frame.
2. During the New Inquiry fade (about 300ms) the invisible page still took clicks.
3. Reduced motion removed every transition, including the fades that show a screen changed.
4. Nothing answered `prefers-contrast: more`.
5. The Settings and About dialogs grew from their centre, not from the header buttons that open them.

## Scope
- `app.js`: the theme toggle applies the theme inside `document.startViewTransition()` when it exists (the browser's default cross-fade, opacity only, so it also runs under reduced motion); otherwise at once.
- `style.css`:
  - `.app-container.is-leaving` takes no pointer events;
  - in the reduced-motion block, screens, dialogs and the notice keep an opacity transition of `--dur-base`, with transform left out;
  - `@media (prefers-contrast: more)` sets darker `--border`, `--rule` and `--muted`;
  - the dialog contents start 8px higher with `transform-origin: top right`.
- `map/design.md`: the theme and cascade lines.

## How it is checked
Tests, lint and inspect, then the browser with mock values. The checks cover:
- the view transition runs on the toggle;
- `pointer-events` while leaving;
- the dialog's origin;
- the reduced-motion rules applied unconditionally, to see a dialog fade without moving;
- the parsed contrast rules.

## Out of scope
Springs, gestures and momentum: the app has nothing to drag or flick.
