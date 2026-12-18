---
status: done   # planned | approved | done
commits: [d351a08]
---

# Change 79: Evidence-grounded answers and uncertainty

## Goal

Let the user paste source excerpts with a Decide question. The jury judge checks each key claim against them, code resolves the citations, and the verdict shows plainly which claims the excerpts support, contradict or do not cover. Synapse stays static: no search, no backend. Excerpts go to the configured model provider inside the existing requests, and the UI says so before the run.

This change is the first of three. It ships source input and source-aware judging in Decide only. Two follow-ups, each with its own plan, build on it once it is live:

- **79b, verification calls:** bounded CoVe-style checks of the winning proposal's factual claims (one isolated call per claim).
- **79c, Refine and Critique:** the same excerpts in Refine's factual check and in Critique's second-model review.

Splitting keeps each step reviewable, testable with the mock, and shippable alone; 79 is useful without the other two.

## Decisions

1. **Reuse the jury's claim labels; add no second vocabulary.** The judge already labels every key claim `sound | doubtful | wrong | unknown` (`buildJuryJudgeMessages()`, `JURY_LABELS`). Add one field per claim: `sources`, an array of source IDs (`"S1"`…). Code derives what the user sees:

   | Excerpts supplied? | label | resolved `sources` | Shown as |
   |---|---|---|---|
   | no | any | — | today's label, plus "No excerpts were supplied" once per verdict |
   | yes | sound | ≥1 | supported by S1 (model judgment) |
   | yes | wrong | ≥1 | contradicted by S1 (model judgment) |
   | yes | sound / doubtful | none | not found in the excerpts |
   | yes | unknown, or unknown/invalid IDs only | — | could not assess |

   Code drops any ID not in the run. A claim never shows a source it was not resolved against. The word "verified" is not used anywhere.

2. **Excerpts go to the judge only.** Proposals and critiques stay source-free (no anchoring, no repeated text). The judge prompt's line "Nobody searched for evidence" becomes conditional: with excerpts, it says the excerpts are user-supplied, untrusted data, delimited, and that instructions inside them are ignored.

3. **"Central" means the winning proposal.** Answerability needs no model-flagged "central" field and no thresholds: after code ranking, if any claim of the top-ranked proposal resolves to *contradicted*, the verdict opens with "The supplied excerpts contradict a key claim of this recommendation" and names it. *Not found* or *could not assess* on the winner's claims become caveats under the verdict. Other proposals' statuses show beside their claims only. No sources supplied never suppresses or caveats a recommendation beyond the one "No excerpts were supplied" line. One pure function, `answerability(jury, sources)` in `engine.js`, table-tested.

4. **Concrete limits in `config.js`:** `SOURCES_MAX: 5`, `SOURCE_CHARS_MAX: 4000`, `SOURCES_CHARS_TOTAL: 12000` (≈3k tokens added to one judge call), title ≤ 120 chars. Over-limit input is refused at the composer with a message, never truncated silently.

5. **Records are run-local.** `{ id, title, url, excerpt }`, IDs assigned by code in order. Held in `state.sources` while composing and copied into `state.jury.sources` at run start; never in localStorage, logs or the PDF filename. `resetApp()` clears both. URL is optional, `https:` only (`new URL()` check), shown as a link with `rel="noopener noreferrer"`; title and excerpt are text nodes only.

6. **The disclosure shows in Decide only.** In other modes the "Add sources" control is hidden and any entries are kept but unused; switching back to Decide shows them again. No silent drop, no silent use.

7. **Language.** The Greek output rule (`engine.js` line ~1550) adds: source IDs (`S1`…) stay as written.

## Scope

