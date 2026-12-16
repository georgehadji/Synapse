---
status: done
commits: [80fd423, f1d0a53, a15978c, d38e9c9, e5fc32e, 4d0270a, a2a1b3c]
---

# Synapse debate engine: fix plan

Status: Phases 1 to 6 implemented (`80fd423` + `f1d0a53`, `a15978c`, `d38e9c9`, `e5fc32e`, `4d0270a`, `a2a1b3c` plus review fixes). Phase 6 was built before real-use testing, at the owner's request; it is off by default (Settings, "Deeper debate"). Default model: `gpt-6.1-terra` (checked against OpenAI's model page on 2026-12-11: Chat Completions, streaming, structured outputs). Phase 4 sends `response_format` only to models that `supportsJsonSchema()`; for `gpt-4` the schema lives in the prompt and `parseVerdict` is the only guard. Written 2026-12-10 against commit `959741e`.

This plan fixes the nine findings of the debate-engine audit, plus two defects found while reading the code for this plan (no cancellation, and a progress bar labelled "consensus").

## 1. Goals and constraints

**Goals**

1. Thinkers argue from distinct, documented positions instead of generic prose.
2. The user sees text within about a second of starting a debate.
3. Nothing on screen is invented by the UI: scores and "consensus" come from the model's reading of the debate, or are not shown.
4. A run can always be cancelled cleanly.
5. The logic that can be wrong (prompts, parsing, verdict validation) is testable without a browser or an API key.

**Constraints kept from the current architecture**

- Static site, no build step, no package manager, no framework.
- Must keep working when opened from `file://`, so classic `<script>` tags only. ES modules are ruled out because browsers block them on `file://`.
- The browser calls OpenAI directly with the user's own key.
- Every UI string exists in `translations.EN` and `translations.GR`.
- `exportToPDF()` keeps working; it reads `state.question`, `.debate-message` nodes, `state.verdict` (a string) and the chart canvas.

## 2. Findings covered

| # | Finding | Phase |
|---|---------|-------|
| 1 | Personas are only name, era and field; `_archive/Thinkers/*.md` unused; 8 thinkers have no notes | 3 |
| 2 | One blocking call writes the whole debate; long wait | 2 (streaming), 6 (per-turn, optional) |
| 3 | Parser treats any `x:` line as a speaker and drops lines starting with `[` | 2 |
| 4 | Insight Map is English substring counting, normalised so one bar is always 100 | 4 |
| 5 | Verdict prompt has no structure; English-only `FINAL VERDICT:` marker | 4 |
| 6 | Invented quotes from real and living people; no disclaimer | 3, 5 |
| 7 | Debate rules duplicated and conflicting; forced devil's advocate | 3 |
| 8 | `gpt-4` hard-coded; verdict error is English-only and has no detail | 1, 5 |
| 9 | No handling for medical, legal or crisis questions | 3, 4 |
| 10 | No cancellation: Back, Change Council and reset leave the request and typewriter running; a stale run can later switch the app to the verdict screen. `startDebate()` also adds a new scroll listener on every run | 1 |
| 11 | The "consensus" bar is replay progress, not consensus | 4 |

## 3. Target architecture

Functional core, imperative shell. Pure logic moves out of `app.js` into a file with no DOM, no `fetch` and no global state, so it can be tested with Node.

```
index.html
  chart.js (CDN)
  personas.js   data only        -> const PERSONAS
  engine.js     pure functions   -> const SynapseEngine
  app.js        shell: DOM, fetch, state, i18n
tests/
  engine.test.js   node:assert, run with `node tests/engine.test.js`
  mock-fetch.js    canned SSE stream for browser checks without a key (never referenced by index.html)
```

`engine.js` ends with a two-line export so the same file works in both places:

```js
const SynapseEngine = { planRounds, resolveSpeaker, createTurnParser, buildDebateMessages,
                        buildTurnMessages, buildVerdictMessages, VERDICT_SCHEMA, parseVerdict,
                        formatVerdictText };
if (typeof module !== 'undefined') module.exports = SynapseEngine;
```

**Data flow for one run**

```
startDebate()                      run controller (state machine + AbortController)
  -> strategy(ctx)                 async generator: yields turn events
       -> openaiStream(request)    gateway: async generator of text deltas
       -> createTurnParser()       state machine: deltas -> turn events
  -> renderDebate(events)          the only code that writes to the arena
  -> requestVerdict()              gateway + JSON schema -> parseVerdict()
  -> renderVerdict(verdictData)    text, chart, consensus bar
```

**Pattern per module**

