---
status: approved   # planned | approved | done
commits: []
---

# Redesign the PDF export (pdf.js)

## Goal
The exported PDF reads as one clean report: no near-empty pages, a clear order (cover, verdict, jury, evidence), type that fits Greek and English, and nothing the browser adds that the page did not ask for. Method: the editorial-design skill (Apple's rules: content first, few decisions, one scale).

## What is wrong now (6-page sample, Greek, Chrome print)
1. Page 1 holds only the header; the question and chart start on page 2. Cause: `* { page-break-inside: avoid }` pushes every block that does not fit to the next page.
2. Page 4 holds only the heading "Η τελική ετυμηγορία" in an empty box; the box is taller than a page, so the text starts on page 5 and the frame is cut on pages 5 and 6.
3. The radar chart is a grey bitmap (CSS grayscale) with figures over its lines; the legend below already says everything it says.
4. The verdict is one block of plain text: its headings ("Σύσταση", "Αιτιολόγηση") look like body text, the "Recommendation" has no emphasis.
5. Too much chrome: a 2px black box, a black rule beside every proposal, two grey tones, a footer rule.
6. Three faces (Arial, Georgia, Courier New); an all-caps title and all-caps labels; the era line appears twice.
7. No `lang`, no hyphenation, no document metadata; Chrome adds its own "about:blank" header and footer (only the print dialog's "Headers and footers" switch removes them).
8. The evidence note of change 79 (sources, contradicted claims) is only the plain lines appended to the verdict text: no list, no links.

## Direction (five lines)
- Page: A4, margins 25 mm sides and top, 28 mm bottom (`@page`), content measure about 65 characters.
- Type: one sans family already on the machine and in print (system sans stack; no web font, so the file stays standalone), body 10.5pt on 1.5 leading, scale 1.25 (caption 8.4, body 10.5, h3 13, h2 16, title 20.5, cover 32), two weights, sentence case, left aligned, `hyphens: auto`.
- Colour: black text, one grey (#555, contrast 7.4:1), one accent for the recommendation rule only; no boxes, shadows or fills.
- Structure: cover block (logo, title, the question, date, session) at the top of page 1 and the Recommendation straight under it, so page 1 carries the answer; then Why, the two arguments, the split, Next step, What would change this; then the four dimensions as four labelled bars; then the jury's proposals; then the evidence and sources; the AI disclaimer last.
- Signature move: the Recommendation set at 16pt with a 3pt accent rule to its left, hanging in the margin.

## Scope
- `pdf.js`: replace the embedded stylesheet and the HTML template; drop `* { page-break-inside: avoid }`; `break-inside: avoid` only on small blocks (one proposal, one dimension, one verdict term); `break-after: avoid` on headings; `orphans`/`widows` 3; `<html lang>` from `state.verdictLang`; `<title>` from the question's first words (the file name Chrome suggests).
- The verdict is built from `state.verdictData` when present (labelled terms as real `h2`/`p`), and from `state.verdict` text only on the fallback path. The evidence block is built from `state.jury` (`SynapseEngine.answerability`, the source list as links, as `renderEvidence` does) instead of `state.evidenceText`.
- The chart canvas is dropped; the four dimensions become four rows (name, score, a CSS bar), no image, so the file prints sharp and the colour never needs a filter.
- `i18n.js`: new keys only where a heading is missing (`pdf_evidence`, `pdf_dimensions`, `pdf_jury` reused); EN and GR.
- `map/architecture.md` (Export bullet) and `map/design.md` (print note): updated.
- Not touched: `style.css` `@layer print` (that is the on-page print, a different path), the verdict screen.

## Behaviour that changes
- The PDF has about 3 to 4 pages instead of 6, none nearly empty. The chart image no longer appears in it. The evidence and source links appear as a list.
- Print dialog: the user still has to switch "Headers and footers" off; the report prints its own running footer (page number is left to the browser).

## How it is checked
- Tests: none for layout; `tests/engine.test.js` unchanged (all passed). A small test keeps the template's text escaped: a verdict, question and claim holding `<script>` and `$&` stay literal (pure helper split out of `exportToPDF`, in `pdf.js`, `require`d like `roster.js`).
- Browser (mock): run each of Decide (with and without sources, EN and GR, one contradicted claim), the fallback verdict (`badverdict`) and a very long question; open the export window, `window.print` replaced by a capture, then render with Chrome headless `--print-to-pdf` and look at every page (PdfCraft `page_render`). Checks: no page under a third full except the last; no box split across pages; sources are links; the file has `lang` and a title.
- Gates: lint 0 FAIL 11 WARN, tests all passed.

## Out of scope
- DOCX or Typst export; a real PDF/UA tagged file (the browser's print-to-PDF tags what the HTML says, which this plan makes correct, but it is not verified with a checker).
- Embedding a web font; a cover page with its own page; a table of contents.
- Mode results other than Decide (only Decide has an export button today).
