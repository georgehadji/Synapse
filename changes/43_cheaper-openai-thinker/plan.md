---
status: done   # planned | approved | done
commits: [baca74c]
---

# Change 43: a cheaper OpenAI model for David Deutsch

## Goal
The owner asked: "Replace gpt-6.3-astra with a cheaper OpenAI model". David Deutsch is the only thinker on
`openai/gpt-6.3-astra` ($8 in, $40 out per million tokens; blend $32, the most expensive thinker).

## Choice
OpenAI models on the curated OpenRouter list, OpenRouter prices on 2026-12-17 (USD per million tokens):

| Model | Input | Output | Blend | Tier |
|---|---|---|---|---|
| `openai/gpt-6.3-astra` (now) | 8.00 | 40.00 | 32.00 | $$$$$ |
| `openai/gpt-6.2-sol` (proposed) | 2.00 | 10.00 | 8.00 | $$$$ |
| `openai/gpt-6.1-terra-pro` | 1.00 | 5.00 | 4.00 | $$$ |

Proposed: `openai/gpt-6.2-sol`, a quarter of the cost and the newest OpenAI model below the astra line. The other
choice, `gpt-6.1-terra-pro`, costs half as much again but is the same family as Steve Jobs' `gpt-6.1-terra`, so the
two OpenAI thinkers would sound alike.

## Decision
The owner answered "Use gpt-6.2-sol + gemini-4-hydrogen" (2026-12-17): David Deutsch moves to `openai/gpt-6.2-sol`.
The same answer sets the standard Critique pair; that and the Premium tier are change 44.

## Scope
- `roster.js`: David Deutsch `model: 'openai/gpt-6.2-sol', price: 4`.
- `gpt-6.3-astra` stays on the Settings model list; only the thinker changes.

## How it is checked
- Tests, lint. Local page, OpenRouter on: Deutsch's card shows the new model and tier, and a mock debate turn of his
  goes to that model.
