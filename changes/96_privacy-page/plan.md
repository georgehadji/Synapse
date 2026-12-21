---
status: done       # planned | approved | done
commits: [53e5231]
---

# Privacy page

## Goal
A public privacy policy at `/privacy.html`, so the Google app can be published and anyone can read what Synnous does with their data.

## Scope
- `privacy.html`: one static page, English then Greek, no script of its own; tokens from `style.css`, theme from `theme.js`.
- `index.html`, `i18n.js`: a Privacy link in the footer (new tab, so a run in progress is not lost).
- `i18n.js` `about_privacy` and `README.md`: said only the email address is stored; Google sign-in also gives a name and a photo.
- `tests/engine.test.js`: the footer link, the two languages have the same structure, one contact address.

## How it is checked
- The suite; both themes, phone and desktop width, in the browser.

## Before it goes live (owner)
- Approve the text, including "made by Polytonik" as the party responsible for the data.
- Create the mailbox `privacy@polytonik.co`.

## Out of scope
Terms of service; a lawyer's review.
