# Review: change 40

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 1 | Medium | `critique.js` | On OpenRouter a same-lab pair (Musk with Feynman, both xAI) showed "Change one in Settings", which no longer helps: the models are the thinkers' own. | fixed: new `critique_pair_same_vendor_thinkers` (EN, GR) says to pick another thinker |
| 2 | Low | Settings | On OpenRouter the "Critic model" field and the "Deeper debate" checkbox no longer change anything (critique uses the thinkers' models; debates are always per-turn). The fields still show. | skipped: the owner chose to leave them ("Leave, commit and push") |
| 3 | Low | Cost | A debate on OpenRouter is now 3 × n requests (9-15) to mixed-price models, plus the verdict. No live run yet; no spend cap given. | no_change_needed: the owner committed it as read ("Leave, commit and push"); a live run is the owner's call |
| 4 | Low | `engine.js` `isThinkingModel` | Mapped models that always reason (`deepseek-v4-pro`) get headroom; others in the map are not on the regex. Matches the earlier changes' notes. | no_change_needed |
| 5 | Info | Browser | The local preview served cached `api.js`/`debate.js` until a forced reload. Not a site bug (Vercel sends its own cache headers). | no_change_needed |

## Checks
- `node tests/engine.test.js`: all passed (2 new tests: every thinker has a unique model on the curated list; `thinkerModel()` per provider).
- Lint: 0 FAIL, 11 WARN (baseline). Inspect: 0 FAIL, 0 WARN.
- Mock browser check (OpenRouter): a Socrates / Newton / Musk debate sent 9 turn requests to `anthropic/claude-opus-5.5`, `deepseek/deepseek-v4-pro`, `x-ai/grok-4.6` by speaker, and the verdict to the Settings Model (`openai/gpt-6.1-terra`). Cards show the short model name. `critiqueModels()` pairs Socrates/Newton (ok) and refuses Musk/Feynman (`same_vendor`, x-ai). The owner's localStorage was restored after.
