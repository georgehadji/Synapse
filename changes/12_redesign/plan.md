---
status: done   # planned | approved | done
commits: [9e35580]
---

# Redesign: the council chamber

## Goal
Synapse gets a visual identity of its own: a council that sits, speaks in turn and rules. The user sees who sits on their council as seats around a table and reads the debate like a script. The ruling is laid out like a decision, not like a card of fields. Behaviour does not change: same phases, same buttons, same data.

## What is there now (2026-12-16, live site)
- Near-black (`#000`) with one bright green accent (`#10b981`). This is the most common look of generated apps, and nothing in it says "council".
- Tracked ALL-CAPS labels everywhere: "WHAT SHOULD THE COUNCIL DO?", "DISRUPTOR MODE", speaker names, every verdict heading.
- Every screen is built from the same rounded dark cards: 25 identical thinker cards, debate bubbles and the verdict box.
- Inter plus Playfair Display, the default pairing, with a neon thinker palette (`#ff00ff`, `#00ffff`, `#ffff00`) that clashes with itself.

## Design plan

### Colour: night session, lamp light
| Token | Hex | Role |
|---|---|---|
| `--ink` | `#1C1A2E` | Page: a deep indigo, the chamber at night, not black |
| `--bench` | `#262340` | Raised surfaces: the table, seats, inputs |
| `--porcelain` | `#EDEBF5` | Text (about 14:1 on `--ink`) |
| `--dusk` | `#A7A2C2` | Secondary text and rules (about 7:1) |
| `--lamp` | `#E8A33D` | The one accent: who is speaking, the primary action, focus |
| `--ember` | `#D9534F` | Errors and the safety note only |

The thinker colours stay one per thinker (25 ids, the same tokens). Each is re-tuned to the same lightness and a lower chroma (`oklch(0.78 0.11 h)`), so all 25 sit together on indigo. Each keeps its hue: Marcus Aurelius stays gold, Jung stays magenta.

### Type: one family, three cuts
One superfamily, Alegreya, a literary typeface drawn for long reading. It has full Greek, including the polytonic accents of Socrates' and Aristotle's original quotes (checked on Google Fonts: `greek` and `greek-ext` subsets for all three cuts).
- **Alegreya** (serif): the question, the debate, the verdict and the dialogue. Line-height 1.6, measure 62ch at most.
- **Alegreya SC** (true small capitals): speaker names and section names in the verdict. These are real small caps, not tracked-out uppercase, and they replace every ALL-CAPS label.
- **Alegreya Sans**: controls, the counter and the roster's field line.

