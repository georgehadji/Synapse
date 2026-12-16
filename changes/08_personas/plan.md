---
status: done   # planned | approved | done
commits: [b8f4015, d0c8027]
---

# Personas: accurate, bilingual, distinct, broader

## Goal
The council should sound like the thinkers it names and say nothing they did not say. Every quote on a card has a known source, the Greek UI shows Greek card text, no two thinkers judge a question the same way, the roster covers the lenses it lacks now (ethics, cognitive bias, Eastern philosophy, leading people), and each persona carries what Brainstorm and the closing round need: how they generate ideas and what would change their mind.

## Findings this plan answers
From the persona review (session of 2026-12-16):

| # | Finding | Where |
|---|---|---|
| 1 | Card quotes include misattributions and paraphrases, while the prompt forbids invented quotes | `roster.js` `quote`, card tooltip `app.js` |
| 2 | Field and quote stay English in the Greek UI | `roster.js`, `app.js` card render |
| 3 | Hypatia's persona rests on legend: none of her writings survive | `personas.js` 18 |
| 4 | Overlapping lenses: Newton / Feynman / Curie / Turing (evidence), Munger / Taleb (downside), Musk / Jobs (remove, speed) | `personas.js` |
| 5 | Roster is narrow: 4 of 19 women, one non-Western classical thinker, five from tech or investing; no ethicist, decision scientist, Eastern philosopher or leader of people | `roster.js` |
| 6 | Four living people speak in debates (Musk, Naval, Taleb, Deutsch) | `roster.js` |
| 7 | Personas carry a judging lens only; Brainstorm needs a generating move | `personas.js`, `buildIdeaMessages` |
| 8 | Thinkers have no natural opponents, so rebuttals are generic | `personas.js`, `castBlock` |
| 10 | No "changes their mind when…", so the closing round restates positions | `personas.js`, `castBlock` |
| 12 | Sun Tzu's "conceal your plans" pushes toward deceiving people in personal dilemmas | `personas.js` 11 |

Findings 9 (persona-fidelity eval, paid) and 11 (suggested councils) are out of scope; see the end.

## Design

Data stays data: `roster.js` and `personas.js` remain plain objects, `engine.js` stays the only code that turns them into prompt text, and `app.js` only renders. No new module, no class.

### 1. Quotes with a source (findings 1, 2)
- `roster.js`: each thinker gets `quoteSource` (work or letter and year, e.g. `'Letter to Robert Hooke, 1675'`). A quote whose source cannot be found in the thinker's own works, letters, talks or interviews, or in Wikiquote's sourced section, is replaced by a sourced one; if none fits a card, `quote` becomes `null` and the card shows no tooltip (`app.js` already skips a missing quote).
- Audit before implementation (checked against Wikiquote and the primary text, not from memory):

  | Thinker | Current quote | Status |
  |---|---|---|
  | Marcus Aurelius | "You have power over your mind…" | modern paraphrase → replace with a *Meditations* line, cited by book.section |
  | Leonardo da Vinci | "Learning never exhausts the mind." | doubtful → replace from the Notebooks or drop |
  | Artemisia Gentileschi | "As long as I live, I will have control over my being." | check against her 1649 letters to Don Antonio Ruffo |
  | Carl Jung | "Until you make the unconscious conscious…" | paraphrase of *Aion* → replace with the *Aion* wording or another sourced line |
  | Richard Feynman | "I would rather have questions that cannot be answered…" | not traced to Feynman → replace (e.g. *Cargo Cult Science*, 1974) |
  | Naval Ravikant | "The best way to get what you want is to deserve what you want." | Charlie Munger's line → replace with a sourced Naval line |
  | Hypatia | "Reserve your right to think…" | invented by Elbert Hubbard (1908) → `null`; no words of hers survive |
  | Buckminster Fuller, Marie Curie, Steve Jobs, Charlie Munger, Elon Musk | as now | check; replace or drop if unsourced |
  | Newton, Sun Tzu, Socrates, Ada Lovelace, Alan Turing, David Deutsch, Nassim Taleb | as now | sourced; add `quoteSource` |
- Greek card text: each thinker gets `fieldGr` and `quoteGr` (a published Greek translation where one exists, else our own, marked as a translation in a code comment). The card shows `fieldGr` / `quoteGr` when `currentLang === 'GR'` and re-renders on a language switch, as the other UI text does.

