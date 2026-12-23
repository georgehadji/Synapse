# Synnous

**The Architecture of Wisdom.**

Synnous is a web app for hard choices. Describe a dilemma and a council of AI models takes it up: each model answers as itself, they review one another, and you get a verdict with the reasoning behind it. The app is available in English and Greek.

Live: <https://synapse-beryl-nine.vercel.app>

## Modes

| Mode | What it does | Models needed |
|---|---|---|
| **Decide** | Each model proposes an answer, the models score each other's proposals as a jury, and a verdict follows. An optional dialogue of questions helps you test it. The verdict exports to PDF. | 2 or more |
| **Brainstorm** | The council proposes ideas, which are grouped and scored into an idea map. | 1 or more |
| **Critique** | One model answers, another reviews and improves it, in turns. | 2 or more |
| **Refine** | One model answers and revises, a grade after each round, up to five rounds. On OpenRouter a second model from another lab gives the grade. | 1 or more |

Modes the connected provider cannot run are hidden from the mode menu.

## How each mode works

The models below are those of `CONFIG.TIERS` in `config.js`; if the two differ, the code is right.

### The council

Every mode starts from a fixed council; you do not choose it. On OpenRouter and with Synnous credits there are two tiers, switched by the **Premium** button. No step uses the same model in both.

| Seat | Standard | Premium |
|---|---|---|
| 1 | Claude Sonnet 5.6 | Claude Opus 5.6 |
| 2 | Gemini 4 Hydrogen | Gemini 4 Neon |
| 3 | GPT-6.2 Sol | GPT-6.3 Astra |

On OpenAI every seat is the model chosen in Settings (default `gpt-6.1-terra`), on FreeLLMAPI it is `auto` or the model chosen there.

No seat is ever shown under a name: not its model's, not a person's. A result says what each text is instead.

| Mode | What you see |
|---|---|
| Decide | Proposal A, B and C, one per seat |
| Brainstorm | the ideas, without their authors |
| Critique | the first answer, then Review 1, 2 and so on |
| Refine | rounds |

### Decide

1. **Proposals.** The three council models answer at the same time, each with its key claims. At least two proposals are needed.
2. **Critiques.** Each model that proposed scores the others' proposals, which carry letters, not names: factuality, reasoning, completeness and helpfulness (0 to 10 each), less a penalty for confident claims that are wrong.
3. **Judge.** One model labels every key claim as sound, doubtful, wrong or unknown, and rates how reliable each critic was. A critic from the judge's own lab is not rated by it.
4. **Ranking.** The app's code, not a model, ranks the proposals by score, weighted by each critic's reliability.
5. **Verdict.** One model writes it from the whole record: recommendation, reasons, the strongest case for and against, where the council split, the next step, what would change the verdict, and the analytical dimensions.
6. **Questions on the verdict** (optional, a Socratic dialogue). The model asks one question per turn and never gives an answer of its own, until you state your conclusion (at most 8 of your answers).

You may add up to 5 source excerpts to a question. Only the judge reads them, and it marks the claims they support or contradict.

| Step | Standard | Premium |
|---|---|---|
| Proposals and critiques | the council | the council |
| Judge | Gemini 4 Hydrogen | Gemini 4 Neon |
| Verdict and dialogue | Claude Sonnet 5.6 | Claude Opus 5.6 |

A full run is 8 model calls before the dialogue, plus retries.

### Brainstorm

1. **Ideas.** The three council models work at the same time. Each gives four ideas, with the chance that a typical assistant would suggest each one; at least one must be unlikely (below 0.1).
2. **Idea Map.** One model sees the ideas without their authors, groups them into themes, scores each for feasibility, novelty and impact (0 to 10), and writes a synthesis.
3. **Shortlist.** The app's code picks the top three, one per author first.
4. **Development.** One model gives each of the three a first step, a risk and a cheap test.

| Step | Standard | Premium |
|---|---|---|
| Ideas | the council | the council |
| Idea Map | Gemini 4 Hydrogen | Gemini 4 Neon |
| Development | Claude Sonnet 5.6 | Claude Opus 5.6 |

