---
status: done   # planned | approved | done
commits: [6a9463b]
---

# Remove the AI-written disclaimer

## Why
The owner asked to remove the line "Written by AI models. Nothing here was said by a real person." (change 84 had reworded it).

## What
`disclaimer_ai` (EN and GR) removed from `i18n.js`; its line removed from the Decide verdict, Brainstorm, Critique, Refine and Pythia results, from the `index.html` arena and from the PDF footer (`buildReportHtml` no longer takes `disclaimer`). `.ai-disclaimer` stays: the run-cost line uses it.

## Check results
Tests all passed; lint 0 FAIL, 10 WARN. Not run in the browser (text removal only).
