---
status: done   # planned | approved | done
commits: [df94a8f]
---

# Model settings: thinking per step, fair grading, one model swapped

## Goal
Every request runs with a thinking level chosen for its step and enough room to finish. Judging is not done by the model that wrote the text, nor tilted to its own lab.

The owner asked for all seven findings of the methods review of 2026-12-22.

## What the review found
- Every tier model always thinks, and the thinking counts against the reply's token limit. The app sets a level and spare room only for GPT; Claude 5.5 and Gemini 4 think at their own default inside limits as small as 350 tokens.
- GPT runs at `low` everywhere, which costs quality (table below).
- No tier model accepts a temperature.

Intelligence Index per thinking level, with seconds to the first word (Artificial Analysis, read 2026-12-22). Claude 5.5 is no longer listed there per level.

| Model | low | medium | high |
|---|---|---|---|
| GPT-6.2 Sol | 36 (2 s) | 48 (3 s) | 51 (11 s) |
| GPT-6.3 Astra | 39 (2 s) | 54 (3 s) | 58 (13 s) |
| Gemini 4 Neon | 39 (14 s) | 51 (20 s) | 57 (26 s) |
| Gemini 4 Hydrogen | 22 (6 s) | 36 (10 s) | 47 (13 s) |

## Step A: thinking and format (findings 1, 2, 3)
Each call names its level as `effort`; `modelParams()` in `engine.js` turns it into the provider's fields.

| Level | Spare tokens | Steps |
|---|---|---|
| low | 8,000 | Socratic dialogue |
| medium | 16,000 | Decide's proposals and verdict; brainstorm ideas and their development; first answers and revisions |
| high | 25,000 | Cross-scoring, Decide's judge, Idea Map, Critique's reviews, Refine's grading |

- `isThinkingModel()` also covers Claude from version 5 and Gemini from version 3. GPT, Claude and Gemini get the step's level. Other thinking models stay at `low`, since some have no `medium`.
- A reply that was cut off is asked for again with twice the room, as now, **and one level lower**: otherwise the thinking could use up the room again. This applies to all six places that retry.
- The idea development gets the same second try as the other steps; today its failure is silent.
- Temperature is no longer sent to Gemini. The values stay in the calls, because a model typed in Settings (GPT-4o, FreeLLMAPI) still uses them.
- `supportsJsonSchema()` also covers Claude from version 5. A request whose schema is refused is sent again without it.
- Pythia is hidden but shares this code: estimates `medium`, summary and result `high`.

## Step B: models and fairness (findings 4, 5, 6, 7)
- **Carbon goes (4).** Neon takes its three places in Standard: juror, Idea Map, Pythia's judge. At `high` it scores 57 against 55, with near-equal reliability (53.8 against 53.5), and its measured cost per task is half ($4.39 against $8.80).
- **Refine gets a second model as grader (5),** from another lab: Hydrogen in Standard, Neon in Premium. The first model still answers and revises.
  - The grader may list no flaws. With a grade below the target and no flaws, the revision works on the grader's reason.
  - The screen says "graded" instead of "self-graded", and that a second model graded. No model is named.
  - On OpenAI and FreeLLMAPI there is one model: it stays self-graded and says so.
  - A saved run keeps who graded it; older saved runs read as self-graded.
- **The Idea Map no longer sees who proposed an idea (6).** Today it reads names such as Leonardo da Vinci.
- **Decide's judge does not weigh the critic of its own lab (7).** Its rating of that critic is dropped in code, and `juryRanking()` already gives an unrated critic the mean of the others. A line under the ranking says so. With one lab on the whole jury nothing changes.
  - A judge from a fourth lab was considered and is not proposed. The best is Grok 4.7: reliability 31 against Neon's 54, intelligence 34 against 57.
  - Limit: the judge still labels the claims of its own lab's proposal. Those labels do not enter the ranking.

## Files
`engine.js`, `config.js`, `api.js`, `debate.js`, `brainstorm.js`, `critique.js`, `refine.js`, `delphi.js`, `i18n.js` (EN and GR), `README.md`, `tests/engine.test.js`, `tests/mock-fetch.js`, `map/architecture.md`.

## How it is checked
- Tests: the fields sent per model and level; no temperature to any tier model; every schema free of what Claude refuses; the lower level after a cut-off; the grader per provider and tier; no flaws below the target; an old saved Refine run; no name in the Idea Map request; the ranking with the own-lab critic unweighed.
- Browser, mock mode, both tiers: each mode's requests show the model, level and limit above; a cut-off reply recovers; the new texts in both languages at 320 and 1280px.
- **Paid, only if the owner names a cap:** one Standard run per mode before and after, comparing cut-off replies, time and cost. Without it, no gain in quality is proven.

## Known effects
- **Cost goes up on GPT steps.** Measured cost per task against `low`: Sol 2.1 times at `medium` and 3 times at `high`; Astra 2.9 and 5.8 times. For Claude and Gemini the change is unknown, since their present level is their default. The cost line after a run shows the real figure.
- GPT steps wait a few seconds longer. A Premium Refine run may fit fewer rounds in its five minutes.
- Not checked: OpenRouter may refuse a high token limit on a key with very little credit. The app would then show its out-of-credit message.

## Out of scope
- **Claude Sonnet 5.6 and Opus 5.6.** They cost the same as 5.5, and Sonnet 5.6 scores 62 for reliability against 31. The owner's list says Claude 5.5 only, and their JSON output behaves differently, so they deserve their own change after this one.
- A second judge, more critics, new prompts, Settings for thinking levels.
