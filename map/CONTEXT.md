# map/ — what each part is, and what moves with it

One job: answer "what is X" and "what else changes if I change X" for Synnous. The code is the source of truth; these files point at it.

## Files
- `architecture.md` — runtime (script order, global scope, CDN pins) and one entry per part of the app.
- `design.md` — rules for `style.css` and markup.
- `product.md` — the principles that settle a product question.
- `security.md` — what we protect, from whom, and the risks we accept.

## Which entry to read
| Changing… | Read in `architecture.md` |
|---|---|
| Model, token budgets, request parameters | `CONFIG`, API client |
| UI text, language switch | `translations` |
| Changing the council's models, or what a proposal is called | The council (`councilSeats()` in `api.js`, `proposalName()` in `engine.js`; the dialogue's persona is `personas.js`) |
| Decide's jury: prompts, parsers, ranking | Decide: the jury, Verdict |
| Verdict, scores, Insight Map | Verdict, Export |
| Socratic dialogue | Socratic dialogue, Reset |
| Chat after the answer, running a question again | Chat after the answer, Saved inquiries, Reset |
| Brainstorm mode, idea prompts, Idea Map | Phase flow, Brainstorm, Reset |
| Paid credits: Settings, balance, buying, the line under a result | Credit packs, page |
| Paid credits: server functions, Stripe | Credit packs, server |
| Quality eval of the Socratic prompt | Evals |
| Anything Decide hides or changes | Reset |
| The landing page, or a fact it states about the app | Landing page |

Every entry names its coupled files (for example the prompt and `tests/mock-fetch.js`). Open those before editing.

## Human check
After a change, the owner checks that the entry still matches the code.
