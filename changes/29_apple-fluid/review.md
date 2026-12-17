# Review: Five gaps from the Apple fluid-interface audit

Review of the uncommitted change 29. Outcome is filled in after the owner's choice: `fixed`, `skipped` (with the reason) or `no_change_needed`.

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 1 | Minor | Check | Reduced motion and high contrast could not be emulated in the test browser. Their rules were checked as parsed, and the reduced-motion rules were applied to the page directly. The system settings themselves were not used. | no_change_needed |
| 2 | Minor | `app.js` | Browsers without view transitions (older Firefox and Safari) still switch the theme in one frame, as before. | no_change_needed: progressive enhancement |
| 3 | Minor | `style.css` | The Settings dialog also opens from the "add a key" prompt on the question screen; it still grows from the top right there. | no_change_needed: the header button is its usual trigger |

Checks:
- `node tests/engine.test.js`: all passed.
- Browser (headless Chrome; no API request was sent):
  - the theme toggle went through `document.startViewTransition`, and the theme changed;
  - `.is-leaving` gave `pointer-events: none`;
  - the About dialog opened from `640px 0px`, its top right corner;
  - with the reduced-motion rules applied, the dialog was at opacity 0.85 after 60ms and its transform was already at rest, so it faded without moving;
  - the `prefers-contrast: more` rule parsed with all three tokens, and the new `--muted` is about 10:1 on the ground in both themes;
  - no console errors.
- Lint (`--app`): 0 FAIL, 11 WARN, as before. Inspect: 0 FAIL, 0 WARN.
