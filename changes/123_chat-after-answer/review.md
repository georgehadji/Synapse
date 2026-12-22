# Review: chat after the answer

| # | Severity | Where | What | Outcome |
|---|---|---|---|---|
| 1 | low | `style.css`, `#chat-limit` | The line at the limit takes the focus for screen readers and showed a ring, as if it were a control | fixed |

## Checked
- `node tests/engine.test.js` (283) and `node tests/credits.test.mjs` (27) pass.
- In headless Chrome with fake replies, English at 1100px in light and Greek at 390px in dark: a question and a follow-up under Decide, Critique, Refine and Brainstorm; a failed reply gives the question back; the cost line counts each reply; the box closes at 10 questions; "Run again with this" opens the question box in the same mode with one text, and asks first when the chat is not saved. No text under the contrast limit, no control under the touch size, nothing past the side.
- A saved chat opens from History, goes on and is saved again. The four rows saved before this change open, and take questions.
- Leaving by Back during a reply asks, then leaves nothing behind. HTML in a message is shown as text.

## Not checked
- A real model: the quality of the replies, whether it holds its position, and what a reply costs.
- A real account (the check used the in-memory one), a real phone, Safari, Firefox, a screen reader. Safari and Firefox without `field-sizing` show a fixed two-line box that scrolls.
