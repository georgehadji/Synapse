---
status: done   # planned | approved | done
commits: [7519a82]
---

# Premium looks pressable

## Goal
The Premium control in the composer looks like a button. Today it is plain grey text, so users do not see that it can be pressed. Approved by the owner in chat ("yes") after the proposal.

## Scope
- `style.css`: `.premium-toggle` off state gets a thin inset edge (`box-shadow`) so it reads as a pill button; on state (`aria-pressed="true"`) drops the edge and keeps its tint and dot.
- `map/design.md`: the Premium sentence in the composer paragraph gets the new off-state edge.
- No chevron: Premium is an on/off switch, not a menu, so a chevron would mislead.

## How it is checked
- `node tests/engine.test.js` prints "all passed".
- Lint on `style.css`: no new FAIL.
- Browser check (mock mode): screenshot off and on, edge visible off, gone on.

## Out of scope
- Mode button, text, and behaviour of Premium. Forced-colours outline (already in design.md).

## Changes during the work
- First try used an inset `box-shadow` edge. Lint flagged it as a shadow at rest (WARN 11 → 13). Switched to a faint `--raised` tone (35%) on the off state; lint back to 11 WARN.

## Check results
- `node tests/engine.test.js`: all passed.
- Lint (app files): 0 FAIL, 11 WARN (baseline).
- Browser screenshot: not done. The in-app browser tab cap blocked opening a page. Visual check still needed.
