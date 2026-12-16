---
status: done  # planned | approved | done
commits: [64af678]
---

# Accessibility: dialogs, the privacy note, labels, quotes, skip link

## Goal
Keyboard, touch and screen-reader users can use every part of Synapse that mouse users can. The two windows act as real dialogs, every hint can be opened without a mouse, and every label follows the language.

## Facts found (audit, before)
Already right, kept as is: every field labelled, every control named, visible `:focus-visible` ring (2px `--now`), `<html lang>` follows EN/GR, live regions on the speaker, the counter, the dialogue and the brainstorm status, `role="alert"` on errors and toasts, reduced motion respected.

1. About and Settings (`index.html:200`, `:244`) are plain `div`s shown with `.active`: no dialog role or name, focus stays on the header button, Tab walks the page behind, which stays reachable.
2. The privacy note (`index.html:259`) opens only on mouse hover (`.info-icon:hover + .privacy-tooltip`); the icon is a `span` with `tabindex -1`. It sits inside the API key `label`, so the whole note is read as the field's name.
3. In Greek, both close buttons still say "Close" and the privacy icon "Privacy Information" (static attributes, not i18n).
4. A thinker's sourced quote and the "living" note are only in the card's `title`: no touch, no keyboard, read by few screen readers (`app.js` ~365).
5. No skip link to the main content.

## Scope
1. **Dialogs: `<dialog>` and `showModal()`.**
   - `index.html`: `aboutModal` and `settingsModal` become `<dialog aria-labelledby>` pointing at their `h2`; the backdrop `div`s go (the native `::backdrop` replaces them).
   - `modals.js`: open with `showModal()`, close with `close()`. The browser then moves focus in, makes the page behind inert, closes on Escape and returns focus to the opening button. The two `keydown` Escape handlers and the `body.style.overflow` writes go; a backdrop click closes (click on the `dialog` element itself). Settings saves the model on the `close` event, so Escape saves too (today only the button and backdrop paths call `saveModel()`).
   - `style.css`: `.active` selectors become `[open]`; `::backdrop` takes `--backdrop`; change 14's entry and exit motion carries over with `@starting-style` and `overlay` + `display` `allow-discrete`; `body:has(dialog[open]) { overflow: hidden }` replaces the inline style.
2. **Privacy note: a button that discloses.** The icon becomes `<button type="button" aria-expanded aria-controls="privacy-tooltip">` placed after the label, not inside it; the note gets `id` and is linked to the API key field with `aria-describedby`, so it is read as the field's description, not its name. Click or Enter toggles it, Escape and focus leaving close it; hover still shows it. The icon gets a 44px hit area.
3. **Labels in Greek.** `close_label` and `privacy_label` in `i18n.js`; the attributes are set through a `data-i18n-aria` hook in the existing language switch (one loop beside the `data-i18n` one). Test: no `aria-label` or `title` with literal text left in `index.html`.
4. **Thinker quotes.** Each card gets a visually hidden description (`aria-describedby`) with the quote and the living note, and a small tooltip that shows on hover and on keyboard focus (`:focus-visible`), dismissed with Escape. The `title` goes (no double tooltip). For touch, where there is no hover or focus ring: the quote of the thinker just selected shows as a one-line caption under the seats.
5. **Skip link.** First element in `body`: "Skip to content" / "Μετάβαση στο περιεχόμενο", off screen until focused, to `<main id="main" tabindex="-1">`.
- **`map/architecture.md`** (modals section) and **`map/design.md`** (the tooltip and the skip link) updated.

## How it is checked
- `node tests/engine.test.js`, with new tests: both modals are `<dialog>` with `aria-labelledby`; no literal `aria-label`/`title` text in `index.html`; every `data-i18n-aria` key exists in EN and GR; the privacy note `id` is referenced by the API key field's `aria-describedby`.
- taste-skill lint and inspect: 0 FAIL.
- Browser, keyboard only, EN and GR, 1280 and 375: open each window, Tab stays inside it, Escape closes it and focus returns to its button; Settings keeps a changed model after Escape; the privacy note opens with Enter and closes with Escape; a thinker's quote shows on focus; the skip link is the first Tab stop and moves focus to the main content. The accessibility tree read after each step (`read_page`) for names, roles and descriptions.
- Change 14's modal motion checked again (`document.getAnimations()`), and reduced motion.

## Out of scope
- A full screen-reader pass with NVDA or VoiceOver (the owner's machine; the accessibility tree is checked instead).
- Announcing each streamed debate turn (the speaker is announced; the arena is not a live region, on purpose, so streaming text does not flood the reader).
- The PDF export's own accessibility.
