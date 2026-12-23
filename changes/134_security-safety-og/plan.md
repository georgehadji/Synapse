---
status: done  # planned | approved | done
commits: [a7b8713]
---

# Security, safety and link cards, completed

Found on 2026-12-23 by reading the code and the live response headers. Change 15 laid the base and it holds: a Content-Security-Policy that starts from `none`, HSTS, no framing, no sniffing, no referrer, 17 browser features turned off, model text escaped before it becomes HTML, sources and other models' answers fenced as data, functions that check the person and send `no-store`, secret scanning with push protection on GitHub. This change closes what is left.

## Goal
The page that holds a person's API key runs only our own files, a person in danger is pointed to help in every mode, and every page that is shared shows its own card in its own language.

## Scope
| # | Part | Gap, as found | Change |
|---|---|---|---|
| 1 | Safety | Only the verdicts, the follow-up chat and the dialogue tell a model to point a person in danger to help. The first answers of Critique, Refine (the mode the app opens in) and Brainstorm do not | the shared `SAFETY_RULE` says it, so every mode that uses it does |
| 2 | Safety | The two later steps of Brainstorm, which group the ideas and write first steps and cheap tests, carry no safety rule at all | both get it |
| 3 | Safety | Under a result the app says "Written by AI models." but not that they can be wrong; only the terms and the landing page do. The PDF, which is what gets passed on, does not even say that AI wrote it | "Written by AI models. They can be wrong.", in both languages, under a result and in the PDF |
| 4 | Security | Chart.js comes from a third party (jsdelivr) into the page that holds the key, and the visitor's address goes there. Its hash is pinned, but the policy still opens that host | the same file, with the same hash, moves to `vendor/`; the policy then allows no script but ours |
| 5 | Security | Six places can still write HTML or load a script from a string | Trusted Types: one named policy makes HTML, from the Markdown renderer and the PDF, and scripts load only from a fixed list; the browser refuses the rest |
| 6 | Security | The landing pages, privacy and terms run under the app's policy, which lets them reach the providers, Supabase and local servers, which none of them does | their own policy: our files only, no connections |
| 7 | Security | Nobody can tell where to report a weakness | `/.well-known/security.txt` with the contact address `privacy.html` already shows, and a yearly expiry that a test watches |
| 8 | Link cards | Both landing pages show the app's card: another sentence, and in English on the Greek page | a card for each, 1200 by 630, in the page's look, with its title and the three ballots |
| 9 | Link cards | The landing pages lack the picture's description and type; privacy and terms have no card and no canonical address | complete tags on all five pages |
| 10 | Search | `robots.txt` and `sitemap.xml` answer 404 | both, with the five pages and the two languages of the landing page |

- Files: `engine.js`, `i18n.js`, `app.js`, `debate.js`, `chat.js`, `auth.js`, `pdf.js`, `config.js`, `vendor/`, `vercel.json`, the five pages, `og-welcome.png`, `og-welcome-el.png`, `robots.txt`, `sitemap.xml`, `.well-known/security.txt`, `tests/engine.test.js`, `map/architecture.md`, `privacy.html` where it names what loads.
- Needs the owner's yes: downloading `chart.umd.js` 4.4.0 from cdn.jsdelivr.net (about 200 KB). It is accepted only if it matches the hash already in `config.js`.

## How it is checked
- Tests, written first: every message builder of the four modes carries the safety rule; no page or policy names another script host; no assignment of HTML outside the named policy; the pages' policies; every page has a canonical address, a complete card and a picture that exists at 1200 by 630; `security.txt` has not expired; the sitemap lists files that exist.
- Browser, served with the headers of `vercel.json`: all four modes in mock mode, the radar chart, the PDF window, sign-in with the mock, both landing pages, no policy error in the console.
- After the push: the headers of each page, live.
- Not run without a separate yes: the paid evals. 1 and 2 change prompts, so their effect on real answers stays unmeasured.

## Out of scope
- A filter that reads questions and blocks some: it would misjudge real dilemmas, and the providers have their own.
- `'unsafe-inline'` for styles: the PDF window and inherited style attributes need it.
- Limits per person on `/api/chat`: it asks for a sign-in and credits, which are not on sale.
- Owner's settings: a yearly renewal of `security.txt`, that privacy@polytonik.co receives mail, private vulnerability reporting on GitHub.
