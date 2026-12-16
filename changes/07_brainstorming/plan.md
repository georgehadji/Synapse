---
status: done   # planned | approved | done
commits: [d39d170]
---

# Brainstorm mode

## Goal
Besides "decide a dilemma", the user can ask the council to **generate ideas** for an open challenge ("How could I get more readers for my bookshop?"). Each chosen thinker proposes ideas through their own lens, including deliberately unusual ones; Synapse then groups, scores and develops the best into an **Idea Map**: themes, a ranked shortlist, and for the top three a first step, the main risk and a cheap test.

## Source: Reasoner's brainstorming method
Reasoner (`application/flows/brainstorming.py`, `phases/brainstorming.py`) runs five phases: prior-art web search → **Verbalized Sampling (VS)** generation (3 rounds × k=5 ideas, each idea with its "probability a typical model would say it", at least 2 tail ideas below 0.10) → cluster & score (dedupe, 3–5 themes, feasibility/novelty/impact 0–10, `keep`) → develop the top 3 → synthesis. A failed round costs only that round; an empty pool or a failed clustering stops the run.

What Synapse keeps, changes and drops:

| Reasoner | Synapse | Why |
|---|---|---|
| VS rounds by one model | VS **per thinker**: one request per council member, k=4 ideas, ≥1 tail idea (< 0.10), through that thinker's `PERSONAS` lens | The council is Synapse's product; separate requests per lens give diversity that repeated rounds of one voice do not. 3–5 calls instead of 3. |
| Cluster, develop, synthesis: 3 calls | **One converge call** with a JSON schema: themes, per-idea scores, top-3 developments, one-paragraph synthesis | Fewer calls, one schema, one parser; the inputs are small (≤ 20 ideas). |
| Ranking from the model's `keep` | Ranking computed in `engine.js` from the scores (sum, ties by novelty, at most one top idea per thinker unless fewer than 3 thinkers have kept ideas) | Deterministic, testable, not trusted from the model. |
| Prior-art web search | Dropped | Synapse has no backend or search key. |
| Failure handling | A failed thinker costs only that thinker's ideas; fewer than 4 ideas in all, or a converge reply that fails twice, ends with an error notice (converge falls back to the raw idea list, no map) | Same rule as Reasoner, same retry rule as the verdict. |

Total: N + 1 requests (4–6), against a debate's 2.

## Design

Functional core, imperative shell — the split the app already has:

