---
status: done   # planned | approved | done
commits: [9539104]
---

# What the Android app's release needs from the web

## Goal
The privacy page covers the Android app, an account can be deleted without the app, and a report on an answer from the app has a place to go. Google Play asks for all three. The app's own part is change 10 of its repository (`synnous-android/changes/10_play-release/plan.md`).

## Scope
| # | Part | Files | What |
|---|---|---|---|
| 1 | Reports | `supabase/migrations/006_answer_reports.sql` | A table `answer_reports`: a report's id, date, mode, language, app version, reason, note, question and answer. It holds no account, no email and no IP address. Anyone may add a row, signed in or not. Nobody can read, change or delete one except the owner, in the Supabase dashboard. |
| 2 | Limits | the same file | The database refuses a mode, language or reason it does not know, a note over 1,000 characters, a question over 20,000 and an answer over 100,000. It takes at most 30 reports in an hour and 300 in all, so that they can never fill the database that also holds the accounts (about 150 MB at worst). Every night a job in the database (`pg_cron`) deletes those older than 90 days. |
| 3 | Privacy page | `privacy.html`, English and Greek | The app is named beside the website. New: what the app keeps on the phone (settings, the provider key encrypted, the open result until it is left), that its questions go straight to the provider as on the web, the notification during a run, and what a report sends, who reads it and that it goes after 90 days. |
| 4 | Deleting an account | `privacy.html#delete-account` and `#delete-account-el` | The steps on the website, `privacy@polytonik.co` for whoever cannot sign in, what is deleted, and what stays (as the page says today). |
| 5 | Facts | `map/architecture.md`, `map/security.md` | The table, and the risk that strangers can write to it. |

## How it is checked
- `tests/credits-sql.sh` gets the new table: a stranger can add a report; cannot read, change or delete one, nor learn from an error whether a report exists beyond the id they sent; every limit holds; the function that the nightly job calls deletes the old reports and no others. The test database has no `pg_cron`, so that the job is there is checked in the dashboard.
- `node tests/engine.test.js`; the page in both languages, at 375 pixels and at desktop width, in both themes; the two addresses open at their section.
- After it is live: one real report sent from the app, seen in the dashboard, then deleted.

## Out of scope
- A report button on the website. Google asks for it in the app only; the same table would serve it.
- An email to the owner for each report. The owner looks at the table in the dashboard; until then nobody is told that a report came.
- A new domain.

## Owner's work
- Run `006_answer_reports.sql` once in the Supabase dashboard (SQL Editor, paste, Run), as with the earlier files. Then look under Integrations, Cron that the job is listed.
- Look at the reports now and then: Google expects that they are used.

## Risks
- **Someone may fill the table on purpose.** Then real reports are refused for an hour, or until old ones are deleted; the limits keep the damage to that, and the accounts and saved questions are not touched.
- The privacy page describes what is live: this change goes online before the app is sent to Google.
