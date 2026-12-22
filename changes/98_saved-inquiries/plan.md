---
status: done   # planned | approved | done
commits: [fcf56bb, 333e389, a7a5d2e]
---

# Saved inquiries: a signed-in person's questions and answers, in their account

## Goal
Everything a signed-in person asks, and what the council answers, is saved to their account. They can open it again on any device, delete it, download it, or turn saving off. Without an account nothing changes and nothing is saved.

An **inquiry** is one question with its result (the word the app already uses in "New Inquiry"). It is not called a "session", because in `auth.js` a session is a sign-in.

## Decisions for the owner
Approving the plan accepts the recommended column. Edit a row to change it.

| # | Question | Recommended | Why |
|---|---|---|---|
| 1 | Where | Postgres in the existing Supabase project, not SQLite | Synnous has no server to hold a shared SQLite file, and SQLite inside the browser stays on one device. Row-level security already ties a row to a person without a server of ours. |
| 2 | Saving on or off at first | On for signed-in people, with a line under the question box that says so before they send | You asked that everything be saved. The line keeps it from being a surprise. |
| 3 | An off switch in Settings | Yes, enforced by the database | A dilemma can be about health, family or work. The switch is stored in the account, because sign-out clears the browser and would silently turn saving on again. |
| 4 | Pasted source excerpts (Decide) | Save the title and link, never the excerpt | The page promises that excerpts are not saved, and they may be someone else's text. A reopened verdict does not need them. |
| 5 | Unfinished runs | Not saved | A cancelled or failed run has no answer. Critique and Refine runs that failed after a usable answer are saved, as they are shown. |
| 6 | How long | Until the person deletes them, at most 500 per account | A limit keeps one account from filling the database. At the limit, saving stops and the page says so; nothing is deleted silently. |

**Know before approving**
- Whoever runs the Supabase project can read the saved text in its dashboard. The privacy page must say so. Hiding it would need a password or key only the person has, which sign-in by code does not give.
- Saved dilemmas are personal data, some of it sensitive. The privacy text below is a draft in plain words, not legal advice.
- Check the Supabase plan's database size, backups and inactivity rules before release. Until now a lost project meant signing in again; after this it means lost history.

## What the person sees
- **Question screen, signed in:** a quiet line under the question box: "Saved to your account. History". With saving off: "Saving is off. History".
- **Under a result:** "Saved", or "Not saved" with the reason and a **Try again** button, or "Not saved: this inquiry was changed on another page" without one. It is a polite live region.
- **History:** a dialog like Settings. Newest first, 20 at a time with **Show more**. Each row has the question (two lines at most), the mode and the date, and its own **Delete**, which asks first. Empty, loading and failed states each have their own text; a failed read or delete says so and adds the same kind of reason.
- **Opening one:** the result screen as it was, in the language it was written in. Copy, the PDF (with the original date) and, in Decide, the dialogue with Socrates all work. New answers in the dialogue are saved to the same inquiry. Opening costs nothing: no model is called.
- **Settings, Manage account:** a "Save my inquiries" checkbox and **Delete all history**, above Delete account. Turning saving off keeps what is already there.

The header does not change: at 320px it has no room left.

## Architecture
The app keeps its shape: classic scripts, one global scope, pure logic in `engine.js`, side effects at the edges, adapters chosen in one place.

```
 mode files ----- synnous:inquiry event ----> InquirySaver --> repository --> Auth.request() --> Supabase
 (debate, brainstorm, critique, refine)            |                                            (row-level security)
        ^                                    packInquiry()
        | REOPEN[mode](parts)                (engine.js, pure)
        |                                          |
 history.js (dialog) <-- unpackInquiry() <-- repository.read(id)
```

### Each module, its paradigm and its pattern
A pattern is used only where it removes a real problem. Where the project already has an idiom, that one is reused.