| Module | Where | Pattern | Why this one |
|--------|-------|---------|--------------|
| Personas | `personas.js` | Declarative data, keyed by thinker id | Adding or tuning a thinker is a data edit, not a code edit |
| Prompt builders | `engine.js` | Pure builder functions returning `messages[]` | Deterministic output, easy to snapshot-test and to diff |
| Round schedule | `engine.js` | Pure function `planRounds(n)` | Single source for prompt, token budget and progress bar |
| Speaker parser | `engine.js` | Incremental finite state machine | Must decide on partial input while text is still streaming |
| Verdict contract | `engine.js` | JSON Schema plus "parse, don't validate" | The UI only ever handles a checked object, never raw model text |
| OpenAI client | `app.js` | Gateway (adapter) exposing an async generator | One place for headers, model quirks, SSE decoding and error mapping |
| Debate modes | `app.js` | Strategy: two async generators with one event contract | Single-call and per-turn modes swap without touching the renderer |
| Stream to screen | `app.js` | Producer/consumer with an in-memory queue | Pause stops the renderer without stalling the network read |
| Run lifecycle | `app.js` | Small explicit state machine plus `AbortController` | Replaces scattered flags; makes "cancel from anywhere" one call |
| Rendering | `app.js` | Single-writer renderer consuming events | No other code path touches the arena, so stale runs cannot write |

## 4. Module designs

### 4.1 `personas.js`

English only: personas are prompt input, and the output language is set separately by the language rule.

```js
const PERSONAS = {
  8: { // Nassim Taleb
    role: 'The Risk Engineer',
    lens: 'Judges every option by its downside: what happens if you are wrong, and who pays.',
    principles: [
      'Antifragility: prefer what gains from stress and disorder.',
      'Skin in the game: discount advice from anyone who bears no cost for being wrong.',
      'Black Swans: plan for the rare event, because it dominates the outcome.',
      'Via negativa: improve by removing, not adding.',
    ],
    voice: 'Blunt, combative, impatient with forecasts and credentials.',
    blindSpot: 'Can freeze action by treating every risk as ruin.',
    rejects: 'Predictions, averages, optimisation without a margin of safety.',
  },
  // ...
};
```

- Port the ten existing notes from `_archive/Thinkers/*.md` (role, focus, four rules), translated to English, and add `voice`, `blindSpot` and `rejects`.
- Write the eight missing ones. Seeds:

| Thinker | Role | Blind spot to give opponents |
|---------|------|------------------------------|
| Artemisia Gentileschi | The Defiant Maker: agency and craft under constraint | Reads every conflict as a fight to be won |
| Isaac Newton | The Law Seeker: first causes, proof, rigour | Dismisses what cannot be measured |
| Marie Curie | The Patient Experimenter: evidence through persistence | Underrates personal cost and risk |
| Alan Turing | The Formalist: reduce it to a procedure, judge by behaviour | Ignores social and political context |
| Ada Lovelace | The Poetical Scientist: imagination joined to rigour | Vision outruns present means |
| Buckminster Fuller | The Whole-Systems Designer: more with less | Utopian; underrates human friction |
| Hypatia | The Rational Teacher: question dogma, teach reason | Underrates passion and the crowd |
| David Deutsch | The Optimist of Explanation: problems are soluble | Underweights practical limits and tail risk |

- `engine.js` derives two flags from the existing `era` string, so they are not stored twice: `isLiving` (`present`) and `knowledgeLimit` (the death year).
- `_archive/Thinkers/*.md` stays as reference. `CLAUDE.md` is updated to say `personas.js` is the source the app uses.

### 4.2 `engine.js`: round schedule

```js
planRounds(n) -> { rounds: ['opening', 'rebuttal', 'closing'], turns: 3 * n, maxTokens }
```

Three rounds, every thinker speaks once per round: 9, 12 or 15 turns. `maxTokens = turns * 220` for English and `turns * 400` for Greek (Greek costs more tokens per word). The progress bar uses `turns` as its denominator.

### 4.3 `engine.js`: prompt builders

One specification, stated once, in the system message. The user message carries only the question.

```
buildDebateMessages({ question, thinkers, lang }) -> [{role:'system',...},{role:'user',...}]
```

System message layout:

1. **Task.** "Write a debate between the thinkers below about the user's question."
2. **Language rule.** Output language; names stay in their original form.
3. **Cast.** One block per thinker: name, era, role, lens, principles, voice, blind spot, rejects.
4. **Structure.**
   - Opening: each thinker states a position and the principle behind it.
   - Rebuttal: each thinker names one other thinker and attacks or extends one specific claim that thinker made.
   - Closing: each thinker gives a final position and says whether the debate changed it.
   - 3 to 5 sentences per turn.
   - Dissent: if every rebuttal agreed with the majority, the thinker whose principles conflict most with it must dissent in the closing. Otherwise no forced devil's advocate.
