# Review: Synnous on the iPhone home screen, part 1

Review of the uncommitted change of 2026-12-29. Outcome is filled in after the fixes: `fixed`, `skipped` (with the reason) or `no_change_needed`.

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 1 | Low | `apple-touch-icon.png` | At 60 pixels the lines are thin, though the drawing can still be recognised. It could fill more of the tile, but Android's icon should then change with it. | skipped: owner's choice, 2026-12-29 |
| 2 | Low | `apple-touch-icon.png` | It is made from `favicon.svg` by hand. No test notices when the favicon changes and the PNG does not; `map/design.md` says to redraw it. | skipped: owner's choice, 2026-12-29 |
| 3 | Note | iPhone | Not seen on an iPhone: the icon, the name and the six checks of part 2 in `plan.md`. They need the published site. | open: part 2 |
