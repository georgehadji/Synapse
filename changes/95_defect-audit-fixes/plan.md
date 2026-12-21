---
status: done       # planned | approved | done
commits: [eca9d76]
---

# Fix four defects found by the defect audit

## Goal
Saving a key for another provider works the first time, Back never drops a paid Pythia run without asking, and answers show numbered lists, bold code and links as the model wrote them.

## Scope
- `modals.js` `setProvider()`: remove the call to `renderThinkers()`. Change 84 deleted that function and left this call, which threw before the key was saved. `app.js`: the comment that still named it.
- `debate.js`, Back in Critique, Refine and Pythia: ask while the status is `judging` too. Pythia writes its result in that status.
- `engine.js` `markdownToHtml()`: a numbered list cut in two by a paragraph continues from its own number (`start`).
- `engine.js` `mdInline()`: code and links are set aside while emphasis is read, so bold around them works; a URL may hold one level of brackets.
- `tests/engine.test.js`: a case for each, and a check that every function the page scripts call as a statement exists.

## How it is checked
- `node tests/engine.test.js`; the new check for missing functions fails on the old `modals.js`.
- Browser, with network calls stubbed and made-up keys: save an OpenRouter and a FreeLLMAPI key while another provider is selected, change the provider with a typed key, press Back in each status, render an answer.

## Out of scope
`style.css`, `index.html`, the strings and `evals/`, which the audit did not cover.

## Owner's decisions (2026-12-21)
- Apply all four fixes.
