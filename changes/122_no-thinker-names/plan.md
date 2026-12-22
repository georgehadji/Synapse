---
status: done   # planned | approved | done
commits: [d2366b1]
---

# Results without thinker names

## Goal
The owner asked on 2026-12-22: no thinker's name anywhere, and another way to display the results. A reader should see what each text is (a proposal, a review, a round), not who is pretending to have written it. It undoes the names of change 93; model names stay hidden (change 91).

## What the research says
- Perplexity's Model Council gives one answer that shows where the models agree and where they differ (perplexity.ai/hub/blog/introducing-model-council).
- Karpathy's LLM Council shows the single answers in tabs, then the final one; the models review each other without names (github.com/karpathy/llm-council).
- Advice from several AIs (arXiv 2603.22152): strong agreement makes people rely on it too much, one dissenting view lowers the pressure, wide disagreement confuses. Human-like presentation raised perceived usefulness in some tasks, so dropping names may cost a little of that.
- One or several answers (arXiv 2405.05581, N=252): seeing inconsistent answers helps people understand; two answers helped more than three.
- Agreement works as a shortcut to trust, whatever the arguments say (arXiv 2604.22277, N=127).
- No study was found on naming AI answers after historical thinkers.

## Ways considered
| | What | For | Against |
|---|---|---|---|
| A | Name each text by its place in the work: "Proposal A", "First answer", "Review 1", "Round 2" | True, short, uses what the page has | Plainer |
| B | Lead with where the proposals agree and split | What the studies support | "Agree" needs a new field from the verdict model |
| C | The answers in tabs or side by side | Easy to build | The reader does the comparing; three columns do not fit a phone |

Chosen: A everywhere, and from B the part that needs no new request: in Decide, "Where the jury split" moves up to stand right after the recommendation.

## Scope
| Screen | Now | After |
|---|---|---|
| Decide, while it runs | A strip with three names | The strip goes; the progress line counts the proposals already |
| Decide, verdict | "Aristotle: ..." before the strongest arguments | The argument alone, with "Proposal A" after it |
| Decide, jury | Cards and ranking headed by names | "Proposal A", "Scores from the author of A", ranking of A, B, C |
| Critique | Two names at the top, a name on each step | No strip; steps are "First answer", "Review 1", "Review 2" |
| Refine | One name at the top and on each round | No strip but the note on who grades; rounds as now |
| Brainstorm | A name only when a model fails | "One of the models could not answer." |
| Dialogue | "Dialogue with Socrates" | "Question the verdict"; the speaker is "Question" |
| Under each result | "Written ... under the names of these thinkers" | "Written by AI models." |

- Copy and the PDF follow the same words. Greek and English.
- The verdict prompt speaks of proposals by letter instead of names. Socrates' method stays in the prompt, not on the page.
- `CONFIG.CAST`, `castName()` and the seat strip go. Pythia, off the menu, gets letters too.
- Saved questions keep their old names in the database; the page shows the letter or the step instead. No SQL.
- `privacy.html` says "your dialogue about the verdict" in both languages. README, `map/architecture.md` and `map/design.md` follow.

## Not changed
- A verdict saved before this change may name a thinker inside its own sentences. That text stays as it was written.

## Verify
Tests: no name of the old cast in any string, prompt, Copy text or PDF; an old saved row opens without names. Browser: every mode in both languages, on a phone and wide.
