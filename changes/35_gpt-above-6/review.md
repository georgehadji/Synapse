# Review: GPT above version 6 only

Review of the uncommitted change 35. Outcome is filled in after the owner's choice: `fixed`, `skipped` (with the reason) or `no_change_needed`.

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 1 | Minor | `config.js` | "> version 6" was read as 6.1 and later, so `gpt-6-astra`, `gpt-6-sol` and `gpt-6-luna` are left out. If 6 itself was meant, they go back in. | no_change_needed: the owner kept the literal reading ("Commit and push") |
| 2 | Minor | `modals.js` | OpenRouter's catalogue, below the curated names, still lists older GPT models; OpenAI's direct list has no catalogue. | open, as for Claude in change 34 |

Checks:
- `node tests/engine.test.js`: all passed.
- Script over `config.js`: OpenRouter lists only `openai/gpt-6.1` to `openai/gpt-6.3` models (9), OpenAI only `gpt-6.1-terra` and `gpt-6.2-sol`; both defaults are listed.
- Lint (`--app`): 0 FAIL, 11 WARN, as before. Inspect: 0 FAIL, 0 WARN.
