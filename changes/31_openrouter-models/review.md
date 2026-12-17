# Review: OpenRouter's model catalogue in Settings

Review of the uncommitted change 31. Outcome is filled in after the owner's choice: `fixed`, `skipped` (with the reason) or `no_change_needed`.

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 1 | Minor | `modals.js` | The catalogue has models with no text use in a debate (for example `google/lyria-4`, music). The suggestions show them all; Critique and the debate send whatever is picked. | no_change_needed: the curated names come first, and a filter can follow if it gets in the way |
| 2 | Minor | `modals.js` | About 950 KB is downloaded the first time Settings opens on a page with an OpenRouter key. | no_change_needed: once per page, and only in Settings |
| 3 | Minor | Check | The catalogue was read without a key. A keyed call also lists the owner's presets, which were not seen. | no_change_needed: same `data[].id` shape |

Checks:
- `node tests/engine.test.js`: all passed.
- Browser, mock values, OpenRouter:
  - with no key, opening Settings sent no request, and the list held the config's 108 names;
  - saving a key read the list once: the config's names stayed first, and `auto` and `meta/llama-3.3-70b` were added, without a second `google/gemini-2.5-flash`;
  - reopening Settings sent no second request.
- `GET https://openrouter.ai/api/v1/models` without a key: HTTP 200, 472 models, about 950 KB, ids in `data[].id`. No API key was used, and nothing was spent.
- Lint (`--app`): 0 FAIL, 11 WARN, as before. Inspect: 0 FAIL, 0 WARN.
