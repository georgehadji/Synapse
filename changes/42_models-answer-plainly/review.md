# Review: change 42

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 1 | Low | `app.js`, `style.css`, `i18n.js` | The "living" badge and its tooltip note are gone from the cards: they told the reader that a living thinker's views were inferred, which no longer applies when a model answers as itself. | no_change_needed: the owner committed it as read ("fix row 2 first and then commit and push changes 41 and 42") |
| 2 | Low | `index.html` | The meta, Open Graph and Twitter descriptions still say "a council of historical thinkers ... debate it". | fixed: the three descriptions now say "a council of AI models" |
| 3 | Low | Settings | On OpenRouter the Critic model field and the Deeper debate checkbox do nothing (each thinker's own model is used, and debates always run turn by turn). True since change 40. | no_change_needed: the owner committed it as read ("fix row 2 first and then commit and push changes 41 and 42") |
| 4 | Info | `engine.js` | Not in the plan: the verdict prompt's first line now says it judges "a debate between AI models", each named by a thinker label. Without it the judge was told the debaters were historical thinkers. | no_change_needed: the owner committed it as read ("fix row 2 first and then commit and push changes 41 and 42") |
| 5 | Info | `i18n.js` | Not in the plan: `disclaimer_ai` (EN and GR) now says the text was written by AI models and that a thinker's name labels a model. The old text called it "AI interpretation of each thinker's ideas". | no_change_needed: the owner committed it as read ("fix row 2 first and then commit and push changes 41 and 42") |
| 6 | Info | `personas.js` | The 24 other personas are deleted, not archived; they are in git history (`a35437f` and earlier). | no_change_needed: the owner committed it as read ("fix row 2 first and then commit and push changes 41 and 42") |

## Checks
- `node tests/engine.test.js`: all passed. New tests: no persona fields in debate, turn and idea prompts; the relay prompts (first answer gets only the question; the next model is told "another AI model" answered, question and answer fenced); `parseCritiqueRelay` (markers, markdown, NO CHANGES NEEDED, throws on no answer); `critiqueStop`; `formatCritiqueText`. Removed: the jev, score, flaw and persona-field tests.
- Lint: 0 FAIL, 11 WARN (baseline). Inspect: 0 FAIL, 0 WARN.
- Local page, OpenRouter on, mock responses (`tests/mock-fetch.js`):
  - Debate, Socrates + Newton + Musk: 9 turns, each on its speaker's model (claude-opus-5.5, deepseek-v4-pro, grok-4.6), no request contains `Lens:`, `Voice:` or `Principles:`; the verdict ran on gpt-6.1-terra.
  - Brainstorm, same council: one idea request per thinker on its own model, no persona text; converge and develop on the Settings Model.
  - Critique, Socrates + Newton: step 1 opus answers; steps 2-3 deepseek then opus review and improve; step 4 deepseek answers NO CHANGES NEEDED; the result shows step 3's answer and "Stopped at step 4: Isaac Newton found nothing to improve."
- Not checked: a real model's reply to the relay prompt (the mock always uses the exact markers).
