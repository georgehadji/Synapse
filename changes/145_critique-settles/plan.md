---
status: done  # planned | approved | done
commits: [dad25ca]
---

# Critique stops when the answer is good

## Goal
A Critique run ends as soon as no real fault is left, and its last answer is better than its first, not only longer. Fewer reviews also mean less waiting and a lower cost.

## What happens today
Read in the code on 2026-12-29. No run of a real model was measured.

| # | What | Why it matters |
|---|---|---|
| 1 | A reviewer is asked for "anything it could do better", and may stop only if it "would not change anything of substance". Nothing says what substance is (`buildCritiqueRelayMessages()` in `engine.js`). | A model can nearly always find something, so a run probably tends to go to its limit of 4 reviews. |
| 2 | Each reviewer sees only the last answer, not what the reviews before it found. | It can undo a correction, or raise again what was already settled. |
| 3 | Nothing asks the improved answer to stay as long as the question needs. | Each rewrite can add to the one before it. |
| 4 | Every review writes the whole answer again, at the highest level of thinking. | Each needless review costs about as much as a useful one. |

## Scope
| # | Part | What |
|---|---|---|
| 1 | When to change | The prompt names what counts: an error, something missing that would change what the reader does or believes, a claim without support, or a part that can be misread. Wording, order, tone and extra examples do not count. Never invent a fault; "no changes" is a good result. |
| 2 | Earlier reviews | From the second review on, the prompt also carries the reviews so far, in tags like the question and the answer. They have been acted on: do not undo them or raise them again, unless one was wrong, and then say why. |
| 3 | Length | The improved answer is no longer than the question needs. What is repeated or beside the point goes. |

- Files: `engine.js` (the prompt, with an optional `reviews`), `critique.js` (passes them), `tests/engine.test.js`, `map/architecture.md` (the Critique entry).
- What stays: the models, the two markers and how a reply is read, the limit of 4 reviews, the time limit, the level of thinking, the screens and their texts.

## Why the limit stays at 4
A lower limit would save money at once, but it would also cut off the runs that need the fourth review, and nothing measured says how many do. With parts 1 and 2 a sound answer should stop earlier by itself. If real runs still reach the limit, lowering it is one number in `CONFIG.CRITIQUE`.

## Risks
- A reviewer may now stop too early and leave a real fault. The list in part 1 is there to prevent it, and only real runs can show it.
- The earlier reviews make each request a little longer. They are short beside the answer.

## How it is checked
- Tests: the prompt names what counts and what does not; the first review carries no earlier ones; later ones carry all of them, in order and fenced against markup; a call without `reviews` still works, as the Android app makes it.
- Browser check (mock mode): the sweep of the `verify` skill, and the requests of one Critique run.
- With real models, by the owner and paid: the same two questions, one easy and one hard, before and after. Compare the number of reviews, the cost line, and the last answers.

## Out of scope
- The Android app. It gets parts 1 and 3 when it takes the new `engine.js`; part 2 needs a small change of its own there.
- Refine, which has its own prompts.
- Asking only for the changes instead of the whole answer: cheaper, but a patch that does not fit would break the answer.
