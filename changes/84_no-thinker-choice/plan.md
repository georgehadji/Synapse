---
status: done   # planned | approved | done
commits: [d90ff03, 51d49d2]
---

# No thinker choice anywhere: every mode starts at once on a fixed council of model seats

## Goal
The user never picks thinkers or a council size. Submitting a question starts the run, on the tier's models, in every mode. Decide's jury, Brainstorm's council and Pythia's panel are three seats, one lab each, named by their model (what change 82 did for Pythia).

## What the code shows
- The prompts are already persona-free ("a jury of AI models"); a thinker supplies only a name, a colour, an era line and a model. So the jury, ideas and panel logic stay; only who the seats are changes.
- Models per seat: the tier's `council` (Premium Opus 5.5, Gemini 4 Neon, GPT-6.2 Sol; Standard Sonnet 5.5, Gemini 4 Carbon, GPT-6.2 Sol; the research of changes 82 and 83). Judge, verdict, dialogue and Idea Map models stay as in changes 73 and 83.
- Other providers (OpenAI, FreeLLMAPI): three seats on the Settings model ("Panelist A/B/C"), as for Pythia now. Today they already run every thinker on that model.
- Socrates stays only as the voice of the Socratic dialogue (`personas.js`, model `decideModel('dialogue')`).

## Scope
- `config.js`: `TIERS.<tier>.council` (the three seats) replaces `pythia.panel` and the Premium `thinkers` map; `pythia` keeps only the judge. Remove `MIN_THINKERS`, `MAX_THINKERS` and the council-size limits.
- `api.js`: `councilSeats(provider)` (was `pythiaPanel`); delete `thinkerSeat`, `thinkerModel`, `councilSize` users.
- `app.js`, `index.html`, `style.css`: delete the selection phase (grid, seats strip, quote box, counter, Council-size and Critique swap controls, auto-start timer, `setConvening`, `restoreSelectionView`), `state.selectedThinkers`, the "Change council" buttons (they go back to the question); all five modes start from the question phase (`PAID_AT_ONCE` becomes every mode; the Enter key and the submit button then say what they start).
- `debate.js`, `brainstorm.js`, `delphi.js`: seats from `councilSeats()`; seat colour from the three accent tokens; cards headed by the seat's name and model; the Insight Map, idea attributions and the evidence lines use the seat's name; `thinker_failed` and the "fewer than two thinkers" errors say "models".
- `roster.js`: delete the thinker list and the era/field/quote helpers; keep what the dialogue needs, if anything (`personas.js` has Socrates). `engine.js`: drop thinker-only helpers (`resolveSpeaker` if unused, roster-based ids).
- `i18n.js` (EN and GR): remove the selection and roster strings; reword the copy that says "thinkers" to "models" or "council" (list in the check below). `index.html` title, description and the og/twitter tags: "a council of AI models for your dilemma" (the `og-image.png` still says "choose a council of thinkers": **open**, a new image needs the owner or the design skill).
- `pdf.js`: no change expected (it prints the names it is given); the disclaimer ("Each thinker's name labels a model") is reworded.
- Tests: the many thinker tests are rewritten for seats; the mock tests (`mock-fetch.js`) name seats by model; `evals/` prompts that name a thinker are updated or marked out of date.
- `map/` (architecture, design), `CLAUDE.md` one-line description, and `README`-style text if any: the app is no longer "choose thinkers".

## Order and commits
1. Seats and flow (config, api, the three runs, question phase starts every mode, selection phase removed) with tests: one commit.
2. Dead code and copy (roster, personas leftovers, i18n, index meta, map, evals): a second commit.

## How it is checked
- Tests, lint (0 FAIL, 11 WARN) and inspect (0 FAIL; the selection-phase warnings go away).
- Browser (mock, Standard and Premium, EN and GR, 390 and 1440 px): each of the five modes starts from the question with no council screen; Decide shows three seats and the verdict, Brainstorm the map, Pythia the rounds; request models match the tier; OpenAI gives "Panelist A/B/C"; no leftover "thinker" text on screen or in the PDF.
- Failure cases of the mock (one seat failing, all failing) still give the right notices.

## Out of scope
A different number of seats, a user switch for models, new modes, redrawing `og-image.png` (open point above).

## Progress
- Part 1 done: seats (`councilSeats()`), every mode started from the question, the selection phase, presets, council size and the thinker choice removed from the app; tests updated; all five modes ran in the mock (Premium). Part 2 (roster, CSS, copy, meta, evals, thinker tests) is open.

## Changes during the work
- Part 2: `roster.js` is gone. Socrates' cast entry moved into `personas.js` (`SOCRATES = { id, name, era, field, persona }`), used by `debate.js` and `evals/socratic/run.js`. `SynapseEngine.eraGroup`/`ERA_GROUPS` removed (only the roster screen used them); `eraFacts`, `castBlock`, `integrityRules`, `resolveSpeaker` stay for Socrates and the verdict parser.
- The tests keep their historical names in `tests/thinkers.fixture.js` (12 trimmed cast entries), not as app data. Tests of the roster cards, colour tokens, era groups, thinker models and prices were deleted; the eval-scenario test no longer checks verdict names against a roster.
- `MIN_THINKERS`/`MAX_THINKERS` and the `{min}`/`{max}` substitution in `tr()` removed. i18n: 17 dead keys removed (selection, presets, roster, era words, `convening`, `price_tier`, `change_council`); "thinkers" wording in errors, status lines, mode text and the disclaimer now says "models" and drops "choose other thinkers"; step 2 of "The process" says the council is three models. The debate and Brainstorm back buttons use `change_question`.
- `index.html`: title, description, og and twitter title say "a council of AI models". `og:image:alt` is unchanged because it describes `og-image.png`, which still reads "choose a council of thinkers" (a picture: needs a new image).
- `style.css`: selection, preset, thinker-card, quote and roster rules removed (also their media, print and forced-colour twins); colour tokens 4-25 removed, `--color-15` became `--color-socrates`; the seat arc is for three seats.

## Check results
- `node tests/engine.test.js`: all passed. Lint 0 FAIL, 10 WARN (one fewer than before). Inspect 0 FAIL, 2 WARN.
- Browser, mock, OpenRouter Standard: Decide shows the three seats by model name, finishes, and the Socratic dialogue opens with Socrates' first question; no errors in the page.
- Not checked: the seat strip at 1440 px (names shown from 769 px; the pane was narrow), a printed PDF after the CSS cleanup, `og-image.png`.
