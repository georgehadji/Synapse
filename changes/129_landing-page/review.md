# Review: A landing page

Review of steps A and B, before the commit. Outcome is filled in after the fixes: `fixed`, `skipped` (with the reason) or `no_change_needed`.

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 1 | Low | `welcome.html`, "What comes back" | On a phone the screenshot stands below all three choices, so a tap on the first one changes something further down | open |
| 2 | Low | `index.html` | Nothing in the app links to the landing page; it is reached by its address only | fixed in change 132: a link in About |
| 3 | Low | `privacy.html` | It says that a question waits in the tab during a payment, but not that one typed on the landing page does, until the app opens | open |

Not checked: a real phone, Safari, Firefox.

## Step C, the Greek page (2026-12-23)

| Check, in Chrome | Result |
|---|---|
| 11 screen sizes, both pages | ok |
| 19 phone checks by touch and keyboard, on `welcome-el.html` | 19 of 19 |
| Entering the app from the Greek page | Greek, once; a language picked in the app afterwards stays |
| Entering it from the English page | English |
| "Να" and the typed words | "Να δεχτώ τη δουλειά στη Λισαβόνα;", in Decide, not sent |
| The language link; About in each language | each leads to the right page |

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 4 | High | `tests/engine.test.js` | The line that fails the run stood above the landing page's tests, so since change 129 one of them could fail and the run still pass, here and on GitHub. None had failed | fixed: the result is given when the process exits |
| 5 | Medium | `welcome.js` | It wrote the app's language key itself; only `store.js`, `theme.js` and `i18n.js` may | fixed: the tab's storage carries it, the app saves it |
| 6 | Medium | `welcome.css` | The Greek title took four lines on a phone | fixed: a size of its own (`--headline`) |
| 7 | Low | `refine.js` | The Greek app writes a grade as "9.2/10" but a jury's score as "8,8/10"; the picture of Refine showed it | fixed: Refine uses Decide's `juryScoreText()`; both Greek pictures of it taken again |

Not checked: a real phone, Safari, Firefox; no second reader has read the Greek. Its wording was revised once after this check (17 places), with the same numbers, names and links.
