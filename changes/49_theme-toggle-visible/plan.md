---
status: done  # planned | approved | done
commits: [2f41fba]
---

# Change 49: show the theme toggle on wide screens in light mode

## Goal
The owner reported (2026-12-17): "theme toggle button not showing". On screens wider than 768px, in light mode, the
header's theme button (change 16) is an empty 44px box: no icon shows. In dark mode it shows the sun.

## Cause
`style.css`, `@media (width > 768px)`: `.link-icon { display: none; }` hides header icons on wide screens, because
API Key and About show their text there. The theme toggle has only icons (no `.link-text`). Its sun has rules that set
`display: block` in dark mode, which win over `.link-icon`; its moon has no such rule, so in light mode both icons are
hidden. Measured on the live site at 1707px: light theme, moon `none`, sun `none`.

## Fix
`style.css`: one rule, `.theme-toggle .icon-moon { display: block; }`, beside `.theme-toggle .icon-sun { display: none; }`.
It is more specific than `.link-icon`, so the moon shows at every width, and less specific than the existing dark-mode
rules, which still hide the moon and show the sun.

## How it is checked
- `node tests/engine.test.js`; lint 0 FAIL (11 WARN baseline); inspect 0/0.
- Local page at 1440px and 390px, in light, dark and device-dark: exactly one icon shows (moon in light, sun in dark),
  and a click switches the theme and the icon.

## Out of scope
A text label on the toggle; its name stays in `aria-label` and the tooltip.
