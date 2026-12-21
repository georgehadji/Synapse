# Review: saved inquiries, step A (the data layer)

Self-review of step A before its commit. Outcome is filled in after the fixes: `fixed`, `skipped` (with the reason) or `no_change_needed`.

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 1 | medium | `engine.js`, `unpackInquiry()` | A row with a mode that is not saved (`delphi`) was read without an error, because `?.` also skipped the check in its argument. | fixed, with a test |
| 2 | low | `002_inquiries.sql`, `result` limit | The 512 KB limit stays an estimate. Mock replies are too short to measure. From the token budgets, ordinary runs are far below it. A Critique or Refine run whose every reply is cut off and doubled could pass it, and the person would be told it is too long to keep. | open: owner decides |
| 3 | low | `002_inquiries.sql`, limits | One account at both limits (500 rows of 512 KB) could hold about 256 MB. Compare this with the database size of the Supabase plan. | open: owner decides |
| 4 | low | `engine.js`, Brainstorm | A reopened Brainstorm will not show the "could not answer" line of a member who failed, nor why there is no Idea Map. The plan does not keep them. | open: owner decides |

**For step B:** keep `requestVerdict()`'s result in the run's state, since `packInquiry()` needs it; the page adds each seat's colour before drawing an unpacked run.

Checked: `node tests/engine.test.js` (194 passed) and lint (0 FAIL, 9 WARN). In mock mode each of the four modes was run, packed, read back and drawn again, with identical Copy text; Decide included a source, a dropped critic and a Socrates answer.

Not checked: `002_inquiries.sql` has not run on any database, so its rules are only read by a test; no call was made to the real Supabase project.
