---
status: done      # planned | approved | done
commits: [8569eb0]
---

# Redesign: the ledger (light, one ink, one hue)

## Goal
Synapse looks like a calm, exact tool in the manner of Apple's own apps: a light stone page, white sheets, near-black type and controls, and one blue that marks only what is happening now. The council table stays the one thing only Synapse has. Behaviour does not change: same phases, same buttons, same data.

## How the direction was chosen
- The owner asked (`/taste-skill`) for an awwwards-level design "by a senior web designer of Apple".
- Synapse is worked in, not scrolled once, so the skill's **app run** applies (`references/app-screens.md`): no display type, no entrance animations, colour on data and status only.
- The skill dealt two styles for this brief; I chose **Achromatic ledger** (seed 390037899). It suits one person reading and deciding in a single session. The other (Framed sheet) is a sidebar shell for multi-screen B2B tools, and Synapse has no screens to navigate between.
- **One redraw, for a stated reason:** the sheet deals Geist, which has no Greek. Synapse is bilingual, so the face is **Commissioner** instead: a variable grotesk with full Greek, drawn by the Greek type designer Kostas Bartsokas.

## What is there now (change 12, measured by the skill's inspector)
- 0 FAIL, 2 WARN: three typefaces in use (Alegreya, Alegreya SC, Alegreya Sans), and a 508px blank band at 768px.
- The skill's house rules ban the indigo page outright, and a serif display face reads as a landing page on an app screen.
- Before-screenshots: `.taste-skill/before/` (not committed).

## Design plan

### Colour
| Token | Hex | Role |
|---|---|---|
| `--ground` | `#f4f3f1` | Page: a pale stone, one level off white (the face: a ground from the product's world, the agora's marble) |
| `--surface` | `#ffffff` | Sheets: the question, the roster, the script, the verdict |
| `--raised` / `--active` | `#eeeeee` | Secondary pill, segmented track, selected row |
| `--border` / `--rule` / `--control` | `#e6e6e6` / `#f0f0f0` / `#d4d4d4` | Sheet edges, row rules, control edges |
| `--text` | `#0a0a0a` | All reading text |
| `--muted` | `#6b6b6b` | Labels, meta (about 4.9:1 on the ground) |
| `--accent` | `#141414` | The one primary action, the focus ring, the logo |
| `--now` (new) | `#1d5fbf` | The one hue: the speaking seat, the consensus fill, the Insight Map's polygon. Under 1% of pixels |
| `--negative` / `--positive` | `#c4242a` / `#2e7d32` | Errors and the safety note / the copy-done tick |

Thinker colours become identity, not decoration: each `--color-<id>` is a mid tone (OKLCH lightness 0.62, chroma 0.12, hues kept apart) used only on the seat dot, and a pale tint of it fills a taken seat. Names are set in ink.

### Type
One family, Commissioner (400, 500, 600), tabular figures on every count. Sizes: 12 meta · 14 controls and labels · 16 reading (debate, verdict, dialogue, at 1.6 leading) · 20 the question as typed · 24 titles (one h1 per phase). Nothing larger: app titles stay at 24px. Sentence case throughout; small caps go with Alegreya SC.

### Layout, screen by screen
Each screen names its one question; the biggest thing on it answers it.

| Screen | Its question | What is biggest | The one action |
|---|---|---|---|
| Question | What should the council decide? | The question sheet: white, 720px, the text at 20px | "Call the council", near-black |
| Selection | Who sits on the council? | The table: seats on a white sheet, "3 of 5" beside the title | "Convene", near-black, in the title row |
| Debate | What is each thinker saying? | The script on a white sheet, 680px measure, round headings at 16/600 | Pause / stop |
| Verdict | What did the council conclude? | The recommendation at 20/500 under the h1, then the `dl` on row rules | Copy / New inquiry |

- **Header:** a 48px bar with a 1px rule: the mark and "Synapse" on the left; EN/GR as a segmented control, API key and About as text buttons on the right. The tagline moves under the question screen's h1 as its grey second line.
- **Shell:** no sidebar (Synapse has one path, not destinations). A centred 1088px column, one 12px gutter, 24px sheet padding, 8px sheet radius, 6px control radius. Sheets have a 1px border and no shadow; only modals and the tooltip float.
- **The council table (the one element only Synapse has):** kept from change 12, restyled: white seats with a 1px edge; a taken seat fills with the thinker's pale tint and shows the initial in ink; the speaking seat takes a 2px ring in `--now`. Names show from 769px.
- **Roster:** era groups as sections of one white sheet, rows on 1px rules, two columns from 769px. A selected row takes the `--active` fill and a filled dot. Presets become grey secondary pills.
- **Mode switch (Decide / Brainstorm):** a segmented control (track `#eeeeee`, white active pill).
- **Consensus and progress:** a track at the true ratio, the fill in `--now`, the figure in tabular digits beside it.
- **Insight Map (radar):** one series in `--now` with a 14% fill, grid `#e5e5e5`, labels 12px grey; no glow.
- **Brainstorm, dialogue, modals:** the same sheets and rules; idea entries on row rules; modal titles at 20/600.
- **Phone (390px):** 16px margins; the header keeps the mark and EN/GR, with the rest as text buttons; the roster in one column; 44px touch targets kept.

### Motion
Feedback only: press, hover, focus, a modal opening. The seat arc closing in when the council is full stays as the one moment (400ms, dropped under reduced motion). The status line's pulse goes: a static "Thinking…" with the speaking seat lit says the same.

## Scope
- Files touched, and why each:
  - `style.css`: new tokens, Commissioner, every rule restyled to the ledger; Alegreya and small caps removed.
  - `index.html`: the font link (Commissioner only); the tagline moves to the question screen's subline.
  - `app.js`: chart colours read the new tokens (`--text`, `--muted`, `--now`); nothing else, unless a rule needs a class.
  - `logo.svg`: stops become the new `--accent` / `--accent-secondary` values (a test ties them).
  - `map/design.md`: the look, tokens, type, seats, roster and motion lines rewritten.
  - `.gitignore`: add `.taste-skill/` (the skill's working files and screenshots).
- Behaviour that changes: none. Visual only.

## How it is checked
- Tests added or changed: none; `node tests/engine.test.js` must pass unchanged (layers, `--color-<id>` for every thinker, logo stop colours, `!important` only in print and reduced motion).
- The skill's gate: `lint.mjs --app` and `inspect.mjs --app` at 1440, 768 and 390 with 0 FAIL; every screenshot read; the critique written into `review.md`.
- Browser check (mock mode): question, selection, debate, verdict, dialogue and brainstorm, in EN and GR, at 375px and 1280px; no horizontal scroll; the speaking seat lit; the Insight Map renders.
- Contrast: every text token at 4.5:1 or more on the ground and on white.

## Out of scope
- Any change to prompts, engine, API calls, phases or copy beyond moving the tagline.
- A dark theme (this change is light only; a dark variant would be its own change).
- PDF export styling (`pdf.js` keeps its own inline styles).
