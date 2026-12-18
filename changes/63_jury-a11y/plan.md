---
status: done   # planned | approved | done
commits: [86aafec]
---

# Change 63: accessibility fixes for the Jury screen

## Goal
A screen-reader user can follow the Jury run to its end, jump from one juror to the next, tell apart each
juror's claim disclosures, and hear how far the run has got.

## Fixes
1. **Stale status.** `#current-speaker` (a polite live region) keeps "Generating verdict..." after the run ends,
   on screen and for screen readers. `startDebate()` in `debate.js` clears it when the verdict arrives and when the
   run stops on an error; the progress row's "The jury has finished" already says the run is done, and focus moves
   to the verdict heading. (Came in with change 62.)
2. **Juror names are not headings.** In the three Jury blocks each card is headed by a `div.debate-speaker`.
   `critiqueTurn(seat, className, tag = 'div')` in `critique.js` takes the tag; the Jury cards pass `'h4'` (the blocks
   are `h3`). Critique and Delphi keep `div`. CSS: `.debate-speaker` gets `margin: 0` so the `h4` looks the same.
3. **Repeated disclosure labels.** "Key claims" (proposals) and "The check of its claims" (ranking) appear once per
   juror with nothing saying whose (WCAG 2.4.6). Each `summary` keeps its visible text and gets an `aria-label` that
   starts with it and adds the thinker's name ("Key claims: Marcus Aurelius"), so the spoken name contains the
   visible one (WCAG 2.5.3). No new strings: the name is appended in code.
4. **Progress bar has no role.** `#consensus-bar` gets `role="progressbar"`, `aria-valuemin="0"`,
   `aria-valuemax="100"` and `aria-labelledby="status-message"` in `index.html`; `updateConsensus()` in `app.js` sets
   `aria-valuenow`. The live region stays the place that announces each step; the bar only exposes its value.
   (Was there before change 62.)

## Scope
- `debate.js` (fixes 1–3), `critique.js` (the `tag` parameter), `style.css` (one `margin`), `index.html` and
  `app.js` (fix 4), `tests/engine.test.js`, `map/design.md` (Jury card heading), `map/architecture.md` if it names
  the progress bar.

## How it is checked
- Tests: the wiring test checks the progress bar's role and values in `index.html`, `aria-valuenow` in
  `updateConsensus()`, the Jury cards' `'h4'`, and the `aria-label` on both summaries.
- Gates: `node tests/engine.test.js`; lint 0 FAIL (11 WARN baseline); inspect 0 FAIL (1 accepted WARN).
- Browser with the mock: the accessibility tree shows h4 juror names, named disclosures and a progressbar with a
  value; after a run and after an error the live region is empty; Critique and Delphi cards unchanged; English and
  Greek; 1440px and 390px; no console errors.

## Out of scope
- Critique and Delphi card headings, the "·" separator in card names, testing with a real screen reader.

## Changes during the work
- The error path already cleared `#current-speaker`; only the verdict path needed it.
- `delphiCard()` passes the tag through to `critiqueTurn()` (third parameter, default `'div'`).
- `map/architecture.md` now names the progress bar's role and the live region.

## Check results
- `node tests/engine.test.js` all passed; lint 0 FAIL, 11 WARN; inspect 0 FAIL, 1 WARN (`hero-void` at 1440px).
- Mock runs: the live region is empty after a finished run and after an error ("fewer than two"); the progress bar
  reports 0, 13, 25 … 100 (3 thinkers); six `h4` juror names; six summaries named "Key claims: <name>" and "The
  check of its claims: <name>", in English and Greek. Delphi cards stay `div`. 390px: no overflow, the `h4` is 14px,
  600 weight as before. No console errors.
