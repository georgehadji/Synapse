# Review of change 115

| # | Severity | Where | What | Outcome |
|---|---|---|---|---|
| 1 | high | `config.js`, Standard seat 3 | The first edit moved it to GPT-6.1 Sol, against the owner's choice of Astra for Premium with Standard unchanged. | fixed before any commit |

## Checked
- `node tests/engine.test.js` and `node tests/credits.test.mjs` pass. The new check was broken once (the Idea Map back to Neon) and failed.
- Mock run with an OpenRouter key, Decide and Brainstorm on each tier: the requests name the tier's models and stand-ins.

## Not checked
- A paid run: neither the answers' quality nor the real cost. A Premium council call on Astra costs four times what it did on Sol.
