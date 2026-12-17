# Review: The model fields show the whole list

Review of the uncommitted change 33. Outcome is filled in after the owner's choice: `fixed`, `skipped` (with the reason) or `no_change_needed`.

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 1 | Minor | `config.js` | The curated OpenRouter list and its default model stop at GPT-5.6, so GPT-6 models come only from the catalogue, below the 108 curated names. | open: refresh the curated list |
| 2 | Minor | `modals.js` | OpenRouter's catalogue lists a `:batch` variant for many models (89 of 472); they crowd the list. | open: whether they run through chat completions is not known |
| 3 | Minor | Check | Real focus was not seen: the browser pane runs in the background, so focus and blur were sent as events. | no_change_needed: the handlers are the same |

Checks:
- `node tests/engine.test.js`: all passed.
- Browser, mock values, OpenRouter, saved model `openai/gpt-5.6-terra`:
  - focus: field empty, placeholder `openai/gpt-5.6-terra`;
  - blur untouched: the name came back, and the setting was unchanged;
  - Settings closed while focused: the setting was unchanged;
  - `openai/gpt-6.1-terra` typed and committed: saved;
  - the field emptied by typing, then blur: it stayed empty and the setting was removed (the default).
  - The owner's settings in the tab were saved before and restored after.
- Lint (`--app`): 0 FAIL, 11 WARN, as before. Inspect: 0 FAIL, 0 WARN.
