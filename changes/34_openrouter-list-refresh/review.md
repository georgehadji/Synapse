# Review: The curated OpenRouter list, refreshed

Review of the uncommitted change 34. Outcome is filled in after the owner's choice: `fixed`, `skipped` (with the reason) or `no_change_needed`.

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 1 | Minor | `modals.js` | The catalogue, appended below the curated names, still offers other Claude versions (Fable, Mythos, Opus 5, Sonnet 5). "Claude 5.5 only" holds for the curated list, not for the whole suggestion list. | open: ask whether the catalogue should be filtered too |
| 2 | Minor | `config.js` | Saved settings keep their model: anyone with `openai/gpt-5.6-terra` or a removed id saved keeps it until they change it. | no_change_needed |
| 3 | Minor | `engine.js` | Which new models must reason (and so need the 4000-token headroom) is still a name list; Gemini 4, Qwen 4 and Kimi K3.1 Pro are not on it. In Critique, a reply cut off is retried with twice the budget. | no_change_needed: extend the list when one returns empty |

Checks:
- `node tests/engine.test.js`: all passed, including the new Claude and default-model assertions.
- Every curated id is in OpenRouter's catalogue: 126 ids, none missing, no repeat, and the default and the critic default are listed.
- Browser, mock values, OpenRouter, Critique on the default Model with `anthropic/claude-sonnet-5.5` as the critic:
  - the answer and revision went to `openai/gpt-6.1-terra` with reasoning and 5100 tokens, without a temperature;
  - the review went to `anthropic/claude-sonnet-5.5` without a temperature.
  - The owner's settings in the tab were saved before and restored after.
- Lint (`--app`): 0 FAIL, 11 WARN, as before. Inspect: 0 FAIL, 0 WARN.
