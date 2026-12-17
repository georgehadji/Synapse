---
status: done   # planned | approved | done
commits: [55a87c2]
---

# Cache the font files for a year

## Goal
Return visits use the self-hosted font (change 23) from the browser cache without asking the server first. Vercel served `fonts/` with `max-age=0, must-revalidate`; Google had served the same files for a year. The owner chose "Cache fonts".

## Scope
- `vercel.json`: a second rule, `/fonts/(.*)`, with `Cache-Control: public, max-age=31536000, immutable`.
- `tests/engine.test.js`: every `@font-face` file exists, the Latin preload matches, and the rule is there.
- `map/design.md`: a changed font file needs a new name.

## Check
Tests; after the deploy, `curl -I` on a font file shows the new header.
