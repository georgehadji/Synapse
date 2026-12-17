# Review: show the theme toggle on wide screens in light mode

Review of commit `2f41fba` (code review, high effort, 2026-12-17). Outcome is filled in after the fixes: `fixed`, `skipped` (with the reason) or `no_change_needed`.

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 1 | Pre-existing | `index.html` `#theme-toggle` | The button has no text and no name in the markup: its `aria-label` and tooltip come only from `updateThemeToggle()` in `app.js`. If the script fails, a screen reader announces just "button". | no_change_needed: a test forbids names in the markup (they come from i18n.js), and the app does nothing without its scripts (change 50) |
| 2 | Nit | `style.css` `.theme-toggle .icon-moon` | No test checks that the moon rule exists, so the empty button can come back with tests and lint passing. | fixed in change 50 |
| 3 | Nit | `style.css` line 1873 | Two comments are stacked over the moon rule; the first describes both icons. | fixed in change 50 |

Checks run:
- `node tests/engine.test.js`: all passed. Lint 0 FAIL, 11 WARN (baseline). Inspect 0/0.
- Local page at 1440px and 390px, light, dark and device themes: one icon each time; a click switches theme and icon.
