# Review: fix the three review findings on change 51

Review of commit `0456dcf` (code review, high effort, 2026-12-18). Outcome is filled in after the fixes: `fixed`, `skipped` (with the reason) or `no_change_needed`.

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 1 | Nit | `app.js` `showPhase()` | The touch check uses the device's primary pointer, not how the user acted: on a tablet with a hardware keyboard, Back sends focus to `<main>` and the user must Tab to the question box. | fixed in change 53 |
| 2 | Nit | `app.js` `showPhase()` | On a phone, focus on the whole `<main>` region may make VoiceOver or TalkBack read all of it, or say only "main". Not tested with a screen reader. | fixed in change 53 |
| 3 | Nit | `tests/engine.test.js` | No test guards the `aria-invalid` check in the 100 ms timer of `saveAddress()`; dropping it would bring a stale error back under a valid address with tests passing. | fixed in change 53 |

Checks run:
- `node tests/engine.test.js`: all passed. Lint 0 FAIL, 11 WARN (baseline). Inspect 0/0.
- Isolated page with the mock: at 390px with touch, Back from selection and Critique focused `#main`; at 1440px the question box. Repeated invalid addresses re-set the error; a valid one within 100 ms showed none; the close notice had the full message.
