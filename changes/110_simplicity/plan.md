---
status: done   # planned | approved | done
commits: [e6d7ccf]
---

# Simplicity audit: findings 1 to 10

## Goal
A first visitor understands the page and is not sent to an error screen. A result shows its answer first, with how it was reached one press away. What few people need is out of the way.

## Decisions for the owner
Approving the plan accepts the recommended column. Edit a row to change it.

| # | Question | Recommended | Alternative |
|---|---|---|---|
| A | The line on the question screen (5) | "A council of AI models for your hard questions" / «Ένα συμβούλιο μοντέλων AI για τα δύσκολα ερωτήματά σας», always shown | Another text, or only until the first question |
| B | Where the jury's work goes (2) | Above the verdict, folded, as the steps are in the other modes (change 100) | Under the verdict |
| C | When the mode filters show (7) | When there are more questions than one page of the list | At a smaller number |
| D | How to reach FreeLLMAPI (8) | A button under Advanced; the provider list offers it only to a person who chose it or has a key for it | Leave it in the list |
| E | Page titles (10) | The menu's names: Critique / Κριτική, Brainstorm / Ιδέες. "Final verdict" stays, since it names the result | Keep today's titles |

## Scope
1. **No key, no run page.** Send with no key for the chosen provider says so under the chat box, with the Settings button (`showStartError()`), and the page stays. Credits are left out: their sign-in is checked by the server. A key refused by the provider still shows on the run page. `app.js`.
2. **"How the jury got here"** on Decide's verdict: a fold with the proposals, scores and ranking, drawn by the render functions of the run from `state.jury`, both after a run and from History. It is closed when the verdict opens. `index.html`, `debate.js`, `i18n.js`.
3. **Answer first** in Critique and Refine: the line that says why the run stopped goes under the answer, before the cost. After a failed or unreadable request it stays above, since it warns about the answer below it. Copy already has this order. `critique.js`, `refine.js`.
4. **Analytical dimensions fold**, closed. Chart.js is then downloaded and the chart drawn at the first opening, so a verdict whose fold stays closed no longer loads it. The scores and reasons are in the same fold. `index.html`, `debate.js`, `style.css`.
5. **One line under the logo** (decision A). The chat box keeps its place at every width. `index.html`, `style.css`, `i18n.js`.
6. **Export PDF beside Copy**, in the same quiet style. Under the verdict remain "Question it with Socrates" and New inquiry. `index.html`, `debate.js`, `style.css`.
7. **Mode filters only in a long history** (decision C); search stays. A filter in use never hides itself. Their order becomes the menu's: Critique, Refine, Brainstorm, Decide. `history.js`, `index.html`.
8. **FreeLLMAPI under Advanced** (decision D): "Use a FreeLLMAPI server on this computer" selects the provider and shows its fields. No new setting is stored, and a person who uses it today sees no change. `modals.js`, `index.html`, `i18n.js`.
9. **About** loses "How it works" with its three steps, its strings and its styles; why Synnous and the list of modes stay. `index.html`, `i18n.js`, `style.css`.
10. **One name per mode** (decision E): the headings use the menu's strings (`mode_*`), and the `*_title` strings they replace go. `index.html`, `i18n.js`.

Every new string in English and Greek. `map/architecture.md` and `map/design.md` follow where they describe any of this.

## How it is checked
- Tests: Send without a key starts nothing and sends no request, for each provider, while credits start; the jury's work drawn from a run and from a saved inquiry is the same; the place of the outcome line for each reason a run can stop; the filters' rule; when FreeLLMAPI is offered. Existing tests stay green.
- The requests of every mode are compared before and after: none may change.
- Browser check (mock mode), English and Greek, both themes, desktop and 375px: first visit without a key, then a saved key and Send; the four modes; a Decide verdict with both folds opened by keyboard, the chart drawn at the right size, a theme and a language switch with the fold open and closed; History with few and many questions; Settings with and without FreeLLMAPI; About; Export PDF from its new place.

## Risks
- A chart drawn inside a closed fold has no size: it is drawn at opening, never before.
- The browser's own Print shows only the folds that are open. Export PDF is not affected.

## Out of scope
- Finding 11: unused strings and styles from before this change, and Pythia's code.
- The modes themselves, their default and their prompts.
