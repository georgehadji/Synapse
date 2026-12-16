---
status: done   # planned | approved | done
commits: [4353a24]
---

# Modern CSS: cascade, colour tokens, focus, viewport

## Goal
`style.css` (2850 lines) uses native CSS where it now replaces a workaround: print rules win by cascade layer instead of 31 `!important`s, colours derive from tokens instead of repeating them, focus stays visible in high-contrast mode, and phone height follows the real viewport. Refactor: the screen looks the same, except where a finding says otherwise.

Browser bar: evergreen, Baseline *Widely available* used freely; anything newer is named below.

## Findings
| # | Area | Now | Change | Visible? |
|---|---|---|---|---|
| 1 | Focus | Every focus ring is a `box-shadow` (`--focus-ring`, 3 rules). Windows High Contrast and other forced-colour modes remove box-shadows, so keyboard users there see no focus at all | A real `outline` (it follows `border-radius` now), `outline-offset` for the dark gap; `--focus-ring` becomes the outline tokens | Ring looks the same; it now survives forced colours |
| 2 | Cascade | No `@layer`. The print block (`@media print`, 108 lines) needs 31 `!important` to beat screen rules | `@layer app, print;` screen rules in `app`, print rules in `print`, which wins without `!important`. `!important` stays only where JS writes the same property inline (`display`, `height`, `overflow`), since inline styles beat layers | No |
| 3 | Colour | `rgba(16, 185, 129, a)` (the accent) written out 11 times, although `--accent` and `--accent-glow` exist; the copy feedback colour `#00ff88` / `rgba(0, 255, 136, .1)` and `rgba(255, 68, 68, .08)` (`--error`) hard-coded; white/black overlays (`rgba(255,255,255,.02…​.3)`, `rgba(0,0,0,.4…​.8)`) repeated in many rules | Alpha versions from tokens with `color-mix(in srgb, var(--accent) 30%, transparent)` (Widely available); a `--success` token for the copy feedback; `--error` mixed for the safety callout. Overlays used three or more times become tokens, one-offs stay | No (same colours) |
| 4 | Viewport | `.app-container { min-height: 100vh }`; modals `max-height: 85vh` / `90vh`. On phones `vh` counts the hidden address bar, so the layout is taller than the screen | `dvh`, with the `vh` line kept before it as a fallback | Phones only: no extra scroll under the address bar |
| 5 | Theme | No `color-scheme` on a dark-only app, so native parts (the Settings select's option list, autofill) render light | `color-scheme: dark` on `:root` | Yes: native popups and controls turn dark |
| 6 | Layout | Both modals: `position: fixed; top/left: 50%; transform: translate(-50%, -50%); width/height: 100%`; one overlay with four `0` offsets | `inset: 0` (same box, no transform). Kept as is where JS animates `transform` on the same element | No |
| 7 | Prefixes | `-ms-overflow-style` (twice; old Edge/IE only) | Removed. `-webkit-backdrop-filter` (17) stays: Safari before 18 needs it | No |
| 8 | Typography | Headings and long text wrap greedily | `text-wrap: balance` on headings, `text-wrap: pretty` on debate, verdict and dialogue paragraphs (ignored by browsers that lack it) | Yes: fewer one-word last lines |

## Decisions for the owner (defaults in bold)
- Reduced motion: the global `* { … !important }` block stops every animation, including the one loop that shows the debate is running (`.status-message`). **Keep it as is** (it is the documented policy in `map/design.md`), or replace it with per-component rules that keep that loop as a slow fade.
- Scrollbars: Chromium ignores the `::-webkit-scrollbar` rules where `scrollbar-color` is set, but Safari still uses them. **Keep both**, with the webkit colours read from tokens; or drop the webkit rules (Safari falls back to its default scrollbar).

## Scope
- Files touched: `style.css`; `map/design.md` (focus ring, layers, colour mixing, `dvh`, `color-scheme`); `tests/engine.test.js` (see checks).
- Behaviour that changes: only the rows marked visible.

## How it is checked
- Tests added or changed: `style.css` has no `!important` outside the print layer and the reduced-motion block, and no `rgba(16, 185, 129` left; the existing colour-token and logo tests stay green.
- Browser check (mock mode): every phase at 375px and desktop before and after (screenshots compared); keyboard focus on a button, a mode option and the Deeper debate box; forced colours emulated (focus visible); both modals open centred; the Settings select's list dark; copy feedback and safety callout colours. Print preview cannot be opened in the pane, so the print layer is checked by reading computed styles with the print rules applied to screen.

## Out of scope
- `<dialog>` for the two modals: it would replace custom overlay, focus and Esc code in `modals.js`; worth its own change.
- Logical properties (`margin-inline-start` …): EN and GR are both left-to-right.
- Individual `translate` / `scale` properties (68 `transform`s, no bug), native nesting, container queries (the layout is page-level), range syntax in the four width queries.
