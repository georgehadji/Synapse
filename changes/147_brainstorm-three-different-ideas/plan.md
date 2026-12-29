---
status: done  # planned | approved | done
commits: [c8510a8]
---

# Brainstorm shows three different ideas

## Goal
The three ideas at the top of the Idea Map differ from each other, every idea is scored, and the scores follow one measure.

## The audit
All of Brainstorm was read on 2026-12-29: `brainstorm.js`, and its prompts and rules in `engine.js`. The rules were tried with made-up scores. No run of a real model was measured.

| # | Severity | Where | What | Why it matters |
|---|---|---|---|---|
| 1 | medium | `topIdeas()` in `engine.js` | The shortlist takes one idea from each of the three models, but does not look at whether the ideas are alike. In a trial where each model proposed the same obvious idea, all three places went to it. | The models get the same prompt, so they are likely to share their most obvious ideas. The person then reads one idea three times, and pays for its first step, risk and test three times. |
| 2 | medium | `parseIdeaMap()` in `engine.js` | A map is accepted when only one idea has a score. Ideas without one are left out of the ranking, and nothing says so. | A good idea can be missing from the top three, or the list can be shorter than three. |
| 3 | low | `buildConvergeMessages()` in `engine.js` | Feasibility, novelty and impact are scored from 0 to 10, but the prompt does not say what the numbers mean. | Scores bunch together, and the order of the ideas is then close to chance. |
| 4 | low | The same prompt, and `buildIdeaMessages()` | Neither says to respect limits that the question states, such as money or time. | An idea the person has already ruled out can be proposed and score well. |
| 5 | low | The same prompt | The synthesis is not told to call ideas by their titles. The ids it sees (`2-3`) are shown nowhere on the page. | A sentence such as "2-3 and 1-1 combine well" would mean nothing to the reader. |

Found sound: ideas are scored without their author, a failed model costs only its own ideas, a failed map still lists the ideas, the rules for danger, and which models do which step.

## Scope
| # | Mends | What |
|---|---|---|
| 1 | 1 | The shortlist takes ideas from different themes and different models first. When that leaves places open, a new theme counts before a new model, and then the rank decides. The map already puts near-duplicates in one theme. |
| 2 | 2 | When an idea has no score, the map is asked for once more, and the more complete of the two is kept. |
| 3 | 3, 4 | The prompt explains the three scores and their ends. Ideas and scores respect the limits the question states. |
| 4 | 5 | The synthesis names ideas by title, never by id. |

- A saved run keeps the three ideas it was saved with: they are the ones that have a first step, risk and test.
- Files: `engine.js`, `brainstorm.js`, `tests/engine.test.js`, `tests/mock-fetch.js`, `map/architecture.md` (the Brainstorm entry).
- What stays: the models, four ideas from each, the mark on rare ideas, the screens and their texts.

## Risks
- Themes are the model's judgement. If it puts two good and different ideas in one theme, the second may lose its place to a lower one. It still stands under its theme.
- An incomplete map costs one more request.

## How it is checked
- Tests: three alike ideas in one theme take one place; with one theme only, the old rule holds; an old saved run shows the same three ideas; a map with a missing score is asked for again, and the more complete one is kept; the prompts carry the new rules.
- Browser check (mock mode): the sweep of the `verify` skill, and one run with alike ideas.
- With real models, by the owner and paid: the same question before and after.

## Out of scope
- The Android app. It takes the prompts with the new `engine.js`; the shortlist and the second request need a change of their own there.
- Merging alike ideas into one.
