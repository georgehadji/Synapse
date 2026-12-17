---
status: done   # planned | approved | done
commits: [145f304]
---

# OpenRouter's model catalogue in Settings

## Goal
The owner asked to insert OpenRouter's models, pointing at its "List all models" endpoint (`GET https://openrouter.ai/api/v1/models`, every text-output model by default). The config's OpenRouter list is a curated static list (marked `shortcut:` to be replaced by the catalogue if it drifts).

## Scope
- `config.js`: `listModels: true` on OpenRouter and FreeLLMAPI; the shortcut comment now says the catalogue adds the rest.
- `modals.js`: `loadServerModels()` (change 30) works for any provider with `listModels`, not only a server on this computer. The ids go after the config's list, without repeats. Each list is read once per page (the catalogue is about 950 KB), and again after a key is saved or the address changes. Timeout 10 s.
- `tests/mock-fetch.js`: the `/v1/models` answer serves both providers.
- `map/architecture.md`: the sentence on model suggestions.

## How it is checked
Tests, lint and inspect. Browser with mock values on OpenRouter:
- no key: no request;
- after a key is saved: the config's 108 names come first, then the new ids without repeats;
- reopening Settings: no second request.

Also: OpenRouter's public catalogue, read without a key, answers in the `data[].id` shape.

## Out of scope
Filtering the catalogue (by `supported_parameters` or price), and OpenAI's `/models` (it also lists embedding, audio and image models).
