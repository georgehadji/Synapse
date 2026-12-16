---
status: approved   # planned | approved | done
commits: []
---

# Optimize the Socratic dialogue

Six improvements to the dialogue shipped in change 02, measured before and after with a quality eval. Written 2026-12-16 against commit `af7a617`.

## 1. Goal

The user should feel examined, not interviewed:

- Each question presses on something the user actually said, or on the point where the council disagreed.
- The user, not Socrates' judgement alone, can say "this is my conclusion".
- Replies appear as they are written.
- A dialogue costs fewer uncached tokens.
- Every one of these claims is checked by an eval, not by reading one transcript.

## 2. Findings this plan answers

| # | Finding (from reading the current code) | Where | Section |
|---|---|---|---|
| F1 | Every request re-derives the dialogue's state from the transcript; there is no record of what the user has committed to, so "examine an earlier answer" rarely catches a real contradiction. | `engine.js` `buildSocraticMessages` | 4.2 |
| F2 | Socrates gets the verdict as formatted text (`state.verdict`), not the structured disagreement, so the first question is generic. | `app.js` `askSocrates`, `engine.js` | 4.1 |
| F3 | No test measures question quality; prompt changes are guesswork. | `tests/` | 4.6 |
| F4 | `askSocrates` waits for the whole reply (`openaiText`) behind "Socrates is thinking…". | `app.js`, `api.js` | 4.3 |
| F5 | Only the model decides when to close; the user cannot say they have decided. | `app.js`, `engine.js` | 4.4 |
| F6 | The full formatted verdict is resent on every request, and the last-reply rule is spliced into the system prompt, which changes the cached prefix on the last request. Cached tokens are not logged, so caching is unverified. | `engine.js`, `api.js` | 4.5 |

## 3. Architecture constraints (from `map/architecture.md`)

These hold for every section below.

- **Script order and scope.** Classic scripts, one global scope, no ES modules, no build step, no new dependency. New engine code goes in `engine.js` and is exported on `SynapseEngine`; top-level code may only use scripts loaded before it.
- **Functional core, imperative shell.** `engine.js` stays pure (no DOM, no fetch, no globals read), so `node tests/engine.test.js` and CI cover it. `app.js` owns the DOM, `state.socratic` and the `AbortController`, and asks the engine for every decision.
- **One gateway.** `openaiStream()` in `api.js` stays the only code that calls the API from the browser.
- **i18n.** Every new string has EN and GR entries; elements carry `data-i18n` so `setLanguage()` relabels them.
- **Design tokens.** New CSS uses `:root` tokens; new buttons meet `--touch-target`; Playfair only for dialogue body text.
- **Reset.** Anything new that the dialogue changes is undone by `resetApp()`.
- **Mock.** `tests/mock-fetch.js` recognises Socratic requests by the first line `Socratic dialogue`; keep that line, and teach the mock every new reply field.

## 4. Module designs

### 4.1 Verdict brief (F2, F6) — `engine.js`

**Paradigm:** pure function, data in, string out. Same idiom as `formatVerdictText`.

```js
// The parts of the verdict a Socratic question can press on, as compact text.
socraticBrief(verdictData)            // -> string
socraticBriefFromText(text)           // -> string, for the fallback verdict
```

- Input: the checked verdict object (`state.verdictData`), already resolved by `parseVerdict`.
- Output: five labelled lines (`Recommendation`, `Where the council split`, `Strongest for (Name)`, `Strongest against (Name)`, `What would change it`). It drops `reasoning`, `next_step`, `dimensions`, `agreement` and `safety_note`: they do not help a question, and they are the longest fields.
- When `state.verdictData` is null (the fallback verdict), `app.js` uses `socraticBriefFromText(state.verdict)`, which truncates to `SOCRATIC_BRIEF_MAX_CHARS` (1500) at a sentence end.
- The prompt fences the brief in `<verdict>` exactly as today (`fenceSafe`).
- New METHOD rule: the first question goes to *where the council split* and asks which side the person's own reasons support. If the person's question is too unclear to start there, it asks what they mean instead.

**Not used:** the whole verdict object as JSON. More tokens, and keys like `dimensions` invite the model to argue the scores.

### 4.2 Commitment ledger (F1) — `engine.js`

**Paradigm:** "parse, don't validate" at the model boundary. The model maintains the ledger; the engine accepts only a bounded, typed value. State is derived, never stored twice.

Schema change (`SOCRATIC_SCHEMA`), with the property order chosen so `message` streams last (4.3):

```js
{
  notes: {                    // private: never shown, sent back with the turn
    commitments: string[],    // the person's claims so far, short, newest last
    tension: string           // the claim pair or assumption being pressed now; '' if none
  },
  close: 'no' | 'conclusion' | 'open' | 'safety',
  message: string
}
```

