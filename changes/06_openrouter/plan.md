---
status: done   # planned | approved | done
commits: [c7c72f1]
---

# OpenRouter as a second provider

## Goal
The user can run Synapse through OpenRouter with an OpenRouter key and pick any of the chat models Reasoner routes (Anthropic, Google, xAI, DeepSeek, Qwen, Mistral and the rest), while OpenAI stays the default and keeps working exactly as today.

Source: how Reasoner (`georgehadji/reasoner`, `origin/main`) talks to OpenRouter, read on 2026-12-16. What it does, and what this plan takes from it:

| Reasoner does | Synapse takes it? |
|---|---|
| `https://openrouter.ai/api/v1/chat/completions`, OpenAI-compatible body | yes |
| Headers `HTTP-Referer` and `X-Title` | yes: `X-Title: Synapse`; `HTTP-Referer` = the page origin (left out on `file://`) |
| `usage: { include: true }` in every body; real charge from `usage.cost` | yes; log `cost` next to tokens |
| `max_tokens` (never `max_completion_tokens`) for every OpenRouter id | yes |
| `reasoning: { effort }` instead of `reasoning_effort` | yes, `low` as today |
| No `temperature` for fixed-temperature models (`gpt-4`/`gpt-5`/`o1`/`o3`/`o4`, `claude-opus`, `claude-fable`, `pareto-code`) | yes, same name list |
| `cache_control: ephemeral` on the system message for `anthropic/`, `google/gemini`, `qwen/` when it is ≥ 4096 characters (`ttl: 1h` for `anthropic/`) | yes |
| A 400 or 404 naming `response_format` / "filter by parameters" → retry once without `response_format` | yes, via `withoutRejectedParam` |
| 402 → credits exhausted | yes, maps to the existing `quota` message |
| Skips SSE comment lines (`: OPENROUTER PROCESSING`) | already true: `createSseDecoder` reads only `data:` lines |
| `json_object` only, never `json_schema` | no: Synapse keeps `json_schema` where it is known to work (`openai/`, `google/gemini`) and the prompt-only shape elsewhere; the 400/404 retry covers the rest |
| Direct-vendor fallback chain, circuit breaker, presets per phase, model catalogue JSON (515 models) | no: a browser app with one key; out of scope |
| Image models, Perplexity web-search options | no: Synapse has no use for them |

