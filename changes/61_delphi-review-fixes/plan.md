---
status: done  # planned | approved | done
commits: [02cbcb4]
---

# Change 61: fixes from the review of change 60 (Delphi)

## Goal
The owner (2026-12-18): "Plan all 7 fixes" from the /code-review of a174619 (`review.md` lists them).
A Delphi round is judged on every member's answer, a number written with a thousands separator is
read as itself, and the errors and the map say what really happens.

## Fixes

| # | Finding | Fix |
|---|---|---|
| 1 | A round where some members give a number and others only words is summarised from the numbers alone (centre, spread, outlier, converged) | `summariseRound()` (`delphi.js`): the code statistics only when every estimate in the round has a number; otherwise the judge model's summary, as for a round in words. Costs one more judge request for such a round. |
| 2 | `delphiNumber("1,500")` is 1.5 | `delphiNumber()` (`engine.js`), for a string: both `,` and `.` present: the last is the decimal point, the other is removed ("1,234.5", "1.234,5"); one separator used more than once: thousands ("1,234,567"); one separator once, followed by exactly three digits ("1,500", "1.500"): unclear, so no number (the label still carries the estimate, and fix 1 sends the round to the judge); otherwise a decimal ("1,5", "2.75"). A JSON number is unchanged. |
| 3 | An API error from the judge's summary ends the run, though the comment says the round stays unsummarised | `summariseRound()`: catch a non-abort error around the summary request and leave `round.summary` null (the round shows `delphi_no_summary`, is not converged, and the result request reads its estimates). |
| 4 | `planDelphi().resultMaxTokens` is never read | Remove the field. Every Delphi request keeps `planCritique().maxTokens` through `refineCall()`, which doubles it once on a cut-off reply. |
| 5 | `map/architecture.md` Phase flow says seven phases and leaves out `delphi-phase` | Say eight, and add `delphi-phase` to the screens that take the place of the debate and verdict. |
| 6 | The map's Delphi bullet copies values from the code (3 rounds, 20%, the five first lines of the prompts), against CLAUDE.md's "Every fact has one home" | Keep the pointers (`planDelphi()`, `delphiConverged()`, the header of `tests/mock-fetch.js`) and drop the copied values. |
| 7 | In rounds 2 and 3 a member dropped by an API error shows only "No estimate from 1" | `delphiRound()` already keeps the round's first error; the round's note adds its text through `errorMessage()` (`api.js`, the text the error box shows): "(No estimate from 1: OpenRouter rejected the API key. Check it in Settings.)". `delphi_dropped` (EN, GR) gains `{reason}`; with no API error (two unreadable replies) the note stays as now. |

## Scope
- `delphi.js`: fixes 1, 3, 7.
- `engine.js`: fixes 2, 4.
- `i18n.js`: `delphi_dropped` with and without a reason (fix 7).
- `map/architecture.md`: fixes 5, 6 (and the Delphi bullet's line on fix 1: the code summarises only a round where every estimate has a number).
- `tests/engine.test.js`, `tests/mock-fetch.js`: below.

## How it is checked
- Tests: `delphiNumber` through `parseDelphiEstimate` ("1,500" null, "1,234,567", "1.234,5", "1,5", 42); a mixed round is not given code statistics (a unit test of the rule, exported as `delphiRoundStats(estimates)` from `engine.js` so Node can run it: stats only when every value is a number); `planDelphi()` has no `resultMaxTokens`; i18n parity for the new key.
- Mock: mode `delphimixed` (every 2nd estimate and revision in words) and `delphisummary500` (the summary request answers 500). Mode `delphifail` gains a variant `delphi401late` (the 2nd member's revision answers 401).
- Gates: tests, lint (0 FAIL, 11 WARN baseline), inspect (0 FAIL, the accepted `hero-void`).
- Browser, mock, 1440 and 390, EN and GR: `delphimixed` makes 2 summary requests and the round lines show the judge's centre; `delphisummary500` ends with a result and "no summary" lines; `delphi401late` shows the key error in round 2's note; `ok`, `delphiopen`, `delphiwords` unchanged. No console errors. No paid call.

## Changes during the work
- The summary failure is mocked with HTTP 401 (`delphisummary401`), not 500: a 500 is a passing error for
  `refineCall()` (one more try, then null), so it never reached the code fix 3 changes.
- Fix 7 adds a second key, `delphi_dropped_reason`, beside `delphi_dropped`, rather than a `{reason}` in it.
- `planDelphi()` no longer takes `lang` (it only fed `resultMaxTokens`).

## Out of scope
- Units or ranges in a string ("~120", "100-150"): no number, as now.
- Copy text still leaves out the minority report's misses and condition.
