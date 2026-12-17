---
status: done  # planned | approved | done
commits: [843c956]
---

# Change 51: move focus on a screen change; announce the address error

## Goal
An accessibility check (2026-12-18, the frontend-a11y checklist) found two gaps; the owner asked: "Plan the fixes".

## The fixes

| # | Gap | Fix | Where |
|---|---|---|---|
| 1 | `showPhase()` hides the old screen (`display: none`) and leaves keyboard focus on a hidden button. Focus drops to the page; a screen reader does not say the new screen opened. Twelve calls across five files. | In `showPhase()` only, after the switch, focus the new screen's heading. The six screen headings (`selection`, `debate`, `verdict`, `brainstorm`, `critique`, `refine`) get `tabindex="-1"` in the markup, so they take focus from script but stay out of the Tab order. The question screen has no heading of its own: there focus goes to the question box, as `initQuestionPhase()` and `resetApp()` already do. No call site changes. | `app.js`, `index.html` |
| 2 | An invalid address in Settings shows `#address-error`, but nothing announces it and the field is not marked invalid. | `#address-error` gets `role="alert"` in the markup. `saveAddress()` sets `aria-invalid="true"` on the address field when it shows the error and removes it when it hides it. | `index.html`, `modals.js` |

## Not in scope
Focus styling: a heading focused from script shows the existing `:focus-visible` outline only after keyboard use,
which is the browser's normal behaviour. Other checklist items passed and stay as they are.

## Checks
- Tests in `tests/engine.test.js`: each of the six screen headings has `tabindex="-1"`; `#address-error` has
  `role="alert"`; `showPhase` focuses. `node tests/engine.test.js` all passed; lint 0 FAIL (11 WARN baseline);
  inspect 0/0.
- Local page with the mock: press Send from the keyboard in each mode. After each screen change the focused element
  is that screen's heading (question screen: the question box). Tab moves on from there, not from the page top.
  New Inquiry returns focus to the question box. An invalid address sets `aria-invalid="true"`; a valid one removes it.
  No console errors.
