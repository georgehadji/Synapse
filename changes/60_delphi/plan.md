---
status: done  # planned | approved | done
commits: [a174619]
---

# Change 60: Delphi, a fifth mode

## Goal
The owner (2026-12-18): "plan how to add delphi as a mode".

## Source: Reasoner's Delphi method
Reasoner (`../Reasoner`, `9f08f0b9`, 2026-12-18): `application/flows/delphi.py`, `delphi_phases.py`,
`phases/delphi.py`, and the `delphi-budget` / `delphi-premium` presets in `domain/preset_registry.py`.
A panel of four forecasters, each on a different model from a different lab, answers in rounds without seeing
who said what:

1. **Round 1, independent.** Each expert gives an estimate (a number where possible, and the estimate in words),
   a confidence (high / medium / low), key assumptions and reasoning, without knowing what the others think.
2. **Aggregation.** With two or more numbers: the median, the quartiles and IQR, and the outlier (furthest from the
   median), computed in code. Otherwise a model states the central view, the spread and the outlier.
3. **Round 2, revision.** Each expert sees its own estimate, the group median and spread, and the other experts'
   estimates and reasoning, anonymously. It revises or keeps its estimate (`revised` / `maintained`) and says why
   and what would change its mind.
4. **Convergence.** Numbers: converged when IQR < 20% of |median| (median 0: IQR 0). Otherwise a model judges it.
   A round with fewer answers than round 1 is never converged: agreement only because dissenters dropped out is not
   a consensus.
5. **Round 3**, only when round 2 did not converge, then convergence is checked again.
6. **Dissent**, only when not converged: the outlier of the last round writes a minority report (what the consensus
   misses, its evidence, what would change its mind).
7. **Synthesis**: the final answer from all of the above.

## How it fits Synapse

| Reasoner | Synapse | Why |
|---|---|---|
| Four experts, fixed models per preset | The council: 3 to 5 thinkers picked on the selection screen (`CONFIG.MIN_THINKERS`/`MAX_THINKERS`), each through its own model (`thinkerModel()`, so Premium moves Anthropic, OpenAI and Google thinkers as in every mode) | The council already is a panel of different labs' models; the picker lets the user choose which |
| Experts anonymous to each other | Same: a revision prompt shows the others as "Expert A, B, …", never a name. The page shows the user who said what | Anonymity is the point of Delphi; the user still needs to know whose estimate is whose |
| No persona | No persona (change 42: a thinker is a label for its model) | As in every mode |
| Aggregation and convergence in code when numeric, else a model | Same, in `engine.js` (pure, tested); the model calls use `judgeModel()` (Settings Model; Premium's judge) | |
| Synthesis phase | One final request on `judgeModel()` with a schema: the consensus estimate, confidence, reasoning, how far the panel agreed, the minority view (or none), what would change the answer, and a safety note as in the verdict | |
| Up to 3 rounds | Same | |

### Requests (5 thinkers, worst case)
Round 1: 5. Round 2: 5. Round 3: 5. Model aggregation and convergence checks (only for answers without numbers): up
to 3. Dissent: 1. Synthesis: 1. **At most 20 requests**, 12 when round 2 converges on numbers. All of a round's
requests start at once, as in Brainstorm; a failed thinker drops out of the rounds after it (and the panel then
cannot converge, by the rule above). Fewer than 2 round-1 estimates ends the run with an error, as Brainstorm does with
too few ideas.

### The screen
- Question screen: a fifth mode button, **Delphi** (GR **Δελφοί**), and its placeholder "What should the panel
  estimate or forecast?" / «Τι να εκτιμήσει ή να προβλέψει η ομάδα;». It goes to the selection screen like Decide and
  Brainstorm. On a phone five buttons do not fit one row: the mode row wraps to two, still centred (change 55).
- A new `delphi-phase` screen, built like Refine's: the question, a status line ("Round 2: 3 of 5 estimates"), then
  one block per round: each thinker's card (name, model, estimate, confidence, and from round 2 "revised" or
  "kept"), and under it the round's median and spread (or the central view in words) and whether it converged. Then
  the result: the panel's estimate, confidence, reasoning, the minority report when there is one, what would change
  it. Actions as in Brainstorm (New Inquiry, Copy).
- Leaving a run asks first, as in the other modes (`confirm_leave_delphi`); `resetApp()` clears it.

## Files

| File | Change |
|---|---|
| `delphi.js` (new, loaded after `refine.js`, before `app.js`) | `startDelphi()`, the rounds, rendering, `clearDelphiPhase()`, `triggerDelphiStart()` |
| `engine.js` | message builders for estimate, revision, aggregation, convergence, dissent and synthesis; their schemas and parsers; `delphiStats()` (median, inclusive quartiles, IQR, outlier) and `delphiConverged()`; `planDelphi()` (token budgets) |
| `app.js` | `RUNS.delphi`, reset, leave text |
| `index.html` | the mode button, the `delphi-phase` section, the script tag |
| `i18n.js` | EN and GR strings |
| `style.css` | the round blocks and result, reusing Refine's and Critique's round styles where they fit |
| `tests/mock-fetch.js` | answers for the six Delphi requests (recognised by their first line), numeric by default; modes for words-only answers and for a panel that does not converge |
| `tests/engine.test.js` | stats (odd and even panels, two values, zero median), convergence, the quorum rule, anonymity (no thinker name in a revision prompt), parsers, the mode wiring |
| `map/architecture.md`, `map/design.md` | the new mode |

## Changes during the work
- Aggregation and the convergence check in words are one request ("Summarise a Delphi panel": centre, spread,
  outlier letter, converged), so a round needs at most one such request.
- Every request goes through Refine's `refineCall()`: an unreadable reply is tried once more (`DelphiFormatError`
  is a `CritiqueFormatError`); a member whose second try also fails drops out.
- The synthesis has no minority field: the dissent request's report is shown and copied as is.
- `.mode-options` now wraps (it was a single row): with five buttons a phone shows the fifth on a second row.

## Known limit
On OpenAI and FreeLLMAPI every thinker speaks through the same Settings model (as in Brainstorm), so the panel is
one model sampled several times and its "agreement" means less. Reasoner warns of exactly this. The mode works there
but is meant for OpenRouter; nothing on the page stops it.

## Not in scope
The Socratic dialogue after the result, the PDF export, a time budget (three rounds at most bound the run), and
Reasoner's sub-problem decomposition (its round-1 prompt lists sub-problems from an earlier phase Synapse does not
have; the question alone is sent).

## Checks
- `node tests/engine.test.js` all passed; lint 0 FAIL (11 WARN baseline); inspect 0 FAIL (the 1 accepted WARN).
- Local page with the mock: a numeric run that converges in round 2 (12 requests), one that goes to round 3 with a
  minority report, a words-only run, a thinker that fails, Back and New Inquiry mid-run, English and Greek, 1440px
  and 390px; no console errors.
- One paid run on OpenRouter with 3 thinkers and Standard models, under the earlier $0.50 cap, only if you approve it
  separately.
