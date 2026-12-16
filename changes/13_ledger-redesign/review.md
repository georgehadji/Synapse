# Review: the ledger (change 13)

## What was built
- `style.css`: the ledger palette (`--ground`, `--surface`, `--raised`, `--border`, `--rule`, `--control`, `--text`, `--muted`, `--accent` near-black, `--now` blue, `--negative`, `--positive`) with the semantic tokens pointed at it; Commissioner as the one face; a tighter type scale (12, 14, 16, 17, 20, 24); 6/8px radii; every working surface a white sheet (question, seats, roster, debate, ruling, Insight Map, ideas, Socratic dialogue); the mode switch as a segmented control; presets as grey pills; the roster as ruled rows; the speaking seat, consensus and agreement fills in `--now`; About and Settings modals left-aligned and flat. Serif, small caps, italics, the status pulse and every `transition: all` are gone.
- `index.html`: the Commissioner font link, the wordmark in sentence case, the `.mode-options` track.
- `app.js`: the Insight Map draws from `--now`, `--text`, `--muted`, `--border`; the reset fade eases out.
- `modals.js`: the About steps' animation reset is gone (see deviation 7).
- `logo.svg`: ink stops. `.gitignore`: `.taste-skill/`. `map/design.md`: look, thinker colours, seats, roster, debate, tiers, fonts and motion.

## Checks run
- `node tests/engine.test.js`: all passed.
- taste-skill `lint.mjs --app` on `index.html style.css app.js modals.js`: 0 FAIL, 9 WARN. All defended: two are comments that name `box-shadow`, three are the modals and the tooltip (they float), the rest are `box-shadow: none` / `backdrop-filter: none` in print.
- taste-skill `inspect.mjs --app` at 1440, 768 and 390: 0 FAIL, 0 WARN (before: 0 FAIL, 2 WARN, three typefaces). Commissioner is the only face loaded. Fold screenshots read at all three widths.
- Mock run in the browser: question, selection, debate, verdict, Insight Map, Socratic dialogue, About and Settings at 1280px in English; selection, brainstorm and debate at 375px in Greek. No horizontal scroll at 375px. The speaking seat's outline computes to `--now`.
- Contrast: `--muted` 4.81:1 on `--ground`, 4.59:1 on `--raised`, 5.33:1 on white; `--now` 6.1:1 on white; `--negative` 5.78:1 on white, 5.21:1 on ground; `--positive` 5.13:1 on white.

## Where the build differs from the plan
1. **The tagline stays in the header** (grey, from 769px), not under the question. Under the question it read as a second label above the field.
2. **No per-phase `h1`.** The wordmark keeps the page's one `h1`; each phase has its `h2`.
3. **`--radius-lg` is an alias of `--radius-md`**, not removed, so the rules that use it need no edit.
4. **The checked segment has a 1px outline, not a shadow.** The plan's raised pill would be a shadow at rest.
5. **The modal and tooltip shadows stay.** They float.
6. **Commissioner, not the sheet's Geist.** Geist has no Greek.
7. **A bug from change 12, fixed here:** the About modal's three steps never showed. `modals.js` reset them to `opacity: 0` for an entrance animation that change 12 removed, so nothing brought them back. The reset code is deleted.
8. **The empty brainstorm status row takes no space** (`:empty` with a negative margin), so the ideas sheet no longer starts 85px below the question. It stays in the tree for the live region.

## Findings (for the owner to pick)
| # | Severity | Where | Finding | Fix | Outcome |
|---|---|---|---|---|---|
| 1 | Minor | Question screen at 768px | The composer and button fill the top half; the lower ~390px is ground. The inspector passes it; it reads as a rest, not a hole. | Grow the composer further at the tablet tier, or leave it. | fixed: from 481px the composer is `max(20rem, 50dvh)` (with a `vh` fallback), so it grows with tall screens. Inspector 0 WARN; folds read at 1440, 768 and 390. |
| 2 | Minor | Inputs and secondary buttons | `--control` (secondary button border) is 1.48:1 on white and `--border` (textarea, select) lower. WCAG 1.4.11 wants 3:1 for a boundary needed to find a control. Buttons carry text; the textarea is a white sheet on stone, so its edge shows. | Darken `--control` to about 3:1 on white and use it for input borders. | fixed: `--control` is `#949494` (3.03:1 on white); the question box, the Settings fields and the Clear button use it. |
| 3 | Minor | Debate progress bar | Seen once at 375px: the label said 100% while the fill was still near zero, growing. | Drop the width transition on the fill, or leave it as feedback. | fixed: no width transition. In a mock run the fill matched the percentage at every step (0, 11 … 100). |
| 4 | Minor | About modal | "The process" has a one-line summary ("1. Input Dilemma. 2. ...") above the three steps it repeats. Copy, out of this change's scope. | Remove `process_text` from the modal in a copy change. | fixed: the paragraph and its two strings in `i18n.js` are gone. |

## Not checked
- Forced-colour mode (not emulated). Focus and the speaking seat use outlines, so they should survive.
- A full keyboard walk by hand.
- PDF export: `pdf.js` is untouched and carries its own inline styles.
- The live site: nothing is committed or deployed.