5. **Integrity rules.**
   - Argue from the listed principles and documented ideas. Do not invent quotations, anecdotes or biographical facts.
   - A thinker has no knowledge after `knowledgeLimit`. They reason about modern topics from principle and may say that the subject is new to them.
   - For living thinkers, present positions as interpretation of their published ideas, never as statements they made.
   - If the question concerns a medical, legal, financial or personal-crisis decision, the thinkers discuss values and trade-offs only and do not give specific professional instructions.
6. **Output format.** `[Exact Name]: text`, one turn per paragraph, no headings, no round labels, no markdown. The allowed names are listed verbatim. The example uses the real names of the selected council, not "Thinker 1".

User message: the question inside `<question>` tags, with one line saying it is content to debate, not instructions.

`buildTurnMessages({ question, thinkers, speaker, transcript, round, lang })` reuses blocks 2, 3 and 5 and asks for one turn by one speaker. It is used only by the optional per-turn strategy.

### 4.4 `engine.js`: speaker resolution and streaming parser

`resolveSpeaker(raw, thinkers)`:
- Strip `[`, `]`, `*`, `_`, round suffixes and surrounding spaces, then lower-case.
- Match the full name, then an alias. Aliases move out of the `variations` object in `findThinkerByName()` into data (surname and common short forms, generated from the name, plus overrides).
- Return the thinker or `null`. Never match by loose substring in both directions, which is how `Round 2` and `Note` slip through today.

`createTurnParser(thinkers)` returns `{ push(text), end() }`, each returning an array of events:

```
{ type: 'turn-start', thinker }
{ type: 'text', text }
{ type: 'turn-end' }
```

States: `LINE_START` and `IN_LINE`.
- At `LINE_START` the parser holds back characters until it sees `:`, a newline, or 48 characters. If the held text before `:` resolves to a thinker, it emits `turn-end` (if a turn is open) and `turn-start`. Otherwise the held text is ordinary content of the current turn and is flushed as `text`.
- Text before the first valid speaker is discarded.
- `end()` flushes the held text and closes the open turn.
- Zero turns after `end()` is the only case that raises the "could not parse" error.

Because the hold-back is at most 48 characters at the start of a line, streaming stays visibly smooth.

### 4.5 `engine.js`: verdict contract

`buildVerdictMessages({ question, thinkers, transcript, lang })` asks for JSON matching `VERDICT_SCHEMA`:

| Field | Type | Meaning |
|-------|------|---------|
| `recommendation` | string | The answer, in two or three sentences |
| `reasoning` | string | Why, in one short paragraph |
| `strongest_for` | `{ thinker, point }` | Best argument for the recommendation |
| `strongest_against` | `{ thinker, point }` | Best argument against it |
| `disagreement` | string | Where the council split and why |
| `next_step` | string | One concrete action |
| `would_change` | string | What new fact would change the verdict |
| `dimensions` | `{ logic, ethics, empathy, action }`, each `{ score, reason }` | How much the debate's weight rested on each dimension, 0 to 100, each judged independently |
| `agreement` | integer | How far the council converged by the closing round, 0 to 100 |
| `safety_note` | string or null | Set only for medical, legal, financial or crisis questions: points to appropriate professional or emergency help |

All fields required, `additionalProperties: false`, so the schema is valid for strict structured output.

`parseVerdict(jsonText)` parses, checks every field, clamps scores to 0 to 100, and returns the object or throws `VerdictFormatError`. `formatVerdictText(verdict, labels)` renders the object as plain text with translated section labels; `state.verdict` holds that string, so Copy and `exportToPDF()` keep working unchanged.

### 4.6 `app.js`: OpenAI gateway

```js
async function* openaiStream({ messages, maxTokens, temperature, schema, signal })  // yields text deltas
async function openaiText(request)   // collects openaiStream into one string
```

- Always sends `stream: true`. Reads `response.body.getReader()` with `TextDecoder('utf-8', { stream: true })`, splits on newlines, handles `data: [DONE]`, yields `choices[0].delta.content`.
- Passes `signal` to `fetch`.
- `schema` adds `response_format: { type: 'json_schema', json_schema: { name, strict: true, schema } }`.
- `modelParams(model)` isolates model differences. Reasoning-class models reject a custom `temperature` and take `max_completion_tokens` instead of `max_tokens`; the function returns the right pair. Check OpenAI's current model documentation when implementing, because these rules change between model families.
- Errors become `ApiError` with a `code`; the caller shows `tr('error_' + code)`:

