---
status: done  # planned | approved | done
commits: [feca474]
---

# Change 42: models answer as themselves; Critique becomes review-and-improve

## Goal
The owner asked (in Greek):
1. "Οι thinkers δεν θέλω να έχουν χαρακτηριστικά της persona, αλλά του μοντέλου τους. Θα απαντάει το llm
   φυσιολογικά." Thinkers drop their persona; each answers as its model normally would.
2. "Στην επαναληπτική κριτική το πρώτο μοντέλο θα δέχεται την ερώτηση. Στη συνέχεια, το δεύτερο μοντέλο θα
   λαμβάνει ένα prompt όπου θα του εξηγείται ότι ένα άλλο μοντέλο ερωτήθηκε τη συγκεκριμένη ερώτηση και
   απάντησε έτσι, και το δεύτερο μοντέλο θα πρέπει να κάνει review και optimization. Στη συνέχεια, το ίδιο θα
   κάνει το πρώτο μοντέλο. Μετά, πάλι το δεύτερο κλπ." Critique becomes a relay: model A answers, model B
   reviews and improves A's answer, A reviews and improves B's, and so on.

## Part 1: no personas (debate, brainstorm)
- Prompts send no `castBlock()` (role, lens, principles, voice, blind spot, era, knowledge cut-off) and no
  persona integrity rules (invented quotes, historical cut-off, living people). The model is told only that it
  is one of several AI models discussing the question, and answers in its own way.
- Debate (per-turn, `buildTurnMessages()`): each model gets the question and the discussion so far, and gives
  its view, agreeing or disagreeing with the others by name. Three rounds stay. The single-call debate
  (OpenAI, FreeLLMAPI) asks one model to write the turns of several models; it keeps working but is the
  weaker path.
- Brainstorm (`buildIdeaMessages()`): each model proposes its own ideas; no `ideaMove`.
- Verdict, Idea Map, converge and develop: unchanged, on the Settings Model.
- The safety line stays: on medical, legal, financial or crisis questions, discuss trade-offs and give no
  specific professional instructions.
- Speaker labels: **proposed** each bubble and card keeps the thinker's name and shows its model under it.
  (Alternative for the owner: drop the names and show only models.)
- Socratic dialogue: **proposed** it keeps the Socratic method (it is a feature, not a persona of a council
  member) on the Settings Model. `personas.js` keeps only what that dialogue needs; the rest is deleted.

## Part 2: Critique as a review-and-improve relay
- Step 1: model A (first thinker) gets the question and answers normally.
- Step 2: model B gets: "Another AI model was asked the question below and gave the answer below. Review
  it: what is wrong, missing or unclear. Then write an improved, complete answer." It returns a short review
  and the improved answer.
- Step 3: A gets the same prompt with B's improved answer. Step 4: B again. And so on.
- Output: plain text with two marked parts (`REVIEW:` and `IMPROVED ANSWER:`), or `NO CHANGES NEEDED` when
  the model finds nothing to improve. No JSON, no word limit beyond the token budget.
- **Proposed stop rules:** a model answers `NO CHANGES NEEDED`; `maxRounds` (4 relay steps after the first
  answer, so at most 5 requests); the time budget (`timeBudgetMs`). An unreadable or failed step is retried
  once; a second failure ends the run with the last good answer.
- Removed: scores, flaws, AGREE/DISAGREE, ACCEPT/REVISE/REJECT, plateau and stalemate rules, and jev (it
  scores against a fixed rubric this relay no longer has). Settings loses the jev checkbox.
- UI: one card per step (model, review, answer); the final card shows the last answer. The same-lab refusal
  stays (two models from one lab review each other too kindly).

## Files
`engine.js` (prompts, parsers, critique rules), `debate.js`, `brainstorm.js`, `critique.js`, `api.js` (jev
removed), `personas.js`, `config.js` (CRITIQUE settings), `i18n.js`, `index.html` and `modals.js` (jev field),
`style.css`, `tests/engine.test.js`, `tests/mock-fetch.js`, `evals/` (the Socratic eval if it reads personas),
`map/architecture.md`.

## How it is checked
- Tests: prompts carry no persona text; the relay prompt names "another AI model", the question and the
  previous answer; the parser reads `REVIEW:` / `IMPROVED ANSWER:` / `NO CHANGES NEEDED`; the stop rules.
- Mock browser check: a debate, a brainstorm and a 3-step relay on OpenRouter.

## Out of scope
- The pending change 41 (price tier on the cards); it is separate and still uncommitted.
