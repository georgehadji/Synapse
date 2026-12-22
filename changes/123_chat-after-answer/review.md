# Review: chat after the answer

| # | Severity | Where | What | Outcome |
|---|---|---|---|---|
| 1 | low | `style.css`, `#chat-limit` | The line at the limit takes the focus for screen readers and showed a ring, as if it were a control | fixed |
| 2 | high | `resetApp()` | A question opened from History straight from a fresh result and run again took that result's sources | fixed: `run.reopened` |
| 3 | high | `runAgain()` | Pressed while a reply was on its way, it dropped the question just sent | fixed: the button waits for the reply |
| 4 | high | `runAgain()` | It wrote over a question that waited on the start screen behind a saved one | fixed: it asks first |
| 5 | medium | `runAgain()` | It dropped an answer typed in the dialogue unasked | fixed: it asks first |
| 6 | medium | `cancelRun()` | With credits, leaving during a chat or dialogue reply left the old balance on screen | fixed: it is read again |
| 7 | medium | `privacy.html` | The credits paragraph did not name what is written under an answer | fixed, both languages |

Rows 2 to 7 come from a code review after the commit.

## Checked
- `node tests/engine.test.js` (285) and `node tests/credits.test.mjs` (27) pass.
- In headless Chrome with fake replies, English at 1100px in light and Greek at 390px in dark: a question and a follow-up under Decide, Critique, Refine and Brainstorm; a failed reply gives the question back; the cost line counts each reply; the box closes at 10 questions; "Run again with this" opens the question box in the same mode with one text, and asks first when the chat is not saved. No text under the contrast limit, no control under the touch size, nothing past the side.
- A saved chat opens from History, goes on and is saved again. The four rows saved before this change open, and take questions.
- Leaving by Back during a reply asks, then leaves nothing behind. HTML in a message is shown as text.
- Rows 2 to 6 replayed in headless Chrome after the fix (row 6 with a stand-in for the credits server).

## Not checked
- A real model: the quality of the replies, whether it holds its position, and what a reply costs.
- A real account (the check used the in-memory one), a real phone, Safari, Firefox, a screen reader. Safari and Firefox without `field-sizing` show a fixed two-line box that scrolls.
