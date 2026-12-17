---
status: done  # planned | approved | done
commits: [094d279]
---

# Change 47: Refine, a fourth mode with Reasoner's evaluator

## Goal
The owner asked (2026-12-17): "plan how to add the evaluator method from reasoner". Reasoner has no method named
Evaluator; its evaluator is the core of **Self-Refine** (`Reasoner/src/reasoner/phases/self_refine.py`,
`application/flows/self_refine.py`). One model drafts an answer, then grades it as a strict evaluator: it lists 1-5
flaws (each with a severity and a fix) and then scores the answer 0-10. Below 9 it revises the answer against its own
flaws, and the new answer is graded again. The user gets a fourth mode, **Refine**: the best answer, its self-score, and
the trail of scores and flaws that led to it.

## How it works (ported from Reasoner)
- Round 1: draft, then evaluate. Each later round: revise against the last flaws, then evaluate.
- Evaluator prompt as in Reasoner: list the flaws first, then score; 9 means a careful expert would change nothing
  material, 7 sound with real gaps, 5 significant problems. A score of 9 or more beside a HIGH flaw in its own list is
  capped at 8.9 (Reasoner's `effective_score`). Change 48 corrected this: Reasoner caps beside a HIGH or MED flaw.
- The score is read leniently as in Reasoner's parser: "85%" or 85 out of 100 becomes 8.5; a missing or unreadable
  score is "unavailable", never 0.
- Stops at: score 9 or more (`target_reached`), 5 rounds (`max_rounds`), no gain (of three real scores, the last two no
  better than the one before them: `no_improvement`), two unreadable evaluations in a row (`evaluator_unavailable`),
  or the time budget (`time_budget`, the same `nextRoundFits` rule as Critique).
- An unreadable evaluation does not end the run: the round is marked degraded and the next revision gets Reasoner's
  stand-in flaw ("re-check the answer for errors and gaps"). Each request is tried once more on a passing error, as in
  Critique.
- The result is the best round (highest score; on a tie the later round), labelled **self-scored**: the page says the
  score is the model's own grade, not a check. When the target was not reached, the outcome line says so and the best
  round's remaining flaws are shown beside the answer.
- Not ported: Reasoner's decomposition and synthesis phases. Synapse shows the best answer as written.

## Which model
One model does all three jobs, as in Reasoner. On OpenRouter it follows the tier: Standard `openai/gpt-6.2-sol`,
Premium `openai/gpt-6.3-astra` (each tier's Critique "answers first" model). On OpenAI direct and FreeLLMAPI it is the
Settings Model (FreeLLMAPI's `auto` router is allowed, since one model is enough). Worst case 10 requests a run
(5 evaluations, 4 revisions, 1 draft), plus retries.

## Scope
- `engine.js` (pure, tested): `buildRefineEvalMessages`, `buildRefineReviseMessages` (the draft reuses Critique's
  `buildCritiqueAnswerMessages`, the same prompt)
  (fenced, `SAFETY_RULE`, language rule like Critique's); `REFINE_SCHEMA` (flaws, score, rationale) with a text
  fallback where the provider has no JSON schema; `parseRefineEval` (`RefineFormatError` when unreadable),
  `refineScore`, `effectiveScore`, `refineStop`, `bestRound`, `formatRefineText`.
- `config.js`: `CONFIG.REFINE` (`targetScore: 9`, `maxRounds: 5`, `maxDegraded: 2`, `timeBudgetMs: 300000`) and a
  `refine` model in each of `CONFIG.TIERS.standard` and `.premium`.
- `refine.js` (new mode file, loaded before `app.js` like `critique.js`): `triggerRefineStart`, `startRefine`, the
  round loop, and rendering (round cards with score and flaws, the result, Copy, run cost, AI disclaimer).
- `index.html`: a fourth radio in the mode switch, a `refine-phase` section, the script tag.
- `app.js`: `state.refine`, `RUNS.refine`, Continue goes straight to the run (no council, like Critique), the send
  label, reset.
- `i18n.js`: EN and GR text (mode name "Refine" / "Βελτίωση", statuses, outcomes, the self-scored note).
- `style.css`: reuse the Critique cards; add only a score badge and the flaw list.
- `tests/engine.test.js`, `tests/mock-fetch.js`: the pure functions above; mock evaluations that score 6, then 8, then
  9, plus an unreadable one.
- `map/architecture.md` (script order, Phase flow, a Refine entry, CONFIG), `map/design.md` (the score badge).

## How it is checked
- `node tests/engine.test.js` ends "all passed"; lint 0 FAIL (11 WARN baseline); inspect 0/0.
- Local page, OpenRouter, mock replies: Refine sends the tier's model for every request; a run that scores 6, 8, 9
  stops at round 3 with `target_reached`; an unreadable evaluation degrades one round and the run goes on; two in a
  row stop with `evaluator_unavailable`; Back and New Inquiry cancel the run; Premium switches the model.
- 390px, Greek: the four-option mode switch fits with no horizontal overflow.

## Out of scope
- A second model as evaluator (that is what Critique already does with two labs).
- Reasoner's decomposition and synthesis phases.
- Real model replies; any paid run needs the owner's spend cap first.
