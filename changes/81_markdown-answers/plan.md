---
status: done   # planned | approved | done
commits: [b10616c]
---

# Show model answers as formatted text, not raw markdown

## Goal
In Critique and Refine the user sees the answer's bold, italics, headings, lists and tables, not the `**`, `###` and `|---|` characters the model wrote.

## Scope
- New pure function `SynapseEngine.markdownToHtml(text)` in `engine.js`: small, own parser, no dependency. Supports: headings (`#`–`####`), paragraphs, `**bold**`, `*italic*`/`_italic_`, `` `code` ``, bullet and numbered lists, GFM tables (with `:---:` alignment), horizontal rule, blockquote, `https://` links. Every piece of text is escaped first; only the tags the function writes exist in the output; a link keeps only an `https://` URL (`isHttpsUrl`). Raw HTML, images and `javascript:` are shown as text.
- `critique.js` and `refine.js` (4 sites: step answer, step review, final answer, round answer): the `<p class="critique-answer">` becomes a `<div>` filled with that HTML (the one place `innerHTML` is used for model text, behind the escaping function). The Copy text and the PDF keep the raw text (`formatCritiqueText`, `formatRefineText` unchanged).
- `style.css`: `.critique-answer` drops `white-space: pre-wrap`; plain rules for its headings, lists, table (scrolls sideways on a phone), code and quote, in the existing tokens. No new colours.
- `map/architecture.md`: one line on the renderer and where it is used.

## How it is checked
- Unit tests: the pasted ETF and compound-interest answers render a table, headings, bold, lists; `<script>`, `<img onerror>`, `[x](javascript:...)`, an unclosed `**` and a table with a ragged row stay safe and readable; `$&` stays literal.
- Browser (mock, EN and GR, 390 and 1440 px): Critique and Refine show formatted text; the table does not overflow the page; Copy still gives the raw text.
- Lint (baseline 0 FAIL, 11 WARN) and inspect (0 FAIL, 2 WARN).

## Out of scope
Decide, Brainstorm, Pythia and the PDF (the PDF shows plain text as now). Images, nested lists past two levels, footnotes, task lists, syntax highlighting. A markdown library.

## Changes during the work
- The new `div` carries `md-answer critique-answer`; `.md-answer` sets `white-space: normal`, so Decide's plain `.critique-answer` keeps `pre-wrap`.
- Heading levels `#`–`##` render as `h4`, `###`–`####` as `h5` (the page's own headings sit above).
- Code fences are supported too (shown as `pre`).

## Check results
- `node tests/engine.test.js`: all passed (new test: formatting, padded table row, nested list, escaping of script, img, `javascript:`, `$&`, unclosed `**`).
- Lint 0 FAIL, 11 WARN (baseline).
- Browser (mock, openrouter): Critique 6 and Refine 4 answer blocks formatted, no `**`, `|---` or `#` left; the user's sample shows bold, heading, list and table; at 375 px the page does not overflow and a wide table scrolls inside its box.
- Not checked: EN run, the print layer for these blocks.
