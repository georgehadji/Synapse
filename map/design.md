# Synapse design rules (style.css)

Rules for any change to `style.css`, `index.html` markup, or a UI element created in JS.

- Tokens live in `:root`: colours, type scale `--fs-*`, spacing `--space-1..8` (4px base), radii `--radius-sm/md/lg`, `--content-width` (the verdict column). Use them instead of raw values in new rules.
- Thinker colour shows only on the card name until a card is selected; selection is a 2px border, a `--selected-mix` tint and a ✓ badge, never a scale (it would shift the grid).
- Thinker grid: two columns below 481px (card padding 1rem, rows as tall as their own cards), auto-fill from 481px (1.5rem, equal rows). Names and fields wrap anywhere (long Greek words). The era is shown in the page language (`cardEra()`); tooltip quotes use “…” in English and «…» in Greek (`quoted()`). A living thinker's card shows a muted `living_badge` line ("Living · interpreted") under the field; the quote stays in the tooltip.
- Mobile-first: unqualified rules are the phone layout; `@media (min-width: 361px)`, `(min-width: 481px)` and `(min-width: 769px)` add the wider tiers, then the `max-height: 700px` blocks (after the width tiers: on desktop only, they also shrink the About text). A rule that changes a phone value at a wider tier goes in that tier, not in a `max-width` query.
- Touch targets: every button, input (the Deeper debate checkbox is a 44px `appearance: none` input that draws an 18px box with `::before`), the checkbox label and the two inline links (a 44px `::after`, so the text does not move) have a `--touch-target` (44px) minimum at every width and pointer type (below 769px EN/GR stay `--touch-target-narrow`, 32px, wide so the 320px header fits). Only the header press effect is limited to `@media (pointer: coarse)`.
- `#selection-phase` must not be a scroll container (`overflow`), or the sticky `.selection-actions` bar stops sticking to the viewport.
- Fonts: Inter for all labels and controls, Playfair only for debate, verdict and Socratic dialogue body text. One looping animation (`.status-message` while debating); scripted scrolls go through `scrollBehavior()` for reduced motion.
