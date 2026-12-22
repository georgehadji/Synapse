---
status: done   # planned | approved | done
commits: [92b8ebc]
---

# Three style bugs, and the dead and repeated rules in style.css

## Goal
An audit of `style.css` against current CSS practice (2026-12-22) found three bugs a user can see, and rules that no longer do anything. Step A fixes the bugs. Step B removes and merges rules without changing how any screen looks.

## Step A: the bugs

### A1. "New inquiry" shows while Critique and Refine still run
The buttons' box has the `hidden` attribute until the run ends, but `.verdict-actions { display: flex }` beats it. Only Brainstorm has a rule against that. A press in the middle of a run stops the run and starts over without asking.

- A third layer, last in the order: `@layer app, print, hidden;`, with one rule, `[hidden] { display: none; }`. `hidden` then always hides, whatever a component's `display` is, with no `!important`.
- The ten separate `[hidden]` rules go. The `:not([hidden])` conditions stay where they decide layout (the room beside the sidebar and the rail).
- `#verdict-actions` (Decide) uses the `hidden` attribute like the others, in place of an inline `display` set in `index.html`, `app.js` and `debate.js`.

### A2. The page moves sideways when a window opens
`body:has(dialog[open]) { overflow: hidden }` removes the scrollbar, so on a long page everything moves by half its width (measured: about 8px).

- `scrollbar-gutter: stable` on `html`. The scrollbar's room is always kept, so the page also stays still when a short screen becomes a long one.
- Cost: where scrollbars take room (Windows), a short page shows an empty strip of the page's colour at the right. Phones and most Macs show no difference.
- To check: the dimming behind a window should not leave a bright strip there. (It did, so the fallback was built: `review.md`, row 1.) If it does, the fallback is to remove the `overflow: hidden` rule and stop the scroll with `overscroll-behavior: contain` on the dialogs.

### A3. Printing from the browser prints every mode
The print rules show all seven screens. The start page alone prints as 9 pages, with headings of modes that were not used, the hidden Pythia among them. The agreement bar prints white on white. (Export PDF builds its own document and is not affected.)

- Print only `.phase.active`, at the height of its content. For Decide this drops the old jury screen from the paper; the jury's steps are on the verdict screen since change 110 and print when they are open.
- Hide every button of the page (`.main-content button`) in place of the list of button classes.
- The agreement bar keeps its colour (`print-color-adjust: exact`) and its track gets an edge.
- With no inline `display` left, the print layer needs no `!important`.

## Step B: the cleanup (no visible change)

- **Dead rules:** `.roster`, `.btn-new-inquiry`, `.verdict-restart-container`, `.footer-link`, `.about-settings`, `.about-signature`, `.debate-footer`, `.critique-model`, `.critique-rationale`, `.critique-verdict-row`; the tokens `--accent-glow`, `--fs-2xl`, `--space-7`; the empty `@media (hover: hover)`.
- **The council table:** only its strip form is on any page, with every seat taken. `.seats` becomes that form; `.seats-strip`, `.is-full` and `.is-taken`, the arc and the table's edge go, here and in `app.js` and `index.html`.
- **The white sheet** (`--surface`, a 1px `--border-color` edge, `--radius-md`) is written seven times. One rule lists the nine sheets; each keeps only its own padding and layout.
- **Old forms:** `word-wrap` to `overflow-wrap`, `page-break-inside` to `break-inside`, no `-webkit-overflow-scrolling`, the notice's `rgba()` shadow to `color-mix()`, `transform` to `translate` and `scale` (the two windows, the notice, the link hit areas, the copy pulse), `padding-left` in `.policy` to `padding-inline-start`, the rare-idea tag's `float: right` to `inline-end`.

## Files
`style.css`, `index.html`, `app.js`, `debate.js`, `tests/engine.test.js`, `map/design.md` (the layers and their order, `!important`, the council table, the tokens that go, what prints).

## Checks
- `node tests/engine.test.js` and `node tests/credits.test.mjs`.
- New tests: the layer order and the single `[hidden]` rule; no `!important` outside the reduced-motion block; no inline `display` in `index.html` or the scripts; every class in `style.css` exists in the pages or scripts (names built in code are listed in the test); every token is used.
- Mock browser check at 375px and 1100px, light and dark: a Critique and a Refine run (no "New inquiry" until the end), a failed run (it shows), a Decide run (its buttons show with the verdict), and Settings, About and the drawer opened over a long page (nothing moves, no bright strip).
- Step B: the computed styles of every element on every screen, saved after step A and compared after step B, at both widths and in both themes. Any difference must be one listed here.
- Print to PDF from a Decide, a Critique and a Refine result: one mode, no blank pages, no buttons, a visible agreement bar.

## Out of scope
- `::-webkit-scrollbar` rules: kept for older Safari (changes 10, 68).
- The reduced-motion block and its `!important`: deliberate (change 29).
- Second names of tokens (`--text-muted` and `--text-secondary` are both `--muted`): about 160 uses for no gain a user sees.
- The light and dark icon rules written for both the saved and the device theme: they work, and a shorter form needs a new way to draw the logo.
- Asking before "New inquiry" stops a run: with A1 the button is not there during a run.

## Risks
- The new layer beats every screen and print rule, so an element that is `hidden` and yet meant to show would disappear. The audit tried `hidden` on every element with an id: of those the code itself hides, only the action boxes of Critique, Refine and Pythia ignored it.
- `translate` and `scale` apply in a fixed order, unlike a `transform` list. The windows' list was in that order already, so their motion is the same.
