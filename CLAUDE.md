# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

Synapse is a static single-page web app: the user describes a dilemma, picks 3–5 historical thinkers ("Council"), and the app has OpenAI generate a debate between them followed by a final verdict. UI is bilingual (English/Greek).

No build step, package manager, or linter. Everything is `index.html` + `roster.js` + `personas.js` + `engine.js` + `app.js` + `style.css`, loaded directly by the browser as classic scripts (no ES modules, so `file://` keeps working). `engine.js` holds pure logic (no DOM, no fetch) and is tested with `node tests/engine.test.js`. `tests/mock-fetch.js` fakes OpenAI streaming for browser checks without a key (inject it manually; `index.html` never loads it). The in-progress redesign is described in `ENGINE_PLAN.md`. Only external dependencies are Chart.js 4.4.0 (jsDelivr CDN, `dist/chart.umd.js` pinned with an `integrity` hash, because the page holds the API key; a version bump needs the new hash from `https://data.jsdelivr.com/v1/packages/npm/chart.js@<version>?structure=flat`) and Google Fonts (Inter, Playfair Display), both linked from `index.html`.

## Running locally

Serve the folder over HTTP and open it in a browser:

```bash
python -m http.server 8000
# then open http://localhost:8000
```

The OpenAI key is read by `getApiKey()` in this order: `localStorage['synapse_api_key']` (set via the Settings modal), then `CONFIG.API_KEY`. For development, `?api_key=...` in the URL is copied into localStorage on load if none is stored, only on `file://` or localhost, and is always removed from the address bar. Keep `CONFIG.API_KEY` empty in committed code; `api key.txt` is git-ignored. The model comes from `getModel()`: `localStorage['synapse_model']` (the Settings Model field; empty means default), then `CONFIG.MODEL`.

## Architecture (app.js)