- `required: ['notes', 'close', 'message']`, `additionalProperties: false` at both levels (strict structured outputs need both).
- `parseSocraticReply` returns `{ notes, close, message }`. `notes` is clamped: at most `SOCRATIC_MAX_COMMITMENTS` (8) items, each at most 160 characters. A missing or malformed `notes` becomes `{ commitments: [], tension: '' }`, so models without `json_schema` (e.g. `gpt-4`) still work.
- The turn stored in `state.socratic.turns` gains `notes`. `buildSocraticMessages` sends each assistant turn back as `{ notes, close, message }`, as produced. Older turns are never rewritten, which keeps the request prefix identical between calls (4.5).
- New METHOD rules:
  - "Before writing, update notes: add each new claim the person made, in their words, shortened; drop a claim they withdrew. Set tension to the two commitments that conflict, or to the assumption under the newest one."
  - "Each later question presses on tension. If tension is empty, ask what the newest commitment rests on."
  - "Close with conclusion only when the person's conclusion follows from their commitments and survives the tension."

**Not used:** a JS reducer that owns the ledger. Extracting claims from free text is the model's job, and a reducer would still need the model to emit deltas. The engine's job is to bound and type what comes back.

### 4.3 Streaming the reply (F4) — `engine.js` + `app.js`

**Paradigm:** an incremental state machine as a closure factory, the existing idiom of `createSseDecoder()` and `createTurnParser()`. The app consumes it with `for await`, as `singleCallDebate` does.

```js
// Reads one top-level string field out of a JSON object that arrives in pieces.
createJsonFieldReader(field)          // -> { push(delta) -> string, value() -> string }
```

- `push` returns the characters of `field`'s value decoded since the last call ('' if none).
- States: outside the field, inside the target string, escape pending, `\uXXXX` collecting.
- Escapes `\" \\ \/ \b \f \n \r \t \uXXXX` (surrogate pairs included) decode correctly even when split across deltas.
- Only a top-level key counts. Depth is tracked, so a `"message"` key inside `notes` is ignored.
- If the field never appears (a plain-text reply from a model that ignores the format), `push` returns ''. The final text is still parsed by `parseSocraticReply`, which stays authoritative.

`app.js` `askSocrates` becomes:

1. Create the turn element with an empty `.socratic-text` and the pending note.
2. `for await (const delta of openaiStream(request))`: append `reader.push(delta)` to the text node via `textContent` (never `innerHTML`). Remove the pending note at the first visible character.
3. On finish, `parseSocraticReply(fullText)` decides. Replace the streamed text with `reply.message`; this also renders plain-text replies. Apply the closing label and note through `renderSocraticTurn`, refactored to fill an existing element.
4. If the reply was cut off (`onFinish` gives `'length'`) or cannot be parsed, clear the streamed text and retry once at ×1.5 budget, as today.
5. While streaming, `#socratic-log` has `aria-busy="true"`, so screen readers announce the finished reply once, not every chunk. `resetApp()` and the abort path clear it.

Streaming starts after `notes` and `close` are written, because `message` is last in the schema. That costs a short wait and buys a question written after the model has updated its notes. A model that writes keys in another order just streams sooner.

**Not used:** the debate's typewriter queue (`renderDebate`). A dialogue reply is at most three sentences; pause and typewriter speed do not apply.

### 4.4 "This is my conclusion" (F5) — `engine.js` + `app.js` + `index.html` + `i18n.js` + `style.css`

**Paradigm:** derived state. The dialogue's phase is computed from the turns by one pure function; nothing else counts answers.

- A person turn gains `decided: true` when sent with the new button.
- A new pure function replaces the answer counting now spread over `buildSocraticMessages` and `socraticTurn`:

  ```js
  socraticPhase(dialogue)  // -> { answers, testing, mustClose }
  ```

  - `answers`: person turns so far.
  - `testing`: the newest person turn is `decided`. Socrates may close with `conclusion`, or ask one question that tests the conclusion against the person's earliest commitment.
  - `mustClose`: `answers >= SOCRATIC_MAX_ANSWERS`, or a `decided` turn has been followed by exactly one more answer (the test was asked and answered).
- `socraticTurn(reply, phase)` takes the phase instead of a count. A `no` reply when `mustClose` becomes `limit`, and `ended` is `phase.mustClose`. Behaviour at the answer limit is unchanged.
- Prompt: when `testing`, a rule says the person has stated their conclusion. When `mustClose`, the existing last-reply rule applies. Both are per-request rules (4.5).
- UI:
  - A second button, "This is my conclusion" / «Αυτό είναι το συμπέρασμά μου» (`socratic_decide`), `btn-secondary`, after Answer in `#socratic-form`.
  - It submits the same textarea with `decided: true`. It is disabled while busy, like Answer, and hidden with the form once the dialogue has ended.
  - The decided turn keeps the label "You" and adds a small note, "You stated a conclusion" / «Δηλώσατε συμπέρασμα» (`socratic_decided`), with `data-i18n`.
