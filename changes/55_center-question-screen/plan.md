---
status: done  # planned | approved | done
commits: [6962d64]
---

# Change 55: centre the question screen

## Goal
The owner (2026-12-18), after change 54: "the chat and the buttons and everything look off-centre".

## What is off (measured on the live site, 1707×900, dark)
- The column itself is centred: header, mode switch, label, chat box and hint all have 493px on each side.
- Inside it everything sits on the left edge: the mode question and its four buttons start at the left, as do
  "Enter your question" and the hint under the box. Only the box spans the full width, so the whole block reads
  left-heavy. Grok centres everything over its box.
- Vertically the block sits 17px below the middle of the space between header and footer: `#question-phase.active`
  adds `padding-top` (`--space-6`; `--space-8` on phones) with nothing below to match.

## The fix

| # | Part | Fix | Where |
|---|---|---|---|
| 1 | Mode switch | The row (question and four buttons) is centred: `justify-content: center` on `.mode-switch`. When it wraps (phones) the question sits centred above the buttons. | `style.css` |
| 2 | Label and hint | "Enter your question", the hint line and the Premium note are centred over and under the box (`align-self: center`, `text-align: center`). | `style.css` |
| 3 | Vertical | The padding on `#question-phase.active` becomes the same above and below (`padding-block`), so the block sits in the middle. The header gap stays. | `style.css` |

The chat box itself does not change: it already spans the column, with Premium, the question and the send arrow
centred on one line.

## Change during the work
The mode question kept a 4px right margin from before; once the row wraps (phones) it sat 4px left of centre. The
legend is a flex item, so the row's gap already spaces it: the margin is removed (the desktop gap goes from 16px
to 12px, the row's own gap).

## Not in scope
The other screens (council, debate, verdict, Brainstorm, Critique, Refine) keep their left-aligned text.

## Checks
- `node tests/engine.test.js` all passed; lint 0 FAIL (11 WARN baseline); inspect 0/0 (it measures equal margins and
  centring).
- Local page at 1707px, 1440px and 390px, light and dark, English and Greek: the mode switch, label, box and hint
  share one centre line (left and right gaps equal within 1px); the block's middle is within a few pixels of the
  middle of the space between header and footer. Screenshots before and after.
- `map/design.md` updated.
