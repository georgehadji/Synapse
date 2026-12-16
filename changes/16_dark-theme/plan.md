---
status: done  # planned | approved | done
commits: [64af678]
---

# Dark theme and theme toggle

## Goal
Synapse follows the device's light or dark setting on the first visit. A sun/moon button in the header switches between them, and the choice is remembered on the next visit.

## Facts found (before)
- Every colour in `style.css` outside `:root` and the print layer is a token: no hard-coded hex in components. A dark theme is a second set of token values, not a restyle.
- `:root` says `color-scheme: light`, so native controls (selects, scrollbars) are always light.
- The verdict chart reads its colours once, from `cssVar()`, when it is drawn (`app.js` ~872).
- `logo.svg` (the favicon) has fixed near-black stops; a test ties them to the light `--accent`.
- The header holds EN|GR, Settings (gear) and About (info), each a `header-link` with a 20px stroke icon.

## Design
The ledger, at night: one ink, one hue, no glow or gradients. Surfaces step up in lightness the way they step down in the light theme.

| Token | Light (now) | Dark |
|---|---|---|
| `--ground` | `#f4f3f1` | `#111111` |
| `--surface` | `#ffffff` | `#1a1a1a` |
| `--raised` | `#eeeeee` | `#262626` |
| `--border` | `#e6e6e6` | `#2e2e2e` |
| `--rule` | `#f0f0f0` | `#222222` |
| `--control` | `#949494` | `#6b6b6b` (3.3:1 on surface) |
| `--text` | `#0a0a0a` | `#ececec` (14.7:1 on surface) |
| `--muted` | `#6b6b6b` | `#9a9a9a` (6.2:1 on surface) |
| `--now` | `#1d5fbf` | `#6ea8fe` (7.2:1) |
| `--negative` | `#c4242a` | `#ff7a73` (6.9:1) |
| `--positive` | `#2e7d32` | `#6cc579` (8.2:1) |
| `--accent` / `--accent-secondary` | `#141414` / `#3a3a3a` | `#ececec` / `#cfcfcf` (the primary button turns light) |
| `--on-accent` | `#ffffff` | `#111111` |

The thinker colours (`--color-N`, oklch L 0.62) read on both grounds and stay as they are. Shadows on the two modals and the tooltip stay; the backdrop darkens.

## Scope
- **`style.css`:**
  - Each themed token is written once with `light-dark(<light>, <dark>)`. `:root` gets `color-scheme: light dark`; `:root[data-theme="light"]` and `:root[data-theme="dark"]` pin one. So the device setting decides until the user picks, and native controls follow.
  - A `.theme-toggle` icon in the header, styled like the other `header-link` icons; the sun shows in dark, the moon in light. The print layer stays light.
- **`theme.js` (new, a few lines):** loaded in `<head>` before `style.css`, without `defer`, so a saved choice is set before the first paint (no light flash on a dark choice). It reads the saved theme and sets `data-theme`. An external file, not an inline script, so change 15's policy (`script-src 'self'`) holds.
- **`app.js`:**
  - The toggle button: flip `data-theme`, save it, update its label.
  - `cssVar()` resolves `light-dark()` to the colour in use (read back through a probe element's computed `color`), so the chart gets real colours.
  - Redraw the verdict chart when the theme changes.
- **`index.html`:** the toggle button in `header-actions`, before Settings: sun and moon stroke icons (`aria-hidden`), an `aria-label` that says what it does ("Switch to dark theme"), and the script tag. Two `meta name="theme-color"` with `media` for the browser bar.
- **`config.js`:** `STORAGE.theme: 'synapse_theme'`. **`i18n.js`:** `theme_to_dark`, `theme_to_light` in EN and GR.
- **`tests/engine.test.js`:** the `STORAGE` test gains `theme`; every `light-dark()` in `style.css` has two values; the toggle has no inner text (its label comes from i18n). The logo test still compares to the light `--accent`.
- **`map/design.md`:** the palette line gains the dark values' rule (one table home: `style.css`), and the toggle. **`map/architecture.md`:** `theme.js` in the load order.

## How it is checked
- `node tests/engine.test.js`; taste-skill lint and inspect (0 FAIL), inspect run in both themes.
- Mock run at 1280 and 375, EN and GR, in each theme: question, selection, debate, verdict (chart colours), Socratic dialogue, Settings and About modals, toast, error notice.
- Device preference emulated dark with no saved choice: the page opens dark. A saved choice wins over it after a reload, with no flash of the other theme.
- Contrast of every text token on `--ground`, `--surface` and `--raised` in the dark theme ≥ 4.5:1, `--control` ≥ 3:1.

## Out of scope
- A third "follow the device" option in the toggle after a choice is made (clearing the saved key does it).
- A dark favicon and a dark link-preview image.
- The PDF export, which stays a light printed page.
