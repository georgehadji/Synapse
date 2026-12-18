---
status: done  # planned | approved | done
commits: [b6cc811]
---

# Change 62: Decide runs a Jury

## Goal
The owner (2026-12-18): "plan how to replace decide with jury". Decide stops having one model act out a debate and
runs Reasoner's Jury instead: every thinker proposes an answer through its own model, the others score it, a judge
checks the claims and rates the critics, and code ranks the proposals by reliability-weighted score. The verdict screen
(recommendation, Insight Map, Socratic dialogue, PDF) stays and is written from the jury's record.

## Source: Reasoner's Jury method
Reasoner (`../Reasoner`, `773a2644`, 2026-12-18): `application/flows/jury.py`, `jury_phases.py`, `phases/jury.py`,
`domain/core_types.py` (`CriticDimensionScore`).

1. **Evidence search**: web search to ground the proposals.
2. **Generation pool**: each generator writes a full solution, a one or two sentence approach, a confidence (0-1) and
   2+ verifiable key claims.
3. **Critic pool**: each critic scores every candidate on factuality, reasoning, completeness and helpfulness (0-10),
   a confidence-vs-accuracy penalty (0-10) for confident claims that are wrong, a steel man, a ranking and a dissent note.
   A candidate's total from one critic is the mean of the four minus the penalty, floored at 0.
4. **Verification and meta-evaluation**: one request labels every key claim VERIFIED / HYPOTHESIS / REFUTED / UNKNOWN;
   another rates each critic's reliability (0-10), its bias, and the agreement rate.
5. **Weighted ranking**, in code: each candidate's score is the mean of its critics' totals weighted by reliability; a
   critic left unscored gets the mean of the scored ones.
6. **Synthesis**: the final answer.

## How it fits Synapse

| Reasoner | Synapse | Why |
|---|---|---|
| Evidence search | Dropped | Synapse is a static page with no search service |
| Separate generator and critic pools | The council is both: each thinker proposes, then critiques the others | The council already is a panel of different labs' models (`thinkerModel()`, Premium as in every mode) |
| A critic scores every candidate | A thinker never scores its own proposal | Otherwise each model votes for itself |
| Candidates named by generator id | Anonymous to the critics: "Proposal A, B, …" in the order the thinkers were picked; the page shows the user who wrote what | As in Delphi (change 60): critics judge the argument, not the lab |
| Verification and meta-evaluation: two requests | One request on `judgeModel()`: claim labels and critic reliability together | Without evidence the verification is the judge's own reading; one request saves a round trip |
| Claim labels VERIFIED / HYPOTHESIS / REFUTED / UNKNOWN | Shown as "sound / doubtful / wrong / can't tell" | Without a source, "verified" would claim more than was checked |
| Weighted ranking in code | Same, in `engine.js` (pure, tested): `juryRanking()` | |
| Synthesis | The existing verdict request and schema (`buildVerdictMessages()` → `buildJuryVerdictMessages()`), fed the proposals, critiques, labels and ranking instead of a transcript. The recommendation follows the top-ranked proposal; `strongest_for` / `strongest_against` still name thinkers; `agreement` is how far the critics' rankings agreed | The verdict screen, Insight Map, Socratic dialogue and PDF stay unchanged |

### Requests
Thinkers N (3 to 5): N proposals, N critiques, 1 judge, 1 verdict = **2N + 2** (8 for 3 thinkers, 12 for 5). A round's
requests start at once, as in Brainstorm and Delphi. Every request goes through Refine's `refineCall()` (one retry on an
unreadable reply, cut-off, timeout, rate limit, network or server error). A thinker whose proposal fails drops out of
the jury; a failed critique is left out of the ranking. Fewer than 2 proposals, or no critique at all, ends the run with
an error. A failed judge request ranks with every critic weighted equally and shows a note.

**Cost against today.** On OpenRouter Decide now makes 3N + 1 short requests (16 for 5 thinkers); the jury makes fewer
but longer ones (a critic reads N - 1 proposals), so expect roughly 1.5 to 2 times the tokens. On OpenAI and FreeLLMAPI
Decide is one streamed request plus the verdict; the jury is 2N + 2 requests on the same Settings model, several
times the cost.

### The screen
- The question screen and the Decide button stay as they are (Decide names what the user does; the jury is how).
  The selection screen is unchanged.
