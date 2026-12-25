# Review of change 141

An independent reading of the migration, the tests and the privacy page against the code of the Android app, with the database tests run. Finding 4 was checked again in the code. The owner chose "Fix all". Findings 7 to 9 and a part of 3 are in the Android repository.

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 1 | medium | `limit_answer_reports` in `006_answer_reports.sql` | Requests sent at the same moment do not see each other's rows, and each can bring 30 at once. Ten together could write about 290 MB, so the plan's "150 MB at worst" does not hold, and the accounts live in the same database. Let reports wait for each other (one lock at the start of the trigger). | Fixed: reports wait for each other. A test sends two at once with room for one, and fails without the lock. |
| 2 | medium | `privacy.html`, "If you report an answer" | "We cannot find yours later" is not true: with its text it can be found. Say that we cannot tell which report is yours unless you send us its text. | Fixed. |
| 3 | medium | the same | No legal basis is given for a report, and a question can hold health data. Say that sending one is your consent, that you can take it back by writing to us, and warn about sensitive details in the app's window too. Whether this is enough is a question for a lawyer. | Fixed in the page and in the app's window. A lawyer has not read it. |
| 4 | medium | `privacy.html`, "Delete your Synnous account" and "Your choices" | Delete account and Download my data are behind "Manage account"; the steps leave it out. | Fixed, also for Delete all history. |
| 5 | medium | `privacy.html`, "Delete your Synnous account" | Google asks how long kept data stays. For the record of a purchase the page gives no time. The owner must decide it, perhaps with an accountant. | The page now says that no date is set, which is true today. The owner still has to decide one. |
| 6 | low | the same trigger | A request with 31 long reports is refused, but only after 30 were written and undone, and it can be repeated without end. Allow one report in a request. | Fixed: one report in a request. |
| 7 | low | `ReportButton` in the app | When there is no room for reports, the window says "Check your connection". Say what happened. | Fixed: any refusal has its own message; "Check your connection" stays for a lost connection. |
| 8 | low | `toSend` in the app | A zero character in a model's text would make the database refuse the report each time. Suspected. Take it out. | Fixed. |
| 9 | low | `AndroidManifest.xml` in the app | From Android 12 some makers copy an app's files to a new phone even with backups off. Suspected. Exclude everything. | Fixed: `data_extraction_rules.xml`. Not tried with a real move to a new phone. |
| 10 | low | `privacy.html` | If the database has backups, a deleted report stays in them for some days more. Say so. | Fixed, also for a deleted account. |

A flood on purpose can also keep real reports out for longer than the plan says: until the owner deletes the junk, at most 89 days.

## Checked
- `bash tests/credits-sql.sh`, `node tests/engine.test.js` and `node tests/credits.test.mjs` pass.
- The page at 375 pixels, light in English and dark in Greek, and one part at desktop width in light: no sideways scrolling, and both addresses open at their section.

## Not checked
- The first night of the deletion job in the real project. The owner ran the file there on 25 December 2026, the job was made, and a report sent from the owner's phone arrived in the table.

## After the fixes
The three web and database tests pass, and so do all 130 tests of the app on the debug build. The two changed sections of the page were looked at again: reports in English (dark, 375 pixels) and in Greek (light, desktop).
