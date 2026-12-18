---
status: done   # planned | approved | done
commits: [c32f58e]
---

# Change 71: fixes from the audit of the five methods

## Goal
The 13 findings of the defect audit of Decide, Brainstorm, Critique, Refine and Pythia are fixed. The letters
(A to M) are the audit's.

## Medium
**A. A passing API error loses its cause** (Decide, Pythia, Refine). `refineCall()` (`refine.js`) turns a
`rate_limit`, `server`, `timeout` or `network` error into `null`, so `juryRound`/`delphiRound` keep no
`firstError` and Refine says "could not be read".
Fix: `refineCall` takes `rethrow: true` in its first argument; with it, a last failure that is an `ApiError` is
thrown instead of returning `null` (an unreadable reply still gives `null`). Passed by the callers that already
catch per member or must end the run: the jury proposals and critiques (`debate.js:44, 61`), Pythia's estimates
(`delphi.js:76`) and Refine's first draft (`refine.js:79`, only when there is no earlier round). Everything else
(judge, summaries, dissent, result, Refine's later rounds and grades) keeps `null` and degrades as today.
The dropped-member notes then name the cause, and "too few" errors become the API's own text.

**B. A cut-off reply is kept as finished** (Critique, Refine). `truncated` is read only when a reply fails.
Fix: in `refineCall` and `critiqueStep` (`critique.js`), a reply that parsed but ended on `length` at the first
attempt is tried once more with twice the budget; a second cut-off reply is kept (better than none), as today.

**C. Critique still retries a rate limit twice.** Change 69 fixed `refineCall`, not `critiqueStep`.
Fix: in `critiqueStep`, a `rate_limit` or `server` error ends the step at once, as the second failure does today
(the relay step gives `null`, the first answer throws).

**D. Pythia's panel can shrink to one expert.** `minPanel` is checked in round 1 only.
Fix (`delphi.js`): a later round with fewer than `plan.minPanel` estimates is not summarised or kept; the run
stops there with the rounds so far (not converged), and a note under the last round says the next one had too
few estimates, with the API error when there was one (`delphiDropped`). This also covers K.

**E. Brainstorm's paid ideas vanish when the map request fails.** `converge()` (`brainstorm.js`) lets an
`ApiError` reach the run's catch.
Fix: `converge()` returns `null` on an `ApiError` (an abort still throws), keeping the error; the existing
fallback renders the ideas with `map_fallback_note`, followed by the error's text.

**F. Common ways of writing a letter are dropped** (Decide; Pythia's outlier has the same reader).
Fix (`engine.js`): one shared reader, `leadingLetter(value, words)`, used by `juryLetter` and
`parseDelphiSummary`: it allows an opening bracket, the word in English or Greek (proposal/πρόταση,
critic/κριτής, expert/ειδικός, estimate/εκτίμηση), a colon, and maps the Greek capitals that look like Latin
letters (Α Β Ε Η Ι) to A B E H I. "Proposal: B", "(B)", "Πρόταση B" and Greek "Β" give B; "the best is A" still
gives none.

## Low
**G. Error text follows the page language, not the run's** (all methods). Fix: `errorMessage(error, lang)` in
`api.js` passes `lang` to `tr`; `errorBox`, `juryDropped` and `delphiDropped` pass the run's language.
**H. Pythia names an outlier at distance 0.** Fix: `delphiOutlier` returns `null` when no estimate differs from
the median; then no dissent is written.
**I. Critique misreads "no changes".** Fix in `parseCritiqueRelay`: NO CHANGES NEEDED on its own line anywhere,
with no IMPROVED ANSWER, is `done`; an improved answer that is only that marker is `done` too.
**J. Refine's grade scale.** Fix: `REFINE_SEVERITY_ALIASES` reads MINOR, TRIVIAL and NIT as LOW; `refineScore`
returns `null` (unreadable) for a number above 10 and below 20, instead of capping it to 10.
**K. A Pythia round with no estimates is lost without a note; "after 1 rounds".** Covered by D's note; the
outcome text becomes "did not converge by round {n}" (EN and GR), which reads right for any n.
**L. Brainstorm drops an idea written with "5%".** Fix in `parseIdeas`: a string probability with "%" is read
as a percent (and "0,4" as 0.4).
**M. The previous run's chart can return.** Fix: `resetApp` (`app.js`) clears `chartFor` where it destroys the
chart, so a late Chart.js load draws nothing for an old verdict.

## Not fixed
- Pythia's rounding to 1e-6 (estimates below one millionth): too small to matter; the schema asks for percent.
- Critique's provider switch mid-run (audit's own low note): out of this change.

## Scope
`refine.js`, `critique.js`, `delphi.js`, `brainstorm.js`, `debate.js`, `app.js`, `api.js`, `engine.js`,
`i18n.js` (the outcome text), `tests/engine.test.js`, `map/architecture.md` (where it states what a failure does),
`changes/71_method-audit-fixes/review.md`.

## How it is checked
- Tests, each failing before its fix: A (`refineCall` with `rethrow` throws the ApiError, without it gives
  `null`), B (a cut-off reply is tried once more with twice the budget), C (`critiqueStep` makes one request
  after a 429, in a `vm` like change 69's test), D (a round of 1 after round 1 stops the run), F, H, I, J, L
  (engine functions), G (`errorMessage` in Greek with `lang`), K (the text), M (`resetApp` clears `chartFor`,
  source check).
- Browser, mock fetch, no paid calls: Decide with every juror 429 shows the rate-limit text; Pythia with one of two
  members failing in round 2 stops after round 1 with the note; Brainstorm with the map request timing out shows
  the ideas and the note; an EN run switched to GR shows an English error box.
- Gates: `node tests/engine.test.js`; lint 0 FAIL (11 WARN); inspect 0 FAIL (1 accepted WARN).

## Changes during the work
- D's test is a browser check, not a node test: the Pythia run loop needs the page.
- A's `rethrow` is not passed for Refine's later drafts (`rethrow: !last`): a failed revision after a good round still ends the run with the rounds so far, as before.
- The tests load `i18n.js`, `api.js`, `refine.js`, `critique.js` and `brainstorm.js` in one `vm` with stubs (`loadScripts`), as change 69's test did for `refine.js`.

## Check results
- 12 new tests (F, H, I, J, L, K, M sync; A, B, B+C, E, G async). All 12 failed on the code at HEAD (3307a18) and pass after the fixes; `node tests/engine.test.js` all passed (150 ok).
- Lint 0 FAIL, 11 WARN; inspect 0 FAIL, 1 WARN (`hero-void` at 1440px).
- Browser, local server, OpenRouter with `mock-key`, `tests/mock-fetch.js`:
  - A: Decide, mode `429rate`, 3 jurors: the error box reads "Too many requests. Wait a moment and try again." after 6 requests (one retry each), not "choose other thinkers".
  - G: the same run with the page switched to GR mid-run: the box stays in English, the run's language.
  - D: Pythia, 2 thinkers, mode `delphi401late`: round 2 stops with "Round 2 stopped: fewer than two thinkers gave an estimate. OpenRouter rejected the API key. Check it in Settings."; round 1 stands, the minority report and result follow, the outcome reads "did not converge by round 1".
  - E: Brainstorm, 3 thinkers, every "Converge the ideas" request answered HTTP 500: 2 map requests, no error box, the 12 ideas listed under the fallback note ending "OpenRouter had a server problem. Please try again.", Copy shown.

## Fixes after the code review
A `/code-review` (high) of the uncommitted change found six nits; five are fixed, one needed no change:
- `leadingLetter()` takes an optional Greek article before the word, so "Η πρόταση Β" reads as B, not H.
- `parseCritiqueRelay()`: after a review, NO CHANGES NEEDED counts only on a line of its own ("NO CHANGES NEEDED to X, but Y" is unreadable, as before); at the start it counts as before.
- `refineScore()` reads a stated scale: "15/20" is 7.5 (it was unreadable after the first fix, 10 before).
- `refineCall()` and `critiqueStep()`: a cut-off reply stands when its retry fails with any error but a cancel (a 401 or 402 no longer throws it away).
- `map/architecture.md` updated (Brainstorm, Critique, Refine, Pythia), which the first pass had left out.
- No change: the cut-off retry's time is already counted, as `nextRoundFits()` uses each round's measured duration; its cost is the trade fix B makes.
Tests extended for each; all passed, lint 0 FAIL 11 WARN, inspect 0 FAIL 1 WARN.
