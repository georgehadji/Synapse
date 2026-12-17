# Review: Iterative critique between two thinkers

Review of the uncommitted change 21. Outcome is filled in after the owner's choice: `fixed`, `skipped` (with the reason) or `no_change_needed`.

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 1 | Major | `api.js` `jevScores()` | Not checked live. jev's price and availability are unverified (only the CORS preflight was checked). It is on by default for OpenRouter and runs once per round, rechecks included, so every OpenRouter critique pays for up to 4 jev calls. A failure costs nothing but 5 s: the critic model decides. | fixed: off by default; the Settings switch turns it on (stored as `'on'`). Checked: no jev request until it is on, then one per answer. A live call still needs a spend cap. |
| 2 | Major | `app.js` `critiqueRound()` | A first answer cut off at the token budget (`finish_reason: length`) is unreadable JSON, so the run ends with "The first answer could not be read". The verdict and the Idea Map retry once with a larger budget after a cut-off; this does not. Later answers degrade instead, so only the first one ends the run. | fixed: an answer or revision stopped at `length` is asked once more with twice the budget. Checked with mock mode `cutansweronce`: the second request has the larger budget and the run goes on to an accept. |
| 3 | Minor | `engine.js` `formatCritiqueText()` | When jev accepted the last round, Copy labels its scores with the critic thinker's name ("Last scores (Isaac Newton)"). The screen says jev scored it. | fixed: Copy and the result heading name the scorer (`typesafe/jev-1.13` or the critic thinker). A test covers the Copy text. |
| 4 | Minor | `app.js` `critiqueRound()` | A recheck (the same answer critiqued again after an unreadable critique) sends jev the same answer again. | fixed: a recheck reuses the previous round's jev scores. Checked: two unreadable critiques with jev on send one jev request. |
| 5 | Minor | `app.js` `startCritique()` | The time budget is checked between rounds, as Reasoner's `next_round_fits` does. One slow round (up to three requests, each bounded only by the idle timeout) can still run past 5 minutes. | no_change_needed |
| 6 | Minor | Prompts | Not checked with a real model: whether `mistralai/mistral-medium-3-5` and the OpenAI models keep to the strict JSON schemas, and how often the critic accepts. | skipped: needs paid calls; give a spend cap to run it |
| 7 | Minor | `i18n.js` | Found in the check: `round_label` was written twice in each language, so the later value silently won. | fixed: one key; a new test fails on a key written twice |
| 8 | Minor | `style.css` seats | Found in the check: with two seats the 5-seat arc raised the second seat. | fixed: a pair sits flat (`.seats.is-pair`), with room for each role under its seat |
| 9 | Minor | `style.css` `.score-bar` | Found in the check: the bar was a gradient, which the house rules ban. | fixed: a track with a `--now` fill (`::before`), `Highlight` in forced colours |

Checks:
- `node tests/engine.test.js`: all passed, including the 10 change-21 tests and the duplicate-key test.
- Browser, mock values only (`tests/mock-fetch.js`), OpenRouter: accept in round 2; REJECT then a fresh answer then accept; 4 rounds without acceptance; score plateau; stalemate; two unreadable critiques; an unreadable revision (previous answer stands); an unreadable first answer (run fails); jev accepts in round 1 with no critic request; jev 500 (critic decides); jev off in Settings (no jev request); time budget lowered to 1.5 s (stopped after round 3); cancel mid-run (request aborted, back to the selection); refused pairs (same vendor, same model, FreeLLMAPI without a critic model, FreeLLMAPI `auto`); FreeLLMAPI with two named models; OpenAI with two models ("same lab" note, no jev); Settings critic field per provider and its validation; Swap; Copy; New Inquiry resets to Decide.
- EN at desktop width (dark), GR at 375 px (dark) and at desktop width (light): no horizontal overflow at 375 px, no console errors. EN at 375 px not seen.
- lint (`--app`): 0 FAIL, 11 WARN (as before). inspect (`--app`): 0 FAIL, 0 WARN.
- After the fixes: tests all passed; the four fixes checked in the browser with mock values, as above.
- Not checked: a real model or jev, forced colours, Safari and Firefox.
