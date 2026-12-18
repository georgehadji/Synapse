---
status: done  # planned | approved | done
commits: [6962d64]
---

# Change 57: hide the "Enter your question" label

## Goal
The owner (2026-12-18): "Enter your question text is not needed".

## The fix
The label above the chat box (`#question-label`: "Enter your question", in Critique "What should be answered and
tested?", and so on, in English and Greek) is no longer shown: it gets the existing `.visually-hidden` class.
It stays in the page, because it is still the chat box's name for screen readers (`<label for="question-input">`)
and the place focus goes after a tap on Back on a touch screen (change 53). Nothing else moves; with the label
gone, the mode buttons sit closer to the box, and the block stays centred (change 55).

| Where | Change |
|---|---|
| `index.html` | `class="input-label visually-hidden"` on `#question-label` |
| `style.css` | the change-55 centring rule no longer lists `.question-container > .input-label` |
| `tests/engine.test.js` | the label is visually hidden, keeps `for="question-input"` and `tabindex="-1"` |

## Checks
- `node tests/engine.test.js` all passed; lint 0 FAIL (11 WARN baseline); inspect 0/0.
- Local page, 1440px and 390px: no label over the box; the box's accessible name is still the label text in each
  mode and language; a tap on Back still focuses the label; the block's middle is still the screen's middle.
- `map/design.md` updated.
