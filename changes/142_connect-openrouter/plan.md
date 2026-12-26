---
status: done   # planned | approved | done
commits: [5318b15]
---

# Connect with OpenRouter on the website

## Goal
A new visitor can ask a question without knowing what an API key is: they press a button, approve on OpenRouter's page and come back to their question. The Android app has had this since its change 13; the website still asks for a pasted key.

## What happens today
- A visitor without a key writes a question, presses send and reads "Add your OpenAI API key in Settings to begin", with a Settings button. Nothing says where a key comes from.
- OpenAI is the provider until another is chosen, but Decide and Critique need OpenRouter, and the landing page tells people to get an OpenRouter key.

## Scope
| # | Part | Change |
|---|---|---|
| 1 | Send without any key | The line under the box says that the models run at OpenRouter, that the person pays OpenRouter for what they use, and that the account there needs credit. It has two buttons: "Connect with OpenRouter" and, quieter, Settings. Who has a key saved for any provider sees today's message. |
| 2 | Settings | The same button under the provider list, while OpenRouter is chosen or no key is saved. Pasting a key stays as it is. |
| 3 | On OpenRouter's page | A spending limit of 5 dollars and the key name "Synnous web" are filled in. The person can change both. The limit is a value in `config.js`. |
| 4 | Coming back | OpenRouter is chosen, the key is saved, and a notice says so. The question, its mode and its sources are back in the box. Nothing is sent by itself. |
| 5 | A key is already saved | The page asks before it leaves whether the new key may replace it. |
| 6 | Limit used up | OpenRouter then refuses with its own reason. The page says that the limit of the key is used up and where to raise it, in place of "The request failed". Not for credits, where the key is ours. |
| 7 | Texts | New texts in English and Greek. The landing pages stop saying that the key is pasted. `privacy.html` says what connecting does. |

## Design
- **OpenRouter's own way for apps** (OAuth with PKCE, documentation read on 2026-12-26). No registration, no secret of ours, no server of ours. Checked on 2026-12-26: OpenRouter accepts the request for the key from a browser page, and our Content-Security-Policy already allows the address.
- **The return must not be taken for a sign-in.** OpenRouter and Supabase both come back with `?code=` in the address, and `auth.js` reads it as soon as it loads. A small new file, `connect.js`, stands before `auth.js`. It takes a return from OpenRouter out of the address first and leaves every other one alone.
- **What comes back is worth nothing alone.** For every try the page makes a new secret and keeps it in this tab only (`sessionStorage`). A return without it, with another `state`, or later than an hour is refused with a message and a way to try again.
- **The key goes to the person who asked.** The secret remembers who was signed in. The key is saved once the account is known, and only if it is the same person or still nobody.
- **The question is kept** by `keepDraft()` and `restoreDraft()`, which today work only for a signed-in person (made for the payment page). They learn to work for a visitor too.
- The way back is the page's own address, so it needs no change when the site moves to its new domain.

## Known limit
OpenRouter's documentation advises against keeping such a key in a browser's storage, because a script that got into our page could read it. We already keep pasted keys there, and `map/security.md` lists that as accepted. A connected key comes with a spending limit filled in, which a pasted one may not have. The alternative is to keep the keys on our server, which would break our promise that a key goes only to its provider.

## To be found out first
With the owner, since it needs an OpenRouter account. Making a key costs nothing.
1. Whether our own mark in the return address comes back unchanged. If not, `state` alone tells the two returns apart.
2. What comes back when the person presses Deny.

## Files
`connect.js` (new), `index.html`, `config.js`, `app.js`, `modals.js`, `engine.js`, `i18n.js`, `style.css` if the two buttons need it, `welcome.html`, `welcome-el.html`, `privacy.html`, `tests/engine.test.js`, `tests/mock-fetch.js`, `map/architecture.md`, `map/security.md`.

## How it is checked
- **Tests with a fake OpenRouter**: the address that opens; a good return; one that was denied, is too old, comes twice, has another `state` or arrives in another tab; no connection during the exchange; storage blocked; a key already there; another account on return.
- **Sign-in still works**: a return from Google and an emailed link pass `connect.js` untouched, with and without a connection under way.
- **The question comes back** for a visitor and for a signed-in person, with mode and sources; the return from the payment page is unchanged.
- **People who already use the site**: provider, keys and models unchanged.
- **Browser**: the `verify` skill, the real Content-Security-Policy, both languages and themes, 375 pixels and desktop width, keyboard only.
- **By the owner**: connect once for real, on the local copy before the release and on the website after it.

## Out of scope
- Making OpenRouter the provider for everyone who has not chosen one. Today "not chosen" also means OpenAI, so people with an OpenAI key would be switched.
- Connecting to OpenAI: its keys are still pasted.
- Removing the key at OpenRouter. "Clear" removes it from this browser; the text says where to delete it for good.
- Showing the balance at OpenRouter.
- The Android app. It can later take the limit and the message of part 6 from here, in place of its own.
