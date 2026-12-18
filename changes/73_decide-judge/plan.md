---
status: done   # planned | approved | done
commits: [75da076]
---

# Decide: a model for each stage, per tier

## Goal
Each Decide stage on OpenRouter gets the model best at its job, without Claude Fable 5.2 or GPT-6.3 Astra
(the owner's choice). Today Premium uses Astra for the judge, the verdict, the dialogue and its OpenAI
thinkers, and Standard uses the Settings model (GPT-6.1 Terra by default).

## The stages and their models (OpenRouter)

| Stage | What it needs | Standard | Premium |
|---|---|---|---|
| Proposals and critiques | each thinker's own model | no change | OpenAI thinkers: `openai/gpt-6.2-sol` (was Astra) |
| Judge: claim labels, critics' reliability | knowledge it does not invent | `google/gemini-4-hydrogen` | `google/gemini-4-neon` |
| Verdict | professional-quality reasoning and writing | `anthropic/claude-sonnet-5.5` | `anthropic/claude-opus-5.5` |
| Socratic dialogue | Socrates' voice, conversation, speed | `anthropic/claude-sonnet-5.5` | `anthropic/claude-opus-5.5` (Socrates' roster model) |

## Research (Artificial Analysis, 2026-12-18; all ids on OpenRouter's catalogue the same day)
Omniscience rewards right answers and penalises invented ones; GDPval rates real professional work.

| Model | Intelligence | Omniscience | Hallucination | GDPval | Strategy & ops | $/1M in / out | First token |
|---|---|---|---|---|---|---|---|
| Gemini 4 Neon | 59.1 | **54.8** | 0.14 | not read | **63.8** | 3 / 15 | 52 s |
| Gemini 4 Carbon | 55.1 | 53.5 | 0.11 | 1733 | 60.9 | 4 / 20 | 62 s |
| Claude Opus 5.5 | 55.1 | 48.1 | 0.50 | **1866** | 61.4 | 4 / 20 | 333 s |
| GPT-6.2 Sol | 53.8 | 40.4 | 0.55 | 1549 | 59.4 | 2 / 10 | 122 s |
| Claude Sonnet 5.5 | 52.0 | 30.5 | 0.43 | 1838 | 58.1 | 2 / 10 | 253 s |
| Gemini 4 Hydrogen | 49.9 | 46.3 | **0.08** | not read | 57.7 | 1.5 / 7.5 | **40 s** |
| GPT-6.1 Terra (Standard today) | 47.0 | 29.6 | 0.35 | 1476 | 50.0 | 1 / 5 | 266 s |

First-token times are at each model's highest effort. The app sends Claude no `reasoning` field (it is not in
`isThinkingModel()`), so the Claude stages answer without long thinking.

- Judge: Neon has the best Omniscience left; Hydrogen invents least and is the fastest and cheapest. Both get
  `json_schema` (`supportsJsonSchema()`).
- Verdict: Opus has the top GDPval of every model; Sonnet is close at half the price. Another lab than the
  judge, so the verdict is a second reading.
- Dialogue: Socrates speaks; Opus is his roster model. Sonnet on Standard.
- OpenAI thinkers on Premium: Sol is OpenAI's best after Astra. `thinkerSeat()` is shared, so this applies
  in every mode with a council (Brainstorm, Pythia too).

## Scope
- `config.js`: per tier `decide: { judge, verdict, dialogue }`; Premium's OpenAI thinker seat
  `openai/gpt-6.2-sol`, price tier 4 (as the roster's Sol thinker). Premium's `judge`, `critique` and
  `refine` stay as they are for the other modes.
- `api.js`: `decideModel(stage)`: on OpenRouter the tier's `decide[stage]`, else `judgeModel()`.
- `debate.js`: the judge request `decideModel('judge')`, the verdict `decideModel('verdict')`, the
  dialogue `decideModel('dialogue')`.
- `tests/engine.test.js`: each `decide` model curated; `decideModel()` per tier and off OpenRouter; the
  Premium OpenAI thinker.
- `map/architecture.md`: the `TIERS` line and the Decide paragraph.

## How it is checked
- Tests, lint and inspect at their baselines.
- Browser check with the mock, OpenRouter key: a Decide run on Standard and on Premium; the requests name
  the stage models.
- No paid run.

## Risks
- Claude has no `json_schema` here: the verdict's JSON rests on the prompt and `parseVerdict()`'s fallback,
  as the Claude thinkers' JSON already does.
- Standard's judge and verdict cost about what Terra did; Premium's cost less than Astra.

## Out of scope
- Brainstorm, Pythia, Critique and Refine models (apart from the shared Premium OpenAI thinker seat).

## Changes during the work
- The first version of this plan made Claude Fable 5.2 Premium's judge and Gemini 4 Neon Standard's. The owner
  ruled out Fable 5.2 and GPT-6.3 Astra and asked for a model per stage; this plan replaced it before any
  commit.

## Check results
- `node tests/engine.test.js` all passed (tier test: three `decide` stages, curated, no Fable or Astra;
  `decideModel()` per tier and off OpenRouter; Premium's OpenAI thinker is Sol, price tier 4). Lint 0 FAIL,
  11 WARN; inspect 0 FAIL, 1 WARN (`hero-void` at 1440px).
- Browser, local server, OpenRouter `mock-key`, council Jobs, Aristotle, Newton, both runs reached a verdict:
  - Standard: thinkers DeepSeek V4 Pro, GPT-6.1 Terra, Gemini 4 Hydrogen; judge request `google/gemini-4-hydrogen`,
    verdict request `anthropic/claude-sonnet-5.5`.
  - Premium: thinkers DeepSeek V4 Pro, GPT-6.2 Sol, Gemini 4 Neon; judge `google/gemini-4-neon`, verdict
    `anthropic/claude-opus-5.5`; the Socratic dialogue's request `anthropic/claude-opus-5.5`.
  - Standard's dialogue model is covered by the unit test only (the second dialogue in one page did not start).
- No paid run.