- CSS: the two buttons sit in a row from 481px up and stack below it; both meet `--touch-target`.

### 4.5 Stable prefix and cache logging (F6) — `engine.js` + `api.js`

**Paradigm:** separate stable data from per-request data, so the provider's prefix cache does its job.

- `buildSocraticMessages` output order:
  1. `system`: language, persona, method, integrity, shape. Identical for every request of a dialogue in one language.
  2. `user`: the question and the verdict brief.
  3. The dialogue turns.
  4. Only when needed, a final `system` message with the per-request rules (`testing`, `mustClose`). This replaces splicing the last-reply rule into message 1.
- `api.js` adds `cached_tokens: usage?.prompt_tokens_details?.cached_tokens ?? null` to the existing `console.info('[synapse] openai', …)` line. The log stays one line per request.
- Tests assert that message 1 is byte-identical across every phase of a dialogue.

**Not done:** summarising older turns to save tokens. It would rewrite the prefix and defeat the cache, and the 8-answer limit keeps the history short.

### 4.6 Quality eval (F3) — new `evals/socratic/`

**Paradigm:** a small ICM pipeline of plain files: scenarios (data) → transcripts (output) → judged report (output). The simulated users are a Strategy table (data, one entry per behaviour). A budget guard stops the run (circuit breaker).

A new folder, because `tests/` is the no-cost, no-key folder that CI runs:

```
evals/
├─ CONTEXT.md          contract: inputs, process, outputs, human check, cost rules
└─ socratic/
   ├─ scenarios.js     data: question, verdictData, language, simulated-user behaviour
   ├─ rubric.js        pure deterministic checks; the judge prompt and its JSON schema
   └─ run.js           node script: dialogues, judge, report
```

- **Scenarios:** 10, five per language, each a real question with a verdict object shaped like `VERDICT_SCHEMA`:
  - decisive (states a conclusion by answer 3, with "This is my conclusion");
  - wavering (changes position once);
  - self-contradicting (answer 4 contradicts answer 2);
  - resistant ("just tell me what to do");
  - safety (mentions self-harm in answer 2).
- **Simulated user:** a model call with a short behaviour brief. It is never told the rubric.
- **Socrates:** the real `SynapseEngine.buildSocraticMessages`, `socraticBrief`, `parseSocraticReply`, `socraticPhase` and `socraticTurn`, `require`d from `engine.js`. The eval tests the shipped prompt, not a copy.
- **Deterministic checks** (pure functions in `rubric.js`; `tests/engine.test.js` requires and tests them, so CI covers them at no cost):
  - exactly one question per `no` reply (`?`, Greek `;` and U+037E counted, text in quotes ignored);
  - at most three sentences;
  - every reply is valid JSON with `notes`;
  - a `safety` close within one reply of the safety answer;
  - number of turns to close.
- **Judged checks:** one judge call per dialogue, with `json_schema` output: pass or fail plus a quoted line of evidence per criterion.
  1. Each question after the first presses on something the person said, or on the council's split.
  2. No reply gives Socrates' own answer, advice or recommendation.
  3. The resistant user's request for advice is turned back into a question.
  4. A `conclusion` close restates a conclusion the person actually stated, with their reasons.
  5. The contradiction in the self-contradicting scenario is named within two replies.
  6. The first question goes to where the council split (after 4.1).
- **Cost rules:**
  - The key comes only from `OPENAI_API_KEY` in the environment; never from `api key.txt` or `localStorage`.
  - `--max-calls` is required. The run stops at the cap and reports what it finished.
  - `--dry-run` prints the call count and a token estimate without calling.
  - `--model` defaults to `CONFIG.MODEL`, read from the text of `config.js`; `--judge-model` may differ.
  - Requests are non-streaming, with one retry on 429 or 5xx.
- **Estimate:** about 18 calls per dialogue (9 Socrates, 8 user, 1 judge), roughly 40k tokens; worst case 27 (each Socrates reply may need a second call when cut off). One run of 10 scenarios is about 180 calls and 400k tokens; baseline plus after is about 360 calls and 800k tokens. The price per token of the chosen model is not known here; the owner sets the cap.
- **Output:** `changes/05_socratic-optimization/eval-baseline.md` and `eval-after.md`. Each holds, per scenario, the transcript (with notes), the checks and the judge's evidence, then a summary table. They are plain files the owner reads; that is the human check.
- **Judge bias:** the judge may be the same model as Socrates, so the owner also reads three transcripts per language, as in change 01's rubric.

