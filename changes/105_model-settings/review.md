# Review: Model settings

Review of commit df94a8f, done on 2026-12-22 before the commit. Checked with the tests, the lint and the mock in the browser: every mode in Standard, every mode and Pythia in Premium, Refine on OpenAI, a cut-off answer, a refused schema, the new texts in both languages at 320 and 1280px. Nothing here was run against a real model.

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 1 | important | `api.js`, `openaiStream()` | OpenRouter often answers a refusal with only "Provider returned error" and puts the provider's words in `error.metadata.raw`, which the retry did not read. A schema Claude refused would have ended the request instead of being sent again without it. | fixed: the retry reads both; a test covers it |
| 2 | important | `api.js`, idle timeout | OpenAI sends nothing while a model thinks, so a judging step at high effort could pass the 90 s idle limit and be dropped. | fixed: twice the wait at high effort (not in the plan) |
| 3 | nit | `modelParams()`, a second try after a cut-off | The reply gets twice the room but the lower level brings less room for thinking, so the total limit can be lower than the first try's (27,400, then 20,800). | no_change_needed: the lower level also thinks much less, and the reply itself has twice the room |
| 4 | nit | `CONFIG.CRITIQUE`, `CONFIG.REFINE` | Steps at high effort take longer, so the 5-minute budget may allow fewer rounds than before. How many is not known without a real run. | |
