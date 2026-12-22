---
status: approved   # planned | approved | done
commits: [47ffea0, cdff368, 6c10130]   # steps A, B, C before opening
---

# Credit packs: use Synnous without a provider key

## Goal
A signed-in person buys a pack of credits once, by card, and then runs every mode without an API key of their own. Each model call takes its real cost from the balance. Using your own key stays free and works as today.

## Decisions for the owner
Approving the plan accepts the recommended column. Edit a row to change it.

| # | Question | Recommended | Why |
|---|---|---|---|
| 1 | What a credit is | 1 credit = $0.001 of model cost, as in Reasoner | The margin sits in the pack price, so a price change at a lab never changes what a credit means. |
| 2 | Packs (VAT included) | €5 for 2,500, €10 for 5,500, €25 for 15,000 | See "What a pack leaves". |
| 3 | Who sells | Stripe Managed Payments | Stripe is the legal seller: it collects and pays VAT, sends receipts, handles disputes and refund requests. It costs 3.5% more. Buyers see "Sold through Link". |
| 4 | Expiry | Credits never expire | Fewer rules to explain. |
| 5 | Free credits for a new account | None | An account needs only an email address, so free credits would be taken again and again. |
| 6 | Stopping a run | The calls already under way finish and are charged. No new ones start. | Google bills a call to its end even when it is stopped, and a call cut short reports no price. |
| 7 | Choice of models | Standard and Premium only; no free choice of model | The server accepts only the models it knows the price of. |
| 8 | After a first purchase | Settings switches to Synnous credits by itself | A person who has just paid expects the next run to use it. |
| 9 | First release | Hidden from everyone except accounts you mark as testers | The whole path can be tried live with Stripe's test cards before anyone can buy. |

**Know before approving**
- **Questions pass through our server.** The privacy page promises they never do. With credits they pass through a Vercel function to OpenRouter. The function stores no text, but the promise must change in both languages before opening.
- **Vercel's free plan is for non-commercial use.** Taking payments needs Pro, about $20 a month. Check which plan the project is on.
- **OpenRouter's terms** forbid reselling API access but allow use inside your own product. The key therefore stays on the server and the server takes only what the app sends. The prompts live in the page, so a buyer could still script the endpoint with their own prompts. They would pay for it from their credits; the limits below keep it small.
- **Stripe must accept the account** for Managed Payments (Greece and AI services are both on its list). If it refuses, checkout works without it, but VAT becomes yours to handle. Stop and decide then.
- **Terms and a refund policy** are needed. Stripe can refund a buyer within 60 days, by default without asking you. I can draft plain text; it is not legal advice.
- **Refunds:** credits already spent cannot come back, so a refund can leave a balance below zero. The account then cannot run until it buys again.

### What a pack leaves
For a Greek buyer with a standard European card, counting €1 as $1 (when the euro is worth more than a dollar, more is left). Greek VAT 24%; Stripe 1.5% + €0.25, plus 3.5%; OpenRouter's 5.5% fee for buying credits. If every credit is used:

| Pack | After VAT | After Stripe | Cost of the credits | Left |
|---|---|---|---|---|
| €5, 2,500 credits | €4.03 | €3.53 | €2.64 | €0.89 |
| €10, 5,500 credits | €8.06 | €7.31 | €5.80 | €1.51 |
| €25, 15,000 credits | €20.16 | €18.66 | €15.83 | €2.83 |

About 14 packs of €10 a month pay for Vercel Pro. Other cards and currencies cost more. **How many runs a pack buys is not known yet:** no run has been measured with today's models. The paid check measures it, and the prices should wait for that number.

## What the person sees
- **Settings, provider list:** "Synnous credits" first, for signed-in people. With it chosen, the key and model fields give way to the balance and three pack buttons.
- **Buying:** a button opens Stripe's own page. Back in Synnous, Settings opens and says "5,500 credits added", or "Your payment is being confirmed" until Stripe reports it.
- **Under a result:** "This run used 84 credits. 5,416 left." in place of the cost in dollars.
- **Out of credits:** the run stops with "You are out of credits" and a button to Settings. What has been answered so far stays, as with any failed run today.
- **Manage account:** Download my data includes balance and purchases. Delete account says how many unused credits will be lost.

## Architecture
```
 page (api.js) --- token, model, messages ---> api/chat.mjs ----> OpenRouter (our key)
                                                 | hold, settle
 Settings -------- balance, packs, buy ------> api/credits.mjs -> Stripe Checkout
                                                 |                     |
                                              Supabase <------- api/stripe.mjs (webhook)
```
Three Vercel functions in `api/`, plain `.mjs`, no package and no build step: Stripe, Supabase and OpenRouter are called with `fetch`, and the webhook signature is checked with Node's own `crypto`.

