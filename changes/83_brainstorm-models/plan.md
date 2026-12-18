---
status: done   # planned | approved | done
commits: [f393b50]
---

# Brainstorm: the best model per task in Premium, the second best in Standard

## Goal
On OpenRouter, each Brainstorm task runs on the model that fits it: Premium the best, Standard the second best. Thinkers stay selectable (only Pythia lost its choice).

## Research (Artificial Analysis Intelligence Index 5.1, read 2026-12-19; Fable 5.2 and GPT-6.3 Astra excluded, as for Decide and Pythia)
Brainstorm has three tasks. Today: ideas by each thinker's own model (Premium: the company's premium model); Idea Map and idea development both by `judgeModel()` (Premium: GPT-6.3 Astra; Standard: the Settings model).
| Task | What it needs | Premium (best) | Standard (second best) |
|---|---|---|---|
| Ideas, one call per thinker | diverse views: each thinker keeps its own lab's model (roster, change 40: Claude, Meta, DeepSeek and others) | unchanged: a thinker of Anthropic, OpenAI or Google moves to Opus 5.5 / GPT-6.2 Sol / Gemini 4 Neon, the rest keep their own | unchanged: every thinker keeps its own model (**open**: the roster's models were picked per thinker; say if you want them re-ranked too) |
| Idea Map (group and score every idea, strict JSON) | faithful grouping, no invented ideas | `google/gemini-4-neon` (index 59.1, best left; non-hallucination 0.86) | `google/gemini-4-carbon` (55.1; non-hallucination 0.89) |
| Idea development (the shortlist worked out in prose) | depth, accurate detail | `anthropic/claude-opus-5.5` (55.1; knowledge accuracy 0.66) | `anthropic/claude-sonnet-5.5` (52.0) |
Premium's judge today is GPT-6.3 Astra, an excluded model: this change replaces it for Brainstorm. Pythia's and Decide's judges are not touched. Cost: Neon and Opus 5.5 are the dearer calls; the cost line shown after a run stays.

## Scope
- `config.js`: `TIERS.<tier>.brainstorm = { converge: model, develop: model }` for both tiers.
- `api.js`: `brainstormModel(stage)` (`converge`, `develop`) returns the tier's on OpenRouter, else `judgeModel()`.
- `brainstorm.js`: the two `judgeModel()` calls become `brainstormModel('converge')` and `brainstormModel('develop')`.
- `map/architecture.md`: the tier and Brainstorm lines. No UI change.

## How it is checked
- Tests: config (ids in the OpenRouter list, tiers differ), `brainstormModel` per provider and tier.
- Browser (mock, both tiers): the request models of a Brainstorm run match the table; Decide and Pythia unchanged. Lint and inspect at baseline.

## Out of scope
Selecting thinkers, other modes, the OpenAI second-best question beyond the open point above, a Basic tier.

## Changes during the work
- `config.js` holds `brainstorm: { converge, develop }` per tier; `api.js` `brainstormModel(stage)`; `brainstorm.js` uses it for the two stages. Ideas are unchanged (a thinker's own model; Premium's three company moves as before).

## Check results
- `node tests/engine.test.js`: all passed (new config test). Lint 0 FAIL, 11 WARN.
- Browser (mock, openrouter, three thinkers): Standard converge on `gemini-4-carbon`, develop on `claude-sonnet-5.5`; Premium on `gemini-4-neon` and `claude-opus-5.5`; both runs done.
- Not checked: inspect, a real-model run. Open point left as planned: Standard's idea models (the roster's own) were not re-ranked.
