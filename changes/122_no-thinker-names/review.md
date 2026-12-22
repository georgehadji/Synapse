# Review: results without thinker names

| # | Severity | Where | What | Outcome |
|---|---|---|---|---|
| 1 | low | `i18n.js`, `jury_confidence`, `jury_checks` (GR) | The pronoun still stood for a man, not for a proposal | fixed |

## Checked
- `node tests/engine.test.js` (278) and `node tests/credits.test.mjs` (27) pass. One test looks for the old names in the page, the scripts, the README and the legal pages; one opens the rows saved before this change and finds letters in place of the names.
- In headless Chrome with fake replies: Decide (with Copy, the PDF's text and the dialogue's first question), Critique, Refine, Brainstorm and Pythia, in English at 1100px in light and in Greek at 390px in dark. No name of a thinker is shown, nothing runs past the side, and no text is under the contrast limit.
- The four old saved rows open in both languages without names.

## Not checked
- A real model's reply: whether the verdict always uses the letters. A verdict that names no proposal is asked for again, then shown as plain text (as before).
- A verdict saved before this change keeps its prose as written, so a name inside a sentence stays.
- The PDF as printed; only its text and order were read.
