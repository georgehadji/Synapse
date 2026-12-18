---
status: done   # planned | approved | done
commits: [798bfa1]
---

# Change 72: the mode menu in the composer

## Goal
The modes are chosen from a menu inside the composer that says what each one does, instead of a row of
tabs above it. On a phone the five tabs no longer wrap to two rows, and the question gets its own row,
so its placeholder is no longer cut off by the Premium pill.

## Why
Research of the mode switch (screens at 1440, 768 and 390px, and the user's phone screenshot in Greek):
- Five tabs wrap to two rows on a phone ("Βελτίωση / Πυθία" alone on the second). Apple's guidelines ask
  for "no more than about five segments on iPhone"; Material allows 2 to 5 and suggests another
  component beyond; the taste-skill app-screen rule is that tabs never wrap.
- Nothing on screen says what a mode does: "Pythia", "Critique" and "Refine" are names only, and each
  mode's placeholder, the one hint, is cut off on a phone ("Τι να εκτιμήσει ή να π…").

## Design
- **The button.** In the composer, left of Premium: the chosen mode's name and a small chevron
  (`.mode-button`, `popovertarget="mode-menu"`), 32px tall like the other composer controls, hit area 44px,
  plain text in `--text-primary` with a `--raised` hover, no fill at rest.
- **The menu.** A native `popover` (`#mode-menu`, light dismiss and Esc for free). Inside, the existing
  `<fieldset class="mode-switch">` and its five radios, so `applyMode()`, `applyModes()` (which hides the
  modes a key cannot run) and the change handler keep working unchanged. Each option is two lines: the name
  (`--fs-sm`, 500) and one line on what it does (`--fs-xs`, `--text-secondary`); the chosen one has a check
  and the `--raised` tint. Choosing a mode closes the menu and puts focus back in the question.
  Opening it puts focus on the chosen radio, so the arrow keys move between modes as now.
- **Placement.** Under the button with CSS anchor positioning (`anchor-name` / `position-anchor`,
  `position-try-fallbacks: flip-block` so it opens upward when there is no room below), behind
  `@supports (anchor-name: --a)`. Without it the popover keeps its default place, centred on the screen.
  It floats, so it takes the composer's shadow; 280–320px wide, never past the margins.
- **The composer on a phone** (below 481px): two rows, always: the question at full width on top; under it
  the mode button and Premium on the left, the send arrow on the right. This is the `.is-tall` layout made
  the default there. From 481px it stays one row: mode, Premium, question, send.
- **Removed**: the tab row above the composer (`.mode-options` track and its styles). The question screen
  is then one block: the composer and its hint, centred as now.

## Words (EN / GR)
New keys `mode_desc_debate`, `mode_desc_brainstorm`, `mode_desc_critique`, `mode_desc_refine`,
`mode_desc_delphi`, and `mode_menu_label` (the button's name: "Mode: {mode}" / "Λειτουργία: {mode}"):
- Decide: "Each thinker proposes an answer, they score each other, a verdict follows." /
  «Κάθε στοχαστής προτείνει, βαθμολογούν ο ένας τον άλλον, ακολουθεί ετυμηγορία.»
- Brainstorm: "The council proposes ideas, grouped and scored into a map." /
  «Το συμβούλιο προτείνει ιδέες, ομαδοποιημένες και βαθμολογημένες σε χάρτη.»
- Critique: "One model answers, another reviews and improves it, in turns." /
  «Ένα μοντέλο απαντά, ένα άλλο το ελέγχει και το βελτιώνει, εναλλάξ.»
- Refine: "One model answers, grades its own answer and revises it." /
  «Ένα μοντέλο απαντά, βαθμολογεί την απάντησή του και τη διορθώνει.»
- Pythia: "The council estimates a number over rounds until it agrees." /
  «Το συμβούλιο εκτιμά έναν αριθμό σε γύρους, μέχρι να συμφωνήσει.»

## Scope
- `index.html`: the button and the popover in the composer; the fieldset moves into the popover; each
  label gets its description.
- `style.css`: `.mode-button`, `#mode-menu` and its options; the composer's phone layout; the
  `.mode-options` track removed; forced colours: the chosen option gets `Highlight`.
- `app.js`: `applyMode()` sets the button's text and name; the change handler closes the menu and focuses
  the question; on open, focus moves to the chosen radio.
- `i18n.js`: the six keys above, EN and GR.
- `tests/engine.test.js`: the change 60 test that wanted `.mode-options` to wrap is replaced; new checks below.
- `map/design.md`: the question-screen and composer lines (13, 14).

## How it is checked
- Tests: the composer holds the mode button with `popovertarget="mode-menu"` and the popover holds the
  fieldset with five radios; every `mode_desc_*` and `mode_menu_label` key exists in EN and GR; the phone
  rule puts the question on its own row; no `.mode-options` rule is left.
- Browser, mock, 390px and 1440px, EN and GR: the menu opens under the button (above it when there is no
  room), lists the modes with their lines, Esc and a click outside close it, a choice closes it and changes
  the placeholder and the button; with a FreeLLMAPI key (1 LLM) the menu lists only the modes it can run;
  the keyboard reaches the button, opens the menu, moves with arrows, chooses with Space; the phone
  placeholder is no longer cut off.
- Gates: tests; lint 0 FAIL (11 WARN); inspect 0 FAIL (1 accepted WARN), screenshots at three widths read.

## Out of scope
- The council and run screens; the About text; any change to what a mode does.

## Changes during the work
- The button's name is a hidden "Mode:" / "Λειτουργία:" before the visible mode name (`mode_menu_label`), not a "{mode}" template: `setLanguage()` relabels `data-i18n` text and would have shown the placeholder.
- A pointer's click closes the menu, a keyboard's does not: arrow keys also fire a click on the radio, so `app.js` tracks `pointerdown` instead of `event.detail` (a label tap passes no detail to the radio in every browser).
- The menu is 22rem wide (it ends by the composer's edge on a phone) and uses `position-try-order: most-block-size`: at 390px in Greek it is taller than the room under the composer, so it opens above it.
- On a phone the Greek Decide placeholder still ends cut ("…στρατηγική σας π…"): it is longer than one row even at full width. Pythia's and the others' now fit.

## Check results
- `node tests/engine.test.js` all passed (the change 60 and 62 markup checks follow the new markup; the wrap check is gone; a change 72 test added). Lint 0 FAIL, 11 WARN; inspect 0 FAIL, 1 WARN (`hero-void` at 1440px).
- Browser, local server, OpenRouter `mock-key`:
  - 390px, GR, dark: the composer is two rows (question; mode button and Premium, send); the menu opens above the composer, lists the five modes with their lines, the chosen one tinted with a check; the button reads "Λειτουργία: …" to a screen reader and is announced expanded.
  - Keyboard: Enter on the button opens it with focus on the chosen mode; ArrowDown twice moves to Critique and applies it while the menu stays open; Space chooses and closes it, focus in the question; Esc closes it.
  - Pointer: a click on "Βελτίωση" chooses Refine, closes the menu, focus in the question, button and placeholder follow.
  - OpenAI key (1 LLM): the menu lists only Brainstorm and Refine, and the chosen mode moves to Brainstorm.
  - 1440px, EN, light: one row (mode, Premium, question, send); the menu opens under the button.
