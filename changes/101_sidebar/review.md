# Review: a sidebar for saved questions

Self-review of the uncommitted change (steps A and B), against the plan and in the browser.

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 1 | medium | `style.css`, header | Signed in at 320px, the extra button made the page 371px wide, so it scrolled sideways. | fixed: under 376px the logo gives way to the button (the drawer has New Inquiry); 320px wide again |
| 2 | medium | `style.css`, `.history-panel` | With an empty list, New Inquiry stretched to the whole height of the panel. | fixed: 44px |
| 3 | low | `style.css`, `.history-panel` | Rows showed above the title while the list scrolled. | fixed |
| 4 | low | `style.css` | The button that opens the sidebar had no visible icon on a wide screen. | fixed |
| 5 | low | `sidebar.js` | The drawer opened with a focus ring around the whole panel. | fixed: the focus goes to its title |
| 6 | low | `style.css` | With forced colours nothing marked the open question or the pressed mode; in print the page kept the sidebar's place. | fixed; the rules were not seen in a print preview or a forced-colours screen |
| 7 | low | `sidebar.js` | Once, after Escape, the drawer was closed but its button still said open. | not reproduced: right in 7 of 7 later tries, three of them with the same steps. Cause unknown |

## Different from the plan
- The existing words "New Inquiry" and "History" are used instead of new ones; the button says open or closed through `aria-expanded`.
- `foldText()` and the SQL take accents out with Unicode normalisation, so there is no list of letters to keep equal. The test checks the SQL text and the folding in JavaScript.
- A typed `*` matches any one character: the service reads `*` as a wildcard and has no way to escape it.

## Checked
`node tests/engine.test.js` (213 passed) and lint on `index.html`, `style.css` and `app.js` (0 FAIL). In mock mode at 320, 375, 1024 and 1440px, with both themes and both languages in use, though not every step in each: open, close, Escape, reload (the rail stays as left, the drawer starts closed), crossing 1080px while open; search with and without accents and with a final sigma; the mode buttons; Load more; no hits; no connection and back; a new result marked at the top; opening from the question screen, from a result, and during a run (refused, then accepted); deleting the open question; signed out.

## Not checked
- A search on the live database. `003_inquiry_search.sql` has run there: the column exists and signed-out readers are refused.
- A second account on the live database, which must see none of the first one's questions.
- A whole pass with the keyboard only, a real phone, Safari, a screen reader.
