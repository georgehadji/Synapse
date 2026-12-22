---
status: done   # planned | approved | done
commits: [30bdab3]
---

# Switch Claude Opus 5.5 to Claude Opus 5.6 in Premium

## Goal
Every place that runs Claude Opus 5.5 runs Claude Opus 5.6.

## What the facts are
Read on 2026-12-22 from [Artificial Analysis](https://artificialanalysis.ai/articles/claude-opus-5-6-and-sonnet-5-6), OpenRouter's public model list and its zero-retention list, and Anthropic's model guide.

| | Opus 5.5 | Opus 5.6 |
|---|---|---|
| Price per million tokens, in / out | $4 / $20 | $4 / $20 |
| Intelligence Index, highest level | 55 | 65 (58.7 low, 58.9 medium, 61.2 high) |
| Made-up answers (hallucination rate, highest level) | 50% | 31% |
| Default thinking level | high | medium |
| Zero-data-retention hosts on OpenRouter | two | none |

- **The one trade-off.** Opus 5.6 needs 30-day data retention at Anthropic. Someone whose OpenRouter account allows only zero-retention hosts will see Premium's Claude steps fail; the app reports it as an unavailable model (`classifyHttpError()`, a 404). Approving this plan accepts that.
- The app needs no new settings. It names a thinking level on every request, sends Claude no temperature and never turns thinking off. The model rules already match any Claude from version 5.
- A failed format check (`schema_enforcement_failed`) is already asked again (change 106), whatever the model.
- Opus 5.6 can refuse some biology, cybersecurity, cryptography and model-training questions.
- The benchmarks mostly measure coding and agent tasks. Nothing here measures deliberation or Greek.

## Where Opus runs (Premium, on OpenRouter)
One council seat in Decide, Brainstorm and Pythia; Decide's verdict; the Socratic dialogue; developing Brainstorm's shortlist.

## Approach
1. `TIER_MODELS.opus` in `config.js` names `anthropic/claude-opus-5.6`; the tier follows from it.
2. The suggestion list gets 5.6 in place of 5.5. Someone who typed 5.5 in Settings keeps it.
3. Thinking levels and prompts stay as they are.

The privacy page stays: it already says that each provider handles the question under its own policy and promises nothing about retention.

## Files and areas
`config.js` (two lines), `tests/engine.test.js` (the Premium ids). No file in `map/` names the version.

## Checks
- Tests: the Premium stages and council seat name `anthropic/claude-opus-5.6`.
- Browser with the mock, Premium: Decide, Brainstorm and the dialogue send 5.6 and finish.
- **Not checked without a paid run:** a real reply from the model through OpenRouter, and Greek quality. A paid run needs a spending cap from the owner.

## Out of scope
- **GPT-6.3 Astra in Premium Critique and Refine.** Opus 5.6 costs half as much and scores higher at the levels the app uses, but it changes which labs check each other. Its own change, after a test.
- **Standard.** It stays on Sonnet 5.6, whose tokens cost half as much.
- The jury judge, the Idea Map and the grader stay on Gemini 4 Neon.

## Going back
One line: `TIER_MODELS.opus` back to 5.5.