A full run is 5 model calls, plus retries.

### Critique

1. The first model answers the question.
2. The second model is told that another AI wrote that answer. It reviews it and writes an improved, complete answer.
3. The first model does the same with the new answer, and so on.

It stops when a model finds nothing to change, after 4 review steps, or when the next step would pass 5 minutes. The result is the last answer.

| Role | Standard | Premium |
|---|---|---|
| Answers first | GPT-6.2 Sol | GPT-6.3 Astra |
| Reviews first | Gemini 4 Hydrogen | Gemini 4 Neon |

On other providers it uses the Model and Critic model of Settings; they must be two different models, and on OpenRouter from two labs. A full run is at most 5 model calls, plus retries.

### Refine

1. One model answers.
2. An evaluator lists the flaws of the answer (high, medium or low) and grades it from 0 to 10. A grade of 9 or more does not stand while a high or medium flaw is listed.
3. Below 9, the first model revises the answer against the flaws, and it is graded again.

It stops at 9, after 5 rounds of grading, when the grades no longer improve, after two unreadable grades in a row, or when the next round would pass 5 minutes. The result is the best graded answer.

| Role | Standard | Premium |
|---|---|---|
| Writes and revises | GPT-6.2 Sol | GPT-6.3 Astra |
| Grades | Gemini 4 Hydrogen | Gemini 4 Neon |

On OpenAI and FreeLLMAPI the same model writes and grades. A full run is at most 10 model calls, plus retries.

### After the answer

Under every result you can ask about it, up to 10 questions. One model answers, not the council: Claude Sonnet 5.6 in Standard, Claude Opus 5.6 in Premium, elsewhere the model chosen in Settings. It gets your question, the result (in Decide also the proposals and the dialogue) and the chat so far, and is told to keep the result unless you bring a new fact or show a mistake. Each question is one model call.

**Run again with this** puts your question and what you wrote into one text in the question box, for you to edit and send as a new run.

### Stand-in models

When a model is down, rate-limited or refuses, OpenRouter asks a second one instead.

| Tier | Model | Stand-in |
|---|---|---|
| Standard | Claude Sonnet 5.6, as a council seat | Claude Sonnet 5.5 |
| Standard | Claude Sonnet 5.6, in other steps | Gemini 4 Neon |
| Standard | Gemini 4 Hydrogen, as a council seat | Gemini 4 Neon |
| Standard | Gemini 4 Hydrogen, in other steps | Claude Sonnet 5.6 |
| Standard | GPT-6.2 Sol | GPT-6.1 Sol |
| Premium | Claude Opus 5.6 | Claude Sonnet 5.6 |
| Premium | Gemini 4 Neon, as a council seat | Gemini 4 Hydrogen |
| Premium | Gemini 4 Neon, in other steps | Claude Opus 5.6 |
| Premium | GPT-6.3 Astra | GPT-6.2 Sol |

### Thinking level

Models that think before they answer are given a level per step: low for the Socratic dialogue and the chat after an answer, medium for writing (proposals, ideas, answers, revisions, the verdict), high for judging (critiques, the judge, the Idea Map, reviews, grades). A retry after a cut-off reply goes one level lower, with more room.

## Providers

Pick the provider in **Settings**. You bring your own API key, or, where your account is offered them, pay with Synnous credits.

| Provider | Modes available |
|---|---|
| Synnous credits | All four. Prepaid packs, for signed-in people; no key needed. |
| OpenRouter | All four. The council is made of models from different labs. |
| OpenAI | Brainstorm and Refine (one model). |
| FreeLLMAPI | Brainstorm and Refine (one router address you run yourself). |

## Run it locally

Synnous is a static site: no build step, no package manager. Serve the folder and open it.

```bash
python -m http.server 8000
# open http://localhost:8000, then add your API key in Settings
```

## Privacy and keys

