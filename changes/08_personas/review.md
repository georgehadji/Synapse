# Review: Personas

Self-review of the working tree before commit b8f4015, against the plan, the tests and the mock browser check. Outcomes are filled in after the fixes: `fixed`, `skipped` (with the reason) or `no_change_needed`.

Checked: `node tests/engine.test.js` (all pass; new tests: every persona field and distinct lenses, Greek field / quote / source per thinker, era format, opponents named only when in the council, idea move in Brainstorm and lens in debates). Mock browser check on localhost: 25 cards with the six new colours, no horizontal overflow at 375px; field and quote in Greek after a language switch (grid redrawn); a living thinker's tooltip carries the interpretation note (EN and GR); Hypatia has no tooltip; debate with Taleb, Musk and Laozi (opponents line names Musk for Taleb and Taleb for Musk, three mind-change lines, debate and verdict complete); Brainstorm with Aristotle, Confucius and Arendt (idea move sent, no lens, map with shortlist); Socratic dialogue (no mind-change or opponents line). Prompt growth measured: +436 characters for a three-thinker council (about 37 tokens per thinker). Not checked: any live call (whether opponents and the concession rule change real debates), page numbers in printed editions.

After the fixes: tests pass; mock browser check at 375px (two columns, no overflow, living marker on Taleb, Musk, Naval and Deutsch in EN and GR, selection kept across a language switch, Socrates' Greek tooltip, the new Confucius quote) and desktop (four columns).

## Quote audit

Checked by a research subagent against the Wikiquote page text (raw wikitext) or a primary text, not from memory.

| Thinker | Old quote | Verdict | Card quote now | Source |
|---|---|---|---|---|
| Marcus Aurelius | "You have power over your mind…" | misattributed (Wikiquote "Misattributed"; first seen 2006) | "Today I escaped from anxiety…" | Meditations IX.13, tr. Hays |
| Leonardo da Vinci | "Learning never exhausts the mind." | unverified | "Experience does not err…" | Notebooks, ed. Richter |
| Artemisia Gentileschi | "As long as I live…" | unverified | "I will show Your Illustrious Lordship what a woman can do." | Letter to Ruffo, 1649 (National Gallery) |
| Isaac Newton | "If I have seen further…" | sourced | kept | Letter to Hooke, 1675/6 |
| Carl Jung | "Until you make the unconscious conscious…" | paraphrase of Aion ¶126 | "Who looks outside dreams; who looks inside awakes." | Letter to Bowditch, 1916 |
| Richard Feynman | "I would rather have questions…" | unverified | "The first principle is that you must not fool yourself…" | Cargo Cult Science, 1974 |
| Charlie Munger | "The best thing a human being can do…" | unverified | "Never, ever, think about something else…incentives." | Psychology of Human Misjudgment, 1995 |
| Nassim Taleb | "The most intolerant wins…" | a chapter title | "Don't tell me what you "think"…portfolio." | Skin in the Game, Introduction |
| Elon Musk | "When something is important enough…" | sourced | kept | 60 Minutes, 2012 |
| Naval Ravikant | "The best way to get what you want…" | misattributed (Munger, USC 2007) | "In an age of infinite leverage…" | How to Get Rich, 2019 |
| Sun Tzu | "The supreme art of war…" | paraphrase of III.2 | Giles' wording of III.2 | tr. Giles, 1910 |
| Steve Jobs | "Innovation distinguishes…" | unverified (earliest 2010 book) | "You can't connect the dots looking forward…" | Stanford, 2005 |
| Marie Curie | "Nothing in life is to be feared…" | unverified | "One never notices what has been done…" | Letter to her brother, 1894 |
| Alan Turing, Socrates, David Deutsch | as before | sourced | kept | Mind 1950; Apology 38a; Beginning of Infinity |
| Ada Lovelace | "The analytical engine weaves…" | genuine, reworded | exact wording | Note A, 1843 |
| Buckminster Fuller | "You never change things by fighting…" | unverified (only via Quinn 1999) | "A problem adequately stated…" | World Design Science Decade, 1965 |
| Hypatia | "Reserve your right to think…" | misattributed: Hubbard 1908, who gives it to Theon | none | — |
| Aristotle, Laozi, Confucius, Kahneman, Arendt, Mandela | new | — | sourced lines | NE I.3; Tao Te Ching 33; Analects V.19; TF&S ch. 38; Life of the Mind; Long Walk to Freedom |

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 1 | important | `roster.js` `quoteGr` | Decision 4 said a published Greek translation where one exists; every `quoteGr` is our own translation, because no published Greek text could be checked. Two quotes have a Greek original: Socrates (Apology 38a, "ὁ δὲ ἀνεξέταστος βίος οὐ βιωτὸς ἀνθρώπῳ") and Aristotle (NE 1094b). Fix: show the ancient Greek original for those two (with the modern translation after it), and record that the rest are ours; or accept ours throughout. | fixed: Socrates and Aristotle show the Greek original (checked on Perseus, Apology 38a and NE 1094b) before the modern translation; the `roster.js` header records that the other Greek quotes are ours |
| 2 | important | `app.js` `renderThinkers` | The quote and the living-thinker note exist only in the `title` tooltip, which touch screens and many screen readers never show; on a phone neither appears. Pre-existing for the quote, made worse by the new note. Fix: a visible "living" marker on the card (small text under the era); or accept. | fixed: a visible `living_badge` line ("Living · interpreted" / "Εν ζωή · ερμηνεία") on living thinkers' cards, inside the button so screen readers read it; the tooltip keeps the quote and note |
| 3 | nit | `roster.js` Confucius | The Confucius card quote ("Chi Wan thought thrice… 'Twice may do.'") is sourced but reads oddly without context. Fix: replace with Analects II.15 in Legge ("Learning without thought is labour lost…"), after checking it the same way. | fixed: Analects II.15 in Legge, checked on Wikisource (The Chinese Classics vol. 1) and Wikiquote |
| 4 | nit | `personas.js` Hypatia | Her blind spot ("Underrates passion and the crowd") leans on the story of her death rather than on her teaching. Fix: a blind spot drawn from Neoplatonism, e.g. "Trusts reason over the senses; can dismiss what only experience shows." | fixed: "Trusts reason over the senses; can dismiss what only experience shows." |
| 5 | nit | `roster.js` sources | Some sources are as Wikiquote or a museum gives them, not checked against an edition: Artemisia's letter date and translator, the Deutsch chapter, page numbers generally. Fix: none now; this table is the record. | no_change_needed: no edition was at hand to check; the audit table above is the record of what each source rests on |
| 6 | nit | selection grid | 25 cards make a long single column at 375px. Fix: out of scope here (search / suggested councils); a follow-up change. | fixed: two columns below 481px (card padding 1rem there), so 25 cards take 13 rows instead of 25; desktop unchanged (4 columns, 1.5rem); `map/design.md` updated |
| 7 | nit | `engine.js` debate prompt | The concession rule and opponents line change debate dynamics (fewer concessions, more pointed rebuttals), and so the verdict's `agreement` score; untested without a live run. Fix: none in code; measure in the persona-fidelity eval proposed as a follow-up. | skipped: no code change possible without a live run; belongs to the persona-fidelity eval follow-up (paid, needs a call cap) |

## Code review after commit b8f4015

`/code-review` (high) of `6627ba9..b7845d8`; all six fixed in the next commit.

| # | Severity | Finding | Outcome |
|---|---|---|---|
| 1 | important | Long Greek field words overflow the two-column phone cards | fixed: `overflow-wrap: anywhere` on name and field; no overflow at 360px in GR (Chrome has no Greek hyphenation, so a long word may break before its last letter) |
| 2 | nit | `grid-auto-rows: 1fr` on phones made every row as tall as the tallest card | fixed: `auto` below 481px, `1fr` from 481px |
| 3 | nit | Tooltips doubled quotation marks (Taleb; Greek Socrates and Aristotle) | fixed: `quoted()`: “…” in EN, «…» in GR, none when the quote opens with the Greek original; Taleb's Greek inner quote uses “…” |
| 4 | nit | Hypatia's fourth principle was a third-person note about her | fixed: "Claim no sayings of your own: argue from the Neoplatonist teaching and the mathematics you taught." |
| 5 | pre_existing | Card era stayed English in the Greek UI | fixed: `cardEra()` with `era_bc`, `era_ad`, `era_present`, `era_traditional` |
| 6 | nit | The distinct-lens test only compared exact strings | fixed: also no two lenses share their first five words |
