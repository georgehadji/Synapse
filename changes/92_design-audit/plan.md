---
status: done      # planned | approved | done
commits: [d506761]
---

# Design audit: findings and a phased plan

Walked on 2026-12-19 with the mock at 1440, 768 (light theme) and 375 px (dark): question screen, mode menu, Decide (jury and verdict), Brainstorm, Critique, Pythia. Rules: `map/design.md`. Nothing here is built until the owner approves a phase.

## Overall
The ledger look holds: one sheet per thing, one ink, one hue, the same result layout in Brainstorm, Critique, Refine and Pythia. The weak spots are leftovers of the thinker era and one screen, Decide, that no longer matches the others.

## Phase 1 — Critical
1. Decide jury cards: the heading `h4.debate-speaker` is empty, so each proposal and critique is a coloured dot with no name → it reads "Model A" like every other mode → the user cannot tell whose proposal a card is, and the verdict's "Model A: …" points at nothing. Cause: `delphiCard(p.member)` reads `member.label`, which Decide's members (`debate.js` line 26) do not have. One field: `label: thinker.label` in the member. (Functional fix, one line; flagged because it is a bug, not styling.)
2. Footer "Synapse era: Convergence" on every result → removed → a leftover of the thinker eras (change 84) that means nothing to the user. `setEra()`, `renderEra()`, `#era-display`, `.era-display` CSS and the `era_*` strings go. (Removes a dead element: outside pure styling, flagged.)
3. Header tagline "First Principles Thinking Engine" (and "Accelerating Decision Making" in About) → "A council of AI models" / "Ένα συμβούλιο μοντέλων" → the page title, description and social image all say council of models since change 84; the header says something else.
4. Decide's run screen shows no draft banner, while Critique, Refine, Pythia and Brainstorm do → add the `.run-banner` to `#debate-status` through `setRunStatus()` → the same "is it finished?" confusion the other modes fixed (changes 85, 90).

## Phase 2 — Refinement
5. Copy button is 32px tall (`.btn-copy` `min-height: 2rem`) → `var(--touch-target)` → the one button under the 44px rule in `map/design.md`.
6. Gap under "The steps" / "The rounds" headings is 48px (heading margin plus the phase gap), against 16px under every heading inside a sheet → set the heading's bottom margin to 0 so only the phase gap remains (`var(--space-4)` total) → headings belong to what follows them.
7. Verdict dimension notes are centred multi-line text under the radar → left-aligned in two columns on desktop, one on the phone → centred body text breaks the left edge every other block uses.
8. Brainstorm's pending box is a dashed box inside the bordered Idea Map sheet → no border on `.idea-map > .final-pending` → one frame, as in the other modes.

## Phase 3 — Polish
9. Decide's jury, before the first proposal, shows an empty sheet below the progress bar → hide `.critique-rounds:empty`-style until it has content (the arena's `:empty` rule) → an empty box looks broken.
10. Phone composer placeholder is cut ("strategic challen…") → shorter per-mode placeholder on narrow screens, or a two-line box → the prompt should read whole.
11. Run banner text is repeated in full on every status tick for screen readers → the draft note in a separate, non-live span of the banner.

## Design system updates
None new: every value above is an existing token (`--touch-target`, `--space-4`). `map/design.md` loses the era footer and gains one line on the Decide banner when those are built.

## Implementation notes
- `debate.js` line 26: member gets `label: thinker.label`.
- `app.js` `setEra`/`renderEra`/`FUTURE_ERA` and their two callers; `index.html` `#era-display` and its separator; `style.css` `.era-display` rules; `i18n.js` `era_synapse`, `era_convergence`.
- `index.html` `.tagline` and `.about-final-tagline` text via `data-i18n` keys in `i18n.js` (EN, GR).
- `debate.js`: status writes go through `setRunStatus(status, …)`; `#debate-status` gets class `run-banner` and `role="status"`.
- `style.css` `.btn-copy` `min-height: 2rem` → `var(--touch-target)`.
- `style.css` the result-section headings above `.critique-rounds` (`.dimensions-title` outside a sheet): `margin-bottom: 0`.
- `style.css` verdict legend rows: `text-align: start`, grid of two columns from 769px.
- `style.css` `.idea-map > .final-pending { border: 0; padding-inline: 0; }`.

## Changes during the work
- Item 4 is a plain note under Decide's progress bar, not the `.run-banner`: Decide already has a progress bar, and its verdict opens on another screen, so the banner's "appears above the steps" would be wrong.
- Item 3: both taglines read the one new key `tagline` ("A council of AI models" / "Ένα συμβούλιο μοντέλων AI"); before, they were English-only text in `index.html`.
- Item 2 also removed the era line from the PDF header (`era`, `era_label`), the other reader of `state.era`.
- Item 6: the heading's bottom margin is `calc(var(--space-4) - var(--space-6))`, so it sits 16px from its sheet and 32px from the one above.
- Item 10: shorter placeholders in both languages for Decide, Critique, Refine and Pythia.

## Check results
- Tests all passed; lint 0 FAIL, 10 WARN; inspect 0 FAIL, 2 WARN (baselines).
- Browser (mock, EN): Decide at 768 px: no empty sheet before the first card, the note under the bar, cards headed "Model A/B/C", verdict footer without the era, Copy 44px tall, dimension notes left-aligned in two columns. Critique: banner holds two spans and only the line changes; "The steps" 16px from its sheet, 32px above. Brainstorm at 375 px: one frame around "The Idea Map: not ready yet". At 375 px every placeholder in EN and GR fits the composer (widest 254px of 302px).
- Not checked: a screen reader, the printed PDF, Greek on the run screens.
- Seen and left for another change: while Brainstorm runs on a phone, the short page is centred, so it opens with a large gap above "Change question".
