---
status: done   # planned | approved | done
commits: [52e2b24]
---

# Change 66: the Premium button stays hidden off OpenRouter

Approved by the owner's "Fix it" after change 65 named the bug and the fix.

## Goal
With OpenAI or FreeLLMAPI, the chat box shows no Premium button: Premium works on OpenRouter only.

## Cause
`applyTier()` (`app.js`) sets `hidden` on `#premium-toggle` off OpenRouter, but `.premium-toggle { display:
inline-flex }` in `style.css` outranks the browser's `[hidden] { display: none }`, so the button shows anyway.
Clicking it stores the Premium tier, which `getTier()` ignores off OpenRouter: the button looks on and does nothing.

## Scope
- `style.css`: `.premium-toggle[hidden] { display: none; }`, as `.chart-container[hidden]` and
  `.socratic-form[hidden]` already do. The composer's grid keeps the question in its column; the empty first
  column is `auto`, so it takes no width.
- `tests/engine.test.js`: the rule exists.

## How it is checked
- Gates: `node tests/engine.test.js`; lint 0 FAIL (11 WARN baseline); inspect 0 FAIL (1 accepted WARN).
- Browser: OpenAI key → no Premium button, the question box starts at the left edge; OpenRouter → the button shows
  and toggles; 1440px and 390px; no console errors.

## Out of scope
- Other `display` rules that may outrank `hidden` elsewhere.

## Changes during the work
- None.

## Check results
- `node tests/engine.test.js` all passed; lint 0 FAIL, 11 WARN; inspect 0 FAIL, 1 WARN (`hero-void` at 1440px).
- Browser: OpenAI → the button's display is `none` and the question starts 13px inside the box; OpenRouter → the
  button shows (110px), toggles on with its note, and off; back to OpenAI → hidden again. 390px screenshot: no
  Premium button, the question fills the box. No console errors.
