# Review: The app keeps the landing page's promise

Review of the working tree on 2026-12-23, before the commit. Browser: Chrome, with the headers of `vercel.json` and mock models.

| Check | Result |
|---|---|
| A button on the Greek landing page, 1440 and 390px | the app opens in Decide, in Greek, box empty; Privacy and Terms lead to their Greek text; no console error |
| The verdict, light at 1440px, dark at 390px | seen: the recommendation is the largest text, the buttons close the sheet |
| Ballots on proposals, scores and ranking | seen, both themes; a name on two lines stays beside its disc |
| The landing page's stages, results and price | seen at both widths; nothing scrolls sideways |
| 12 app pictures (verdict, proposals, scores) | taken again, looked at |
| Both suites | pass |

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 1 | Low | the audit | It gave the verdict's title as 32px and the recommendation as 20px. The title was 24px; the 32px belong to a heading that is not shown. The order was wrong either way | corrected in the plan's wording |

Not checked: the English landing page on the screen (its markup and pictures are tested to match), Safari and Firefox, a real phone.