| Module | Job | Paradigm | Pattern | Why this one |
|---|---|---|---|---|
| `supabase/migrations/002_inquiries.sql` (new) | Tables, limits, who may read or write what | Declarative | Row-level security, deny by default | The page is public code, so only the database can enforce a rule. |
| `engine.js`: `packInquiry()`, `unpackInquiry()` | Turn a run into a plain saved object, and back | Pure functions | Data mapper with an allowlist and a `version` | A field must be named to be saved, so a key, a model id, an excerpt or an error object cannot slip in. Old rows stay readable after the code changes. |
| `auth.js`: `request(action)` | Run one database call as the signed-in person | Closure, as now | Port and adapter (already there) | supabase-js stays behind `auth.js`. Nothing else sees the client. |
| `inquiries.js` (new, no DOM): `createInquiryRepository(request)` | `insert`, `update`, `revision`, `list`, `read`, `remove`, `removeAll`, `saving`, `setSaving` | Factory with an injected function | Repository | One place knows table and column names. Tests pass a fake `request`. |
| `inquiries.js`: `createInquirySaver({ repository, onStatus })` | Save the open inquiry, in order, without duplicates | Small stateful closure | Single-flight queue where the newest snapshot wins | Socrates' replies can finish faster than a save. Two overlapping writes could leave the older text in the row. |
| Mode files, end of a run | Announce "this result is final" | Event | Observer, as `synnous:usage` does now | Modes stay ignorant of accounts. Signed out, nobody listens. |
| Mode files: `reopenDebate()` and one per mode | Draw a saved result | Imperative, thin | Strategy: a `REOPEN` table beside `RUNS` in `app.js` | The current render functions are reused, so a saved result cannot look different from a live one. |
| `history.js` (new, DOM) | The dialog, the lines on the page, the switch | Imperative shell | None beyond `wireDialog()` | It is wiring. An abstraction would only hide it. |
| `userdata.js` | Download and delete include the inquiries | Registry, as now | Ordered list, between `settings` and `account` | A store that can be exported can also be erased, and identity stays last. |

Considered and left out:
- **Classes:** no module needs inheritance or many instances.
- **A pure reducer for the save status:** it has four values and no branching, unlike `nextAuthState()`.
- **One column per field:** four modes with different shapes would mean many tables that are only ever read whole, so the result is one `jsonb` value.
- **Upsert:** an inquiry deleted on another device would come back when the dialogue goes on. Insert once, then update.
- **A copy in the browser:** it would stay on shared computers, which accounts exist to avoid.

### The database
```sql
create table public.inquiries (
    id         uuid primary key,                    -- made in the page, so a repeated insert cannot make a second row
    user_id    uuid not null references auth.users (id) on delete cascade,
    mode       text not null check (mode in ('debate', 'brainstorm', 'critique', 'refine')),
    lang       text not null check (lang in ('EN', 'GR')),
    question   text not null check (char_length(question) between 1 and 50000),
    version    smallint not null,
    result     jsonb not null check (octet_length(result::text) <= 524288),
    revision   uuid not null,                       -- new with every write
    created_at timestamptz not null default now()
);
create index on public.inquiries (user_id, created_at desc, id);

create table public.inquiry_settings (
    user_id uuid primary key references auth.users (id) on delete cascade,
    saving  boolean not null
);
```
- Both tables: `enable` and `force row level security`. `revoke all` from `public`, `anon` and `authenticated`, then grant back only what is used.
- Grants on `inquiries` for `authenticated`: `select`, `delete`, `insert` on every column but `created_at`, `update` on `result` and `revision` only. So a question, an owner or a date can never be rewritten.
- Every policy compares `user_id = (select auth.uid())`. Insert and update also refuse when that person's `inquiry_settings.saving` is false, so the switch holds on every device at once.
- A `before insert` trigger refuses the 501st row with its own error code. It is a guard against filling the database, not an exact count: two inserts at the same moment may both pass.
- Deleting the account removes both tables' rows through `on delete cascade`.
- The 512 KB limit is an estimate. Step A measures the largest mock result of each mode in Greek and corrects it if needed.

### What is saved (`version: 1`)
| Mode | Kept in `result` | Dropped |
|---|---|---|
| Decide | Proposals, critiques, the judge's claims and reliability, ranking, names of members who dropped out; the verdict object or the raw text when it could not be read; source ids, titles and links; Socrates' turns | Excerpts, API errors |
| Brainstorm | Ideas, map (themes, scores, synthesis), developments | `mapError` |
| Critique | Steps, reason, same-lab flag | |
| Refine | Rounds, reason, the target grade of that day (the outcome text names it) | |

