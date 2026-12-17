---
status: done   # planned | approved | done
commits: [7ca28bf]
---

# Self-hosted Commissioner font

## Goal
No third-party stylesheet holds up the first paint: the Google Fonts CSS request is gone and Commissioner is served from the site. From the code and performance audit, finding LI-01; the owner chose "Fix the Google Fonts render-blocking finding".

## Scope
- `fonts/`: Google Fonts' variable woff2 files (weights 400-600) for the Greek, Latin and Latin-ext subsets (81 KB), and the SIL Open Font License (`OFL.txt`, from google/fonts).
- `style.css`: three `@font-face` rules at the top of the `app` layer, with Google's `unicode-range` per subset and `font-display: swap`.
- `index.html`: the two preconnects and the stylesheet link replaced by a preload of the Latin file.
- `vercel.json`: `style-src` drops `fonts.googleapis.com`; `font-src` is `'self'`.
- `map/design.md`: the Fonts line.

## Not in scope
Cyrillic and Vietnamese subsets (the interface is English and Greek; such text falls back to `system-ui`, as polytonic Greek already did).

## Check
Tests; the page under the site's CSP (a temporary copy of `index.html` with the policy as a meta tag) in English and Greek: which font files load, from where, console errors; inspect and lint.