- **`engine.js` (pure, node-tested)** — everything that decides content:
  - `planBrainstorm(n, lang)` → `{ ideasPerThinker: 4, tailThreshold: 0.10, generateMaxTokens, convergeMaxTokens }` (Greek budgets larger, as `planRounds()` does).
  - `buildIdeaMessages(question, thinker, persona, lang)` — system: `castBlock()` for one thinker, the VS instruction, `integrityRules([thinker])`; user: question in `<question>` via `fenceSafe()`. First line `Generate ideas` (mock and log recognise it).
  - `IDEAS_SCHEMA` / `parseIdeas(text, thinkerId)` → `[{ id, thinker, title, description, probability }]`: validates every field, clamps `probability` to 0–1, assigns ids `<thinkerId>-<n>` in the engine (never the model's), drops malformed ideas, throws `IdeasFormatError` when none survive.
  - `buildConvergeMessages(question, ideas, lang)` — ideas fenced as data (`fenceSafe` on titles and descriptions), first line `Converge the ideas`; asks for themes, scores per id, and developments for the ids it rates best.
  - `CONVERGE_SCHEMA` / `parseIdeaMap(text, ideas)` → `{ themes, scored, developments, synthesis }`: resolves every id against the idea pool (unknown ids dropped, never invented), clamps scores to 0–10, throws `IdeaMapFormatError`.
  - `rankIdeas(scored)` — pure ranking described above; the Idea Map shows its order, not the model's.
- **`app.js` (shell)**:
  - **Strategy** in the existing idiom: `const RUNS = { debate: startDebate, brainstorm: startBrainstorm }`, chosen by `state.mode` when the selection phase proceeds (as `DEBATE_STRATEGIES` picks a debate strategy). No class hierarchy, no registry object beyond the map.
  - **Async generator** `generateIdeas({ signal, plan, lang })` starts one `openaiText()` per thinker in parallel and yields `{ type: 'ideas', thinker, ideas }` or `{ type: 'thinker-failed', thinker }` as each settles (first settled first); `renderIdeas()` is the only code that writes idea cards — the same producer/consumer split as `singleCallDebate()`/`renderDebate()`, so it is testable with the mock and cancellable through one `AbortController`.
  - `converge(signal, lang)` mirrors `requestVerdict()`: one request, `response_format: json_schema` only when `supportsJsonSchema(getModel(), getProvider())`, one retry on a format error (larger budget if cut off), then the fallback.
  - `renderIdeaMap()` writes the map; `state.brainstorm = { ideas, map }` is the only new state, cleared by `resetApp()`.
- **Requests** go through the existing `openaiText()`, so both providers, caching, retries, the idle timeout and the log line work unchanged.

## Scope
- `engine.js`: the functions and schemas above, exported on `SynapseEngine`.
- `app.js`: `state.mode`, `RUNS`, `startBrainstorm()`, `generateIdeas()`, `renderIdeas()`, `converge()`, `renderIdeaMap()`, reset and the in-flight confirm on the logo / New Inquiry (as for a debate).
- `index.html`: a mode switch on the question phase (two radio buttons styled as a segmented control: Decide / Brainstorm; the placeholder and submit text follow the mode); a new `<section class="phase" id="brainstorm-phase">` with the idea grid, a progress line ("3 of 4 thinkers answered"), the Idea Map, Copy and New Inquiry.
- `style.css`: idea cards (thinker colour, a "rare idea" badge for probability < 0.10), theme groups, the top-3 cards; rules from `map/design.md`, existing tokens only.
- `i18n.js`: EN and GR strings for the mode switch, phase headings, badges, map labels, errors.
- `tests/engine.test.js`, `tests/mock-fetch.js`: see below.
- `map/architecture.md` (new "Brainstorm" entry, Phase flow, Reset), `map/CONTEXT.md` (routing row), root `CLAUDE.md` (first paragraph names both modes).
- Behaviour that changes: nothing for the Decide mode; the mode switch defaults to Decide and is not stored.

## How it is checked
- Tests added: `parseIdeas` (valid, missing fields, probability clamp, engine-assigned ids, none survive → error); `parseIdeaMap` (unknown ids dropped, scores clamped, missing developments); `rankIdeas` (ordering, tie-break, one-per-thinker rule); `buildIdeaMessages` / `buildConvergeMessages` (first lines, fenced question and ideas, tags inside ideas cannot close the fence); `planBrainstorm` budgets EN/GR.
- `tests/mock-fetch.js`: answers `Generate ideas` with per-thinker ideas (one tail idea each) and `Converge the ideas` with a map; new modes `ideasfail` (one thinker's request fails) and `badmap` (converge returns invalid JSON twice).
- Browser check (mock, both providers): full brainstorm with 3 and 5 thinkers in EN and GR; one thinker failing still yields a map; `badmap` shows the raw list with the error notice; cancel mid-generation via New Inquiry; Decide mode unchanged (debate, verdict, Socratic).

## Decisions for the owner (defaults in bold)
1. Where the mode is chosen: **a switch on the question phase** / a second button on the selection phase.
2. Generation: **one request per thinker, in parallel** / one request for the whole council (cheaper, less diverse, simpler streaming).
3. Ideas per thinker: **4, at least 1 rare** / 5, at least 2 rare (Reasoner's numbers).

## Out of scope
- Socratic dialogue or a debate on a chosen idea (natural follow-up: "Debate this idea" would feed the idea as the question).
- PDF export of the Idea Map (Copy only in this change).
- Prior-art web search; the eval harness for brainstorm prompts.
- Storing past brainstorms.
