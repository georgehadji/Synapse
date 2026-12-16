---
status: done      # planned | approved | done
commits: [0dabaa6]
---

# Interactions: feedback, waiting and moving between screens

## Goal
Every action answers at once, every wait shows that work is going on, and moving between screens shows where the user is. Motion stays feedback: nothing decorative, nothing that blocks input, all of it off under reduced motion.

## What is there now (read from `style.css`, `app.js`)
1. **Modals snap.** The About and Settings panels start at `translateY(-30px) scale(0.95)`, but `--transition-magic` (change 13) does not name `transform`, so the panel jumps into place while only the backdrop fades. A regression from change 13.
2. **Buttons have no press state.** `.btn-primary`, `.btn-secondary`, `.btn-copy` and the segmented control change colour on hover only; on a phone (no hover) a tap shows nothing until the screen changes.
3. **Waits look frozen.** "Initializing debate..." and "Generating verdict..." are plain grey text since the status pulse went in change 13. The verdict wait can last 10 to 30 seconds with nothing moving.
4. **Screens swap with no transition.** `showPhase()` toggles `display`; the question, selection, debate and verdict screens replace each other in one frame. Only the selection screen fades out, by inline styles in JS (0.5s), so one exit animates and the rest do not.
5. **The full-council auto-start gives 600ms to undo.** When the fifth thinker is picked, the Convene button fades away and the debate starts 600ms later. A mis-tap on the fifth row cannot be taken back in time, and nothing says it is about to start.
6. **Motion lives in two places.** Some timings are CSS, others are inline `style.transition` strings in `app.js` (selection exit, Convene fade, the reset fade). Reduced motion still wins (the `!important` block), but the timings are not tokens.

## Design plan
- **Timing tokens** in `:root`: `--dur-fast: 120ms` (press, hover), `--dur-base: 200ms` (seats, toggles, toast), `--dur-screen: 240ms` (screens, modals); `--ease-out: cubic-bezier(0.16, 1, 0.3, 1)` for things arriving, `ease` for colour. `--transition-magic` keeps its property list and takes `--dur-fast`. Existing raw durations move onto the tokens.
- **Press (2):** buttons, the segmented control and roster rows get `:active { scale: 0.98 }` with a `--dur-fast` `scale` transition. It changes only the transform, so nothing reflows.
- **Modals (1):** the panel's transition names `opacity` and `transform` at `--dur-screen` with `--ease-out`; closing reverses it. The start offset shrinks to `translateY(8px) scale(0.98)`, so the panel settles instead of dropping.
- **Waiting (3):** while the run is initializing or judging, the progress track shows an indeterminate sweep: a 30%-wide `--now` segment moving across the track, 1.2s per pass. It is the one loop in the app, and only while a request is open. Under reduced motion the track shows a static half-tint instead. The status text stays, so the state is also in words (`aria-live` unchanged).
- **Screens (4):** `showPhase()` runs through `document.startViewTransition()` where the browser has it (Chrome, Edge, Safari 18), with a `--dur-screen` cross-fade; other browsers swap as today. The inline selection fade in `startDebate()` goes, so every screen change is the same one motion. Under reduced motion `showPhase()` skips the view transition.
- **Auto-start (5):** when the council is full the Convene button stays, its label becomes "Convening..." / "Συγκαλείται..." and the start waits 1.5s; deselecting any thinker in that time cancels it (that code exists). Pressing Convene starts at once.
- **One home for motion (6):** the inline `style.transition` / `opacity` / `transform` strings in `app.js` become class toggles (`.is-leaving`, `.is-convening`) whose timings live in `style.css`.

## Scope
- `style.css`: timing tokens; press states; modal transitions; the indeterminate track; view-transition rules; `.is-convening`; the reduced-motion block keeps its role.
- `app.js`: `showPhase()` with the view-transition guard; the waiting class on the progress track (set where `status_initializing` and `status_verdict` show, cleared on the first turn and on the verdict); the auto-start delay and label; inline styles replaced by classes; the reset fade timing.
- `config.js`: `AUTO_START_DELAY: 1500` beside `TYPEWRITER_DELAY` (one home for the number).
- `i18n.js`: `convening` in EN and GR.
- `map/design.md`: the motion line (tokens, the one loop, view transitions).
- Behaviour that changes: the auto-start delay (600ms to 1.5s) and its label; nothing else.

## How it is checked
- `node tests/engine.test.js`, plus a test that `AUTO_START_DELAY` is a number of at least 1000.
- taste-skill `lint.mjs --app` and `inspect.mjs --app`: 0 FAIL.
- Mock run in the browser at 1280 and 375px, EN and GR: press states, modal open and close, the sweep during the first wait and the verdict wait (held with a paused mock fetch, since the mock is fast), screen changes, auto-start cancelled by a deselect inside 1.5s, and the whole run again with reduced motion emulated.

## Out of scope
- Debate typing speed (`TYPEWRITER_DELAY`), copy beyond `convening`, swipe or drag gestures, skeleton screens (the content is streamed text, so a skeleton would show shapes that never match), sound and haptics.
