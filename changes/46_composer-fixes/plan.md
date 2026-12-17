---
status: done   # planned | approved | done
commits: [d0196ae]
---

# Change 46: fix the five review findings on the composer

## Goal
The code review of change 45 (commit `e1b1b71`) found five nits; the owner asked (2026-12-17): "Plan the fixes".

## The fixes

| # | Finding | Fix | Where |
|---|---|---|---|
| 1 | Without `field-sizing`, the question box cannot be made taller (`resize: none` took the drag handle away) | Drop `resize: none` from `.composer .question-input`, so the base rule's `resize: vertical` applies again, as before change 45 | `style.css` |
| 2 | Without `:has()`, the question shows no focus at all | Wrap `.composer .question-input:focus { outline: none }` in `@supports selector(:has(*))`: where `:has()` works the whole box is outlined, elsewhere the field keeps its own ring | `style.css` |
| 3 | Hovering Premium gives the same tint as Premium on | Hover takes half the tint (`color-mix(in oklch, var(--raised) 50%, transparent)`); on keeps the full `--raised` tint and the dot | `style.css` |
| 4 | In Windows high contrast, Premium on may not show | In the `forced-colors` block: pressed Premium gets `outline: 2px solid Highlight` and its dot `forced-color-adjust: none; background: Highlight`, as the selected thinker card does | `style.css` |
| 5 | The send button is an arrow only, so nothing on screen says it starts a (paid) critique | The button shows its label before the arrow ("Call the council" / "Start the critique", Greek too): a pill instead of a circle, label in a `<span data-i18n>`, so the visible text is its name and `aria-label`/`title` go. If the label and Premium do not fit on one line at 390px, the bar wraps (Premium above) | `index.html`, `app.js` (`applyMode()` sets the span's `data-i18n`), `style.css`, `map/design.md` |

## Not in scope
Anything else on the composer; the other open nits from the change 43-44 review.

## Checks
`node tests/engine.test.js`; lint and inspect at baseline. Mock browser: the button reads its label in Decide,
Brainstorm, Critique and Greek; Enter and the button still start each mode; Premium hover vs on; 390px; focus
outline on the box. Forced colours emulated with chrome-devtools (`emulateMedia forced-colors`) if the tool allows,
else checked by reading the rule. The no-`field-sizing` and no-`:has()` cases are checked by reading the rules (the
test browser supports both).
