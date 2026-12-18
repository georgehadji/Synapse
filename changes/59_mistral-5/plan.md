---
status: done  # planned | approved | done
commits: [8e4c1f2]
---

# Change 59: Mistral 5 Nano and Mistral 5 Flash only

## Goal
The owner (2026-12-18): "update the mistral models from openrouter. Use only Mistral 5 Nano and Mistral 5 flash".

## The two models (OpenRouter's catalogue, read 2026-12-18)

| Id | Price in / out (USD per million tokens) | (in + 3 × out) / 4 | Tier (changes/41_price-tier) |
|---|---|---|---|
| `mistralai/mistral-5-flash` | 0.084 / 0.24 | 0.20 | 1 |
| `mistralai/mistral-5-nano` | 0.042 / 0.12 | 0.10 | 1 |

## Where Mistral is used now, and the change

| Where | Now | After |
|---|---|---|
| `config.js` OpenRouter `models` (the Settings suggestions) | 7 Mistral ids: large 4, large 2512, medium 3.5, small 2603, small 3.2 24B, ministral 14B, ministral 3B | `mistralai/mistral-5-flash`, `mistralai/mistral-5-nano` |
| `config.js` OpenRouter `criticModel` (the Critic model's default; shown as its placeholder in Settings; Critique on OpenRouter uses the tier's pair, not this) | `mistralai/mistral-medium-3-5` | `mistralai/mistral-5-flash` |
| `roster.js` Hannah Arendt | `mistralai/mistral-medium-3-5`, tier 4 | `mistralai/mistral-5-flash`, tier 1 |
| `roster.js` Marie Curie | `mistralai/mistral-large-4-0`, tier 2 | `mistralai/mistral-5-nano`, tier 1 |

Arendt had the stronger of the two Mistral models and keeps the stronger one (Flash); Curie takes Nano. Say if you
want them the other way round.

Unchanged: Premium moves thinkers to another model only for Anthropic, OpenAI and Google, so both Mistral thinkers
stay on their model in Premium too. A model someone already saved in Settings stays theirs. Settings still adds
OpenRouter's whole catalogue after these suggestions once a key is saved, as it does for every other lab.

## Checks
- `node tests/engine.test.js` all passed (it checks every thinker's model is in the list and its tier is 1 to 5);
  lint 0 FAIL (11 WARN baseline).
- No paid call: the ids and prices are from OpenRouter's public model list.
- Local page: Curie's and Arendt's cards show the new model names and one $ each. No console errors.
