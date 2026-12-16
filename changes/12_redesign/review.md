# Review: the council chamber (change 12)

## What was built
- `style.css`: palette tokens (`--ink`, `--bench`, `--porcelain`, `--dusk`, `--ember`; `--accent` is the lamp), the Alegreya family in three cuts, the 1.25 type scale, the 25 thinker colours in OKLCH, the seat arc, the roster index, the debate script, the verdict as a ruling, brainstorm entries, and flat modals. All ALL-CAPS, letter-spacing, glows, gradients, blurs and hover lifts are gone.
- `index.html`: the Alegreya font link; `#selection-seats` and `#debate-seats`.
- `app.js`: `renderSeats()` (the only code that draws seats), `renderThinkers()` grouped by era, round headings and `--thinker-color` in the debate, the verdict as a `<dl>`, the Insight Map coloured from tokens. The grid pulse and the verdict "Big Reveal" fades are gone.
- `engine.js`: `ERA_GROUPS` and `eraGroup()`, with a test that every thinker sits in exactly one group.
- `i18n.js`: "Call the council", "Convene" / "Έναρξη συνεδρίασης", the four era names, and sentence case for every label that was ALL-CAPS or Title Case (EN and GR).
- `logo.svg`: the lamp colours. `map/design.md`: look, seats, roster, script, verdict and fonts.

## Checks run
- `node tests/engine.test.js`: all passed.
- Mock run in the browser: question, selection, debate, verdict and brainstorm, at 375px and 1280px, in EN and GR. No horizontal scroll at 375px. The seats close and light when the council is full; the speaking seat is lit; three round headings; the Insight Map renders.
- Contrast on `--ink`: porcelain 14.4:1, dusk 6.95:1 (6.15:1 on `--bench`), lamp 7.87:1, ember 4.85:1, all 25 thinker colours 8.1 to 8.9:1.

## Where the build differs from the plan
1. **Ember is `#E0605C`, not `#D9534F`.** The planned hex gave 4.29:1 on `--ink`, below the plan's own 4.5:1 check (it colours the error speaker's name).
2. **There is no separate `--lamp` token.** `--accent` holds the lamp hex directly, because the logo test and the chart fill both need a `#rrggbb` value on `--accent`. A second name for the same value would be a second home.
3. **Thinker colours.** Socrates, Aristotle, Confucius and Arendt keep a lower chroma (0.05), as they were muted before. Hues that two thinkers shared were moved apart by 10° or less (for example Leonardo and Fuller; Newton, Turing and Laozi).
4. **Seat names show from 769px only.** Five names do not fit side by side on a phone, so phones show initials. Two thinkers can share an initial (Marcus Aurelius and Marie Curie are both "M"); their colours differ.
5. **Motion removed beyond the grid pulse.** The verdict's fade-up, the Insight Map's delayed reveal and the About steps' entrance animations are gone, to keep one moment of motion as the plan says.

## Findings (for the owner to pick)
| # | Finding | Fix | Outcome |
|---|---|---|---|
| 1 | Greek small caps keep their accents: Alegreya SC sets "Αρχαιότητα" with its tonos, while Greek capitals drop accents. Minor. | Strip the tonos from the few small-caps strings in Greek. | fixed: CSS only after all. In Greek (`:root:lang(el)`) `--font-caps` switches to Alegreya with `font-variant-caps: small-caps`; the browser synthesises the small caps with Greek uppercasing, which drops the tonos ("Συσταση"). English keeps Alegreya SC. |
| 2 | The print layer still forces `.debate-message` `border-left` and `.debate-speaker` `color` with `!important`, for inline styles JS no longer sets (it sets only `--thinker-color`). The cascade line in `map/design.md` says the same outdated thing. Printing looks the same either way. | Drop those two `!important`s and update the map line. | fixed: also the `*` colour `!important`, since no JS sets an inline colour now; only `display` keeps it. Comment and map line updated. |
| 3 | In `toggleThinker`, the card's `style.animation` reset after selecting does nothing now (no card animation). | Delete those four lines. | fixed |
| 4 | If the first turn of a round ends with no text (a failed request), `endTurn()` removes the turn but not the round heading written before it. Rare. | Remove the heading with the turn when it is the last child. | fixed: `endTurn()` removes a heading left directly above the empty turn and resets `shownRound`, so the next turn writes it again. Not exercised in the browser (the mock never sends an empty turn). |

## Not checked
- Forced-colour mode (not emulated). Taken seats keep a border and their initial, and the speaking seat uses an outline, so they should stay visible.
- A full keyboard walk by hand. The focus rule is unchanged (lamp outline on every button, link and roster row).
- PDF export: `pdf.js` is untouched and carries its own inline styles.
- Before and after screenshots were taken in the browser pane only; none were saved as files.
