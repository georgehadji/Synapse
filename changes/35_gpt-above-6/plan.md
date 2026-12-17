---
status: done   # planned | approved | done
commits: [79a0af9]
---

# GPT above version 6 only

## Goal
The owner asked: "from gpt use only models > version 6". Read literally, that means 6.1 and later: `gpt-6` itself (Astra, Sol, Luna) is left out. Nothing else from OpenAI stays either: GPT-5.x, gpt-oss and gpt-4o-mini are not above 6.

## Scope
- `config.js`, OpenRouter: the OpenAI entries are GPT-6.3 Astra, GPT-6.2 Astra (and Pro), GPT-6.2 Sol (and Pro), and GPT-6.1 Terra and Sol (and Pro): 9 ids. The 24 others are removed.
- `config.js`, OpenAI: the suggestions are `gpt-6.1-terra` and `gpt-6.2-sol`, without `gpt-6-luna`.

The defaults are unchanged (`gpt-6.1-terra` on both). The name rules in `engine.js` still recognise older models a user types.

## How it is checked
Tests, lint and inspect. A script confirms the GPT entries of both lists and that each default is listed.

## Out of scope
The catalogue's tail, which still offers older GPT models below the curated names (as with Claude, change 34).
