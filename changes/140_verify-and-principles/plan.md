---
status: done   # planned | approved | done
commits: [3a913a3]
---

# A verify skill, product principles and a threat model

## Goal
Claude can check its own work in the running app, and decides product and security questions the way the owner does, without asking each time. Several sessions can work in their own worktrees at once.

## Scope
- `.claude/skills/verify/` (new): `SKILL.md`, the steps; `sweep.js`, 13 checks in the page against mocked models.
- `map/product.md` (new): the principles, each with the change that decided it.
- `map/security.md` (new): what is protected, from whom, the rules, and the risks accepted.
- `CLAUDE.md`, `map/CONTEXT.md`: point at them.
- `.gitattributes`: LF for every text file. A new worktree on Windows got CRLF, and 9 engine tests failed in it.
- `.vercelignore`: `.claude/` stays off the site.
- Behaviour that changes: none in the app.

## Decisions for the owner
| # | Question | As drafted |
|---|---|---|
| A | Are the 11 principles yours, in these words? | Taken from past plans and the README |
| B | Is the order of what matters right, and are the accepted risks accepted? | Money, keys, saved inquiries, session |

## How it is checked
- `node tests/engine.test.js`, `node tests/credits.test.mjs` and `bash tests/credits-sql.sh` in a new worktree.
- The sweep passes on the app as it is, and fails on Decide when Decide is broken on purpose.

## Out of scope
- Scheduled maintenance and automatic review of pull requests.
