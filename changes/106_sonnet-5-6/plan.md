---
status: done   # planned | approved | done
commits: [90a929d]
---

# Switch Claude Sonnet 5.5 to Claude Sonnet 5.6

## Goal
Every place that runs Claude Sonnet 5.5 runs Claude Sonnet 5.6, and a reply that fails the new model's format check is asked again instead of ending the step.

## What the facts are
Read on 2026-12-22 from OpenRouter's catalogue, Anthropic's migration guide and Artificial Analysis.

| | Sonnet 5.5 | Sonnet 5.6 |
|---|---|---|
| Price per million tokens, in / out | $2 / $10 | $2 / $10 |
| Reliability of facts (Omniscience) | 30.5 | 56.2 low, 56.8 medium, 59.0 high |
| Intelligence Index | 52.0 at its highest level | 45.9 low, 49.1 medium, 54.2 high, 59.1 max |
| Default thinking level | high | medium |
| Thinking can be turned off | in one form | no |

- The gain is in facts, not in general cleverness at the levels the app uses. 5.5 has no published score per level, so a level-for-level comparison is not possible.
- The app needs no new settings. Since change 105 it names a level on every request, sends Claude no temperature, never turns thinking off and leaves room for it. The model rules already match any Claude from version 5.
- Sonnet 5.6 does not need the 30-day data retention that Opus 5.6 needs, so the privacy page stays as it is.
- **One thing is new.** When the model's JSON never matches the requested format, the reply stops with the reason `schema_enforcement_failed`, billed, with empty or cut JSON. On Amazon Bedrock, one of the five hosts OpenRouter uses for this model, it is an error instead, sometimes in the middle of the stream.
- Today an empty or cut reply is asked again in the same format, which can fail the same way. An error in the middle of the stream ends that step at once (`ApiError('unknown')`).

## Where Sonnet runs (Standard, on OpenRouter)
One council seat in Decide, Brainstorm and Pythia; Decide's verdict; the Socratic dialogue; developing Brainstorm's shortlist. Critique and Refine do not use it, and Premium uses Opus.

## Approach
1. **The model.** `TIER_MODELS.sonnet` in `config.js` names `anthropic/claude-sonnet-5.6`; the tiers follow from it. The suggestion list gets 5.6 in place of 5.5, and its comment says so. Someone who typed 5.5 in Settings keeps it.
2. **A failed format check.** `createSseDecoder()` also passes on `native_finish_reason`, the field where OpenRouter keeps the model's own stop reason. `openaiStream()` reports a format failure when that reason is `schema_enforcement_failed`, or when an error in the stream is about the schema. `openaiText()` then sends the request once more without the format. All modes call `openaiText()`, the prompts already spell out the JSON shape and every reply is checked, so one place covers every step.
3. **Levels stay** as change 105 set them: low for the dialogue, medium for writing, high for scoring.
4. **Prompts stay.** Anthropic's guide says to run existing prompts first and add lines only where a problem shows.

## Files and areas
`config.js`, `engine.js` (`createSseDecoder()`), `api.js` (`openaiStream()`, `openaiText()`), `tests/engine.test.js`, `tests/mock-fetch.js` (a mode for the failed format check), `map/architecture.md` (API client).

## Checks
- Tests: the tier ids; the retry without the format after the stop reason and after a stream error; no second retry; a request without a format is not retried; a cancel stays a cancel.
- Browser with the mock, Standard: Decide, Brainstorm and the dialogue send 5.6; with the new mock mode each still finishes.
- **Not checked without a paid run:** how OpenRouter reports the new stop reason. If it uses another field, the reply is still caught as unreadable and asked again, as today. The Socratic eval (`evals/socratic`) could compare 5.5 with 5.6 before the switch; it needs a spending cap from the owner.

## Out of scope
- **Claude Opus 5.6 for Premium.** Same price as 5.5, but it requires 30-day data retention by the provider, which the owner should decide on first.
- Claude in Critique or Refine, new prompts, other models.

## Going back
One line: `TIER_MODELS.sonnet` back to 5.5. The retry can stay; 5.5 never triggers it.