- Every mode drops model ids, colours and costs. Each speaker is kept as its name and seat number, and the colour is worked out again from the seat. This keeps the rule that the page never names a model.
- `unpackInquiry()` treats a row as untrusted input: it checks the shape, keeps only `https` links, and throws `InquiryFormatError` otherwise. All text still goes through `textContent` or `markdownToHtml()`.
- A row that cannot be shown says so in History, and can still be downloaded and deleted.

### Rules the saver keeps
1. The person's id is fixed when the run ends and sent with the row. If someone else has signed in by then, the database refuses it.
2. One write at a time. While one is running, only the newest snapshot waits.
3. The first write is an insert. "This id already exists" means an earlier try did arrive, so it goes on as an update.
4. An update that finds no row means the inquiry was deleted elsewhere. The saver stops and does not create it again. An update writes only over the revision this page last read or wrote; if another page has saved since, the saver stops and says so, and the newer text stays.
5. A failure never touches the result on screen. **Try again** sends the newest snapshot.
6. Deleting the open inquiry in History also stops its saver.

## Scope

**Step A. The data layer; nothing visible.**
- `002_inquiries.sql`; `packInquiry()` and `unpackInquiry()`; `request()` in the port and the adapter, with database errors mapped to text keys; `inquiries.js`; tests.
- `juryRound()`'s list of missing members is kept in `state.jury`, since a reopened run needs it.

**Step B. Saving, History and the privacy text; released together.**
- `history.js`; `index.html` (dialog, lines, switch, two script tags); `style.css`; EN and GR strings.
- The event at the end of each mode's run and after each of Socrates' replies; `REOPEN` and its four functions.
- `app.js`: the part of `resetApp()` that clears the page becomes `clearRun()`, so History can use it without the fade. Opening an inquiry asks first when a run or a dialogue would be lost, as the logo does.
- `pdf.js`: the date of the inquiry instead of today's.
- `userdata.js`: the `inquiries` store. Export reads every page, each from the last row of the one before.
- `sources_note`, `account_intro`, `account_data_note`, the About text, README and `privacy.html` in both languages. Two sentences on the privacy page ("not saved", "not stored in the account") become false with this change, in each language.
- `map/architecture.md`: script order, the new parts, Reset, `Auth`.
- `tests/mock-fetch.js`: `MockInquiries`, an in-memory repository, picked the way `MockAuth` is.

**Owner step, before step B is pushed:** run `002_inquiries.sql` in the Supabase SQL Editor. A push to `main` goes live at once, and without the tables every save would fail. No secret key is needed, and `vercel.json` does not change, since the address is already allowed.

## How it is checked
**Tests (`tests/engine.test.js`)**
- For each mode: pack, turn to JSON and back, unpack; the Copy text is the same before and after.
- A run that carries a fake key, model ids, excerpts and an error object: none of them appears in the packed text.
- A saved `version: 1` row per mode is kept as a fixture and must stay readable for good.
- Broken rows: wrong shape, unknown version, a `javascript:` link.
- The saver, with a fake repository: order, newest wins, repeated insert, deleted elsewhere, failure then Try again, another person signed in.
- `USER_DATA_STORES` is `settings`, `inquiries`, `account`; a failed erase stops before the account.
- The migration text: row-level security forced on both tables, nothing granted to `anon`, update limited to `result`.
- Every mode in the menu has an entry in `REOPEN`.

**Browser, mock mode:** save and reopen all four modes; Socrates continued after reopening; saving off; a failed save; delete one and all; Show more; EN and GR; both themes; 320px, 375px and desktop; keyboard only.

**Real project, two test accounts:** each sees only its own rows; the publishable key alone reads nothing; saving off is refused by the database; an inquiry opens on a second device; Delete account leaves no rows. The tests above cannot prove these.

## Risks
| Risk | Answer |
|---|---|
| A wrong policy shows one person's dilemmas to another | Deny by default, the two-account check before release, and a test on the migration text |
| A later change to a mode makes old rows unreadable | `version`, the kept fixtures, and a clear message instead of a broken page |
| The tab closes in the second after a run ends | That save can be lost. Accepted; "Saved" shows when it is safe |

**Going back:** revert step B's commit. The tables and rows stay, unused, until dropped by hand.

## Out of scope
Search, folders and renaming; sharing an inquiry; working offline; saving anonymous results after sign-in; syncing settings; Pythia, which is not in the menu; encryption that hides the text from the project's owner.
