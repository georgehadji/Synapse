# Review: Six repairs in the landing page's styles

Measured in Chrome before the commit, with the response headers of `vercel.json`.

| Check | Before | After |
|---|---|---|
| Printed pages without text, not scrolled first | 8 of 12 | 0 of 12 |
| Forced colours: the chosen row differs from the others | no | yes |
| Ballots that look chosen after voting A with the pointer on B | 2 | 1 |
| The price button keeps its own transitions | no | yes |
| The page at 390, 768, 1024 and 1440 px | | the same, pixel for pixel |
| 11 screen sizes; phone checks | ok; 19 of 19 | ok; 19 of 19 |

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| | | | none | |

Not checked: real Windows high contrast (emulated only), Safari, Firefox.
