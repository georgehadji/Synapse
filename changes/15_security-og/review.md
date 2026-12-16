# Review: security headers and link previews (change 15)

Built together with changes 16 and 17 (same files). The owner accepted every finding as it stands.

## What was built
- `vercel.json`: the planned headers on every path. CSP: `default-src 'none'`, scripts from the site and jsDelivr only, connections to `api.openai.com` and `openrouter.ai` only, inline styles allowed (the PDF window), fonts from Google, images from the site plus `data:`/`blob:`, no framing, no `<base>`, no forms, no plugins, HTTPS upgrade. HSTS (2 years, subdomains, preload), `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, a Permissions-Policy that turns off sensors, camera, microphone, payment, USB and the rest, COOP and CORP `same-origin`.
- `.vercelignore`: `changes/`, `map/`, `tests/`, `evals/`, `_archive/`, `.github/`, `.taste-skill/`, `*.md` and `api key.txt` are not deployed.
- `index.html` head: title "Synapse: a council of thinkers for your dilemma", description, canonical, the full Open Graph and X card with absolute URLs, `og-image.png` (1200x630, drawn from a scratch page with headless Chrome).
- Tests: the CSP's `connect-src` holds every provider's origin, `script-src` every external script's origin and nothing `unsafe`; no inline `<script>`, no `on*=`; the core headers exist; `.vercelignore` drops `changes/`; the card images are absolute and the PNG is 1200x630.
- `map/architecture.md` (deploy paragraph; also the stale "Inter, Playfair Display" font note corrected to Commissioner), `tests/CONTEXT.md` (how to check the CSP locally).
- Also in this commit: the question box sized to the question (asked before the plan).

## Checks run
- `node tests/engine.test.js`: all passed.
- Local run under the policy (a temporary copy of `index.html` with the CSP as `<meta>`, mock as a `<script>`, deleted after): 25 thinker cards, full mock debate to the verdict, chart drawn, Commissioner loaded, theme switch, Settings opened, EN/GR; no CSP violation in the console.
- taste-skill inspect: 0 FAIL, 0 WARN; lint: 0 FAIL (warnings in change 17's review).

## Where the build differs from the plan
1. `og:image:type` added; `theme-color` comes from change 16 (two `media` metas), not one.
2. `.vercelignore` also lists `.taste-skill/` and `api key.txt` (belt and braces: git-ignored already).

## Findings
| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 1 | Medium | PDF export under the policy | Not opened: the browser pane blocks pop-ups from automated clicks. The window is `about:blank` and inherits the policy; it uses inline styles (allowed), the logo by same-site URL and the chart as `data:` (allowed), and runs no script of its own. Expected to work; unchecked. | skipped: accepted by the owner. |
| 2 | Medium | Live headers | Vercel applies `vercel.json` only on deploy. After the push: `curl -I` on the site, `/CLAUDE.md` and `/changes/` should 404, and the card should be checked in a link-preview tool.  | skipped: accepted by the owner. |
| 3 | Minor | `index.html` | The production URL is written five times in the head (canonical, `og:url`, two images, and through them the tests). A custom domain means changing them together. | skipped: accepted by the owner. |
| 4 | Minor | Permissions-Policy | Some browsers log "Unrecognized feature" for names they do not know (`xr-spatial-tracking`, `publickey-credentials-get`). Harmless.  | skipped: accepted by the owner. |
