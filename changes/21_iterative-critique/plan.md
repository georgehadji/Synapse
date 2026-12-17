---
status: done   # planned | approved | done
commits: [5d7e2b9]
---

# Iterative Critique: two thinkers, two models, one answer

## Goal
Critique is a third mode beside Decide and Brainstorm. The user picks exactly two thinkers, and each one speaks through a **different model**.
- The first thinker proposes an answer to the dilemma.
- The second critiques it: four scores, one to three flaws, and a verdict.
- The first revises: for each flaw, agree and fix it, or disagree and rebut it.

The loop stops when one of these happens:
- the critic accepts;
- the scores stop moving;
- the same flaw keeps coming back;
- the round limit or the time budget is reached;
- the models keep returning unusable output.

The user sees every round, the final answer, and what is still disputed.

## Source: Reasoner (`georgehadji/reasoner`, `origin/main` 4430ec32, read 2026-12-17)
Files read:
- `phases/iterative_critique.py`: prompts, `ACCEPT_SCORE`, jev questions, `unresolved_flaws`;
- `application/flows/iterative_critique.py`: the loop and the time budget;
- `application/flows/iterative_critique_phases.py`: convergence, degraded rounds, critic with jev;
- `application/flows/base.py`: `next_round_fits`;
- `core/constants_limits.py`;
- `infrastructure/decision/systemone_adapter.py`;
- `domain/preset_registry.py`: the `iterative-critique-*` presets.

### 1. Two models
Reasoner routes the generator (`expert_1`) and the critic (`expert_2`) to two models "in different blocs". Before that fix, "the debate was one model reviewing itself". Its pairs are on OpenRouter:
- budget: `openai/gpt-oss-120b` generates, `xiaomi/mimo-v2.5` critiques;
- premium: `qwen/qwen3.7-max` generates, `mistralai/mistral-medium-3-5` critiques.

All four ids are already in Synapse's OpenRouter list.

Synapse today has one model per provider. The fit:
- Settings gets a **Critic model** field under the Model field, stored per provider (`storage.criticModel`). It has its own suggestion list.
- The proposer uses the provider's Model.
- `openaiStream()` takes an optional `model`. That is the only API change; one key and one provider serve both roles.
- A Critique run starts only when the two models differ. On OpenRouter they must also come from different vendors (the `vendor/` prefix). With FreeLLMAPI, `auto` and `auto:*` are refused for either role, since the router may pick the same model for both. A refused pair shows a message that names the Settings field.
- The OpenAI provider has only OpenAI models. Two different OpenAI models are allowed there; the screen says they come from the same lab. See decision 1.

### 2. jev scoring
jev is TypeSafe's "System One" model. It writes no text: it takes a state and typed questions and returns one constrained answer per question.
- It is reached through OpenRouter at `POST https://openrouter.ai/api/v1/systemone`, model `typesafe/jev-1.13`, with the OpenRouter key, billed to that account.
- The request is `{model, state: {problem, answer}, questions}`: four score questions (factuality, reasoning, completeness, clarity), each with six anchored levels that map to 0–10.
- In mode `active`, jev scores first. If every dimension is at least 8, the round is ACCEPT and the LLM critic is skipped, which saves a request. Otherwise the LLM critic runs as usual, since a revision needs its flaws.
- It is skipped when problem plus answer exceed 8000 characters, and it times out after 5 s. Any jev failure falls back to the LLM critic and never ends the run.

Checked from here: the endpoint answers a browser preflight with `Access-Control-Allow-Origin: *` and allows `Authorization`. The site's CSP already allows `https://openrouter.ai`.

Not checked: the price per call, and whether jev 1.13 is still served. Both need one paid call.

Fit:
- `jevScores()` in `api.js` (non-streaming `fetch`, 5 s abort) is used only when the provider is OpenRouter.
- The questions live in `engine.js` (`CRITIQUE_JEV_QUESTIONS`) with a pure `jevToScores()`.
- Reasoner's `shadow` mode, which runs both and logs them, doubles the cost and only serves Reasoner's analysis, so it is not taken.

### 3. Time budget
Reasoner stops before a round that, as slow as the slowest round so far, would not finish inside 90% of the 180 s phase limit. It keeps the rounds it has; the stop reason is `time_budget`.

In Synapse nothing cancels a phase, so the budget is the user's wait: `CONFIG.CRITIQUE_TIME_BUDGET_MS`. The rule is `nextRoundFits(durations, elapsed, budget)`, pure and in `engine.js`, the same as Reasoner's.

### 4. Failure handling
Reasoner's rules, all taken:

