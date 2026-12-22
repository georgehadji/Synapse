# Synnous

**The Architecture of Wisdom.**

Synnous is a web app for hard choices. Describe a dilemma and a council of AI models takes it up: each model answers as itself, they review one another, and you get a verdict with the reasoning behind it. The app is available in English and Greek.

Live: <https://synapse-beryl-nine.vercel.app>

## Modes

| Mode | What it does | Models needed |
|---|---|---|
| **Decide** | Each model proposes an answer, the models score each other's proposals as a jury, and a verdict follows. An optional Socratic dialogue helps you test it. The verdict exports to PDF. | 2 or more |
| **Brainstorm** | The council proposes ideas, which are grouped and scored into an idea map. | 1 or more |
| **Critique** | One model answers, another reviews and improves it, in turns. | 2 or more |
| **Refine** | One model answers and revises, a grade after each round, up to five rounds. On OpenRouter a second model from another lab gives the grade. | 1 or more |

Modes the connected provider cannot run are hidden from the mode menu.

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
- The Content-Security-Policy in `vercel.json` allows connections only to the site itself, OpenAI, OpenRouter, Supabase and `localhost`, and pictures only from the site and Google's profile photos.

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
api.js                    chat client for the providers
api/, credits.js          credits: the server functions; the balance and purchases on the page
privacy.html, terms.html  what the site promises, in English and Greek
store.js, auth.js         per-user settings storage; accounts (optional sign-in)
inquiries.js, history.js  saved inquiries: the database calls; the list and saving on the page
sidebar.js, drag.js       the sidebar with that list and Settings: beside the page, or in a drawer that a finger can push away
userdata.js               what Download my data and Delete account walk
supabase/                 SQL to run once in your Supabase project (not deployed)
vendor/                   the Supabase sign-in library, loaded only when someone signs in
app.js                    start-up, modes, shared state
debate.js, brainstorm.js, critique.js, refine.js    one file per mode
i18n.js                   English and Greek strings
pdf.js                    verdict export
tests/, evals/            automated tests; paid prompt evals
map/                      what each part of the app is
changes/                  one folder per past change: plan and review
```

Working on the code? Start with `CLAUDE.md` and `CONTEXT.md`.

## Credits

Design and development: [Polytonik](https://polytonik.co).

## License

No license has been chosen yet. Until one is added, all rights are reserved.
