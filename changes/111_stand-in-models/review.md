# Review: Stand-in models

Self-review of the working tree before its commit. Outcome is filled in after the fixes: `fixed`, `skipped` (with the reason) or `no_change_needed`.

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 1 | low | `api/chat.mjs`, `upstreamRequest()` | A model sent as a list of one (`["openai/..."]`) passed the check for a known model, before this change too. OpenRouter would have refused it. | fixed: a model must be a text |
| 2 | low | `refine.js`, `refineCall()` | Decide's judge: when the first reply is cut off, and the retry is answered by the other model and then breaks, the first reply stands but the lab rule goes by the second model. One rating too many or too few is then dropped. | skipped: it takes a cut-off, a switch and a break in one step |

## Checked
- `node tests/engine.test.js` (256 ok) and `node tests/credits.test.mjs`. Seven breaks made on purpose in copies of the code each failed a new test; untouched copies passed.
- Requests without a stand-in and the models of every provider are the same as before in 2,616 cases.
- Mock browser: Critique, Refine, Brainstorm and Decide in both tiers with an OpenRouter key, answered by the first model and by the stand-in (16 runs): every request names the planned pair. When the stand-in judges, Claude's critic goes unrated instead of Gemini's, and the ranking says so. With credits: the four modes and the Socratic dialogue. With both models failing: the usual error, and the next run works.
- OpenRouter itself (decision 5; three requests, $0.0117, the owner's key): `model` next to `models` is accepted. A prompt too long for the first model (Phi-4) was answered by the stand-in (Haiku 5.5), billed at its price and named in the reply. A Refine run of one round answered with GPT-6.2 Sol and graded with Gemini Hydrogen.

## Not checked
- Whether a data-retention refusal makes OpenRouter switch: it needs an account set to refuse retention.
- A switch between the tiers' own models: they cannot be made to fail on demand.
- Pythia in the browser (hidden); its requests go through the same code and the unit tests.
