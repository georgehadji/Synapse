# Review: Visits are counted, without cookies and without the addresses' secrets

Review of the working tree on 2026-12-23, before the commit. Browser: Chrome, with the headers of `vercel.json` and a copy of the script Vercel publishes (0.1.3), its requests caught by a local server.

| Check | Result |
|---|---|
| App, plain visit | one request to our own site: the page's address, the script's version, an empty referrer |
| App, back from sign-in (`?code=`, `#access_token=`) and from payment (`?credits=done`) | the address leaves as `/`; the code never does |
| Both landing pages, one with `?utm_source=` | the page alone |
| `privacy.html` | nothing is sent |
| Global Privacy Control on | nothing is sent |
| Cookies and storage | none written |
| The policy, with Trusted Types | no refusal, console clean |
| Vercel's script missing (a local server) | the app starts and works; a 404 in the console |
| The privacy text, English and Greek, 900 and 390px, light and dark | reads whole |
| Both suites | pass |

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 1 | Low | two older tests | They took every script and link of a page for a file of the repository | fixed: an address on Vercel's own path is left out |
| 2 | Low | `privacy.html` | "an address" promised too much: the site a visitor came from is recorded as the browser gives it | fixed: "the page's address" |

Do Not Track is checked by the test of `stats.js`, not in the browser.

Not checked: the script as Vercel serves it on the site, and the numbers in the dashboard; both exist only after the owner enables it and a release. Safari, Firefox and a real phone.
