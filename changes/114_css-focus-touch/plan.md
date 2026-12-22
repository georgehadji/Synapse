---
status: done   # planned | approved | done
commits: [14a49f1]
---

# Fields, focus and hover on touch, and what is left to clear in style.css

## Goal
A second audit of `style.css` (2026-12-22, after change 113) found five small bugs and two cleanups. Step A fixes the bugs. Step B clears and merges rules; its only visible differences are the two named in B2.

## Step A: the bugs

### A1. Fields are too small on phones
`@media (height <= 700px)` is meant for short desktop windows but matches most phones, so the fields of Settings and the search of the sidebar are 12px there (measured at 390×664). The question is 15px and the source fields 14px. iPhones zoom the page in when a field under 16px takes the focus.

- The compact sizes of `.settings-label`, `.settings-input` and `.btn-settings` move to the block for short desktop windows, `(width > 768px) and (height <= 700px)`.
- After it, `@media (pointer: coarse)`: the question, the Settings fields and the source fields are `--fs-base` (16px). The question keeps its 24px line, so the composer keeps its height.
- Difference: on a phone, Settings is a little taller and scrolls sooner.

### A2. The focus ring is cut off on Decide's run screen
`.debate-container { overflow: hidden }` clips the ring of "Change question" at the left and the top.

- The `overflow` goes. The jury's sheet and the verdict screen also stop being scroll boxes: neither ever scrolls by itself, because both grow with their content (measured), and they clip in the same way.

### A3. More contrast: sheet edges are stronger than field edges
`prefers-contrast: more` raises `--border` above `--control`, so what can be used looks weaker than what cannot.

- `--control` joins that block, at the same value as `--muted` there, in both themes.

### A4. One focus ring
Settings fields only change the colour of their edge. Source fields, the checkbox and every `<summary>` get the browser's own ring.

- The shared `:focus-visible` rule also names `input`, `select`, `textarea` and `summary`; so does the rule that starts the ring from transparent.
- `.settings-input:focus` goes. The composer and the mode menu keep their own forms.
- Difference: a Settings field shows the blue ring when it is clicked, as the question box of the dialogue does.

### A5. Hover on touch, and on disabled buttons
On a touch screen the hover style of a tapped control can stay until the next tap. Disabled Settings buttons still react to hover.

- Every `:hover` rule goes inside `@media (hover: hover)`. The scrollbar rule of About stays as it is: it is for a mouse only.
- Where a rule also has a state that must show on touch (`[aria-pressed]`, `:active`, an open menu), only its `:hover` part moves.
- `.btn-settings`, `.btn-settings-secondary`, `.btn-secondary` and `.history-delete` skip disabled controls, `aria-disabled` included. The condition is written in `:where()`: as a plain `:not()` it would make `.btn-settings:hover` beat `.btn-settings-secondary:hover`.

## Step B: the cleanup

### B1. Rules that do nothing
- The scrollbar rules of `.arena` and `.phase`, with the scroll boxes of A2; `#verdict-phase`, whose `overflow` is written twice.
- Print: black, white and "no background" repeated for elements the `*` rule of the same layer already covers. Borders and the agreement bar stay.
- `.status-message.is-done`, and the line in `app.js` that sets the class: nothing animates that line any more.
- `.skip-link:focus-visible`: the rule before it applies only without the focus.
- The `vh` lines before `dvh`: `light-dark()`, which every colour needs, is newer than `dvh` in every browser.

### B2. Rules written more than once
- About and Settings share one rule for their sheet; each keeps its own padding, width and height.
- A token `--float-shadow` for the mode menu, the composer and the notice. **Visible:** the notice's shadow goes from 50% black to the 10% of the other two.
- `accent-color: var(--accent)` on `:root`. **Visible:** the "save my questions" checkbox is ink, not the browser's blue.

## Files
`style.css`, `app.js` (one line), `tests/engine.test.js`, `map/design.md` (focus, touch, `dvh`, the shadow token).

## How it is checked
- Both test suites. New tests: every `:hover` outside a scrollbar rule is inside `@media (hover: hover)`; the fields are 16px under `(pointer: coarse)`, after the short-window block; the ring's rule names the fields and `summary`; `--control` is in the contrast block. Each is broken once on purpose to see it fail.
- Mock run in the browser, all four modes, at 375px and 1100px: no sideways scrolling, also at 320px and with a long unbroken word in an answer; a long Decide run still scrolls with the page.
- With emulated touch: field sizes at 390×664 and in landscape, and no hover style after a tap. With emulated contrast: the edges.
- Keyboard: the whole ring on "Change question", a Settings field, a source field, the checkbox and a fold-out heading, light and dark.
- Hover on an enabled and a disabled Settings button of each kind.
- Step B: computed styles of every element on every screen, before and after, at both widths and in both themes. Any difference must be one named here.
- Print to PDF from the start page, Decide and Critique: the same number of pages as in change 113's review.

## Out of scope
- What change 113 left out for a reason: the scrollbar rules of the windows for older Safari, the reduced-motion block, the second names of tokens, the double light and dark icon rules.
- The two open rows of change 113's review (the wheel over the dimmed area in Safari and Firefox; the browser's ring around the whole Settings window).
- Raw values that equal a spacing token: no gain a user sees.

## Risks
- Without the scroll boxes, something too wide would widen the page instead of being cut. The checks at 320px and with a long word are for this.
- The zoom on iPhones and the hover that stays after a tap cannot be tried here; they need a real phone.
