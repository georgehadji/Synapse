---
status: done   # planned | approved | done
commits: [f0ed568]
---

# Standard and Premium never use the same model for the same task

## Goal
The owner asked: "the models in standard and premium should not be the same for the same task". Today they are
the same in four places of `CONFIG.TIERS`: council seat 2, council seat 3, Brainstorm's Idea Map and Pythia's
judge. Every other task already differs.

## The change
Premium keeps its models. Standard moves to the one below, as its tier is meant to be the second best.

| Task | Standard now | Standard after | Premium (no change) |
|---|---|---|---|
| Council seat 2 (Decide, Brainstorm) | Gemini 4 Neon | Gemini 4 Hydrogen | Gemini 4 Neon |
| Council seat 3 (Decide, Brainstorm) | GPT-6.2 Sol | GPT-6.1 Sol | GPT-6.2 Sol |
| Brainstorm, Idea Map | Gemini 4 Neon | Gemini 4 Hydrogen | Gemini 4 Neon |
| Pythia, judge (hidden mode) | Gemini 4 Neon | Gemini 4 Hydrogen | Gemini 4 Neon |

- Stand-ins stay in the seat's lab: Hydrogen's is Neon, GPT-6.1 Sol's is GPT-6.2 Sol. A stand-in is asked only
  when a model cannot answer, so for that one call a tier may then use the other tier's model.
- Cost: Hydrogen is half the price of Neon (`api/_lib.mjs`); the two Sol models cost the same.

## Alternative for seat 3
Premium moves to GPT-6.3 Astra and Standard stays on GPT-6.2 Sol. Premium gets stronger, at four times the
price for that seat, and it undoes the choice of change 73 to keep Astra out of the council.

## Approval
The owner chose the alternative for seat 3 ("Premium gets Astra"): Premium seat 3 is GPT-6.3 Astra (stand-in
GPT-6.2 Sol) and Standard seat 3 stays GPT-6.2 Sol. The other three rows are as in the table. So the table's
GPT-6.1 Sol does not apply.

## Files
`config.js` (`TIERS`), `tests/engine.test.js` (the tier and stand-in tables, and a new check that no task has
one model in both tiers), `README.md` (the model tables), `map/architecture.md` if it names a changed model.

## How it is checked
- Both test suites; the new check is broken once on purpose.
- Mock run with an OpenRouter key: a Decide and a Brainstorm on each tier, and the requests name these models.
- No paid run, so the quality of Standard with Hydrogen and of Premium with Astra in the council is not measured.

## Out of scope
- Two tasks in one tier sharing a model, and a task's writer and grader across tiers.
