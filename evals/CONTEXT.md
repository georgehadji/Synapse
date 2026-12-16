# evals/ — quality checks that call a real model

One job: measure how well the shipped prompts behave with a real model, before and after a change. Unlike `tests/`, this folder costs money and needs a key, so CI never runs it. The deterministic part (`socratic/rubric.js`) is also tested for free by `tests/engine.test.js`.

## Inputs
- `socratic/scenarios.js` — the dilemmas (English and Greek) with a council verdict each, and the simulated person's behaviours
- `socratic/rubric.js` — the deterministic checks, the judge's criteria and prompt
- `../engine.js`, `../roster.js`, `../personas.js` — the real engine and Socrates' persona, loaded with `require`: the eval tests the shipped prompt, not a copy
- `../config.js` (`CONFIG.PROVIDERS`: URL, default model, OpenRouter title), run in a sandbox, and `../i18n.js` (verdict headings), read as text
- `OPENAI_API_KEY`, or `OPENROUTER_API_KEY` with `--provider openrouter`, or `FREELLMAPI_API_KEY` with `--provider freellmapi` (free models through a FreeLLMAPI server; also `--address <its address>` and `--model`/`--judge-model` pinned to model ids, since `auto` picks a different model per call), in the environment. Nothing else supplies a key: never `api key.txt`, never `localStorage`.

## Process
1. `node evals/socratic/run.js --dry-run` — builds every first request and prints the worst-case call count. No key, no calls.
2. `node evals/socratic/run.js --max-calls <N> --out <report.md>` — for each scenario: Socrates and a simulated person take turns until Socrates closes (at most `SOCRATIC_MAX_ANSWERS` person answers, as in the app; a Socrates reply gets a second call only when it was cut off), then one judge call. `--max-calls` is required: the run stops at the cap and writes what it finished. Other flags: `--provider openai|openrouter|freellmapi` (default `openai`; `--address` for freellmapi; requests are built as `api.js` builds them, and an OpenRouter report adds the cost), `--only id,id`, `--model`, `--judge-model`, `--force` (overwrite a report).
3. Cost: the dry run prints the worst-case call count and a token estimate (`CALLS_PER_DIALOGUE`, `TOKENS_PER_CALL` in `run.js`). The price depends on the model, so the owner sets the cap.

## Outputs
- One markdown report per run (default `changes/05_socratic-optimization/eval-baseline.md`): a summary table, then per scenario the transcript, the deterministic checks and the judge's evidence. The run refuses to overwrite a report unless told to.

## Human check
The owner reads the summary and at least three transcripts per language before trusting a result: the judge may be the same model as Socrates. Before any paid run the owner names the call cap; the agent never starts a paid run on its own.
