---
status: done   # planned | approved | done
commits: [5397690]
---

# Change 64: the mode question goes; Delphi is called Pythia

## Goal
The mode buttons stand without the "What should the council do?" line above them, and the fifth mode is shown
as Pythia (Πυθία) instead of Delphi (Δελφοί).

## Scope
- `index.html`: the mode switch's `<legend>` goes. The `fieldset` keeps the same name for screen readers through
  `data-i18n-aria="mode_label"` (`setLanguage()` turns it into an `aria-label`), so the group of radio buttons is
  still announced as "What should the council do?".
- `style.css`: the `.mode-switch legend` rule goes with the legend.
- `i18n.js`, English and Greek: the visible name only.
  - `mode_delphi`: "Delphi" → "Pythia"; "Δελφοί" → "Πυθία".
  - `delphi_title`: "Delphi panel" → "Pythia"; "Ομάδα Δελφών" → "Πυθία".
  - `confirm_leave_delphi`: "The current Delphi panel will be lost." → "Pythia's current panel will be lost.";
    "Η τρέχουσα ομάδα Δελφών θα χαθεί." → "Η τρέχουσα ομάδα της Πυθίας θα χαθεί."
- Not renamed: the mode key `delphi`, `delphi.js`, the `delphi-*` ids, the `delphi_*` string keys and the engine's
  `Delphi*` names. They name Reasoner's Delphi method, which is still what the mode runs (as Decide kept the key
  `debate` in change 62). The prompts sent to the models are unchanged.
- `map/architecture.md`: the Delphi entry says the mode is shown as Pythia.

## How it is checked
- Tests: a test that the mode switch has no `<legend>` and carries `data-i18n-aria="mode_label"`, and that no
  English or Greek string the page shows still says "Delphi" or "Δελφ".
- Gates: `node tests/engine.test.js`; lint 0 FAIL (11 WARN baseline); inspect 0 FAIL (1 accepted WARN).
- Browser with the mock: the question screen in English and Greek at 1440px and 390px (no line above the modes; the
  fieldset's accessible name is the old question); a Pythia run shows "Pythia" / "Πυθία" as its title; no console
  errors.

## Out of scope
- Renaming the code, files and string keys from delphi to pythia.

## Changes during the work
- None.

## Check results
- `node tests/engine.test.js` all passed; lint 0 FAIL, 11 WARN; inspect 0 FAIL, 1 WARN (`hero-void` at 1440px).
- 1440px and 390px screenshots: no line above the modes; "Pythia" is the fifth button.
- The fieldset has no legend; its `aria-label` is "What should the council do?" / "Τι να κάνει το συμβούλιο;". The
  button reads Pythia / Πυθία; a mock Greek run is titled "Πυθία", in English "Pythia". No console errors.
