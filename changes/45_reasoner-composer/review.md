# Review: the question box as Reasoner's composer, with Premium inside it

Review of the uncommitted change 45. Outcome is filled in after the fixes: `fixed`, `skipped` (with the reason) or `no_change_needed`.

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 1 | Low | `index.html` | The send button is an icon now: its name ("Call the council" / "Start the critique") is in `aria-label` and the tooltip only, so a sighted user who does not hover sees just an arrow. Reasoner does the same. | no_change_needed: the owner committed it as read ("Commit and push") |
| 2 | Info | `style.css` | `.question-input` is shared with the Socratic box; the borderless look is scoped to `.composer .question-input`, so the Socratic box is unchanged. | no_change_needed: the owner committed it as read ("Commit and push") |

Checks run:
- `node tests/engine.test.js`: all passed.
- Lint: 0 FAIL, 11 WARN (baseline). Inspect: 0 FAIL, 0 WARN.
- Mock browser (isolated context, OpenRouter, `mock-key`): Premium hidden on OpenAI and shown on OpenRouter, toggles `aria-pressed` and the note, dot shown when on; the send button reads "Call the council" in Decide and "Start the critique" in Critique (title too); Enter in Critique on Premium ran gpt-6.3-astra and gemini-4-neon; the send button in Decide opened the selection phase (Deutsch on gpt-6.2-sol on Standard); focus in the question outlines the whole box; 390px in Greek fits with no horizontal scroll and hides the keyboard hint; no console errors.
- Not checked: real model replies; Brainstorm submit (same code path as Decide).