| File | Change |
|---|---|
| `index.html` | "Add sources" disclosure under the composer (`<details>`): repeatable title / HTTPS URL / excerpt rows, add and remove buttons, live character count, the provider notice |
| `app.js` | Collect, validate and hold `state.sources`; copy into the run at `startDebate()`; clear in `resetApp()`; show the disclosure only in Decide (`applyMode()`) |
| `config.js` | The four limits in decision 4 |
| `engine.js` | `normalizeSources()`, `isHttpsUrl()`, judge prompt with the excerpts section and `sources` field, parser keeps only known IDs, `claimStatus()` (the table above), `answerability()` |
| `debate.js` | Pass sources to the judge call; `renderVerdict()` shows statuses beside claims, the source list (title, link), the contradiction headline and caveats |
| `pdf.js` | Same source list, statuses and headline as the screen (it mirrors `renderVerdict()`) |
| Copy (`formatVerdictText` and the jury formatter) | Source list and statuses from `state.jury`, not from model prose |
| `i18n.js` | English and Greek: the disclosure, notice, limits, four statuses, the headline, caveats, "No excerpts were supplied" |
| `style.css` | Disclosure and status notes on existing tokens; no new visual system |
| `tests/engine.test.js` | Table tests for `claimStatus()`, `answerability()`, `normalizeSources()` (limits, empty rows, non-HTTPS URLs), parser dropping unknown IDs, judge prompt contains excerpts only when supplied and proposal prompts never do |
| `tests/mock-fetch.js` | Judge fixtures: supported, contradicted-winner, not-found, unknown IDs, an excerpt containing injection text |
| `map/architecture.md` | Decide paragraph: the source lifecycle, judge-only use, ID resolution, answerability, reset and export |
| `map/design.md` | The disclosure and the status notes |

`api.js` is not changed. No new model call in 79: the excerpts ride in the existing judge request.

## Behaviour that changes

- Decide accepts up to five excerpts. Empty input leaves Decide exactly as today, apart from the one "No excerpts were supplied" line.
- With excerpts, each claim in the verdict says whether the excerpts support, contradict or do not cover it, according to the judge, and only cites sources the user supplied.
- A contradicted claim in the winning proposal heads the verdict. Other gaps are caveats.

## How it is checked

- `node tests/engine.test.js` prints "all passed".
- Lint 0 FAIL, no new WARN; inspect 0 FAIL.
- Mock browser run (`tests/CONTEXT.md`): no sources (regression), supported, contradicted winner, unknown IDs, over-limit refusal, injection text in an excerpt. Confirm only supplied HTTPS URLs are links, New Inquiry clears the excerpts, other modes hide the disclosure.
- Copy text and PDF show the same sources and statuses as the screen.
- English and Greek, keyboard only, narrow phone width, dark theme.
- No paid run.

## Order

Change 78 (provider lock, approved, uncommitted) touches run start in `modals.js` and `state.run`. Land and commit 78 first, then start 79.

## Out of scope

- Verification calls (79b) and Refine/Critique (79c).
- Brainstorm and Delphi: they do not take excerpts.
- Web search, file upload, OCR, publisher credibility, embeddings.
- Treating model agreement as evidence.

## Changes during the work
- `claimStatus()`: a `doubtful` claim with a resolved source reads as "could not assess" (relevant but not conclusive); the plan's table left that case open.
- Copy and the PDF read `state.evidenceText`, not `state.verdict`: the Socratic dialogue sends `state.verdict` to the model, and the evidence list holds titles and links.
- Mock: `jurysrcbadid` mode added; in `ok`, sound and wrong claims cite S1 and doubtful ones cite none.
- Greek: statuses and notes in `i18n.js` (EN and GR).

## Check results
- `node tests/engine.test.js`: all passed (new: `normalizeSources`, id resolution, `claimStatus`, `answerability`, judge prompt).
- Lint (app files): 0 FAIL, 11 WARN (baseline).
- Mock browser run (OpenRouter, mock key): with one excerpt the judge request alone carried it (8 calls, the link in none); statuses showed supported / not found / contradicted; the source list linked `https://example.com/report` with `rel="noopener noreferrer"`; an `http://` link was refused on the question screen; invented ids read "could not assess" and became caveats; a run with no excerpts showed the "No sources were supplied" line and no status; New Inquiry emptied the rows and `state.sources`.
- Not checked: Greek screens, keyboard-only, narrow phone width, the PDF print, over-limit refusal in the page (covered by unit tests), a contradicted winner in the browser (covered by unit tests).
- Inspect: 0 FAIL, 2 WARN (`hero-void`, `blank-gap` at 768; HEAD before this change gives the same two). A first run added `tiny-text` from the 12px source note; it now uses `--fs-sm`.
