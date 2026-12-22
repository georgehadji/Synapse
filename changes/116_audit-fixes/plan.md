---
status: done   # planned | approved | done
commits: [ce73e8f, 8bca1cd, f784ab8]
---

# The fixes of the code and performance audit

## Goal
The audit of 2026-12-22 found nothing critical, five medium problems and six small ones. This change fixes the five and one small one, each in the layer that owns the rule: the engine for text, the mode files for retries, `api/` for money, the database for limits. The other small ones stay, with the reason, under "Not changed".

Three steps. Each works alone and can be released alone.

## Decision for the owner
**Chosen on 2026-12-22: half.**

**B1, how much a paid call sets aside.** Today a quarter of the longest reply. Someone who calls the server directly, with the longest replies on the dearest model, can spend more than they bought:

| | Quarter (today) | Third | Half (recommended) |
|---|---|---|---|
| €5 pack ($2.50 of use): most it can cost us | $10.00 | $7.50 | $5.00 |
| €10 pack ($5.50): most it can cost us | $14.40 | $14.40 | $11.00 |
| €25 pack ($15.00): most it can cost us | $14.40 | $14.40 | $14.40 |
| Credits needed at the heaviest step of Decide, Standard | 240 | 320 | 480 |
| Credits needed at the heaviest step of Decide, Premium | 514 | 685 | 1,028 |

- Calculated from the prices in `api/_lib.mjs`, six open calls, and Greek budgets; the input is not counted. What is not used comes back when the call ends.
- The price of "half": a person with fewer than about 1,030 credits cannot finish a Premium Decide, though it may cost less. Standard still works for them.
- An account below zero cannot make another call, so the loss is once per pack bought.
- A full hold would close the gap, but it would need about 2,060 of the 2,500 credits of the small pack for one Premium step.

## Step A: the page

### A1. A heading can freeze the page (CP-01)
`markdownToHtml()` in `engine.js` finds a heading and its closing `#` marks with one pattern that tries every split of a run of spaces. A heading line with 500 spaces inside took 2.2 s, and the time grows with the cube of the length. A saved answer like that would freeze the page again each time it is opened.

- The pattern only finds the `#` marks and the rest of the line. The spaces and the closing `#` marks are taken off the end by plain code, in one pass.
- The result is the same for every ordinary heading.
- The renderer's other patterns were timed too: 14 other hostile shapes stay under 0.4 s at 16,000 characters. They are not touched.

### A2. A dropped connection loses the verdict, or the Idea Map (RB-01)
Critique, Refine and the jury's rounds ask once more when a call fails in passing (`SynnousEngine.critiqueSurvives()`: a timeout, a dropped connection, a busy or failing server). The last call of Decide (`requestVerdict()`, `debate.js`) and of Brainstorm (`converge()`, `brainstorm.js`) do not. In Decide the whole paid run then ends with an error and is not saved; in Brainstorm the ideas stay, without the map.

- Both use the same rule, inside the two tries they already have. No new helper, no third try.
- Decide: if the first reply could not be read and the second call fails, the first reply is shown as text, as it is today when both cannot be read.
- A cancel, a missing key or no credits still end the run at once.
- `openaiStream()` is not changed: a retry there would also repeat calls that already have their own.

## Step B: the server

### B1. The hold (SE-01)
- `holdFor()` in `api/chat.mjs` uses the share chosen above. The comment above it changes with it.
- The hold stays in `api/chat.mjs`, which knows the prices and the size of the request; the database keeps the locking and the limit of open calls. No new SQL.

### B2. Lost money can be found (OB-01)
Two failures cost us money and leave only a line in the log: a settle that failed, and a reply without a price.

- Both lines start with `MONEY:`, so one search or one alert finds them. They hold the call's id, no text and no person.
- `map/architecture.md` (Credit packs, server) says so, and names the check that does not depend on the log: the sum of `cost` in `credit_calls` for a month against OpenRouter's bill for that month.
- **Owner:** an alert on `MONEY:` in Vercel, if the plan offers log alerts (not checked).

### B3. A signature without a number for its time
In `api/stripe.mjs` a time that is not a number skips the check of its age. The signature itself is still required, so nobody without the secret can use it.

- The condition is turned round: only a time inside the limit passes.

## Step C: the database

### C1. A limit on size, not only on number (SE-02)
One account may keep 500 questions of up to 512 KB each, about 256 MB (open since change 98, review row 3).