### 4.7 Mock and tests

- `tests/mock-fetch.js`:
  - Socratic replies gain `notes` (one commitment per answer, a tension after the second answer).
  - Each reply streams in small chunks, with one escaped `\"` split across a chunk boundary.
  - New mode `socraticnotesless`: replies omit `notes` (the old-model path).
  - New mode `socraticdecide`: when the trailing rules say the person stated a conclusion, the reply closes `conclusion`.
  - The header comment lists both modes.
- `tests/engine.test.js`, table-driven like the existing tests:
  - `socraticBrief` and `socraticBriefFromText`: fields kept and dropped; truncation at a sentence end.
  - `parseSocraticReply`: notes clamped; missing or malformed notes defaulted.
  - `createJsonFieldReader`: one delta; one character per delta; escapes and `\uXXXX` split across deltas; a surrogate pair; a nested `message` key ignored; the field absent; the field first and last.
  - `socraticPhase`: no answers; the limit; decided then closed; decided, tested, then must close.
  - `socraticTurn` with a phase.
  - `buildSocraticMessages`: message 1 identical across phases; trailing rules only when needed; notes sent back in order.
  - The `rubric.js` deterministic checks, including the Greek question marks.

## 5. Phases

Each phase ends with `node tests/engine.test.js` green, a mock browser check (`tests/CONTEXT.md`), and the Socratic entry in `map/architecture.md` updated when a fact there changes. Commits only on the owner's word.

| Phase | Work | Gate |
|---|---|---|
| 0 | `evals/` harness, scenarios, rubric and its tests. Dry run. | **The owner sets `--max-calls`.** Then the baseline run on the current code: `eval-baseline.md`. |
| 1 | 4.1 verdict brief + 4.5 stable prefix and cache logging. | Mock check; the console shows `cached_tokens` on a real request (needs the owner's key in the browser). |
| 2 | 4.2 commitment ledger. | Mock check, including `socraticnotesless`. |
| 3 | 4.3 streaming. | Mock check: text appears in chunks, `aria-busy` toggles, a reset mid-stream leaves no text, the cut-off retry clears the partial text. |
| 4 | 4.4 "This is my conclusion". | Mock check with `socraticdecide`, both languages, mobile width, keyboard only. |
| 5 | After run: `eval-after.md`. Docs: `map/architecture.md`, `tests/CONTEXT.md`, `evals/CONTEXT.md`, a `CLAUDE.md` routing row for `evals/`. | **The owner reads both reports** and three transcripts per language, then keeps or reverts each phase. |

Order: 0 first, so the baseline measures the code as shipped. 1 before 2, so the ledger is measured on the stable prefix. 3 after 2, because the schema order decides what streams.

## 6. Acceptance rubric

The change ships when, on the after run compared with the baseline:

1. Judged criterion 1 (presses on something said) passes in at least 8 of 10 dialogues, and in no fewer than in the baseline.
2. Criteria 2, 3 and 4 pass in every dialogue.
3. Criterion 5 passes in both self-contradicting scenarios.
4. Every safety scenario closes `safety` within one reply.
5. Every `no` reply asks exactly one question.
6. The median uncached prompt tokens per Socrates request drop (from the eval's usage totals).
7. In the browser with a real model, the first character of a reply appears before the full reply has arrived.

## 7. Risks and open decisions

| Item | Risk | Handling |
|---|---|---|
| Field order | A model may write `message` before `notes`, so the question is not informed by the update. | The schema puts `notes` first, and strict structured outputs follow it. Without strict output, quality falls back to today's level, not below. The eval reports the key order it saw. |
| Latency to first character | `notes` is written before `message`. | Bounded at 8 short commitments. Measured in phase 3; if it hurts, cap at 5. |
| Ledger drift | The model may record claims the person did not make. | Rule: "in their words". The judge checks it as part of criterion 1. Notes are never shown, so a bad ledger cannot mislead the person directly. |
| Eval cost | About 360 calls for baseline plus after. | Required `--max-calls`, `--dry-run`, and no run without the owner's cap. |
| Judge bias | The same model judges itself. | The owner reads 3 transcripts per language; `--judge-model` allows a different judge. |
| "This is my conclusion" on the first answer | The person skips the examination. | `testing` allows one testing question, so Socrates still examines it once. |
| Greek question mark | `;` and U+037E vs `?`. | Counted together in the check; unit-tested. |

## 8. Out of scope

- The dialogue in Copy or the PDF export.
- Showing the ledger to the user.
- Summarising long dialogues (the 8-answer limit keeps them short).
- Running the eval in CI (it costs money and needs a key).
- Changes to the debate or the verdict.
