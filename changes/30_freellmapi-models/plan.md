---
status: done   # planned | approved | done
commits: [3cbab80]
---

# FreeLLMAPI's model names in Settings

## Goal
Critique would not start on FreeLLMAPI: it needs two named models from two labs, and the Model and Critic model fields suggested only the `auto` router options, so the owner had to find the real names elsewhere. The owner chose "Add the model list".

## Scope
- `modals.js`: `loadServerModels()` reads `/v1/models` from the saved FreeLLMAPI address with the saved key and appends the ids to `#model-options`, the suggestions both model fields share. It is also skipped while there is no key or address. It runs when Settings shows the provider's fields, after a key is saved, and after the address changes. It ignores a list that arrives after a provider switch, and any failure (5 s timeout). It sends nothing for providers without `storage.address`.
- `tests/mock-fetch.js`: answers `/v1/models` with `auto` and two named models from two labs.
- `map/architecture.md`: the FreeLLMAPI paragraph.

## How it is checked
Tests, lint and inspect; browser with mock values:
- no key: no request;
- after a key is saved: the two names join the list without a second `auto`;
- the two names picked: Critique runs with both;
- an unreachable server: the list is unchanged.

## Out of scope
A model list for OpenAI and OpenRouter (their config lists are curated; OpenRouter's catalogue has hundreds of entries).
