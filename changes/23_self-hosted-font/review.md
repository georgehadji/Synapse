# Review: Self-hosted Commissioner font

Review of the uncommitted change 23. Outcome is filled in after the owner's choice: `fixed`, `skipped` (with the reason) or `no_change_needed`.

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 1 | Minor | Measurement | The gain is not measured: no Lighthouse or trace before and after. What changed is structural: the first paint no longer waits for a stylesheet from fonts.googleapis.com, and two third-party connections are gone. | open: run Lighthouse (Mobile, Slow 4G) on the live site after the deploy |
| 2 | Minor | `fonts/` | The files are fixed copies of Google's v24. A later fix to the font will not arrive by itself. | no_change_needed: the font is stable; replace the files by hand if needed |
| 3 | Minor | Subsets | Cyrillic and Vietnamese text now falls back to `system-ui` instead of Commissioner. | no_change_needed: outside the interface's languages |
| 4 | Minor | Privacy | A side gain: visitors' browsers no longer contact Google to load the page. | no_change_needed |

Checks:
- `node tests/engine.test.js`: all passed (the layer test caught `@font-face` outside a layer at first; it now sits in `app`).
- Browser, under the production CSP (temporary meta copy, deleted): Latin loads once (from the preload), Greek loads when the page switches to Greek, Latin-ext is not fetched; no request to Google; weights 400-600 render; no console errors.
- inspect (`--app`): 0 FAIL, 0 WARN. lint (`--app`): 0 FAIL, 11 WARN (as before).