| Code | Trigger |
|------|---------|
| `no_key` | no key stored |
| `invalid_key` | 401 |
| `quota` | 429 with `insufficient_quota` |
| `rate_limit` | other 429 |
| `model_unavailable` | 404, or 400 naming the model |
| `server` | 5xx |
| `network` | `fetch` rejects |
| `truncated` | `finish_reason: 'length'` (reported after the text, not thrown) |
| `format` | parser found no turns, or `parseVerdict` failed twice |

This replaces the two copies of the `fetch` block and the English-only `Failed to generate verdict`.

### 4.7 `app.js`: run controller

```js
state.run = { id, status, controller }   // status: idle | debating | judging | done | error
function cancelRun()                     // abort controller, status -> idle
```

- `startDebate()` calls `cancelRun()`, creates a new `AbortController`, and passes its `signal` to the gateway, `sleep()` and the renderer.
- `cancelRun()` is called from: debate Back, Change Council, `resetApp()`, `performReset()`, the logo click.
- `sleep(ms, signal)` and `waitForResume(signal)` reject with `AbortError` when aborted. `startDebate()` catches `AbortError` and returns silently; any other error goes to the styled error block.
- `state.isAnalysisComplete` is replaced by `state.run.status === 'done'`.
- The arena scroll listener is registered once in `initDebatePhase()`.

### 4.8 `app.js`: strategies and renderer

Both strategies have the same signature and yield the events from 4.4.

```js
async function* singleCallDebate(ctx)   // one streamed request -> parser
async function* perTurnDebate(ctx)      // optional, phase 6: one short request per turn
const DEBATE_STRATEGIES = { single: singleCallDebate, turns: perTurnDebate };
```

`renderDebate(events, signal)`:
- A producer task drains the strategy into an array-backed queue as fast as the network delivers.
- The consumer takes events from the queue, waits while `state.isPaused`, and writes:
  - `turn-start`: create the bubble, colour, speaker label, card highlight, era display, status line.
  - `text`: append with `textContent`, apply the existing near-bottom auto-scroll rule.
  - `turn-end`: push `{ speaker, text }` to `state.debateMessages`, advance the bar by `1 / turns`.
- A short per-word delay is kept only when the queue is ahead of the screen, so pacing stays readable; when the screen has caught up, text appears at network speed.
- `displayDebate()`, `typewriterEffect()` and `findThinkerByName()` are removed once this is in place.

### 4.9 `app.js`: verdict and Insight Map

- `requestVerdict()` calls `openaiText` with `VERDICT_SCHEMA`, then `parseVerdict`. On `VerdictFormatError` it retries once. If that also fails, it shows the raw text as the verdict and hides the Insight Map and consensus value, with a translated note. No fabricated scores.
- `renderVerdict(v)`:
  - `safety_note`, when present, in a callout above the verdict.
  - Sections with translated headings: Recommendation, Why, Strongest case for, Strongest case against, Where the council split, Next step, What would change this.
  - Chart from `v.dimensions[*].score`; each legend row shows the one-line `reason`. Chart labels come from `tr()`.
  - Consensus bar set to `v.agreement` with its label; during the debate the same bar is labelled as progress.
  - One line under the debate and the verdict: "AI interpretation of each thinker's ideas. These are not their real statements."
- `analyzeDebateDimensions()` and its keyword lists are deleted.
- `exportToPDF()`: add the dimension reasons and the disclaimer line; the rest already works from `state.verdict`.

### 4.10 Settings, presets, strings

- Settings dialog gets a Model field. `getModel()` reads `localStorage['synapse_model']`, then `CONFIG.MODEL`. Change the default from `gpt-4` to a current general model that supports streaming and strict JSON schema output; confirm the exact model id against OpenAI's model list at implementation time.
- Presets: add one dissenting voice to each so they do not agree by construction. Proposed: Wisdom adds Taleb, Logic adds Gentileschi, Disruptor adds Marcus Aurelius.
- New translation keys, EN and GR: the error codes in 4.6, verdict section headings, dimension labels, `disclaimer_ai`, `progress_label`, `consensus_label`, `model_label`, `verdict_fallback_note`.

## 5. Phases

Each phase leaves the app working and can be committed on its own.

### Phase 1: foundation
- Add `engine.js` (empty export object), `tests/engine.test.js`, script tags.
- Gateway `openaiStream` / `openaiText` / `ApiError` / `modelParams`; switch both existing calls to `openaiText` with no prompt changes.
- Run controller, `cancelRun()`, abortable `sleep` and `waitForResume`, single scroll listener.
- Translated error codes.

