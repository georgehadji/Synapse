---
status: done   # planned | approved | done
commits: [cf7d09e]
---

# The curated OpenRouter list, refreshed

## Goal
The owner chose "Refresh the list", then added: "for claude model use only models 5.5". The curated OpenRouter list and its default model stopped at GPT-5.6, so GPT-6 came only from the catalogue, below 108 hand-picked names, and 11 of those names were no longer in OpenRouter's catalogue.

## Scope
`config.js`, OpenRouter:
- the default model becomes `openai/gpt-6.1-terra`, the same as OpenAI's default;
- the 11 ids the catalogue no longer has are removed (among them `openai/o3`, `moonshotai/kimi-k2`, `google/gemini-2.5-flash`);
- the newest models of each lab are added: GPT-6 (15 ids), Gemini 4, Grok 4.7, Qwen 4, Mistral Large 4, Kimi K3.1 Pro, Muse Spark 1.3, GLM 5.4, MiniMax M4, Step 5, Command A Plus, Solar Pro 4 and others;
- Claude: only `claude-opus-5.5`, `claude-sonnet-5.5` and `claude-haiku-5.5`, as the owner asked.

Every listed id was checked against `GET https://openrouter.ai/api/v1/models` (December 2026).

`engine.js` `fixedTemperature()`: every Claude from version 5 runs without a temperature (the catalogue lists none for them).

`tests/engine.test.js`: the Claude rule, the new default, and the Sonnet 5 assertion turned around.

## How it is checked
Tests, lint and inspect. A script checks every curated id against the catalogue (no missing id, no repeat, the default and critic listed). Browser with mock values: a Critique on the defaults sends `openai/gpt-6.1-terra` with reasoning, and a `claude-sonnet-5.5` critic without a temperature.

## Out of scope
Claude models in the catalogue's tail (it still lists other Claude versions below the curated names); the `:batch` variants.
