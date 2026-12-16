# Review: dark theme and theme toggle (change 16)

Built together with changes 15 and 17 (same files). The owner accepted every finding as it stands.

## What was built
- `style.css`: the 14 palette tokens as `light-dark(<light>, <dark>)` with the planned values; `--backdrop` darker in dark; `color-scheme: light dark` on `:root`, pinned by `:root[data-theme]`; print forced light (and the logo filter off). The toggle shows the moon in light and the sun in dark, following the device when nothing is saved.
- `theme.js` (new): sets the saved `data-theme` before the first paint. `config.js` moved into `<head>` with it, so the key has one home (`CONFIG.STORAGE.theme`).
- `app.js`: `currentTheme()`, `updateThemeToggle()` (name follows theme and language), `initThemeToggle()` (switch, save, follow device changes); `cssVar()` resolves `light-dark()` to `#rrggbb` (the chart appends an alpha byte); the Insight Map redraws on a switch.
- `index.html`: the toggle (two stroke icons, no text), two `theme-color` metas. `i18n.js`: `theme_to_dark`, `theme_to_light`.
- Tests: `STORAGE.theme`; every themed token has two `#rrggbb` values; `config.js`, then `theme.js`, then the stylesheet; the logo test reads the light value.
- `map/design.md` (themes), `map/architecture.md` (load order).

## Checks run
- Tests pass. Inspect (its Chrome follows the OS, which is dark here, so it measured the dark theme): 0 FAIL, 0 WARN at 1440, 768 and 390.
- Browser: device dark, nothing saved: opens dark, the toggle reads "Switch to light theme". Click: light, saved, name flips; the sheets, the primary button and the logo switch (the logo is inverted in dark). A mock debate to the verdict: the chart line is `#6ea8fe` in dark and `#1d5fbf` after the switch (redrawn). Greek at 375px in dark and the About dialog in dark, by screenshot.
- Contrast (dark): text 14.7:1 on sheets, muted 6.2:1, `--now` 7.2:1, `--negative` 6.9:1, `--positive` 8.2:1, `--control` 3.3:1.

## Where the build differs from the plan
1. **`config.js` now loads in `<head>`**, so `theme.js` reads `CONFIG.STORAGE.theme` instead of repeating the key.
2. **The logo is inverted in dark** (`filter: invert(1)`): `logo.svg` is an `<img>` and was near-black on the dark ground. Not in the plan.
3. **Below 400px the "Synapse" word in the header hides** (the logo stays and keeps the button's name): with the fourth icon the header was 363px wide at 320px. Not in the plan.

## Findings
| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 1 | Minor | Toggle | Once a theme is picked there is no way back to "follow the device" short of clearing site data (out of scope in the plan). | skipped: accepted by the owner. |
| 2 | Minor | Checks | The light theme was not re-measured by the inspector after this change (its Chrome rendered dark); light colours are unchanged values, and the light screens were checked by eye in the mock run.  | skipped: accepted by the owner. |
