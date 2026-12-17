---
status: done   # planned | approved | done
commits: [f0a4a88]
---

# Grok above 4.5 only

## Goal
The owner asked: "from groq use only models > 4.5". The OpenRouter list has no Groq (the inference company), so this was read as xAI's Grok (`x-ai/grok-…`). Read literally, "> 4.5" keeps 4.6 and later.

## Scope
`config.js`, OpenRouter: the Grok entries are `x-ai/grok-4.7` and `x-ai/grok-4.6`; `x-ai/grok-4.5` and `x-ai/grok-4.3` are removed.

## How it is checked
Tests and lint.

## Out of scope
The catalogue's tail, which still offers older Grok models below the curated names (as in changes 34 and 35).
