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

Step B (21 December 2026): `node tests/engine.test.js` (200 passed) and lint (0 FAIL, 9 WARN). In mock mode: all four modes saved and reopened with no model call; Socrates continued and reopened; changed elsewhere, failed save and retry, saving off, export, Show more, delete one and all, failed list and delete, an unreadable row, the PDF date, signed out; EN and GR, light and dark, 320px, 375px and desktop, opening History and closing it by keyboard. The retry button reads "Retry", since the reason before it already says "Try again".

Review of step B, by `/code-review` before its commit. The owner asked for all seven to be fixed.

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 9 | high | `index.html`, `style.css` | On touch screens the line under the question box was hidden, and with it the only way to History. | fixed: its own class, with a test |
| 10 | medium | `app.js`, `resetApp()` | Opening an inquiry from History lost a question being typed and its sources. | fixed: both stay, with their mode, when a reopened inquiry is left |
| 11 | high | `history.js`, Delete all history | A save on its way could land after the delete. | fixed: the delete waits for it, with a test |
| 12 | medium | `history.js`, `showSaveStatus()` | "Saved" stayed while a newer reply was not saved yet. | fixed: "Saving…" until it is, with a test |
| 13 | medium | `debate.js`, `socraticInProgress()` | Leaving a saved dialogue warned that it would be lost. | fixed: asked only while it is not saved, with a test |
| 14 | medium | `history.js`, `loadSaving()` | A slow read could undo a change of the saving switch. | fixed: such a read is ignored, with a test |
| 15 | medium | `history.js`, `openSaved()` | An inquiry reopened during its last save showed the older text and then stopped saving. | fixed: opening waits for that save, with a test |

After these fixes (22 December 2026): `node tests/engine.test.js` (205 passed) and lint (0 FAIL, 9 WARN). In mock mode at 375px on an emulated touch screen: the line and History are shown; Delete all history during a held save; reopening during a held save, then answering Socrates; a draft with a source kept, also in Critique; the leave question only while a dialogue is not saved.

Released 22 December 2026: the owner ran `002_inquiries.sql` in the Supabase project first. Both tables answer there and refuse a visitor who is not signed in. The owner then saved a question on the live site and opened it again from History.

Not checked: the real Supabase project (two accounts, saving off refused by the database, a second device, Delete account leaving no rows).
