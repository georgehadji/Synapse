---
status: done   # planned | approved | done
commits: [a9cf842, b02fb39]
---

# One home per fact (SSOT)

## Goal
Every fact about Synapse lives in one place, and every other place points at it, so a change in one spot cannot leave a stale copy behind. Audit of the whole tracked tree except `changes/` records and `_archive/`.

## Findings

### Code
| # | Fact | Where it is now | One home |
|---|---|---|---|
| C1 | How a chat request body is built (model params, cache breakpoint, `json_schema` format, OpenRouter `X-Title` and `usage.include`) | `api.js` `openaiStream()` + `providerExtras()`, and again in `evals/socratic/run.js` `chat()` | `SynapseEngine.requestBody()` and `SynapseEngine.providerExtras()` (pure, tested); both callers use them. `api.js` adds only the stream fields and the page origin |
| C2 | localStorage key names `synapse_provider` (5 uses), `synapse_debate_mode` (3), `selectedLang` (3) | `api.js`, `app.js`, `modals.js`, `i18n.js` | `CONFIG.STORAGE` in `config.js`, next to the provider keys already there. `init()` reuses `currentLang` instead of reading the key again |
| C3 | The logo drawing | `logo.svg`, and a full copy inside `pdf.js` | `logo.svg`; the PDF loads it by URL (its print step already waits for the logo). `logo.svg` keeps its two hex colours (an `<img>` cannot read CSS variables); a test pins them to `--accent` / `--accent-secondary` |
| C4 | The 47 English UI strings | `index.html` element text, and `translations.EN` in `i18n.js` (all equal today) | `translations.EN`. The elements in `index.html` lose their text; `setLanguage()` fills every `data-i18n` element through `tr()` (EN fallback). A test checks each key exists in EN and the element is empty. The dead `data-i18n="aboutSignature"` (no such key) goes |
| C5 | Author name and LinkedIn URL | `index.html` footer, About signature, `pdf.js` footer | `CONFIG.AUTHOR` `{ name, url }`; the three links are filled from it |

### Docs
| # | Fact | Where it is now | One home |
|---|---|---|---|
| D1 | Provider, key storage, `?api_key` development URL | `CLAUDE.md` "Rules that always apply" (the URL behaviour is only there), and `map/architecture.md` API client | `map/architecture.md` API client. `CLAUDE.md` keeps the two security rules (never read `api key.txt`; keep `CONFIG.API_KEY` empty) and points to the map. Run and test commands become a pointer to `tests/CONTEXT.md` |
| D2 | Values copied out of code: default model id, Chart.js version, the list of always-reasoning models, storage key strings | `map/architecture.md` | The code symbol is named instead (`CONFIG.PROVIDERS`, the `<script>` in `index.html`, the regex in `modelParams()`, `CONFIG.STORAGE`) |
| D3 | The living-thinker card line | `map/architecture.md` (`THINKERS`) and `map/design.md` | Behaviour in `architecture.md`; `design.md` keeps only how it looks |
| D4 | What the eval reads | `evals/CONTEXT.md` and the `map/architecture.md` Evals entry | `evals/CONTEXT.md`; the map entry keeps only what breaks the eval |
| D5 | The change steps and gates | `CONTEXT.md` and again in `changes/CONTEXT.md` | `CONTEXT.md`; `changes/CONTEXT.md` points to it |
| D6 | Counts derived from code: "ten dilemmas", "9 Socrates replies, 8 answers", "27 calls, 270" | `evals/CONTEXT.md` | `SOCRATIC_MAX_ANSWERS`, `scenarios.js` and the dry run, which prints the worst case |
| D7 | Storage key strings in the mock setup | `tests/CONTEXT.md` | Written as `CONFIG` expressions to run in the console |

## Scope
- Files touched: `engine.js`, `api.js`, `evals/socratic/run.js`, `config.js`, `app.js`, `modals.js`, `i18n.js`, `pdf.js`, `index.html`, `tests/engine.test.js`, `CLAUDE.md`, `map/architecture.md`, `map/design.md`, `changes/CONTEXT.md`, `evals/CONTEXT.md`, `tests/CONTEXT.md`.
- Behaviour that changes: none visible. Request bodies, stored keys and UI text stay byte-for-byte the same.

## How it is checked
- Tests added or changed: `requestBody()` / `providerExtras()` give the bodies the old code gave (OpenAI and OpenRouter, with and without a schema); `logo.svg` colours equal the tokens; the two unpinned mock lines are pinned; every `data-i18n` key exists in EN and its element in `index.html` is empty; existing tests stay green. `node evals/socratic/run.js --dry-run` still builds every request (no key, no calls).
- Browser check (mock mode): EN and GR text on every phase and modal, About signature and footer links, debate and verdict run, Settings provider and Deeper debate switches persist, PDF window shows the logo.

## Out of scope
- `changes/NN_*/` records: history, kept as written.
- `_archive/`: already marked as not used.
- `tests/engine.test.js` asserting `synapse_api_key` / `synapse_model` literally: a deliberate pin, so existing users' keys keep working.
- `.claude/launch.json` port and the `python -m http.server` line in `tests/CONTEXT.md`: a tool config and its instruction.
- `tests/mock-fetch.js` matching prompt lines: it stands in for the remote API, so it reads requests as a server would. Every line it matches is pinned by `tests/engine.test.js` except `Write a debate` and `thinker fields use one of these names exactly:`; this change adds those two pins.
- Print colours in `pdf.js` (`#fafafa`, `#666`): the PDF's own light palette, not copies of screen tokens.
