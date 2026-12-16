---
status: done  # planned | approved | done
commits: [64af678]
---

# Security headers and link previews

## Goal
The page the user's API key lives in runs only code it was built with, talks only to the chosen provider, and cannot be framed or sniffed. A link to Synapse shared in chat or social apps shows a proper card: title, one plain sentence and a picture.

## Facts found (before)
- No `vercel.json`: Vercel sends no Content-Security-Policy, no frame, referrer or permissions policy.
- The key sits in `localStorage`, so any script that runs on the page can read it. Today nothing injects one: no inline `<script>`, model text goes in through `textContent` or `escapeHtml()`, Chart.js is pinned by SRI hash. A policy makes that a rule the browser enforces, not a habit.
- The deploy serves the whole repo: `changes/`, `map/`, `tests/`, `evals/`, `_archive/`, `CLAUDE.md` are public. `api key.txt` is git-ignored, so it is not deployed.
- `og:image` is `logo.svg`, a relative SVG: Facebook, LinkedIn, X, WhatsApp, Slack and Viber need an absolute PNG or JPEG. No `og:url`, `og:site_name`, `og:locale`, `description` or `twitter:image`; `twitter:card` is the small `summary`.

## Scope
- **`vercel.json` (new):** headers for every path.
  - `Content-Security-Policy`: `default-src 'none'; script-src 'self' https://cdn.jsdelivr.net; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: blob:; connect-src https://api.openai.com https://openrouter.ai; manifest-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; object-src 'none'; upgrade-insecure-requests`. `'unsafe-inline'` is for styles only: the PDF window is written with inline styles and inherits the page's policy. Scripts stay strict.
  - `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY` (older browsers), `Referrer-Policy: no-referrer`, `Permissions-Policy` turning off camera, microphone, geolocation, payment, USB and the rest, `Cross-Origin-Opener-Policy: same-origin`, `Cross-Origin-Resource-Policy: same-origin`.
- **`.vercelignore` (new):** keep `changes/`, `map/`, `tests/`, `evals/`, `_archive/`, `*.md` and `.github/` out of the deploy. Only the app's own files are served.
- **`index.html` head:** `<title>Synapse: a council of thinkers for your dilemma</title>`, `meta description`, `link rel="canonical"`, `meta name="theme-color"` (`--ground`), and the card: `og:url`, `og:site_name`, `og:title`, `og:description`, `og:type`, `og:locale` `en_US` with `og:locale:alternate` `el_GR`, `og:image` (absolute), `og:image:width` 1200, `og:image:height` 630, `og:image:alt`; `twitter:card` `summary_large_image`, `twitter:title`, `twitter:description`, `twitter:image`. The description says what the app does in plain words: "Describe a dilemma, choose a council of historical thinkers, and watch them debate it to a verdict." The absolute URL is `https://synapse-beryl-nine.vercel.app/`; crawlers do not run scripts, so it lives in the HTML, not in `CONFIG`.
- **`og-image.png` (new, 1200×630):** the ledger look: stone ground, the logo, "Synapse" and the description line in Commissioner, one blue `--now` rule. Drawn as a scratch HTML page and saved with headless Chrome; the scratch page is not committed.
- **`tests/engine.test.js`:**
  - `vercel.json` parses; its CSP `connect-src` holds the origin of every `CONFIG.PROVIDERS[*].endpoint`, and `script-src` the Chart.js host, so adding a provider without updating the policy fails a test.
  - `index.html` has no inline `<script>` and no `on*=` attribute (the policy would block them).
  - `og:image` and `twitter:image` are absolute `https` URLs to `og-image.png`; the file is a PNG of 1200×630 (read from its header).
- **`map/architecture.md`:** a line on the headers (where they live, what the CSP allows and why) and the link card. **`tests/CONTEXT.md`:** the local server sends no headers, so the policy is checked as below.

## Also in this change (asked before it)
- The question box was sized to fill half the screen (423px at 846px tall). It now starts at `8rem`, grows with the text (`field-sizing: content`) up to `50dvh`, and the question form sits in the middle of the screen (`justify-content: safe center`). Inspector: 0 FAIL, 0 WARN. Already built, not committed.

## How it is checked
- `node tests/engine.test.js`.
- Mock run locally with the same policy put in a `<meta http-equiv>` in a scratch copy of `index.html` (all of it except `frame-ancestors`, which a meta tag cannot set): a full debate, the verdict chart, the PDF window, the Socratic dialogue, Settings and both languages, with no CSP errors in the console.
- After the push: `curl -I` on the live site shows every header; `/CLAUDE.md` and `/changes/` return 404; the card checked with a link-preview inspector (opengraph.xyz or the platforms' own debuggers) by the owner, since those need a login.

## Out of scope
- Keeping the key out of `localStorage` (a "remember key" switch using `sessionStorage`): it changes how the app behaves every visit; a later change if the owner wants it.
- Trusted Types (`require-trusted-types-for 'script'`): the PDF export writes its window with `document.write`, which Trusted Types blocks; it needs the PDF rebuilt first.
- Self-hosting the font and Chart.js (would drop two outside hosts from the policy).
- A Greek link card: one card per URL; Greek would need its own URL.