- Your API key is stored in this browser's `localStorage` and is sent only to the provider you chose, never to a server of ours.
- With Synnous credits there is no key: the question goes through the functions in `api/` to OpenRouter. They do not store or log its text. They keep the balance, the purchases and, for each call, the model and its cost.
- What the site tells its users: [privacy.html](privacy.html), [terms.html](terms.html).
- An account is optional. If you sign in (an emailed code, or Google), your email address (with Google, also your name and photo) is stored with Supabase (EU region); your key and settings stay on this device and are removed from it when you sign out. While you are signed in, your questions and the answers are saved to your account, where History opens them again; you can delete them or turn saving off. Without an account nothing changes. To run your own copy with accounts, create a Supabase project, enable Email and Google sign-in, put its address and publishable key in `CONFIG.AUTH` (`config.js`), add the project address to `connect-src` in `vercel.json`, and run `supabase/migrations/001_accounts.sql` (it lets a person delete their own account) and the files after it, in order, once in the SQL editor. A signed-in person can download their data or delete their account from Settings.
- Because the key lives in the browser, use a key with a spend limit, never a shared or production key.
- The Content-Security-Policy in `vercel.json` allows connections only to the site itself, OpenAI, OpenRouter, Supabase and `localhost`, and pictures only from the site and Google's profile photos. No script from another site runs, and text can become markup only through `trusted.js`. To report a weakness: [security.txt](.well-known/security.txt).

## Tests

```bash
node tests/engine.test.js    # prints "all passed", exits 1 on a failure
node tests/credits.test.mjs  # the server side of the credits
```

GitHub runs both on every push and pull request (`.github/workflows/tests.yml`). How to check the app in a browser with mocked model calls: `tests/CONTEXT.md`.

## Deploy

The site is deployed on Vercel from `main`. `vercel.json` holds the security headers (Content-Security-Policy, HSTS, `X-Frame-Options` and others).

### Credits (optional)

To sell credits on your own copy: run the SQL files above, set `OPENROUTER_API_KEY`, `SUPABASE_SECRET_KEY`, `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` in Vercel, and point a Stripe webhook at `/api/stripe`. Until `CREDITS_OPEN` is `true`, only accounts marked as testers see them. Without the secrets nothing about credits shows. Rewrite `terms.html` and `privacy.html` first: they speak for Polytonik.

## Project layout

```
index.html, style.css     the page and its styles
config.js                 settings every script reads (providers, tiers, storage keys)
engine.js                 pure logic: prompts, parsing, scoring (no DOM, no network)
trusted.js                the only way for text to become markup, and for a library to load
theme.js                  sets the saved light or dark theme before the first paint
stats.js                  what the visit counter may send: the page, never what follows ? or #
api.js                    chat client for the providers
api/, credits.js          credits: the server functions; the balance and purchases on the page
privacy.html, terms.html  what the site promises, in English and Greek
welcome.html, .css, .js   the landing page (welcome-el.html in Greek), with its pictures in welcome/
store.js, auth.js         per-user settings storage; accounts (optional sign-in)
inquiries.js, history.js  saved inquiries: the database calls; the list and saving on the page
sidebar.js, drag.js       the sidebar with that list and Settings: beside the page, or in a drawer that a finger can push away
userdata.js               what Download my data and Delete account walk
supabase/                 SQL to run once in your Supabase project (not deployed)
vendor/                   two libraries, pinned by hash: Supabase sign-in, loaded when someone signs in, and Chart.js for the verdict's chart
app.js                    start-up, modes, shared state
debate.js, brainstorm.js, critique.js, refine.js    one file per mode
chat.js                   questions about a finished result, and running it again with them
delphi.js                 the Pythia mode, hidden from the mode menu
i18n.js                   English and Greek strings
modals.js                 the About and Settings windows
personas.js               the one persona (Socrates), for the dialogue's prompt only
pdf.js                    verdict export
fonts/                    the self-hosted font
tests/, evals/            automated tests; paid prompt evals
map/                      what each part of the app is
changes/                  one folder per past change: plan and review
```

Working on the code? Start with `CLAUDE.md` and `CONTEXT.md`.

## Credits

Design and development: [Polytonik](https://polytonik.co).

## License

No license has been chosen yet. Until one is added, all rights are reserved.
