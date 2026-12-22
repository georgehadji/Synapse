---
status: done   # planned | approved | done
commits: [a07920d]
---

# Stand-in models: a run goes on when a model is down

## Goal
When a stage's model is down, rate-limited, or refuses a prompt on moderation, OpenRouter answers with a second model chosen for that stage, and the run goes on. Holds for OpenRouter keys and for Synnous credits.

## Decisions for the owner
Approving the plan accepts the recommended column. Edit a row to change it.

| # | Question | Recommended | Why |
|---|---|---|---|
| 1 | Claude's council seat in Standard | Sonnet 5.6, then Sonnet 5.5 | You replaced 5.5 earlier, so this needs your word. It would answer only when 5.6 cannot. Any other choice puts two seats in one lab or brings Opus into Standard. If no: the seat has no stand-in and sits out, as today. |
| 2 | Tell the person when a stand-in answered | No | The page never shows model names. The console line of the request names the model that answered. |
| 3 | Credits to set aside | For the dearer of the two models | The stand-in may cost up to 50% more (Sonnet 5.6 to Gemini Neon). The person still pays only the real cost, but someone with a very low balance is told so a little earlier. |
| 4 | A model that hangs or breaks off mid-answer | Not covered | OpenRouter does not switch then. Critique, Refine and Decide's jury already ask the same model a second time; the verdict, Brainstorm and the Socratic dialogue do not. Asking the stand-in instead can mean another wait of up to 3 minutes and paying twice, so it is a change of its own. |
| 5 | A live check with a real key | One small run, at most $0.10, only after you say so | OpenRouter's documents do not say what happens when `model` and `models` are sent together, or whether a data-retention refusal counts as an error that switches. |

## The stand-ins

| Stage | Standard | Premium |
|---|---|---|
| Critique answers, Refine writes | GPT-6.2 Sol, then GPT-6.1 Sol | GPT-6.3 Astra, then GPT-6.2 Sol |
| Critique reviews, Refine grades | Gemini Hydrogen, then Sonnet 5.6 | Gemini Neon, then Opus 5.6 |
| Decide: judge | Gemini Hydrogen, then Sonnet 5.6 | Gemini Neon, then Opus 5.6 |
| Decide: verdict, Socratic dialogue | Sonnet 5.6, then Gemini Neon | Opus 5.6, then Sonnet 5.6 |
| Brainstorm: Idea Map | Gemini Neon, then Sonnet 5.6 | Gemini Neon, then Opus 5.6 |
| Brainstorm: development | Sonnet 5.6, then Gemini Neon | Opus 5.6, then Sonnet 5.6 |
| Council: Claude seat | Sonnet 5.6, then Sonnet 5.5 (decision 1) | Opus 5.6, then Sonnet 5.6 |
| Council: Gemini seat | Gemini Neon, then Gemini Hydrogen | same |
| Council: GPT seat | GPT-6.2 Sol, then GPT-6.1 Sol | same |

Rules behind the table, each held by a test:
- A council seat's stand-in is from the seat's own lab, so the council always has three labs.
- The two models of Critique, and Refine's writer and grader, stay in two labs whichever of them answers.
- No Opus in Standard: it needs 30 days of data retention.

## How it works
- **One home for the choice.** Outside the council, a model has the same stand-in in every stage of a tier, so each tier in `CONFIG.TIERS` gets one small map, model to stand-in. The council differs, so its three seats carry their own.
- **The request.** `model` stays as it is, and `models: [model, stand-in]` is added, on OpenRouter and credits only. OpenRouter tries them in order and bills the one that answers.
- **The same settings fit both.** Every model in the table takes the same effort levels and JSON format and gets no temperature from us, so nothing else in the request changes.
- **Decide's own-lab rule.** A judge's rating of a critic from its own lab is dropped. When Sonnet stands in for Gemini, the lab changes, so the rule must use the model that answered. OpenRouter names it in the reply.
- **Credits server.** It accepts `models` only as exactly two known, different models, the first equal to `model`. Anything else is refused with 400, as an unknown model is today. A request without `models` works as before, so a page left open during the update keeps working.

## Scope
- Files touched, and why each:
  - `config.js`: GPT-6.1 Sol and Sonnet 5.5 in `TIER_MODELS`; the stand-ins in `TIERS`.
  - `api.js`: looks up the stand-in and passes it on; `councilSeats()` gives each seat its own; reports and logs the model that answered.
  - `engine.js`: `requestBody()` adds `models`; the stream decoder reads the answering model.
  - `refine.js` (`refineCall()`), `debate.js`, `brainstorm.js`: pass the seat's stand-in; Decide's judge hands the answering model to `withoutOwnLab()`.
  - `api/chat.mjs`: accepts and forwards the pair; sets aside for the dearer one.
  - `api/_lib.mjs`: prices of the two new models ($2 in, $10 out per million tokens each).
  - `map/architecture.md`; `tests/engine.test.js`, `tests/credits.test.mjs`.
- Behaviour that changes: a request that fails today because of its model is answered by the stand-in. When both fail, the error, the retry and the message are as today.
- No change: OpenAI and FreeLLMAPI keys, the paid evals, prompts, texts on the page, the database (no SQL to run).

## How it is checked
- Tests added or changed:
  - The three rules under the table, for both tiers and every combination.
  - Every stage has the stand-in the table gives it, and the two share the same request settings.
  - `models` is sent on OpenRouter and credits, never elsewhere.
  - The answering model is read from the stream and logged; when the reply names none, the asked model counts.
  - Decide: Sonnet judging in place of Gemini drops the rating of the Claude critic and keeps the Gemini critic's.
  - Server: the pair is forwarded and held at the dearer price; three models, an unknown one, the same one twice, or a first one other than `model` get 400; a request without `models` is as before.
  - The existing test that every model in `TIERS` has a server price covers the stand-ins by itself.
  - Requests compared with those before the change: equal except for `models`.
- Browser check (mock mode): every mode in both tiers, with the mock answering as the stand-in, and once with both models failing.
- If decision 5 is a yes: one request whose first model cannot answer, with your key, typed by you.

## Out of scope
- Asking the stand-in when a model hangs or breaks off (decision 4).
- More than one stand-in per stage.
- Stand-ins for OpenAI or FreeLLMAPI keys.
- Choosing between hosts of the same model: OpenRouter already does.
