---
status: done   # planned | approved | done
commits: [baca74c]
---

# Change 44: a Premium tier, and Critique without thinkers

## Goal
The owner asked (2026-12-17): "Use gpt-6.2-sol + gemini-4-hydrogen. Add a second tier "premium" which will use the
premium models for each method. Add a premium button in ui". Answers to three questions the same day:
- Critique: "Skip thinkers". The question goes straight to the relay between two fixed models.
- Debate and Brainstorm: "Judges and thinkers". Premium moves both to stronger models.
- Button: "Beside the mode switch".

Pairs and models come from the Artificial Analysis leaderboard on 2026-12-17 (Intelligence Index and how often a model
declines rather than invents), two labs per pair.

## What each tier uses (OpenRouter)

| Method | Standard (default) | Premium |
|---|---|---|
| Critique, answers first | `openai/gpt-6.2-sol` | `openai/gpt-6.3-astra` |
| Critique, reviews first | `google/gemini-4-hydrogen` | `google/gemini-4-neon` |
| Debate and Brainstorm thinkers | each thinker's own model | Anthropic thinkers on `claude-opus-5.5`, OpenAI on `gpt-6.3-astra`, Google on `gemini-4-neon`; the rest keep their own |
| Verdict, Idea Map, idea development, Socratic dialogue | the Settings Model (default `gpt-6.1-terra`) | `openai/gpt-6.3-astra` |

Premium changes 4 thinkers: Marcus Aurelius (sonnet-5.5 to opus-5.5), Steve Jobs (gpt-6.1-terra to gpt-6.3-astra),
David Deutsch (gpt-6.2-sol to gpt-6.3-astra), Aristotle (gemini-4-hydrogen to gemini-4-neon). Socrates, Alan Turing
already use those models. Same-company thinkers then share a model.

## Scope
- `config.js`: `STORAGE.tier` (`synapse_tier`), and `CONFIG.TIERS`: per tier the Critique pair, the judge model
  (premium only) and the per-company thinker models with their cost tiers (opus 5, astra 5, neon 4).
- `api.js`: `getTier()`; `thinkerModel()` applies the premium company model; `judgeModel()` is the premium judge or
  `getModel()`. Premium works on OpenRouter only (elsewhere one Settings model does everything), so off OpenRouter the
  tier is ignored.
- `debate.js`, `brainstorm.js`: verdict, converge, develop and Socratic calls pass `model: judgeModel()`.
- `critique.js`, `app.js`: in Critique mode, Continue starts the relay straight from the question page; no thinker
  selection. On OpenRouter the pair is the tier's; elsewhere the Model and Critic model from Settings, as now (the
  same-company and same-model refusals still apply there). Steps and the result are labelled by the model's short
  name, with two fixed seat colours. Back returns to the question. Remove the critique-only selection code (2-seat
  council, `role_proposer` seats, `selected_count_critique`, `selectionTitle_critique`).
- `index.html`, `style.css`, `i18n.js`: a Premium toggle (`aria-pressed`, remembered) beside the mode switch, shown on
  OpenRouter only, with a one-line note that it uses the strongest models and costs more. Cards show the model and
  cost tier the current tier uses; the toggle redraws them.
- `tests/engine.test.js`, `tests/mock-fetch.js`: tier config (cross-lab pairs, every model on the curated list),
  `thinkerModel` and `judgeModel` per tier, the Critique pair per tier.
- `map/architecture.md`: Critique, API client, THINKERS, CONFIG entries.

## How it is checked
- Tests, lint, inspect.
- Local page, OpenRouter, mock replies: with Premium off and on, a debate (turn models, verdict model), a brainstorm
  (idea, converge, develop models) and a Critique (pair models, no selection page) each send the models in the table.

## Out of scope
- Premium on OpenAI direct or FreeLLMAPI.
- Live prices; the cost tiers stay fixed in code.