| Case | What happens |
|---|---|
| Critic reply unparseable | The round is *degraded*: verdict REVISE with a placeholder flaw ("the critic's reply could not be read"). |
| Proposer revision unparseable | The previous answer is kept and the round is degraded. |
| Proposer's first answer unparseable | The run fails, since there is nothing to critique. |
| 2 degraded rounds in a row | Stop `critic_unavailable`, with a warning that the answer was not independently reviewed. |
| Degraded rounds and convergence | Never ACCEPT, and left out of the plateau and stalemate windows. |
| Disputed points | The last non-degraded round's flaws (none after ACCEPT). |
| Run ends without ACCEPT | The result says so plainly, with the reason. |
| Critic verdict missing or invalid | Treated as REVISE. |
| A flaw given as a plain string | Kept, as `{flaw: text}`. |
| Scores | Numbers 0–10; a non-number makes the round degraded. Synapse addition: a model's ACCEPT with any score under 8 counts as REVISE. |

### 5. The loop itself (as in the first draft)
- Generator → critic → revision. The critic checks whether the previous flaws were addressed.
- REJECT leads to a fresh answer, with the rejected answer and its flaws given as pitfalls.
- Stop reasons: `critic_accepted`, `max_rounds_reached`, `score_converged` (last 3 real totals within 0.5), `stalemate_detected` (same top flaw 3 real rounds running), `critic_unavailable`, `time_budget`.
- All of it is in one pure `critiqueConvergence(rounds)`.

## Decisions for the owner (defaults in bold)
1. **OpenAI provider: allow two different OpenAI models, marked "same lab"**, or allow Critique only with OpenRouter or FreeLLMAPI.
2. **Default critic model on OpenRouter: `mistralai/mistral-medium-3-5`** (Reasoner premium critic, $1.50/$7.50 per M), or `xiaomi/mimo-v2.5` (Reasoner budget critic, cheaper). If it shares a vendor with the proposer's model, the user is asked to pick another.
3. **jev: on, `active`, OpenRouter only**, with Settings off switch "Fast accept check (jev)"; or off until a first paid call confirms price and availability.
4. **Round limit 4** (at most 8 LLM requests plus up to 4 jev checks), or Reasoner's 5.
5. **Time budget 5 minutes**, or 3 minutes.
6. **End: no synthesis request.** Show the last answer, scores and disputed flaws. Or a closing synthesis by the critic's model (+1 request).
7. **Roles by selection order, with a Swap button.**

## Scope
- `config.js`:
  - `storage.criticModel` per provider;
  - `criticModel` defaults;
  - `CRITIQUE` constants: rounds, accept score, plateau delta, stalemate run, degraded limit, time budget, jev model / timeout / character cap.
- `api.js`: an optional `model` argument to `openaiStream`/`openaiText`, `getCriticModel()`, and `jevScores()`.
- `engine.js`: prompts, schemas, parsers, `critiqueConvergence`, `nextRoundFits`, `unresolvedFlaws`, `CRITIQUE_JEV_QUESTIONS`, `jevToScores`, `critiquePair(provider, proposer, critic)` (the two-model rule), `formatCritiqueText`.
- `modals.js` and `index.html`: the Critic model field, the jev switch, and the Critique mode option. `index.html` also gets the critique phase.
- `app.js`:
  - mode limits (exactly 2);
  - `startCritique()` on `beginRun()`;
  - round rendering, which shows each role's model;
  - the final card with Copy.
- `i18n.js` (EN and GR); `style.css` (rounds, score bars, verdict tag, forced colours).
- Tests:
  - `tests/mock-fetch.js`: critique replies and a `/systemone` mock;
  - `tests/engine.test.js`.
- `map/architecture.md`, `map/design.md`.

## How it is checked
- Unit tests:
  - every stop reason, including degraded runs, the time budget and ACCEPT under 8;
  - every parser on malformed input;
  - `critiquePair` across all three providers;
  - `jevToScores`;
  - `nextRoundFits`.
- Browser (mock values), EN and GR, 375px and desktop:
  - a run to ACCEPT;
  - an ACCEPT by jev with no critic call;
  - a jev failure that falls back to the critic;
  - a REJECT round;
  - 2 degraded rounds;
  - the time budget (a mock delay);
  - cancel;
  - a refused model pair;
  - Swap and Copy.
- lint 0 FAIL; inspect 0 FAIL / 0 WARN.
- No live model or jev call without a spend cap from the owner.

## Out of scope
- A different provider per role.
- PDF export and the Socratic dialogue for Critique.
- jev `shadow` mode.
- The eval harness.
