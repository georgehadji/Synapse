---
status: done       # planned | approved | done
commits: [e20381b]
---

# Gemini 4 and on only

## Goal
The owner asked: "gemini models only use version 4 and on".

## Scope
`config.js`, OpenRouter:
- the Gemini entries are `google/gemini-4-neon`, `-hydrogen`, `-carbon` and `-argon`;
- the seven Gemini 3.x and 2.5 entries are removed;
- Gemma (Google's open-weight family, `google/gemma-…`) is not Gemini and stays.

## How it is checked
Tests and lint.

## Out of scope
The catalogue's tail, which still offers older Gemini models below the curated names (as in changes 34 to 36).
