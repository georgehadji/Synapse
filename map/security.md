# What we protect, and from whom

One job: tell a change that needs care from one that does not. How each guard works is in `architecture.md` (the entries named here); this file says why it is there.

## What matters, in order
1. **Our money and the buyer's.** A model call paid with credits spends our OpenRouter balance (Credit packs, server).
2. **Provider keys.** A person's own key can be spent by whoever has it.
3. **Saved inquiries.** A question can touch on health, family or work.
4. **The sign-in session and the email address.**

## Who we defend against
| Who | Tries to | What stops them |
|---|---|---|
| Any visitor | call the server functions, or read the tables with the publishable key | the sign-in's token is checked on the server; row-level security on every table; the page may only read its own credit rows |
| Any visitor | fill the database with reports on answers, the one table that takes rows from strangers | size limits, a limit in an hour and in all (`006_answer_reports.sql`); nobody but the owner can read them |
| A signed-in person | spend more than they have, or start many calls at once | the hold before each call, taken with the account's row locked, and a limit on open calls (`004_credits.sql`); allowed models and size limits (`api/chat.mjs`) |
| Someone posing as Stripe, or an event sent twice | add credits | the webhook's signature and its age; one purchase per checkout session (`api/stripe.mjs`) |
| Text from a model, a pasted source or a saved inquiry | run a script in the page | Trusted Types: `trusted.js` is the only way for text to become markup; the Content-Security-Policy in `vercel.json` |
| The next person on the same browser | find the last one's key or history | per-account storage, wiped at sign-out (`UserStore`, `Auth`) |
| Another site or a stranger's link | make the page save a key of theirs as the person's, so that the questions reach their OpenRouter account | the `state` and the proof kept in the tab that asked; a return without them gives no key (`connect.js`) |
| A changed library | run in our page | the hash pinned in `config.js` |

## Rules a change may not break
- The page is public code: no secret in it, and no rule that only the page enforces.
- A provider key goes from the browser to that provider and nowhere else: not to our server, a log, the account or a download.
- The text of a question is never logged or stored by our server functions.
- A new table has row-level security and no rights until each is granted.
- A new outside address needs its origin in `vercel.json` and a line in `privacy.html`, in both languages.
- When a payment is unsure, do not say it worked: Stripe must send the event again.

## Known and accepted
Do not add guards for these, and do not report them as findings.
- A provider key is stored in the browser, unencrypted. Whoever controls the device or its extensions can read it.
- Saved inquiries are not encrypted against us; `privacy.html` says so.
- The Supabase address and publishable key are public by design.
- Someone can use up the room for reports on purpose; real ones are then refused until it is free again. Accounts and saved inquiries are not touched.
- Inline styles are allowed, because the PDF window needs them.
- A model can be talked into a bad answer by the text it is given. It has no tools and can do nothing but answer, so this harms only the person who asked.

## Human check
The owner confirms this file when something new is stored, paid for or sent out.
