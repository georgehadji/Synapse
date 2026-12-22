# Review of change 114

| # | Severity | Where | What | Outcome |
|---|---|---|---|---|
| 1 | medium | `style.css`, `#debate-phase`, `#verdict-phase` | Without the clipping of A2, a long unbroken word in Decide ran off a 320px screen (before, it was cut). The plan named this risk. | fixed: both screens wrap anywhere; tables there keep their words whole. Not in the plan. |
| 2 | low | `style.css`, `.brainstorm`, `.critique`, `.refine` screens | A 300-letter word still runs off a 320px screen there. The same before this change. | skipped: older, outside the plan; fixed in change 119 |

## Checked
- `node tests/engine.test.js` and `node tests/credits.test.mjs` pass. The new tests were each broken once (hover, touch size, ring, contrast) and failed.
- Computed styles, old against new stylesheet, on the start page, the four results, Settings, the sidebar, About, the mode menu and the notice, at 1100px and 375px, dark and light. The differences: the planned ones, and the option rows of the Provider list (7px to 8px, from its 16px).
- Field sizes at 320px with touch: all 16px or more (the dialogue's box 20px). No sideways scrolling in Decide with long words; a long verdict scrolls with the page.
- The keyboard ring: "Change question" whole in both themes, the Provider list, the checkbox, "Advanced" and a source field.
- Hover on Save key: it reacts when enabled, not when disabled or `aria-disabled`.
- Higher contrast, by forcing the rule on: field and sheet edges both darken/lighten.
- Printed from Chrome: start page 1 page, Decide 2, Critique 1, Refine 1, Brainstorm 2, as in change 113.

## Not checked
- A real phone (the iPhone zoom, a hover that stays after a tap), landscape with touch, Safari and Firefox, a real model, the live site.
