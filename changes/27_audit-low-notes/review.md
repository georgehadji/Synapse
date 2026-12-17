# Review: The low-severity notes of the code and performance audit

Review of the uncommitted change 27. Outcome is filled in after the owner's choice: `fixed`, `skipped` (with the reason) or `no_change_needed`.

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 1 | Minor | `i18n.js` `notice_switched_provider` | The new OpenAI switch made the English notice read "That is a OpenAI key". | fixed: "That key belongs to {provider}, so the provider is now {provider}." |
| 2 | Minor | `map/architecture.md` | The dependency line still named Google Fonts, which change 23 removed. | fixed with this change |
| 3 | Minor | Cost line | "at least" also counts a billed request that reported no price, which on OpenRouter should not happen. A request that fails after streaming some text is not counted, although a provider may bill it. | no_change_needed: the line says what was reported, and the per-request console log stays the full record |
| 4 | Minor | Cost line | Shown in the run's language, like the rest of the result. It is not relabelled if the page language changes afterwards. | no_change_needed |
| 5 | Minor | Chart.js | The first verdict now waits for the CDN download before the chart appears; the rest of the verdict shows at once. On a failed download the verdict shows without the chart, and the next verdict tries again. | no_change_needed |
| 6 | Minor | Live providers | The cost reported by real OpenRouter streams was not checked; the mock sends `usage.cost` as OpenRouter documents it. | open: seen only with mock values |

Checks:
- `node tests/engine.test.js`: all passed. New tests cover `keyOwner()`, `formatCost()`, and the CSP: `script-src` is `'self'` plus `CONFIG.CHART.src`, the file is pinned by hash, and no script tag loads from another site.
- Browser, mock values:
  - Lazy Chart.js:
    - The first page load requested nothing from jsDelivr, and `Chart` was undefined.
    - A verdict loaded Chart.js once and drew the chart.
    - The theme toggle redrew it, and its PNG for the PDF was produced.
    - Three runs in different modes made one CDN request in total.
  - Cost line on OpenRouter (mock cost 0.0012 per request):
    - Decision showed $0.0024, and $0.0036 after one Socratic turn.
    - Brainstorm showed $0.0060, and Critique in Greek $0.0048.
    - A billed request without a price turned the line into "at least".
    - OpenAI (tokens, no price) showed no line.
  - Scroll: the arena followed the stream, stayed put when the reader scrolled up, and followed again at the bottom.
  - Key: an `sk-proj-` key saved under OpenRouter switched to OpenAI. The OpenRouter key was untouched, and a notice was shown.
  - No console errors.
- Under the production CSP (temporary copy, deleted): the chart loaded from the narrowed `script-src`, the cost line showed, and a script from another jsDelivr path was blocked (`script-src-elem`).
- Lint (`--app`): 0 FAIL, 11 WARN, as before. Inspect: 0 FAIL, 0 WARN.
