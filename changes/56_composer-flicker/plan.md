---
status: done  # planned | approved | done
commits: [6962d64]
---

# Change 56: stop the chat box flickering

## Goal
The owner (2026-12-18): "the text and the chat flickers when i press a button". Change 54 is live, so the site
flickers now.

## What happens (measured locally, 1440px and 390px)
1. **The flicker.** Change 54's `ResizeObserver` adds `.is-tall` when the question box is taller than one row,
   and removes it when the box is empty. An empty box takes the height of its placeholder (`field-sizing: content`),
   and the Critique and Refine placeholders wrap to two or three lines. So with an empty box in those modes the
   observer adds `.is-tall` (tall), removes it (empty), the layout changes, the height changes, and it starts again:
   146 class changes in 0.6 seconds after one click on Critique.
2. **The jump.** Even without the loop, the empty box is one row in Decide and two to four rows in Critique, Refine
   or Brainstorm (in Greek, and on phones, more). With the question screen centred (change 55), every height change
   moves the whole block, so the mode buttons move under the pointer when one is pressed.

## The fix

| # | Part | Fix | Where |
|---|---|---|---|
| 1 | The loop | `.is-tall` only while there is text: the observer sets it to `value !== '' && (already tall or taller than one row)`. An empty box is always the one-row layout. | `app.js` |
| 2 | The jump | An empty box is always one row, as on Grok: the placeholder stays on one line (`white-space: nowrap; overflow: hidden; text-overflow: ellipsis` while `:placeholder-shown`) and ends in "…" if it does not fit. Typing wraps as before. | `style.css` |
| 3 | Shorter placeholders | So they fit one row on a computer, the three long ones lose their examples; the label above the box already says what each mode does. EN / GR: Brainstorm "What do you need ideas for?" / «Για τι χρειάζεστε ιδέες;»; Critique "Ask something for one model to answer and another to review" / «Θέστε κάτι που ένα μοντέλο απαντά και ένα άλλο ελέγχει»; Refine "Ask something for a model to answer and improve" / «Θέστε κάτι που ένα μοντέλο απαντά και βελτιώνει». Decide is unchanged. On a phone they may still end in "…". | `i18n.js` |

## Change during the work
Chrome draws the "…" only when `text-overflow` is also set on `::placeholder`; on the field alone the placeholder was
cut mid-letter. Both rules are set.

## Checks
- A test: the observer's condition requires text (`value !== ''`); the empty question keeps one line
  (`:placeholder-shown` with `nowrap`). `node tests/engine.test.js` all passed; lint 0 FAIL (11 WARN baseline);
  inspect 0/0.
- Local page, 1440px and 390px, English and Greek: clicking each mode with an empty box changes `.is-tall` zero
  times and leaves the box 59px high, so the mode buttons do not move; typing three lines still grows the box with
  the buttons on a row below; emptying it returns to one row. No console errors.
- `map/design.md` updated.