| File | Job |
|---|---|
| `api/chat.mjs` | Checks the sign-in, model and limits, holds credits, streams OpenRouter's reply through unchanged, then settles with the price it reports. |
| `api/credits.mjs` | `GET`: balance, packs, and whether credits are open to this person. `POST {pack}`: a Stripe Checkout address. |
| `api/stripe.mjs` | Checks Stripe's signature, then adds or takes back credits. |
| `api/_lib.mjs` | Shared: the person from the token, the Supabase call, packs, model prices. The one home of packs and prices; the page asks for them. |
| `supabase/migrations/004_credits.sql` | Three tables and four functions. |

### The money rules, in the database
- **`credit_accounts`** (person, balance, tester), **`credit_ledger`** (purchases, refunds, corrections) and **`credit_calls`** (one row per model call: model, held, cost; no text). A person can read their own rows. Only the server can write, and only through the functions.
- Amounts are whole millionths of a dollar, so many small calls never lose or gain by rounding. The page shows credits rounded down.
- **`credit_hold`** locks the account row, then refuses if the balance less open holds cannot cover this one, or if six calls are already open. A hold is the cost of the input plus a quarter of the most the reply may cost. The full maximum would block people who can easily pay; with a quarter, an account can overspend at most about four times what it had left.
- **`credit_settle`** takes the real cost and closes the hold. A second settle does nothing.
- A hold left open for more than 10 minutes (a function that died) is released at the person's next call and logged. We lose that call's cost, not the person.
- **`credit_purchase`** and **`credit_reverse`** carry Stripe's own id under a unique rule, so an event delivered twice moves credits once. No separate event store is needed: each event is one transaction.
- A refund takes back the same share of the credits as of the money, so a partial refund or another currency needs no special case.
- **Deleting an account** removes its balance and calls. Purchase rows stay without the person, so a later refund still finds its payment.

### Safety
- **Four secrets, only in Vercel's settings, typed by you:** OpenRouter key, Supabase secret key, Stripe secret key, Stripe webhook secret. I never see them, and a test checks that no file holds one.
- **A ceiling on loss:** the OpenRouter key is a separate one with its own daily limit, set in OpenRouter.
- **The request is rebuilt, not forwarded:** only known fields, only models in the price list, a cap on size and reply length.
- **Test money cannot buy real credits:** an event from Stripe's test mode counts only for a tester account.
- **A wrong signature gets an error, never "ok".** Reasoner answers "ok", so a wrong secret there would lose paid orders.
- **Our own OpenRouter problems** (no balance, bad key) reach the person as "try again later", not as "you are out of credits".
- If Supabase cannot be reached, no call starts.

## Steps
Each step is committed on its own, only when you ask.

**A. Server, hidden.** The SQL, the three functions, `vercel.json` (`connect-src` gains `'self'`), tests.
Yours, with my guidance: Vercel Pro; a Stripe account in test mode; the OpenRouter key with a daily limit; four secrets in Vercel; run the SQL; mark your account as tester.

**B. Page, visible to testers.** `config.js` (the provider entry), `api.js`, `critique.js`, `app.js`, `modals.js`, `userdata.js`, `index.html`, `style.css`, `i18n.js`, `map/`. New: `credits.js`, for the balance, the packs and a purchase on its way.
Many places ask `provider === 'openrouter'` when they mean "takes OpenRouter's models and request format". They move to one helper that is also true for credits.

**C. Open.** `README.md`, the note beside Download my data, and Delete account's warning when the balance cannot be read by a person who uses another provider (they would tell everyone about something hidden before this step); new privacy text (also: the question stays in the tab while the person pays), terms and refund policy in both languages; Stripe approved and live; live secrets; the switch `CREDITS_OPEN`.

## How it is checked
- **Tests added:** `tests/credits.test.mjs`, run in CI beside the engine tests, with faked Stripe, Supabase and OpenRouter:
  - signature: right, wrong, old, changed body
  - a repeated event; a test-mode event for a normal account; an unpaid checkout; full and partial refund
  - chat: no token, unknown model, too large, no balance, a failure before and during the stream, the price settled once
  - every model in `CONFIG.TIERS` has a price on the server
- **SQL:** run in a throwaway local Postgres in Docker, including two holds at the same moment, a double purchase, and reading another person's rows. It needs the Postgres image downloaded; I ask first.
- **Browser check (mock mode):** Settings with credits, buying and coming back, the line under a result, out of credits, both languages, 375px. The other providers send exactly what they send today.
- **Live, as a tester:** a purchase with Stripe's test card, one refund, and closing the tab during a run to see that the call is still charged. The last point rests on Vercel letting a function finish after the browser leaves; if it does not, decision 6 must change.
- **Paid, only with a cap you name:** one Decide, Brainstorm, Critique and Refine run in Standard and in Premium, to measure credits per run and compare our total with OpenRouter's.

## Out of scope
- Subscriptions, automatic top-up, coupons, gifts, teams, PayPal.
- An estimate before a run, and a usage history page. Worth doing once real costs are known.
- Moving the prompts to the server.