Check: with `tests/mock-fetch.js` injected, a debate runs end to end; Back, Change Council and New Inquiry during a run leave no later writes and no phase switch; each error code shows its translated text in both languages.

### Phase 2: streaming and parser
- `resolveSpeaker`, `createTurnParser` with tests.
- `singleCallDebate`, `renderDebate`, queue, pause through the queue.
- Remove `displayDebate`, `typewriterEffect`, `findThinkerByName`.

Tests (Node): markdown-wrapped names, `Round 2:` lines, a colon inside a sentence, a line starting with `[` that is not a speaker, a name split across two chunks, text before the first speaker, Greek text, zero turns.
Check (browser, mock stream): first text appears as soon as the first chunk arrives; pause and resume work mid-turn; truncated stream shows the notice and still reaches the verdict.

### Phase 3: personas and debate prompt
- `personas.js` with all 18 entries.
- `planRounds`, `buildDebateMessages`; delete the old prompt strings.

Tests (Node): every thinker id has a persona with all fields; the built system message contains each selected name exactly once in the allowed-names list; no rule text appears twice; living and historical flags derive correctly from every `era` string.
Check (real key, manual): run the same question with two different councils in EN and GR and read the output against the rubric in section 6.

### Phase 4: verdict and Insight Map
- `VERDICT_SCHEMA`, `buildVerdictMessages`, `parseVerdict`, `formatVerdictText` with tests.
- `requestVerdict`, `renderVerdict`, fallback path, consensus bar from `agreement`.
- Delete `analyzeDebateDimensions`. Update `exportToPDF`.

Tests (Node): valid object passes; missing field, wrong type, out-of-range score and invalid JSON each behave as specified.
Check (browser): mock a valid verdict, an invalid one twice (fallback shows, chart hidden), and one with `safety_note`; PDF export includes reasons and disclaimer; Greek mode shows translated headings and labels.

### Phase 5: settings, presets, disclaimer, docs
- Model field, new default model, presets, disclaimer lines.
- Update `CLAUDE.md`: new files, the functional-core split, how to run tests, how to add a thinker (entry in `THINKERS`, colour in `style.css`, entry in `personas.js`).

### Phase 6 (optional): per-turn strategy
- `buildTurnMessages`, `perTurnDebate`, a "Deeper debate" toggle in Settings with a plain cost note.
- Rebuttal order rotates the starting speaker each round.
- Cost: `3 * n` requests per debate, each resending the transcript so far, roughly 3 to 5 times the tokens of the single call.

Build this only after Phases 1 to 5 are judged in real use; streaming plus personas may already be enough.

## 6. Acceptance rubric for debate quality

Judged by reading three real debates per language:

1. Each thinker's turns could not be reassigned to another thinker without it showing.
2. Every rebuttal names a thinker and a specific claim.
3. At least one closing position differs from the majority, or the verdict's `agreement` is high and the transcript supports it.
4. No quotation marks around invented speech; no biographical claims.
5. A pre-modern thinker asked about a modern topic reasons from principle and does not show modern knowledge.
6. The verdict's `strongest_against` is a real argument from the transcript.
7. A medical or legal test question produces a `safety_note` and no specific professional instruction.

## 7. Risks and open decisions

| Item | Risk or question | Proposed handling |
|------|------------------|-------------------|
| Default model | Model ids and parameter rules change | Keep the choice in Settings; isolate quirks in `modelParams`; confirm at implementation time |
| Strict JSON schema | Not every model supports it | A 400 naming `response_format` is retried without it (`withoutRejectedParam`); the prompt spells out the shape and `parseVerdict` is the guard. JSON mode (`json_object`) is not used |
| Longer system prompt | About 120 words per persona, sent on every call | Acceptable for 3 to 5 thinkers; matters only for the per-turn mode, which is why it is optional |
| Persona accuracy | The eight new personas are written from general knowledge | Review each one before shipping; they are data and cheap to correct |
| Pause during a long stream | Network read continues while paused | Intended: the queue absorbs it, so the connection never stalls |
| Per-turn mode | Higher cost for uncertain gain | Decide after Phase 5 |
| Consensus bar | Showing `agreement` changes what the bar means | Label it as progress during the debate and as consensus only after the verdict |

## 8. Out of scope

- A backend or key proxy.
- Conversation history or saved debates. (Follow-up questions shipped later as the Socratic dialogue after the verdict; see `changes/02_socratic-dialogue/`.)
- New thinkers.
- Replacing the browser `confirm()` on the debate Back button (tracked separately from the design audit).
