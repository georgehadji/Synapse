---
status: done   # planned | approved | done
commits: [4244109]
---

# The low-severity notes of the code and performance audit

## Goal
Clear the six low notes of the code and performance audit (`/code-perf-review`). Five are fixed. The sixth (deeper debate resends the whole transcript) is kept, for the reasons under Out of scope. The owner asked: "Fix the low-severity notes from the audit".

## Scope
1. **An OpenAI key saved under OpenRouter** (`modals.js`, key save): a key starting `sk-` but not `sk-or-` is an OpenAI key. Saving it while another provider is selected switches to OpenAI first and says so, as `sk-or-` and `freellmapi-` keys already do. The key is never sent to the wrong service.
2. **`script-src` allows all of jsDelivr** (`vercel.json`): narrowed from `https://cdn.jsdelivr.net` to the one file, `https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.js`. The CSP test checks the full URL, not only the origin.
3. **Chart.js loads on every visit** (`index.html`, `config.js`, `debate.js`): the `<script>` tag is removed. `createInsightChart()` loads the file the first time a verdict is drawn, with the same SRI hash. The URL and hash live once, in `CONFIG.CHART`. A visit that never reaches a verdict downloads nothing from the CDN. If the file cannot load, the verdict shows without the chart, as it does today when `Chart` is undefined. The PDF export and the theme redraw keep using the chart once it exists.
4. **A reflow per text event** (`debate.js` `renderDebate()`): whether to follow the text is tracked by a `scroll` listener on the arena instead of a layout read before every write. The scroll to the bottom happens at most once per frame (`requestAnimationFrame`). The behaviour does not change: the text is followed only while the reader is at the bottom.
5. **No cost total for a run** (`api.js`, `app.js`, each mode's result, `i18n.js`): each request that reports a cost (OpenRouter's `usage.cost`, and jev) adds it to the running run. The cost is passed as a `synapse:usage` event, so `api.js` does not touch app state. The result of Decision (the verdict, and the dialogue after it), Brainstorm and Critique shows one line: "This run cost $0.0123 on OpenRouter." If a request reported no cost, the line says "at least". OpenAI reports tokens but no price, so nothing is shown for OpenAI: an estimate from a price table would go stale.
- Docs: `map/architecture.md` (the CDN, the CSP, the cost line).
- Tests: the key-owner rule (it moves into `engine.js` as `keyOwner()`, so it can be tested), the CSP rule for `CONFIG.CHART.src`, and adding up the cost.

## How it is checked
- `node tests/engine.test.js`.
- Browser, mock values:
  - Saving `sk-` + 40 characters under OpenRouter switches to OpenAI.
  - The first page load requests nothing from jsDelivr, and a verdict loads Chart.js once and draws the chart.
  - The chart redraws when the theme changes.
  - The PDF still includes the chart.
  - With the mock's OpenRouter costs, each mode's result shows the cost line in English and Greek.
- Under the production CSP (temporary copy): the chart loads from the narrowed `script-src`, with no console errors.
- Lint and inspect.

## Out of scope
- **Deeper debate resends the whole transcript (O(n²) prompt tokens).** Kept as it is, for three reasons. Each turn needs the debate so far to answer it. The rounds are bounded (`planRounds()`), and prompt caching (`withCacheControl()`) bills the repeated prefix at a fraction. Settings already notes that the mode costs more. Shortening the transcript would change answer quality, which only a paid eval can measure (`evals/CONTEXT.md`). Revisit if the cost lines from item 5 show deeper debate is costly.
- A price table for OpenAI.
