# Review: interactions (change 14)

## What was built
- `style.css`: timing tokens (`--dur-fast` 120ms, `--dur-base` 200ms, `--dur-screen` 240ms, `--ease-out`); every raw colour transition now uses `--transition-magic`, which also names `scale`; one `:active` rule shrinks every control to `scale: 0.98`; screens fade and settle in through `@starting-style` on `.phase.active`; modals enter through `@starting-style` and leave with `display` `allow-discrete`; the progress track's sweep (`.consensus-bar.is-waiting`, `track-sweep`) with a still half-tint under reduced motion; `.btn-primary.is-convening`; `.app-container.is-leaving`.
- `app.js`: `setWaiting()` (on for "Initializing debate..." and "Generating verdict...", off on the first turn and in `startDebate()`'s `finally`, only if that run is still current); `setConvening()` (label through `data-i18n`, cancels the pending start); the auto-start reads `CONFIG.AUTO_START_DELAY`; the inline `style.transition` / `opacity` / `transform` strings are gone (selection exit, Convene fade, reset fade).
- `config.js`: `AUTO_START_DELAY: 1500`. `i18n.js`: `convening` in EN and GR. `tests/engine.test.js`: the delay is at least 1000ms. `map/design.md`: the motion line.
- **Also in this change, asked mid-way:** the footer credit is "Design and development: / Σχεδιασμός και ανάπτυξη:" with a link to Polytonik, from a new `CONFIG.CREDIT` (`a[data-credit]`). Finding 2 then moved the About signature, PDF and print footer to it too. A test checks the URL is not written into `index.html`; `map/architecture.md` lists `CREDIT`.

## Checks run
- `node tests/engine.test.js`: all passed.
- taste-skill `lint.mjs --app`: 0 FAIL, 9 WARN (the same defended shadow and print warnings as change 13). `inspect.mjs --app` at 1440, 768 and 390: 0 FAIL, 0 WARN.
- Mock run in the browser at 1280px, English:
  - About modal open and close: 240ms `opacity` and `transform` transitions on the panel; `display` held during the fade-out, then `none`.
  - Screen change: the new screen gets `opacity` and `translate` transitions on entry.
  - Buttons: `transition-property` includes `scale`.
  - Full council: the label turns "Convening..." and `.is-convening` is set; a deselect after 500ms restores "Convene" and clears the timer; the selection screen was still active 1.5s later. Reselecting started the debate after 1.5s.
  - Waiting: with the fetch held, the track had `.is-waiting`, one `track-sweep` animation and "Initializing debate..."; it stayed through "Generating verdict..." and was cleared on the verdict.
  - New inquiry: `.is-leaving` during the fade, removed after; the question screen is active and the question box has focus.
  - Footer: "© 2026 | Design and development: Polytonik", linked to the given URL.
- The Browser pane was not on screen, so no frames were drawn: transitions were checked as created (`document.getAnimations()`), not watched.

## Where the build differs from the plan
1. **`@starting-style`, not `document.startViewTransition()`, for screens.** A view transition swaps the DOM in a later callback, so `renderVerdict()` (the Insight Map) and the focus calls right after `showPhase()` would run against the hidden screen. `@starting-style` swaps at once and fades the new screen in. Browsers without it (Firefox before 129) swap without the fade.
2. **The modals had never animated** (also before change 13): they start from `display: none`, where transitions do not run. `@starting-style` and `allow-discrete` fix entry and exit, beyond the plan's `transform` fix.
3. **`.is-convening` only sets `cursor: progress`.** The Convene button now stays in place, so it needs no motion. No reset fade-in either: the question screen fades in by itself.
4. **The reset wait stays in JS (300ms)**, marked `shortcut:` next to `--dur-screen`, rather than listening for `transitionend`.
5. **The footer credit** was not in the plan (asked during the change).

## Findings (for the owner to pick)
| # | Severity | Where | Finding | Fix | Outcome |
|---|---|---|---|---|---|
| 1 | Minor | Footer | The Polytonik link's `utm_source=tourkikanea` names another site; it is copied as given. | Change it to a Synapse source, or leave it. | skipped: the owner accepts the link as given. |
| 2 | Minor | About modal, PDF, print | They still credit Georgios Chatzivantsidis (`CONFIG.AUTHOR`). Only the footer was asked for. | Point them at `CONFIG.CREDIT` too, or leave them. | fixed: `CONFIG.AUTHOR` is gone; the About signature ("Design and development: Polytonik", EN and GR), the PDF footer and the print footer (`attr(data-credit)`) read `CONFIG.CREDIT`. `about_signature` removed. Checked in the browser in EN and GR; the PDF footer was not opened (popup). |
| 3 | Minor | Reduced motion | Not emulated in the browser. The sweep's still half-tint rests on `animation-name: none` winning over the `!important` duration rule. | Check in a browser with reduced motion on. | skipped: accepted by the owner. |

## Not checked
- Motion watched on screen (the pane was hidden); Greek labels in the browser (the `convening` strings are in `i18n.js`); 375px; Safari and Firefox.