- **`CONFIG`** (top of file): API URL, default model (`gpt-6.1-terra`), min/max thinkers, typewriter speed, `REQUEST_IDLE_TIMEOUT_MS`. Model quirks live in `SynapseEngine.modelParams()` (reasoning models: `max_completion_tokens` plus headroom, `reasoning_effort: 'low'`, no temperature) and `supportsJsonSchema()` (both match fine-tuned `ft:` ids by their base model); update both regexes when adding a model family.
- **`translations`** `{EN, GR}`: UI strings. Elements in `index.html` carry `data-i18n="<key>"`; `setLanguage()` swaps them and persists `selectedLang` in localStorage. Any new UI text needs both EN and GR entries. Prompts sent to the model also branch on the active language.
- **`THINKERS`** (`roster.js`, plain data, also `require`d by the tests): the thinker roster (id, name, `aliases` (Greek spellings the turn parser also accepts), era, field, CSS color var `--color-N`, quote). Adding a thinker means adding an entry here, a matching `--color-N` in `style.css`, and a persona in `personas.js` (a test fails if one is missing). The `era` string format matters: `getThinkerEra()` and `SynapseEngine.eraFacts()` (living flag, knowledge cut-off for the prompt) parse it with regexes (`BCE`, `CE`, `YYYY-YYYY`, `present`).
- **`PERSONAS`** (`personas.js`): per-thinker role, lens, four principles, voice, blind spot and what they reject, keyed by `THINKERS` id, in English. This is the persona source the prompt uses.
- **`state`** / **`elements`**: single global state object and cached DOM refs.
- **Phase flow**: four `<section class="phase">` blocks in `index.html` (`question-phase` → `selection-phase` → `debate-phase` → `verdict-phase`), switched by `showPhase()`. Each has an `init*Phase()` wired up from `init()`.
- **Debate**: `startDebate()` → `renderDebate(singleCallDebate(...))`. `singleCallDebate()` streams the reply from the API directly from the browser (no backend) through `SynapseEngine.createTurnParser()`, which turns text deltas into `turn-start` / `text` / `turn-end` events; `renderDebate()` is the only code that writes bubbles, via a queue so Pause stops the screen, not the network. The prompt comes from `SynapseEngine.buildDebateMessages()` (cast from `PERSONAS`, three rounds from `planRounds()`, integrity rules, question fenced in `<question>` tags); `planRounds()` also sets the token budget and the progress-bar turn count. Prompt and parser are coupled: the model must answer as `[Exact Name]: text`, and the name must resolve via `SynapseEngine.resolveSpeaker()`; zero turns throws `ApiError('format')`. `tests/mock-fetch.js` recognises the debate request by its first line (`Write a debate`) and reads names from the `Allowed names, exactly as written:` line, so keep those in step.
- **Deeper debate (per-turn mode)**: a Settings checkbox stores `localStorage['synapse_debate_mode'] = 'turns'`; `startDebate()` then picks `perTurnDebate()` from `DEBATE_STRATEGIES` instead of `singleCallDebate()`. It makes one request per turn (`SynapseEngine.turnOrder()`: three rounds, the starting speaker rotates each round), built by `buildTurnMessages()` with the debate so far fenced in `<debate>`, budget `plan.turnMaxTokens`. The reply is plain text; `createTurnCleaner()` strips a leading `[Name]:` the model may add. Both strategies yield the same `turn-start` / `text` / `turn-end` events, so `renderDebate()` is shared. `tests/mock-fetch.js` recognises these requests by the first line `Write one turn` and reads the speaker from `The speaker is <Name>.`.
- **Verdict**: `requestVerdict()` is a second API call for a JSON object matching `SynapseEngine.VERDICT_SCHEMA` (prompt from `buildVerdictMessages()`; `response_format: json_schema` is sent only when `supportsJsonSchema(getModel())`, so older models such as `gpt-4` rely on the prompt). The prompt always spells out the exact JSON shape (`VERDICT_SHAPE`), and `openaiStream()` retries any 400 that names one rejected parameter (`response_format`, `reasoning_effort`, `temperature`, a token limit) without it, via `SynapseEngine.withoutRejectedParam()`. `parseVerdict(text, thinkers)` checks every field, clamps scores and resolves argument names to the council; on `VerdictFormatError` it retries once (with a larger budget if the reply was truncated), then falls back to `fallbackVerdictText()` with no chart and no scores. Verdict labels use `trVerdict()`, the language the verdict was requested in. `renderVerdict()` writes the sections, safety callout, agreement meter, Insight Map (`createInsightChart()` from the model's `dimensions`) and legend reasons. `state.verdictData` holds the checked object; `state.verdict` holds the `formatVerdictText()` string used by Copy and the PDF. The debate bar is progress, not consensus; agreement comes only from the verdict. `tests/mock-fetch.js` builds its verdict JSON from the `thinker fields use one of these names exactly:` line.
- **OpenAI client**: `openaiStream()` is the only code that calls the API. Every request sends `stream_options.include_usage` and is logged once with `console.info('[synapse] openai', {model, outcome, ms, prompt_tokens, completion_tokens})`; it is abandoned with `ApiError('timeout')` when nothing arrives for `CONFIG.REQUEST_IDLE_TIMEOUT_MS`, retried once after a 429 rate limit or a 5xx (honouring `Retry-After`, at most 20 s), and retried without a parameter a 400 names (see Verdict). A caller's cancel stays an `AbortError`. `tests/mock-fetch.js` modes `429once` and `stall` exercise the retry and the timeout.
- **Export**: `exportToPDF()` builds a standalone HTML document (inline styles, inline copy of the logo SVG) for printing, so visual changes to the verdict may need mirroring there.
- **Reset**: `resetApp()` (New Inquiry and the logo; the logo asks first while a run is in flight) restores all phases and state, including what `startDebate()` hid (`restoreSelectionView()`). Anything new that a debate hides or changes must be undone there too.

## Design (style.css)

- Tokens live in `:root`: colours, type scale `--fs-*`, spacing `--space-1..8` (4px base), radii `--radius-sm/md/lg`, `--content-width` (the verdict column). Use them instead of raw values in new rules.
- Thinker colour shows only on the card name until a card is selected; selection is a 2px border, a `--selected-mix` tint and a ✓ badge, never a scale (it would shift the grid).
- `#selection-phase` must not be a scroll container (`overflow`), or the sticky `.selection-actions` bar stops sticking to the viewport.
- Fonts: Inter for all labels and controls, Playfair only for debate and verdict body text. One looping animation (`.status-message` while debating); scripted scrolls go through `scrollBehavior()` for reduced motion.

## Other folders

- `Thinkers/*.md`: the original Greek persona notes for ten thinkers, ported into `personas.js`. Reference only; the app uses `personas.js`.
- `Backup/`: an older snapshot of `index.html`/`app.js`/`style.css`/`logo.svg`. It is not used by the live app; edit the root files.
