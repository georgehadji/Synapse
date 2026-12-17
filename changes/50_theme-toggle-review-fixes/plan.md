---
status: done  # planned | approved | done
commits: [00c53af]
---

# Change 50: fix the three review findings on the theme toggle

## Goal
The code review of change 49 (commit `2f41fba`, findings in `changes/49_theme-toggle-visible/review.md`) found one
pre-existing issue and two nits; the owner asked (2026-12-17): "Plan the fixes".

## The fixes

| # | Finding | Fix | Where |
|---|---|---|---|
| 1 | The button has no name until `app.js` runs | Give `#theme-toggle` `aria-label="Switch theme"` and the same `title` in the markup. `updateThemeToggle()` still replaces both with "Switch to dark/light theme" (or the Greek) as soon as the script runs | `index.html` |
| 2 | No test guards the moon rule | A test in `tests/engine.test.js`, beside the other `style.css` tests: `.theme-toggle .icon-moon` is set to `display: block` outside any media query, so the wide-screen `.link-icon { display: none }` cannot hide both icons | `tests/engine.test.js` |
| 3 | Two stacked comments | Merge them into one comment above the theme-toggle rules: what each icon means, and why the moon needs its own rule | `style.css` |

## Change during the work
Fix 1 was dropped. A test (`index.html: names of icon controls follow the language`) forbids `aria-label` and `title`
in the markup: every name comes from `i18n.js`, so it follows the language. The app does nothing without its scripts,
so a name before `app.js` runs helps no one. Finding 1 is closed as no_change_needed.

## Not in scope
The other buttons named by `data-i18n-aria` (logo, close, privacy): each has visible text or an image with text beside
it, so they are not nameless before the script runs.

## Checks
- `node tests/engine.test.js` (the new test passes now, and fails if the moon rule is removed); lint 0 FAIL (11 WARN
  baseline); inspect 0/0.
- Local page: with scripts the button's name is "Switch to dark theme" (EN) and the Greek after the language switch;
  the markup alone carries "Switch theme". The icon checks of change 49 still hold at 1440px.
