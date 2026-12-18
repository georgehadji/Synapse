---
status: done  # planned | approved | done
commits: [d30291d]
---

# Change 58: the Premium note no longer moves the chat box

## Goal
The owner (2026-12-18): "when i press the premium button the chat raises up because the line «Premium: the
strongest models for every mode. It costs several times more.» appears".

## What happens
The question block is centred on the screen (change 55). The Premium note (`#premium-note`) is a row of that block,
shown only while Premium is on (`app.js` `applyTier`). Showing it makes the block taller by one row and its gap, so
the centred block moves up by half of that, and everything in it (mode buttons, chat box) moves under the pointer.

## The fix
The note no longer takes a place in the block: it is placed just below the block, out of the layout
(`position: absolute`, `top: 100%` plus the block's own gap, centred), so showing or hiding it moves nothing.
It goes after the hint in the markup, so it is read and seen in the same order (box, hint, note).

| Where | Change |
|---|---|
| `style.css` | `.question-container { position: relative }`; `.premium-note` absolute under the block, full width, centred |
| `index.html` | `#premium-note` moves after `.composer-hint` |
| `tests/engine.test.js` | the note is absolutely placed, so it cannot move the centred block |

Unchanged: the note's text, when it shows (Premium on, OpenRouter only), and the button's `aria-describedby`.

## Checks
- `node tests/engine.test.js` all passed; lint 0 FAIL (11 WARN baseline); inspect 0 FAIL (the 1 accepted WARN).
- Local page, 1440px and 390px, English and Greek: pressing Premium on and off leaves the mode buttons and the chat
  box at the same place (0px change); the note shows centred under the hint (on a phone, where the hint is hidden,
  under the box) and does not overlap it or the footer. No console errors.
- `map/design.md` updated.
