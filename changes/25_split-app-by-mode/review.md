# Review: Split app.js by mode

Review of the uncommitted change 25. Outcome is filled in after the owner's choice: `fixed`, `skipped` (with the reason) or `no_change_needed`.

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 1 | Minor | `debate.js` `initDebatePhase()` | It also wires Critique's Back button (`critique-back` clicks Debate's Back). The plan says functions move unedited, so it stayed. To change it, move that one line to a Critique init called from `init()`. | skipped: the owner chose to leave it, so the move stays a pure move |
| 2 | Minor | Plan sizes | The files came out at `app.js` 907, `debate.js` 690, `brainstorm.js` 230 and `critique.js` 279 lines; the plan estimated 800, 790, 220 and 270. The shared helpers (`copyButton`, `errorBox`, `showNotice`, `resetApp`, `i18nEl`) stayed in `app.js`, and each new file has a short header. | no_change_needed |
| 3 | Minor | `app.js` `resetApp()` | Reset still reaches into every mode (the Socratic controller, `clearCritiquePhase()`). This is what a shared reset is for, and it runs only after every script has loaded. | no_change_needed |

Checks:
- The move: a script compared every non-blank line of the old `app.js` with the four new files. No line is lost or doubled. The only added lines are the three file headers and the "Shared UI helpers" heading. `node --check` passes on each file.
- `node tests/engine.test.js`: all passed, including the new test that every script exists, the mode files load between `modals.js` and `app.js`, and no function is declared in two scripts.
- Browser, mock values, OpenRouter:
  - Decision ran to a verdict, and one Socratic turn worked.
  - Brainstorm built its Idea Map (ideas ×3, converge, develop).
  - Critique ran until the critic accepted.
  - Back during a debate, the logo during a brainstorm, and Critique's Back each cancelled the run.
  - Switching to Greek and back changed the labels.
  - No console errors.
- The same page under the production CSP (temporary copy, deleted): all three mode functions loaded, and a Critique run completed with no console errors.
- Lint (`--app`, new files included): 0 FAIL, 11 WARN, as before. Inspect: 0 FAIL, 0 WARN.
