# Review: credit packs, step A (server)

Review of the uncommitted step A code, by a separate security-review agent. The SQL was read, not run.
Outcome is filled in after the fixes: `fixed`, `skipped` (with the reason) or `no_change_needed`.

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 1 | medium | `api/chat.mjs` (`relay`, the 290 s abort) | A reply too long to finish in time is cut before OpenRouter reports the price, so it settles at 0. A buyer can cause this on purpose and get the text free while we pay. | fixed |
| 2 | low | `api/chat.mjs` (`settle`) | One failed database call leaves the hold open, and it is later released free. | fixed |
| 3 | low | `api/chat.mjs` | Sign-in check, hold, 290 s stream and settle can together pass the 300 s function limit, and no limit is declared. | fixed |
| 4 | low | `api/stripe.mjs` (`charge.dispute.closed`) | A lost dispute over part of a charge takes back all its credits. | fixed |
| 5 | low | `004_credits.sql` (`credit_reverse`) | A 1-cent refund and a later lost dispute build the same `ref`, so the second fails for ever and the credits stay. | fixed: the SQL test fails with the old `ref` and passes with the new one |
| 6 | low | `api/stripe.mjs` (`charge.refunded`) | If the Stripe account also sells something else (Reasoner uses Stripe), its refunds are answered with errors for days, which can get the endpoint disabled. | fixed |

## Fix plan (approved)

### Where each fix belongs
The four parts keep their jobs. Each fix goes to the part that owns the broken rule.

| Part | Owns | Findings |
|---|---|---|
| `004_credits.sql` | Moving credits exactly once | 5 |
| `api/chat.mjs` | One model call, from hold to settle | 1, 2, 3 |
| `api/stripe.mjs` | Turning Stripe's state into credits | 4, 6 |
| `api/_lib.mjs` | Talking to outside services, when more than one function does | shared Stripe call for 4 |

No new file in `api/`, no package, no new table or secret. The SQL has not been run anywhere, so `004` is edited in place.

### One time budget for a call (3)
- `chat.mjs` declares `config.maxDuration = 300`, beside the deadline that depends on it.
- The stream's deadline is counted from the start of the request, not of the stream: 265 s in all. A slow sign-in check or hold then shortens the stream, never the settle.
- The last 35 s are for reading the price (at most 13 s) and settling (at most 17 s). Database calls get 5 s each instead of 10.
- 300 s is the most Vercel's free plan allows; Pro allows 800. Raise it only if real runs reach the deadline.

### Every call ends with a price (1, 2)
The price is looked for in this order:
1. In the stream, as today.
2. From OpenRouter, by the reply's id (`GET /api/v1/generation`, `total_cost`): three tries, 2 s apart, because the record may appear late.
3. If still unknown: the amount held when our own deadline cut the reply; 0 when anything else did. The person can cause the first, not the second.

`credit_settle` is tried three times, 1 s apart. It is safe to repeat: a settled call ignores a second settle. The retry stays in `settle` and not in the shared database call, because repeating `credit_hold` would hold twice.

### Refunds and disputes: read Stripe's state, not the event (4, 6)
Fixing the dispute amount alone is not enough. Refunds and disputes are counted apart by Stripe, so half refunded after half lost in a dispute would take back only half.
- Both events only say "look at this charge". One function, `takeBack(charge)`, reads the charge and, when it is disputed, its disputes. It then calls `credit_reverse` with the total returned: refunds plus lost disputes.
- The order and number of events stop mattering.
- `_lib.mjs` gets one `stripe(path, params)` helper. `credits.mjs` uses it for Checkout, so the key, API version and error handling have one home.
- Checkout marks its payments `app: synnous`; Stripe copies the mark to the charge. A refund with no known purchase is answered "try again" when it has the mark, and "ok" when it does not. The mark is never used to skip a known purchase, so losing it cannot lose a refund.
- A separate Stripe account for Synnous is then optional.