- The `debate-phase` screen keeps its header (Change council, the seats, the question, the status line and progress
  bar) and shows the jury in three blocks instead of chat bubbles: **Proposals** (each thinker's card: name, model,
  approach, recommendation, confidence), **Critiques** (per proposal: each critic's total and steel man, the claim
  labels), **Ranking** (proposals in order with their weighted score and the critics' reliability). Then the verdict
  screen opens as today. Cards reuse Delphi's styles.
- The pause button goes: there is nothing to pause between parallel requests. The "Deeper debate" setting goes.
- Leaving mid-run asks first, as today; New Inquiry and `resetApp()` clear the jury.
- The PDF prints the proposals and the ranking where it printed the transcript.

## Files

| File | Change |
|---|---|
| `debate.js` | `startDebate()` runs the jury: proposals, critiques, judge, ranking, verdict; rendering of the three blocks. Removed: `singleCallDebate`, `perTurnDebate`, `DEBATE_STRATEGIES`, `getDebateMode`, `renderDebate`, `updatePauseButton` and the pause wiring. The verdict, Insight Map and Socratic dialogue stay |
| `engine.js` | builders, schemas and parsers for the proposal, critique and judge requests (`JuryFormatError` extends `CritiqueFormatError`, so `refineCall()` retries it); `juryTotal()`, `juryRanking()`; `planJury(lang)` (token budgets); `buildJuryVerdictMessages()` replaces `buildVerdictMessages()`. Removed: `planRounds`, the debate and per-turn builders |
| `pdf.js` | the jury record in place of the transcript |
| `app.js` | `state.jury` in place of `state.debateMessages` and `isPaused`; `resetApp()`; drop `pauseDebate` |
| `modals.js` | drop the Deeper debate toggle |
| `index.html` | drop the pause button and the Deeper debate setting; meta descriptions say "weigh it to a verdict" instead of "debate it" |
| `i18n.js` | EN and GR strings for the jury blocks and statuses; remove `pause`, `deeper_*` and unused debate strings |
| `style.css` | the jury blocks (reusing `.delphi-*` where they fit); drop the pause and arena-bubble rules left unused |
| `tests/mock-fetch.js` | answers for the proposal, critique, judge and jury verdict requests (by their first line); modes for a failed proposal, a failed critique, a failed judge, and a critique with an out-of-range score |
| `tests/engine.test.js` | totals and penalty floor, weighted ranking (unscored critic gets the mean, a missing critique, ties keep pick order), self-exclusion, anonymity (no thinker name in a critique prompt), parsers, request count; remove the debate-plan tests |
| `map/architecture.md`, `map/design.md`, `CLAUDE.md` | Decide is a jury; the Debate bullet rewritten; "generate a debate" in `CLAUDE.md` |

The mode keeps its internal key `debate` (`RUNS.debate`, `state.mode`, the `debate-phase` ids): renaming them touches
every file above for no user-visible gain. `map/architecture.md` says the key names the Decide mode.

## Known limit
On OpenAI and FreeLLMAPI every thinker speaks through the same Settings model, so the jury is one model judging
itself several times, as Delphi's panel is (change 60). The mode works there but is meant for OpenRouter.

## Out of scope
The evidence search; a "no answer" outcome when every proposal scores low (the top one wins, the verdict's
`would_change` and `disagreement` carry the doubt); Pre-Mortem as a final step (a later change if wanted).

## Checks
- `node tests/engine.test.js` all passed; lint 0 FAIL (11 WARN baseline); inspect 0 FAIL (the 1 accepted WARN).
- Local page with the mock: a 3- and a 5-thinker run (8 and 12 requests); a failed proposal, a failed critique, a
  failed judge; a 401; Back and New Inquiry mid-run; the Socratic dialogue and PDF after a jury verdict; English and
  Greek; 1440px and 390px; no console errors.
- One paid run on OpenRouter with 3 thinkers and Standard models, under a $0.50 cap, only if you approve it separately.

## Changes during the work
- `planJury()` takes no language and holds only `minProposals`; the token budgets and retries come from `refineCall()`.
- The critiques block shows one card per critic, not per proposal; the judge's claim labels sit in the Ranking block.
- `delphiMessages()` became a wrapper of a shared `taskMessages()`, which the jury prompts also use.
- The era footer's "speaking thinker" branch and its `era_current` string were dead and went; so did the speaking
  seat's `--now` outline (`renderSeats()` lost its `speakerId`).
- With Deeper debate gone, the `.settings-toggle` checkbox styles and the `.btn-icon` styles had no user and went.
- A dropped member's note names the thinkers ("No scores from Leonardo da Vinci.") instead of a count; the score
  line reads "8.8/10 (scores: 2)" so one score reads right in both languages.
- Back ("Change council") now clears `state.jury` as `resetApp()` does.
- `setLanguage()` still called the removed `updatePauseButton()`; the wiring test now names every removed helper.

## Check results
- `node tests/engine.test.js` all passed; lint 0 FAIL, 11 WARN; inspect 0 FAIL, 1 WARN (`hero-void` at 1440px).
- Mock runs on the local page: 3 thinkers 8 requests, 5 thinkers 12; a failed proposal (that juror sits out the
  critiques), a failed critique (its scores missing), a failed judge (every critic weighs the same, the note says so),
  a 401 on one critique (the note names the critic and the key error), an out-of-range score (read as 10); 2 thinkers
  with one failed proposal stop with the "fewer than two" error.
- Back and New Inquiry mid-run stop the requests and clear the jury; Greek run with the Socratic dialogue (two
  answers) and the PDF (proposals ranked with scores); 1440px and 390px, no overflow, no console errors.
- No paid run.
