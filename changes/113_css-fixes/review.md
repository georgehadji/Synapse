# Review: three style bugs, and the dead and repeated rules in style.css

Review of the working tree, before the commit. Outcome is filled in after the fixes: `fixed`, `skipped` (with the reason) or `no_change_needed`.

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 1 | medium | `style.css`, `html` | With `scrollbar-gutter: stable` the dimming behind a window left a lighter strip at the right. | fixed: the plan's fallback. The page keeps its scrollbar, and `overscroll-behavior: contain` on the windows keeps it still. Short pages have no empty strip. |
| 2 | medium | `style.css`, `.critique-role-label` | Removing `.critique-model` also removed the style of the label that shared its rule. The comparison of computed styles showed it. | fixed |
| 3 | low | `debate.js`, `renderVerdict()` | The printed footer's year and name were set only by a Decide verdict; other modes printed a bare "©". | fixed: set once at start (`app.js`, `init()`) |
| 4 | low | `style.css`, `.about-modal, .settings-modal` | In a browser that applies `overscroll-behavior` only where there is something to scroll, the wheel over the dimmed area may scroll the page behind. Chrome does not; Safari and Firefox were not tried. The page is still inert, and it only moves. | open |
| 5 | low | `style.css`, `.settings-modal-content` | Older than this change: when a key is pressed in Settings right after it opens, the browser draws its own ring around the whole window, because the scrolling box has the focus. The drawer avoids this by focusing its title (`sidebar.js`). | open |

## Checked
- Both test suites pass. Four deliberate breaks (the layer order, a button box without `hidden`, an unused class, an inline `display`) each fail a test.
- Mock run in the browser at 375px (all four modes) and 1100px (the same, and a failed Critique): no "New inquiry" during a run, there after it. No errors in the console.
- Settings, About and the drawer over a long page at 1100px: nothing moves, and the wheel over the dimmed area and inside Settings does not move the page.
- Step B: every element of five results and the windows, at 375px and 1100px, light and dark, compared with step A (6,448 elements). The differences left are the planned ones: `transform` written as `translate` and `scale`, `float: inline-end`, and what the seats no longer need.
- Printed from Chrome, backgrounds off: start page 1 page (9 before), Decide 2, Critique 1, Refine 1, Brainstorm 2; one mode each, no buttons, the agreement bar visible.

## Not checked
- Safari and Firefox, a phone, a run with a real model, the live site.
- Windows over a long page at 375px in a browser whose scrollbar takes room.
- The copy pulse's new form (`scale` in its keyframes), by eye.