Scale (Bringhurst's 1.25 step from 17px): 13.6 / 17 / 21 / 26.5 / 33 / 41.5px. Buttons and labels use sentence case.

### Layout
Left-aligned reading column (`--content-width` stays 720px); the seat arc is the only centred element.

```
Question                      Selection                     Debate
┌──────────────────────┐      ┌──────────────────────┐      ┌──────────────────────┐
│ Synapse     EN GR ⚙ ⓘ│      │      ◜ ● ● ○ ○ ◝     │      │      ◜ ● ◉ ● ●  ◝    │  ← the table, small:
│                      │      │   Marcus  Jung       │      │ Should I leave my…   │    the speaking seat
│ (Decide) (Brainstorm)│      │ 2 of 3–5 seats taken │      │ Round 1              │    glows lamp-amber
│                      │      ├──────────────────────┤      │ Marcus   Text of his │
│ What should the      │      │ Antiquity            │      │ Aurelius turn, set…  │  ← script: name in
│ council hear?        │      │  Socrates  470–399 BC│      │ Jung     Text…       │    small caps in a left
│ ____________________ │      │  Laozi     6th c. BC │      │ Round 2              │    column (stacked on
│ ____________________ │      │ Renaissance …        │      │ …                    │    phones)
│  [ Call the council ]│      │ Modern …  Living …   │      │                      │
│                      │      │ [Back]    [Convene]  │      │                      │
└──────────────────────┘      └──────────────────────┘      └──────────────────────┘
```

- **Question.** The question field is the hero. It is a large serif writing surface with a single underline instead of a boxed textarea, so typing the question feels like writing it into the record.
- **Selection.** The memorable element is the council table: an arc of 3–5 seats at the top. A seat fills with the thinker's colour and initial when picked, and empties when unpicked. Below it, the roster is an index grouped by era (Antiquity, Renaissance to Enlightenment, Modern, Living), with the era groups from `SynapseEngine.eraFacts()`. Each row shows name, years and field, not a card. The presets stay as three plain text buttons.
- **Debate.** The table shrinks to a strip above the transcript, and the seat of the thinker speaking glows `--lamp`. The transcript reads like a play script. Round 1–3 headings are real numbering, because rounds are a sequence. A turn is the speaker's name in small caps in a left column with the text beside it (stacked under 481px). Bubbles and their coloured left borders go: the colour moves to a small seat dot beside the name.
- **Verdict.** The recommendation leads in the larger serif size. Reasoning, the strongest cases, the split, the next step and "what would change it" follow as a definition list, each with its small-caps term in the margin. The agreement meter and the Insight Map keep their data and take the new colours.
- **Brainstorm.** Idea cards become entries in the same index style, grouped by thinker, so the shortlist reads as a ranked list (it is one).
- **Modals.** Same content, on `--bench`, with no glow shadow.

### Motion
One moment only: when the council is full, the seats close the arc in a single 400ms ease (replacing today's grid pulse). The `.status-message` loop stays. Everything else changes only in answer to a press. Reduced motion stays as it is.

### Principles
1. The council is a table. Who sits is always visible.
2. Text is read, so it is set for reading: one literary serif, a narrow measure, real small caps.
3. One warm light, `--lamp`, marks what is happening now. Nothing else glows.

## Review against the brief
- **Dark page with one accent.** That is still close to the common default. It is kept because the lamp-lit speaking seat needs a dark room and is the one bold idea. Against the default: the page is a colour (indigo), not black; the accent is warm and marks only "now"; and identity comes from the 25 thinker colours, not from the accent.
- **Cards.** Re-skinning today's cards would be the SaaS card kit again. The roster becomes an index grouped by era instead, since era is real information the roster already carries. The debate drops its bubbles for a script.
- **Verdict.** A broadsheet layout with columns and hairline rules was the other obvious choice, and it is a default too. Chosen instead: one reading column with terms in the margin.
- **Labels.** Every ALL-CAPS tracked label becomes sentence case or true small caps. There are no middle-dot meta strings and no arrows in button text ("Change council" loses its ←).

## Scope
- `style.css`: new tokens and new rules for every phase. The layer structure, focus outline, touch targets, mobile tiers, the sticky selection bar and print stay as `map/design.md` says.
- `index.html`: the font link, the seat-arc container on the selection and debate phases, and the roster markup hook. All text keeps `data-i18n`.
- `app.js`:
  - `renderSeats()`, the only code that draws the arc (from `state.selectedThinkers`, and the speaker during a debate).
  - `renderThinkers()` groups rows by era.
  - The debate turn markup in `renderDebate()`: name column and text; the inline `borderLeft` goes.
  - The verdict as a `<dl>`.
  - The roster order within each era stays `THINKERS` order.
- `i18n.js`: era group names and the new button labels ("Call the council", "Convene"), in EN and GR.
- `logo.svg`: recoloured. Its hex values must equal `--accent` and `--accent-secondary` (a test checks this); those tokens become the lamp colours.
- `map/design.md`: fonts, palette, the seat arc, the script layout, no cards.
- `tests/engine.test.js`: if era grouping needs a pure helper, it goes in `engine.js` with a test. It also gets a test that every thinker lands in exactly one era group.

## How it is checked
- `node tests/engine.test.js`.
- The mock browser run (`tests/CONTEXT.md`), through every phase, at 375px and desktop, EN and GR, with screenshots before and after for the owner.
- Keyboard: every control is reachable, with a visible lamp outline. Forced colours: seats and focus still visible. Contrast of every text token at least 4.5:1.
- Print and PDF: unchanged (the PDF has its own inline styles).

## Decisions for the owner (defaults in bold)
1. Page: **dark indigo, as above**, or a light version (porcelain page, indigo ink, the same lamp accent).
2. Roster: **grouped by era**, or one list in today's order.
3. Button words: **"Call the council" / "Convene"**, or keep "Proceed to council selection" / "Analyze".

## Out of scope
- The PDF export layout, the About text, prompts and any behaviour.