### The reference in the ledger (5)
`credit_reverse` builds `ref` from the payment and the total taken back so far. That total only grows, so no two rows can share it. The parameter `p_refunded` becomes `p_returned`.

### Tests
- **`tests/credits.test.mjs`:**
  - deadline cut: price found by id; not found, so the hold is charged
  - another break with no price: 0
  - settle failing twice, then working; hold never repeated
  - a slow sign-in check shortens the stream
  - part refund and part dispute in both orders; a won dispute; an unknown charge with and without the mark
- **`tests/credits-sql.sh`** (new): the database rules in a throwaway Postgres 17 in Docker, also run by GitHub.
  - two holds at the same moment, a repeated purchase, a repeated settle
  - refunds that grow, and the 1-cent case of finding 5
  - a deleted account; another person's rows; a signed-in person calling the four functions
  - the functions belong to a role like Supabase's own (not a superuser, but allowed past row rules)
- **Live, as a tester, after deploy:** a refund with a test card, and one call cut by the deadline, to see whether OpenRouter gives a price for it.

### Order
1. SQL and its test (5).
2. `_lib.mjs`, then `stripe.mjs` and `credits.mjs` (4, 6).
3. `chat.mjs` (1, 2, 3).
4. All tests, `map/architecture.md`, `tests/CONTEXT.md`, outcomes in the table above.

### Accepted limits
- If OpenRouter has no price for a cut reply, the hold may be less than the real cost. The key's daily limit still caps the loss.
- A dispute lost and later won on appeal does not return the credits by itself; the owner adds a `correction` row.
- If the database stays down for the whole settle, that call is free.

# Review: credit packs, step B (page)

Review of the uncommitted step B code by a separate agent that read the code and ran the tests, without a browser. No high finding.
Its list of what it checked and found right: the other providers' requests, where the sign-in token goes, no injected HTML or open redirect, who sees credits, codes and units shared with the server, the live site before the SQL and the secrets, the Greek texts.

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 1 | medium | `modals.js` (`askCredits`) | "5,500 credits added" is told once, even while Settings is closed, so a buyer whose sign-in was slow, or who closed Settings or reloaded, never sees it. | fixed |
| 2 | medium | `credits.js` (`arrived`) | Arrival is guessed from the balance. Credits spent before the next read can leave "being confirmed" on for the life of the tab; a second purchase replaces the first one's record. | fixed |
| 3 | medium | `modals.js` (`buyCredits`) | Buying after "not enough credits" leaves the page without asking: the question and the answers so far are lost. | fixed |
| 4 | medium | `api.js` (`openaiStream`) | A call cut in transit is still charged by the server, but the line under the result neither counts it nor says "at least". | fixed |
| 5 | medium | `modals.js` (`renderCredits`) | Delete account warns of lost credits only when the balance is known. | fixed |
| 6 | low | `modals.js` (`askCredits`) | Right after a stopped run the balance shown is too high: its calls are not settled yet. | fixed |
| 7 | low | `modals.js` (`buying`) | Pressing Stop while Stripe's page loads leaves the pack buttons disabled until a reload. | fixed |
| 8 | low | `modals.js` (`renderCredits`) | Each redraw rebuilds the pack buttons, so a keyboard user loses focus. | fixed |
| 9 | low | `credits.js` | The purchase record is not tied to a person: the next one to sign in on the tab may be told of it. | fixed |
| 10 | low | `modals.js` (`showPurchase`) | Back from Stripe in another tab, or with storage blocked, nothing is said while the payment is confirmed. | fixed |
| 11 | low | `modals.js` (`renderAccount`) | "Use the settings saved on this browser" is offered to a person who uses credits, and can switch them to a key of their own. | fixed |
| 12 | low | `engine.js` (`classifyHttpError`) | A 413 from the other providers now shows our own text in place of the provider's. | fixed |

