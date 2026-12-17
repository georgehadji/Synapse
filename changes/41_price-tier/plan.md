---
status: done   # planned | approved | done
commits: [feca474]
---

# Change 41: show each thinker's model and cost tier

## Goal
The owner asked: "Σε κάθε thinker να αναγράφεται το μοντέλο και από 1 έως 5 $, ανάλογα με το πόσο ακριβό είναι"
(on each thinker show the model and 1 to 5 $, by how expensive it is). The request counts as approval.

## Scope
- `roster.js`: `price` 1-5 per thinker, from OpenRouter's prices on 2026-12-17. Blend = (input + 3 × output) / 4,
  USD per million tokens (debate turns write more than they read). Tiers: under 1, under 3, under 6, under 15, else 5.
  Result: 4 × $, 6 × $$, 7 × $$$, 5 × $$$$, 3 × $$$$$ (Deutsch, Fuller, Socrates are $$$$$).
- `app.js`: on OpenRouter the card shows `<model> $$$`; the $ run is `role="img"` with `price_tier` as its label.
- `i18n.js`: `price_tier` EN and GR. `style.css`: `.thinker-price`.
- `tests/engine.test.js`: every thinker has a tier 1-5. `map/architecture.md`: `THINKERS` entry.

## How it is checked
- Tests, lint, and the local page with OpenRouter on: the cards show model and tier.

## Out of scope
- Live prices (the tier is fixed in `roster.js`; refresh it with the models).
- Showing model and tier on OpenAI or FreeLLMAPI, where the thinker does not speak through its own model.
