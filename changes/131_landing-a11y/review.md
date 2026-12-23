# Review: Six accessibility repairs on the landing page

Measured in Chrome before the commit, with the response headers of `vercel.json`.

| Check | Before | After |
|---|---|---|
| Name of the second answer | "Test it at a market for six months." | "B Test it at a market for six months." |
| Parts that hold the focus while hidden, over the whole Tab order | 1 | 0 |
| The title with wider letter spacing, on 390px | 514px, cut | wraps, nothing cut |
| Mark on the chosen row against its ground | 1.29:1 (tone only) | 5.9:1 (blue edge) |
| Name of a question; of a choice | with "+"; the whole paragraph | the question; "A verdict", the rest as its description |
| Description of "Should I" | none | the note under it |
| 11 screen sizes; phone checks | ok; 19 of 19 | ok; 19 of 19 |

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 1 | Low | `welcome.css`, `--display` | Once its lines could wrap, the title took three lines at 320px, a hair too wide | fixed: 13vw instead of 13.2vw |

Not checked: a real screen reader, Safari, Firefox.
