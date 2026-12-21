# Review: saved inquiries, step A (the data layer)

Self-review of step A before its commit. Outcome is filled in after the fixes: `fixed`, `skipped` (with the reason) or `no_change_needed`.

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 1 | medium | `engine.js`, `unpackInquiry()` | A row with a mode that is not saved (`delphi`) was read without an error, because `?.` also skipped the check in its argument. | fixed, with a test |
| 2 | low | `002_inquiries.sql`, `result` limit | The 512 KB limit stays an estimate. Mock replies are too short to measure. From the token budgets, ordinary runs are far below it. A Critique or Refine run whose every reply is cut off and doubled could pass it, and the person would be told it is too long to keep. | open: owner decides |
| 3 | low | `002_inquiries.sql`, limits | One account at both limits (500 rows of 512 KB) could hold about 256 MB. Compare this with the database size of the Supabase plan. | open: owner decides |
| 4 | low | `engine.js`, Brainstorm | A reopened Brainstorm will not show the "could not answer" line of a member who failed, nor why there is no Idea Map. The plan does not keep them. | open: owner decides |

Second review, by `/code-review` after commit `fcf56bb`. The owner asked for all four to be fixed.

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 5 | medium | `engine.js`, `aString` | Text with a NUL or half of an emoji could never be saved, since Postgres refuses it. | fixed: both are dropped, with a test |
| 6 | high | `inquiries.js`, `update()` | An inquiry open on two pages: the older copy wrote over the newer dialogue. | fixed: a `revision` column, and an update only over the revision the page last saw; the saver ends as `changed`; with tests |
| 7 | medium | `inquiries.js`, `list()` | Pages by offset skipped or repeated a row when one was deleted or added meanwhile. | fixed: a page starts after the last row listed, with a test |
| 8 | medium | `auth.js`, `dbErrorKey()` | A failed read or delete got a "not saved" text. | fixed: the texts give the reason only, and an ended sign-in has its own; with a test |

**For step B:** the page says what failed ("Not saved", "Not deleted") before the reason, needs a text for `changed`, and gives the saver the `revision` it read. Keep `requestVerdict()`'s result in the run's state, since `packInquiry()` needs it; the page adds each seat's colour before drawing an unpacked run.

Checked: `node tests/engine.test.js` (194 passed) and lint (0 FAIL, 9 WARN). In mock mode each of the four modes was run, packed, read back and drawn again, with identical Copy text; Decide included a source, a dropped critic and a Socrates answer.

After the second review: `node tests/engine.test.js` (197 passed), lint unchanged, and the new queries built with the pinned `vendor/supabase.js` against a fake network.

Not checked: `002_inquiries.sql` has not run on any database, so its rules are only read by a test; no call was made to the real Supabase project.
