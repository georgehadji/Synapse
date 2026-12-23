---
status: done  # planned | approved | done
commits: [b7e9929]
---

# The app keeps the landing page's promise

Found on 2026-12-23 in a design audit of every screen, at 1440 and 390 pixels.

## Goal
Who comes for three AIs and a verdict finds them: the same mode, the same ballots, the answer first.

## Scope
| # | Gap, as found | Change |
|---|---|---|
| 1 | The landing page shows Decide, but its buttons open the app in Refine; only the question typed at the end opens Decide | every way in from the landing page opens Decide, where the provider can run it. The app's own default stays Refine |
| 2 | On the verdict the page title is larger than the recommendation, and two buttons stand above it | the recommendation is the largest text; Copy and Export PDF close the sheet |
| 3 | The ballots A, B and C become an 8 pixel dot in the app | a small ballot with its letter on the proposals, the scores and the ranking |
| 4 | "Eight calls, one verdict" paints its stages in the colours of the ballots, which they are not | neutral stages, blue for the verdict; its name on one line |
| 5 | "$0" and the ballot beside it, marked with a letter like an E, read as "$0E" | the ballot goes, with its picture and credit |
| 6 | Privacy and Terms open in English from the Greek page and the Greek app | the links go to the Greek text of the same page |
| 7 | The same models are a jury and a council; Settings says everything works "as before"; About opens with a vague line | council everywhere; what you can do without an account; the line of the first screen |

## How it is checked
Tests for 1, 3, 6 and 7. Then Chrome with mock models: both landing pages, the way into the app, the verdict in both themes and on a phone. The app pictures of the landing page that show the verdict, the proposals or the scores are taken again.
