---
status: done   # planned | approved | done
commits: [3a1eb1c]
---

# Pythia: a fixed panel, the best model per task in Premium, the second best in Standard

## Goal
In Pythia the user no longer picks thinkers: the question goes straight to a panel the app fixes. On OpenRouter the models are chosen per task: Premium gets the best, Standard the second best.

## Research (Artificial Analysis Intelligence Index 5.1, read 2026-12-19; Fable 5.2 and GPT-6.3 Astra excluded, as for Decide's judge)
| Task in Pythia | What it needs | Premium (best) | Standard (second best) |
|---|---|---|---|
| Panel member 1 (estimates and revisions) | broad knowledge, calibrated numbers | `anthropic/claude-opus-5.5` (index 55.1; knowledge accuracy 0.66, highest left) | `anthropic/claude-sonnet-5.5` (52.0) |
| Panel member 2 | a different lab, for a real spread of views | `google/gemini-4-neon` (59.1, best left; non-hallucination 0.86) | `google/gemini-4-carbon` (55.1; non-hallucination 0.89) |
| Panel member 3 | a third lab | `openai/gpt-6.2-sol` (53.8; best OpenAI left) | `openai/gpt-6.2-sol` too: no second OpenAI model is ranked without Astra 6.3 (**open**: use it, or `gpt-6.2-astra` once ranked) |
| Round summary and final result (judge) | faithful to the estimates, no invented content | `google/gemini-4-neon` (best non-hallucination of the top models) | `google/gemini-4-carbon` |
| Minority report | argues the outlier's view well | the outlier's own model (as now) | the outlier's own model |
Why one lab per seat: the method needs independent views; three seats from one lab agree too much. Premium panel = the models Premium's thinkers use today. Cost note: Neon and Opus 5.5 are the dearer seats; the per-task cost line already shown after a run stays.

## Scope
- `config.js`: `TIERS.<tier>.pythia = { panel: [model, model, model], judge: model }` for both tiers (values above). Comment gives the date and source.
- `api.js`: `pythiaPanel(provider)` returns three seats `{ model, name }`: on OpenRouter the tier's models, named by model (e.g. "Claude Opus 5.5"); on OpenAI and FreeLLMAPI three seats on the Settings model, named "Panelist A/B/C". `pythiaJudge(provider)`: the tier's `pythia.judge` on OpenRouter, else `judgeModel()`.
- `delphi.js`: `startDelphi()` builds its panel from `pythiaPanel()` instead of `state.selectedThinkers`; `summariseRound` and `delphiResult` use `pythiaJudge()`. A seat's colour comes from its lab. `buildDelphi*Messages` get the seat's name instead of a thinker's.
- `app.js` / `index.html`: in Pythia the selection phase is skipped: Submit on the question goes to `startDelphi()` (as Critique does). The mode card and the Council-size controls no longer apply to Pythia.
- `i18n.js`: only if a label is missing (seat names are model names, so none expected).
- `map/architecture.md` (Delphi entry, tiers) and `map/design.md` if the selection step is described there.

## How it is checked
- Tests: `pythiaPanel` and `pythiaJudge` per provider and tier (3 seats, distinct labs on OpenRouter, Settings model elsewhere); config check that every model id is in the OpenRouter list.
- Browser (mock, both tiers, EN and GR): Pythia has no thinker choice, runs with three named seats, the request models match the table; Decide and Brainstorm still ask for thinkers.
- Lint (0 FAIL, 11 WARN) and inspect (0 FAIL, 2 WARN).

## Out of scope
Other modes' tiers, a third (Basic) tier, new Pythia features (rounds, stats), the PDF.

## Changes during the work
- Seats carry `{ model, name, label }`; the card header is `label` (the model name on OpenRouter, "Panelist A · model" elsewhere). Colours: the two Critique tokens and `--accent`.
- `delphi` joined `PAID_AT_ONCE`, so the question phase starts Pythia (its submit button says "Ask Pythia"); `delphi-back` returns to the question. The selection phase now serves Decide and Brainstorm only.
- No new i18n beyond `questionSubmit_delphi`.

## Check results
- `node tests/engine.test.js`: all passed (new config test: three labs per tier, ids in the OpenRouter list, judges differ).
- Lint 0 FAIL, 11 WARN (baseline).
- Browser (mock): Standard EN and Premium GR runs finished; request models and card names match the table; the selection phase stays hidden; OpenAI gives "Panelist A/B/C" on the Settings model; Back returns to the question.
- Not checked: inspect, a real-model run, Decide and Brainstorm after the change (untouched code).