- New `supabase/migrations/005_inquiry_size.sql`. It replaces the function `limit_inquiries()` and its trigger; `002` is not edited, because it has already run.
- At most 20 MB of results for each account, beside the 500. That is 40 KB for each of 500 questions; by the token budgets, ordinary runs are far below it (change 98's review).
- It also covers updates, since the dialogue with Socrates makes a saved row grow. An update counts the other rows and the new content.
- The error code stays `SY501`, so `auth.js` needs no change.
- As with the 500, two writes at the same moment may both pass. It is a guard, not an exact count.
- Rows that are there already stay, whatever their size.
- The text `inquiry_err_full` says "500 inquiries", which would be wrong for a full 20 MB: it becomes "History is full. Delete some inquiries to save new ones.", in both languages. `privacy.html` adds the size next to "up to 500", in both languages.
- **Owner:** run `005` in the Supabase SQL Editor. The page works before and after.

## Files

| File | Step | What |
|---|---|---|
| `engine.js` | A1 | the heading in `markdownToHtml()` |
| `debate.js`, `brainstorm.js` | A2 | the `catch` of the two last calls |
| `api/chat.mjs` | B1, B2 | `holdFor()`, two log lines |
| `api/stripe.mjs` | B3 | one condition |
| `supabase/migrations/005_inquiry_size.sql` (new) | C1 | the limit |
| `i18n.js`, `privacy.html` | C1 | the text of the limit |
| `tests/engine.test.js`, `tests/credits.test.mjs`, `tests/credits-sql.sh`, `tests/mock-fetch.js` | all | below |
| `map/architecture.md`, `tests/CONTEXT.md` | all | Verdict, Brainstorm, Credit packs (server), Saved inquiries; what the SQL test covers |

## How it is checked
Each new test is run once against the old code, to see it fail.

- **A1:** a heading with 20,000 spaces is drawn in under 100 ms; the headings with closing marks, `#` inside the words and only marks give the same HTML as today.
- **A2:** in both functions: a call that fails in passing and then works gives the result; two that fail end as today; a cancel and "no credits" are not repeated; in Decide, an unreadable reply and then a failure shows the first reply.
- **B1:** the three assertions in `credits.test.mjs` that hold "a quarter", and the test's name.
- **B2:** a settle that fails and a reply without a price each write a line that starts with `MONEY:`.
- **B3:** a correctly signed event whose time is not a number is refused.
- **C1:** `credits-sql.sh` also runs `002`, `003` and `005` in the throwaway Postgres: the 501st row, a row past 20 MB and an update past 20 MB fail with `SY501`; a repeated insert, a normal update and another account's rows pass. This is also the first real test of `002`'s limit.
- **Browser, mock:** two new scenarios in `mock-fetch.js`, the verdict's or the Idea Map's first call drops. Decide shows its verdict and Brainstorm its map. Then one normal run of all four modes, English and Greek, and a saved answer with a long run of spaces opened again.
- Both suites and the SQL test pass.

## Not changed, and why
- **Pythia's code.** It is not dead by accident: the owner took the mode out of the menu and kept the code (change 110 left it out as well). Removing it is a change of its own, about 380 lines that name it in 11 files, and Decide uses its card.
- **A waiting delete is finished when the tab is hidden.** Decided in change 104: on a phone this is the last moment the page can be sure of.
- **The credit history has no pages.** It lists purchases and refunds only, never model calls, so nobody comes near a server's limit of rows.
- **Scripts are checked with the server at each visit.** Their names carry no version, so a long cache would leave people on old code. It would need a build step, which this project does not have.
- **No rate limit on starting a checkout.** Only testers can start one today. It belongs to the opening of credits, as a rule in Vercel's firewall.
- **The other patterns of the renderer:** see A1.

## Risks
- A2 can double the wait before an error: up to 3 minutes for the verdict, 6 for the Idea Map, only when the model sends nothing at all. The other modes already wait this long.
- A2 with credits: a call whose reply was lost on the way is charged, and so is the second one. The whole run was lost before.
- B1: see the decision above.
- C1 assumes that Supabase runs what the repository says; `002` is not compared with the live database.

## Order and going back
A, B, C, one commit each. A and B go live with the push, C when the owner runs the SQL; the new text of C can go live first. To go back: revert the commit; for C, run the function and the trigger of `002` again (`create or replace`, after dropping the trigger).
