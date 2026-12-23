---
status: done  # planned | approved | done
commits: [4e218b8]
---

# Visits are counted, without cookies and without the addresses' secrets

The owner, on 2026-12-23: how do I keep statistics of the users? What is saved in accounts can already be counted in Supabase. Visits are counted nowhere.

## Goal
The owner sees how many people come, to which page, from where and on what device. Nobody can be followed, no question is seen, and the privacy page says what is true.

## Means
Vercel Web Analytics. Vercel already serves every file of the site, so no new company sees the visitors and no new site is allowed to run a script. It is free on the Hobby plan up to 50,000 page views a month; past that it stops counting and costs nothing.

What it records for a view, by its documentation: time, address of the page, the site the visitor came from, country, region and city, system, browser, device type. It sets no cookie; a visitor is a hash made from the request, dropped after 24 hours.

Not chosen: Google Analytics (cookies, a consent banner, another company's script beside the person's API key); a counter of our own (a table, an endpoint and its abuse to look after).

## Scope
| # | Part | Change |
|---|---|---|
| 1 | `stats.js`, new | sets what may be sent before the script runs: the address loses its query and hash; nothing is sent when the browser asks not to be tracked (Global Privacy Control, Do Not Track) |
| 2 | `index.html`, `welcome.html`, `welcome-el.html` | load `stats.js`, then Vercel's `/_vercel/insights/script.js` with `defer` |
| 3 | `vercel.json` | the landing pages may connect to our own site (`connect-src 'self'`); the app may already. Nothing else opens |
| 4 | `privacy.html`, both languages | "we use no analytics" goes; in its place what is counted, by whom, without cookies, and how to refuse. The date changes |
| 5 | `privacy.html`, both languages | jsDelivr leaves the list of companies: the chart library has been our own file since change 134 |

## Design
- Why the address is cut: a sign-in returns to the app with a one-time code in the address, and a payment with its outcome. The script would send the whole address. The path alone goes; tags such as `utm_source` are lost with the rest, and the site a visitor came from still shows.
- `privacy.html` and `terms.html` stay uncounted.
- The script stores nothing on the device unless a page names its users to it. Ours never does; a test forbids the call.
- Vercel's file is not in the repository, so on a local server it is missing: the page works on without it.

## Order of release
1. The owner turns it on: Vercel, project `synapse`, Analytics, Enable. Nothing is counted yet, because no page loads the script.
2. The commit goes out. The counting and the new privacy text start in the same release.
3. The owner opens the site once and looks for the visit in the Analytics tab.

## How it is checked
Tests first: the address loses query and hash; nothing is sent with either signal; `stats.js` stands before the script on the three pages and nowhere else; the policy opens to our own site only; both languages of the privacy page say the same. In Chrome with the real headers and Vercel's published script: what leaves the page on a plain visit, on a return from sign-in, on a return from payment and with each signal; no refusal by the policy.

## Limits
- It counts visits, not actions: how many asked a question is a custom event, which the Hobby plan does not have. For people with an account Supabase has that number.
- Blockers stop it, so it shows fewer visits than there are.
- Whether this needs anything more under Greek and EU law is for the owner's lawyer; the plan only makes the page say what happens.

## Files
`stats.js`, `index.html`, `welcome.html`, `welcome-el.html`, `vercel.json`, `privacy.html`, `tests/engine.test.js`, `map/architecture.md`.
