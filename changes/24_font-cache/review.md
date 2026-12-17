# Review: Cache the font files for a year

Review of the uncommitted change 24. Outcome is filled in after the owner's choice: `fixed`, `skipped` (with the reason) or `no_change_needed`.

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 1 | Minor | `fonts/` | `immutable` means a browser never asks again for a year: a font file changed under the same name would not reach returning visitors. | no_change_needed: `map/design.md` and the test name say a changed file needs a new name |
| 2 | Minor | `vercel.json` | The site-wide rule (CSP and the other headers) still applies to `/fonts/`: Vercel applies every matching rule. | no_change_needed |

Checks:
- `node tests/engine.test.js`: all passed; the new test fails without the rule.
- Not checked: the live header, until it is deployed.
