# Review: Socratic dialogue

Review of commit 22fff2a (code review, xhigh effort). Fixes landed in 9003be6. Paths are as they were then (`ENGINE_PLAN.md` is now `changes/01_debate-engine/plan.md`).

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 1 | important | `app.js` | Every closing reply was labelled "Your conclusion", including the safety and open-question closings. | fixed: replies carry `close`; only `conclusion` gets the label |
| 2 | important | `app.js` | At the answer limit, a reply that was still a question was shown as the conclusion and the form hidden. | fixed: it stays a question, marked `limit`, with a note |
| 3 | important | `app.js` | Logo and New Inquiry discarded a dialogue in progress without asking. | fixed: `socraticInProgress()` confirm |
| 4 | important | `engine.js` | The debate persona block (voice that names the person, blind spot "no decision") worked against the dialogue goal. | fixed: dialogue voice, no blind spot, aim rule |
| 5 | nit | `engine.js` | A model that ignores JSON can never close the dialogue before the limit. | skipped: documented as a `shortcut:` comment |
| 6 | nit | `engine.js` | The dialogue prompt lacked the debate integrity rules. | fixed: `integrityRules([thinker])` added |
| 7 | nit | `app.js` | A premature close left no way to continue. | fixed: the user may answer a closing reply |
| 8 | nit | `app.js` | A cut-off reply was retried with the same token budget. | fixed: one retry at 1.5x budget |
| 9 | nit | `app.js` | Reset aborted the request only after the 300 ms fade. | fixed: aborts at once |
| 10 | nit | `app.js` | A language switch mid-dialogue mixed languages. | fixed: `data-i18n` labels, current language per request |
| 11 | nit | `tests/mock-fetch.js` | No repeatable check of the dialogue's app logic. | fixed: `socraticTurn()` tests and two mock modes |
| 12 | nit | `ENGINE_PLAN.md` | The plan still listed follow-up questions as out of scope. | fixed |
| 13 | nit | `style.css` | Playfair used for dialogue text, outside the CLAUDE.md font rule. | fixed: rule now includes the dialogue |
