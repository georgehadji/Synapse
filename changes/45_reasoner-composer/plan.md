---
status: done   # planned | approved | done
commits: [e1b1b71]
---

# Change 45: the question box as Reasoner's composer, with Premium inside it

## Goal
The owner asked (2026-12-17): "take the chat area from reasoner. move the premium button in the chat area".
Reasoner's composer (`Reasoner/ui-next/src/components/layout/Composer.tsx`) is one rounded slab: the textarea on top,
and on its floor a toolbar row: "what goes in" on the left, "how it runs" on the right (pill toggles with a leading
dot when on, then a round send button with an up arrow). The whole slab shows focus (accent border and ring). Under
it a small hint: "Enter to send · Shift+Enter for newline".

## Scope
- `index.html`: the question label, textarea and submit button go into one `.composer` box. Its floor row holds the
  Premium toggle (moved out of the mode fieldset, which also fixes the code-review finding that it read as a mode),
  and on the right the submit button, now round with an up arrow (`aria-label` from `questionSubmit` /
  `questionSubmit_critique`). The mode switch stays above the box.
- `style.css`: `.composer` (surface, border, `--radius-xl`-like radius from our tokens, `:focus-within` accent
  border and ring), textarea without its own border, the toolbar row, the Premium pill (40px tall, dot when on, as
  Reasoner's `TierToggle`), the round send button. Our tokens only; no Tailwind, no React, no icon library (inline
  SVG arrow).
- `app.js`: `applyMode()` sets the send button's `aria-label` (and `title`) instead of its text; the Premium note
  moves under the box. A hint line under the box ("Enter to send · Shift+Enter for a new line", EN/GR in `i18n.js`).
- `map/design.md`: the question screen sentence.

## Not in scope
Reasoner's attach button, method select, Western and image toggles, drag-and-drop, the cost estimate in the hint
(Synapse has no estimate before a run), the follow-up bar.

## Checks
`node tests/engine.test.js`; lint and inspect at baseline; mock browser: Premium shown only on OpenRouter, toggles
`aria-pressed`, Enter and the send button start Decide, Brainstorm and Critique; keyboard focus ring on the slab and
on each button; 390px width; Greek.