### 2. Persona content (findings 3, 4, 10, 12)
- Hypatia: lens and principles rewritten from what is attested (Neoplatonist teacher of mathematics and astronomy in Alexandria, her commentaries, her students' letters), plus a principle-level note "Her own words are lost; she argues from the Neoplatonist teaching she gave." No invented doctrine.
- Distinct lenses: each overlapping thinker keeps one question no one else on the roster asks:
  - Newton: the single law behind the case (what explains the most with the least).
  - Feynman: are we fooling ourselves; what would a quick, honest test show.
  - Curie: what years of patient measurement would cost and reveal (persistence, cost of the work).
  - Turing: restate the question as a procedure or a test of behaviour.
  - Munger: invert, and check the incentives of everyone involved.
  - Taleb: ruin and asymmetry: can this kill you, and who pays if wrong.
  - Musk: physical limits and rate of iteration.
  - Jobs: the experience of the person at the end, and taste.
- Sun Tzu: "Conceal your plans…" becomes "Keep your options open and do not reveal more than the situation needs", and the persona notes that in personal matters strategy means position and timing, not deceiving people close to you.
- New field `changesMind` (one sentence: what evidence or argument would move this thinker), sent by `castBlock()` and used by the closing round's instruction ("in the closing round a thinker may concede if their `changesMind` condition was met").

### 3. Generating and clashing (findings 7, 8)
- New field `ideaMove` (one sentence: how this thinker produces ideas, e.g. Leonardo: borrow a mechanism from another field; Munger: invert the goal; Fuller: do more with less; Taleb: remove something). `buildIdeaMessages()` sends it in the THINKER block in place of the judging `lens`; debates keep the lens.
- New field `clashesWith: [ids]` (natural opponents, 1–3 per thinker, not necessarily symmetric). `castBlock()` adds "Natural opponents here: X, Y" only for opponents who are in this council, so a council of allies costs no tokens.

### 4. Broader roster (finding 5)
Add six thinkers, each covering a lens the roster lacks. Each needs: a `THINKERS` entry (id 20–25, name, Greek `aliases`, era in the `eraFacts()` format, field, `fieldGr`, sourced quote, `quoteGr`, `quoteSource`), a full persona, and `--color-20`…`--color-25` in `style.css`, distinct from the existing 19 and with the contrast `map/design.md` requires.

| Candidate | Lens it adds |
|---|---|
| **Aristotle** (384–322 BCE) | practical wisdom: the mean between two errors, character over rules |
| **Laozi** (6th c. BCE, traditional) | non-action, yielding, the cost of forcing |
| **Confucius** (551–479 BCE) | duty within relationships, ritual, reputation earned |
| **Daniel Kahneman** (1934–2024) | cognitive bias: which fast-thinking error is shaping this choice |
| **Hannah Arendt** (1906–1975) | judgment, responsibility, acting in public with others |
| **Nelson Mandela** (1918–2013) | leading people, patience, reconciliation with opponents |
| Florence Nightingale (1820–1910) | evidence for care: count the outcomes that matter to people |
| Ibn Khaldun (1332–1406) | cycles of groups: cohesion, rise and decline |

Laozi's era needs a format `eraFacts()` parses ("6th century BCE" has no year); use "571-471 BCE (traditional)" and add a test that `eraFacts` gives a knowledge limit for it.

### 5. Living people (finding 6)
Keep them (their ideas are the reason they are on the roster); the card tooltip of a living thinker adds a line "Interpretation of their published ideas, not their words" (EN/GR), matching the prompt rule the engine already sends.

## Scope
- `roster.js`: `quoteSource`, `fieldGr`, `quoteGr`; corrected quotes; six new thinkers.
- `personas.js`: Hypatia, the eight lenses, Sun Tzu's principle; `changesMind`, `ideaMove`, `clashesWith` for every thinker; six new personas. The header comment's "written from general knowledge" note is updated to list sources per persona.
- `engine.js`: `castBlock()` (changesMind, opponents present in the council), `buildIdeaMessages()` (ideaMove instead of lens), the closing-round instruction.
- `app.js`: card field/quote by language, re-render on language switch, living-thinker tooltip line.
- `style.css`: `--color-20`…`--color-25`.
- `i18n.js`: the living-thinker line, EN and GR.
- `tests/engine.test.js`, `tests/mock-fetch.js` (thinker-name regex already generic; check new names).
- `map/architecture.md` (`THINKERS`, `PERSONAS` entries), `map/design.md` (card tooltip), `_archive/CONTEXT.md` if the source note moves.
- Behaviour that changes: card text in Greek; some quotes change or disappear; prompts carry two more lines per thinker (about +40 tokens each, +200 for five thinkers); new thinkers selectable; Brainstorm ideas follow `ideaMove`.

## How it is checked
- Tests (extend the existing roster/persona test):
  - every thinker has `fieldGr`, `quoteSource` and `quoteGr` when `quote` is set, `changesMind`, `ideaMove`, and `clashesWith` ids that exist and are not the thinker itself;
  - no two personas share a `lens`;
  - every id has `--color-<id>` in `style.css` (read from the file);
  - `eraFacts()` for every era, including the new ones;
  - `castBlock`: opponents line lists only council members and is absent when none are present; `changesMind` present;
  - `buildIdeaMessages` sends `ideaMove` and not the lens; the debate still sends the lens.
- Browser check (mock): selection grid with 25 cards at 375px and desktop; Greek field and quote on cards, switching language re-renders them; a living thinker's tooltip; a debate and a brainstorm with new thinkers (names parsed, colours shown); Socratic dialogue unchanged.
- Quote audit: the audit table above is filled in `review.md` with the source checked for each quote.

## Decisions for the owner (defaults in bold)
1. New thinkers: **Aristotle, Laozi, Confucius, Kahneman, Arendt, Mandela** / another six from the table / fewer.
2. Living people: **keep, with the tooltip line** / replace with historical thinkers holding the same idea / keep without a note.
3. Quotes that cannot be sourced: **replace with a sourced line, else no quote** / always replace (even with a weaker line).
4. Greek quotes: **published translation where one exists, else ours** / ours throughout.

## Out of scope
- Persona-fidelity eval (a judge guesses the speaker from unlabelled turns): paid, needs a call cap; a natural next change built on `evals/`.
- Suggested councils on the selection screen, and a search or filter for the grid.
- Greek versions of the personas themselves (they stay English; the language rule sets the output language).
- Portraits or images on the cards.