## Fixes (all approved)
- **1, 2, 9, 10, one cause:** the page reads the purchases themselves (`credit_ledger`, its own person's rows) in place of guessing from the balance. `buy()` notes the person and the newest purchase; a later one has arrived. It is told only while Settings is open, and after an hour nothing more is said.
- **3:** the question, its mode and its sources are kept in the tab through the payment and put back. Leaving a failed run asks first, since its answers are lost.
- **4, 6:** `GET /api/credits` says whether some calls are not charged yet (`settling`). The page then says so and reads the balance again until they are; also after a stopped run and after a call whose price never came, which now counts as "at least".
- **5:** with the balance unknown, "Any unused credits will be lost."
- **7:** the pack buttons come back after 10 seconds on the page. **8:** they are redrawn only for other packs or another language, and are never disabled, only marked so. **11, 12:** as found.

## Accessibility check
Settings, the question screen, a result and an error, measured in the browser in both themes: every control has a name, text contrast is at least 4.5:1, no id is used twice. Not checked with a screen reader. Fixed:
- The packs had a name only for screen readers; "Buy credits" is now a visible label.
- Cancel in Delete account hid itself with the focus on it; the focus goes back to Delete account (it was so before this change).

## Accepted limits
- The warning of finding 5 shows only while credits are the chosen provider: before step C it would tell everyone about credits. Step C extends it to any failed read.
- Back from Stripe without the tab's record, the newest purchase of the last 15 minutes is taken for this one.

## To try live, as a tester
- That sessionStorage survives the trip to Stripe's page and back: the purchase messages rest on it.

# Review: step C, the part before opening

## What was built
- `terms.html`: terms and refund policy, English and Greek, linked from the footer and beside the packs. Buying says it accepts them.
- `privacy.html`: a section on credits (the way through our server, what is stored, what Stripe gets, the question that waits in the tab), and what stays after an account is deleted. The promise "never through a server of ours" now holds for a key of one's own.
- Manage account: the note on Download my data names credits only to a person who is offered them. Delete account warns anyone whose balance was not read.
- `GET /api/credits`: before opening, a site without all four secrets answers that nothing is offered. Without this, the warning above would show to every signed-in person today.
- `README.md`: credits as a provider, what the server keeps, how to set them up on another copy.

The texts say "where your account is offered them", so they are true before opening and after it. They can go live first, and must: Stripe looks for terms, a refund policy and a contact on the site before it approves an account.

## Choices in the terms for the owner to confirm
| Choice | Written as |
|---|---|
| Refunds | Within 14 days, for any reason, for the unused part of a pack. The EU gives this right for services. Stripe may still refund in full within 60 days by its own rules. |
| Credits taken by our fault | Given back or refunded at any time |
| If credits are ever ended | Notice first, and a refund of what was bought and not used |
| Age to buy | 18 |
| Law | Greek |
| Contact | hello@polytonik.co, the address on polytonik.co |

## Missing before opening
- The seller's legal name, address and tax number in `terms.html`: polytonik.co does not publish them.
- A lawyer's reading. These are plain drafts, not legal advice.
- Stripe approved and live, the four live secrets, a tester's purchase and refund in a Stripe sandbox before that (Stripe does not allow testing in live mode with a real card), then `CREDITS_OPEN`.
- In Stripe, Checkout settings: the addresses of `terms.html` and `privacy.html`.
- In Stripe, Managed Payments settings: refund requests are approved without asking the seller by default, used credits too. Turn that off, and answer requests within 48 hours.
- A Stripe key that may only write Checkout Sessions and read charges and disputes, in place of a full-access key.

## Checked
- Both test suites. Browser, mock mode, 375px and 1100px: the notes with the balance unread, closed and open; the packs with their links; both pages without sideways scroll.
- Against Stripe's own guidance (its plugin's best practices, the go-live checklist, the fields Managed Payments refuses): no change to the code is needed. Not run: Stripe's planner, which needs the owner's sign-in.
