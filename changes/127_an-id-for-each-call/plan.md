---
status: done       # planned | approved | done
commits: [5e56865]
---

# An id for each call

From the architecture audit of 2026-12-23: finding A09. One step, independent of changes 125 and 126.

## Goal
When a paid call goes wrong, the line in the browser, the line on the server and the row in the database can be matched for certain, not guessed from the time.

## Today
- **The id exists, the page never learns it.** `credit_hold` gives each call paid with credits an id (`credit_calls.id`). The server's `MONEY:` lines carry it.
- **Two server lines have no id:** OpenRouter did not answer, and OpenRouter refused us (`api/chat.mjs`).
- **The page logs one line for each request** (`[synnous] api`, in the browser's console), with the model, the outcome, the tokens and the cost, but no id. With one's own OpenRouter key the reply carries OpenRouter's id, and it is dropped.

## Decision
1. **Server:** every answer after the hold carries the id in a header, `Synnous-Call`: the reply and the errors. The two lines above get it too.
2. **Page:** the line gets two fields:
   - `call`: the header's id, only with credits;
   - `reply_id`: the id the provider put in the stream. OpenRouter's record of the call and our `MONEY: no price found` line use the same one. `createSseDecoder()` reports it once, as it does the model.
3. **Nothing new is stored or sent anywhere.** The ids stay in the console and in the server's own log, which already has the first. No text, no email.

### When the id is missing
- The connection dropped before our server answered: there is no header. The row is then found by person and time, as today.
- A request repeated after a 429 or a 5xx has a new id each time; the line shows the last. The earlier ones were settled at zero.

### Not included, and when it would be worth it
- **The id under an error message**, for a person to quote to support: when credits open to everyone. Today only testers have them.
- **Collecting errors from browsers:** it needs a place to keep them, a change to the privacy page and probably consent. A decision of its own.
- **OpenRouter's id in `credit_calls`:** it needs a migration; the `MONEY:` line already joins the two ids where it matters.

## Files

| File | What |
|---|---|
| `api/chat.mjs` | the header, two log lines |
| `engine.js` | `createSseDecoder()`: the id, once |
| `api.js` | two fields in the line |
| `map/architecture.md` | API client and Credit packs, server: the fields and how to follow a call |
| `tests/engine.test.js`, `tests/credits.test.mjs`, `tests/mock-fetch.js` | below |

The SQL, `privacy.html` and the README do not change.

## How it is checked
- **New, run against the old code first (they must fail there):**
  - Server: the id of the hold is in the header of a reply, of an OpenRouter error and of our 502 and 503 after the hold; an answer before the hold (not signed in, no credits) has no header. Both log lines name the id.
  - Decoder: the id comes once in a stream that repeats it, and not at all when there is none.
  - Page: the line has both ids with credits, only `reply_id` with one's own key, and nulls when neither came.
  - Neither changed server line contains the question.
- **Kept:** the existing tests of the `MONEY:` lines and of the stream decoder.
- **Browser, mock replies:** one run with credits and one with a key; the lines are read in the console.
- **Live, by the owner, one paid question with credits:** the `call` in the console is a row in `credit_calls`.

## Risks
- Low. A header a browser does not know is ignored, and a page from before the change keeps working with the new server, and the other way round.

## Out of scope
- An id for a whole run, and a dashboard.
- An alert on `MONEY:` lines (already the owner's open item).