## Decisions for the owner (recommended first)
1. **How the provider is chosen.** (a) A Provider select in Settings (OpenAI | OpenRouter), each with its own stored key. (b) Inferred from the key: `sk-or-` means OpenRouter. Recommended: (a), explicit and lets both keys stay stored.
2. **Default OpenRouter model.** Recommended `openai/gpt-5.6-terra` ($0.2 / $1.2 per M, json_schema, close to the OpenAI default). Alternatives: `anthropic/claude-sonnet-5`, `x-ai/grok-4.3` (Reasoner's default).
3. **Model list size.** (a) Every chat model Reasoner routes (below, ~110 ids) in the Model field's suggestions. (b) A curated dozen. Recommended: (a), as asked; the field stays free text either way.

## Scope
- `config.js`: `CONFIG.PROVIDERS = { openai: { url, model, models }, openrouter: { url, model, models, title } }`; `API_URL`/`MODEL` move into it. The OpenRouter `models` array is the list below. `CONFIG.API_KEY` stays empty.
- `engine.js` (pure, tested):
  - `baseModel()` also strips a vendor prefix for name rules (`openai/gpt-5` → `gpt-5`).
  - `modelParams(model, opts, provider)`: OpenRouter gets `max_tokens`, `reasoning: { effort: 'low' }` for reasoning models, no `temperature` for fixed-temperature names.
  - `supportsJsonSchema(model, provider)`: OpenRouter only for `openai/` and `google/gemini`.
  - `withCacheControl(messages, model, provider)`: the Reasoner rule above.
  - `withoutRejectedParam()`: also drops `response_format` on OpenRouter's "No endpoints found … parameters" message.
  - `classifyHttpError()`: 402 → `quota`.
- `api.js`: `getProvider()`, `getApiKey()` per provider (`synapse_api_key` stays the OpenAI key, new `synapse_openrouter_key`), `getModel()` falls back to the provider's default; `openaiStream()` takes URL, headers and body extras from the provider and logs `provider` and `cost`. Still the only API caller.
- `index.html` / `modals.js`: Provider select, key field label and status follow the provider; the model datalist is filled from the provider's `models` (no hard-coded `<option>`s).
- `i18n.js` (EN + GR): provider-neutral error texts ("the provider" or the provider's name), the key label, the privacy tooltip, the Provider label.
- `app.js`: the `?api_key=` development shortcut stores an `sk-or-` key as the OpenRouter key.
- `tests/mock-fetch.js`: also intercepts `openrouter.ai`.
- `evals/socratic/run.js` + `evals/CONTEXT.md`: `--provider openrouter` reads `OPENROUTER_API_KEY`; config is read from `CONFIG.PROVIDERS`.
- `map/architecture.md`: the client entry names both providers.
- Behaviour that changes: nothing for a user who never opens the Provider select.

### OpenRouter model list (chat models Reasoner routes, ids verbatim)
- Anthropic: `anthropic/claude-fable-5.1`, `anthropic/claude-fable-5`, `anthropic/claude-opus-5`, `anthropic/claude-opus-4.8`, `anthropic/claude-sonnet-5`, `anthropic/claude-haiku-5.5`, `anthropic/claude-haiku-4.5`
- OpenAI: `openai/gpt-5.6-sol`, `openai/gpt-5.6-terra`, `openai/gpt-5.6-luna`, `openai/gpt-5.6-sol-pro`, `openai/gpt-5.6-terra-pro`, `openai/gpt-5.6-luna-pro`, `openai/gpt-5.5`, `openai/gpt-5.5-pro`, `openai/gpt-5.4`, `openai/gpt-5.4-pro`, `openai/gpt-5.4-mini`, `openai/gpt-5.4-nano`, `openai/gpt-5`, `openai/gpt-5-pro`, `openai/gpt-5-mini`, `openai/gpt-5-nano`, `openai/gpt-oss-120b`, `openai/gpt-oss-20b`, `openai/gpt-4o-mini`, `openai/o3`, `openai/o3-pro`
- Google: `google/gemini-3.1-pro-preview`, `google/gemini-3.8-flash`, `google/gemini-3.7-flash`, `google/gemini-3.6-flash`, `google/gemini-3.5-flash-lite`, `google/gemini-3.1-flash-lite`, `google/gemini-2.5-flash`, `google/gemini-2.5-flash-lite`, `google/gemma-4-31b-it`, `google/gemma-4-26b-a4b-it`, `google/gemma-3-12b-it`
- xAI: `x-ai/grok-4.6`, `x-ai/grok-4.5`, `x-ai/grok-4.3`
- DeepSeek: `deepseek/deepseek-v4-pro`, `deepseek/deepseek-v4-flash`, `deepseek/deepseek-v4.1-flash`
- Qwen: `qwen/qwen3.8-max-0902`, `qwen/qwen3.8-flash`, `qwen/qwen3.8-27b`, `qwen/qwen3.7-max`, `qwen/qwen3.7-plus`, `qwen/qwen3.7-flash`, `qwen/qwen3.6-plus`, `qwen/qwen3.6-flash`, `qwen/qwen3.6-35b-a3b`, `qwen/qwen3.6-27b`, `qwen/qwen3.5-397b-a17b`, `qwen/qwen3.5-122b-a10b`, `qwen/qwen3.5-35b-a3b`, `qwen/qwen3.5-27b`, `qwen/qwen3.5-9b`, `qwen/qwen3.5-flash-02-23`, `qwen/qwen3-30b-a3b`
- Mistral: `mistralai/mistral-large-2512`, `mistralai/mistral-medium-3-5`, `mistralai/mistral-medium-3.1`, `mistralai/mistral-small-2603`, `mistralai/mistral-small-3.2-24b-instruct`, `mistralai/ministral-14b-2512`, `mistralai/ministral-3b-2512`
- Moonshot: `moonshotai/kimi-k3`, `moonshotai/kimi-k2.6`, `moonshotai/kimi-k2.5`, `moonshotai/kimi-k2`, `moonshotai/kimi-k2-thinking`
- Meta: `meta/muse-spark-1.2-contributor`, `meta/muse-spark-1.1`, `meta/muse-ember`, `meta-llama/llama-4-maverick`, `meta-llama/llama-4-scout`, `meta-llama/llama-3.3-70b-instruct`
- Z.AI: `z-ai/glm-5.3`, `z-ai/glm-5.3-flash`, `z-ai/glm-5.2`
- Xiaomi: `xiaomi/mimo-v2.6-pro`, `xiaomi/mimo-v2.6-flash`, `xiaomi/mimo-v2.5-pro`, `xiaomi/mimo-v2.5`
- MiniMax: `minimax/minimax-m3`, `minimax/minimax-m2.7`, `minimax/minimax-m2.5`
- Others: `thinkingmachines/inkling`, `thinkingmachines/inkling-small`, `tencent/hy4`, `tencent/hy3`, `bytedance-seed/seed-2.0-lite`, `bytedance-seed/seed-2.0-mini`, `inclusionai/ling-3.1-flash`, `inclusionai/ling-3.0-flash`, `nvidia/nemotron-3-ultra-550b-a55b`, `nvidia/nemotron-3-nano-30b-a3b`, `stepfun/step-3.7-flash`, `nousresearch/hermes-4-405b`, `sakana/fugu-ultra`, `cohere/command-a`, `cohere/command-r-plus-08-2024`, `upstage/solar-mini4`, `perplexity/sonar-pro`, `perplexity/sonar`

Left out of Reasoner's list on purpose: coding models (`*-codex`, `qwen3-coder-*`, `codestral`, `kimi-k2.7-code`, `morph-*`, `grok-build`, `pareto-code`), 8K-context translation models (`tencent/hy-mt2-*`), `perplexity/sonar-deep-research` / `-reasoning-pro` / `-pro-search` (slow, priced per search), previews (`tencent/hy3-preview`), tiny models (`ling-3.0-tiny`, `command-r7b`), the vision model `nemotron-3.5-super-vl`, and all image models.

## How it is checked
- Tests added or changed (`node tests/engine.test.js`): `modelParams`, `supportsJsonSchema`, `withCacheControl`, `withoutRejectedParam` and `classifyHttpError` for both providers; OpenAI cases unchanged; the OpenRouter list has no duplicates, every id is `vendor/name`, and the default is in it.
- Browser check (mock mode, `tests/mock-fetch.js`, mock key only): with OpenAI, a full debate, verdict and Socratic dialogue as today; switch to OpenRouter, pick `anthropic/claude-sonnet-5`, run a debate and verdict; the request carries `X-Title`, `usage.include`, `max_tokens`, `cache_control`, and no `temperature` for `claude-opus-5`; a mocked 402 shows the credits message; the language toggle shows the new labels in Greek.
- No live OpenRouter call without the owner's spend cap and key in their own shell.

## Out of scope
- Server-side proxy, direct-vendor fallback, circuit breaker, per-phase model presets.
- Fetching OpenRouter's live `/models` catalogue in the browser (a later change could replace the static list).
- Model prices or context lengths in the UI.
- Mandatory-reasoning budget clamping (Reasoner raises `max_tokens` for models that must think). Shortcut: the 4000-token headroom of `modelParams` applies only to names the reasoning rule knows; upgrade if a listed model returns empty replies.
- Plan 05 (Socratic optimisation) is independent; its Phase 1 prompt-prefix work benefits from `withCacheControl` but does not need it.
