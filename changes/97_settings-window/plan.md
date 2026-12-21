---
status: done   # planned | approved | done
commits: [af0af17]
---

# A calmer Settings window

## Goal
Someone who opens Settings sees at once who is signed in, which provider is used and whether a key is saved. Rare and permanent actions are there, but out of the way.

## What is wrong now
| # | Problem | Where |
|---|---|---|
| 1 | Notes are centred while labels, fields and buttons start at the left, so it is unclear which button a note belongs to. | `.settings-note` |
| 2 | Signed in, five equal buttons and four notes fill the first screen, above the provider and the key. | Account section |
| 3 | Delete account looks like Download my data and sits beside it. | Account section |
| 4 | The info button beside "API Key" is an oval: the 44px minimum height for buttons stretches it. | `.info-icon` |
| 5 | How the key is kept is said twice: in that button's note and at the bottom of the window. | `privacyTooltip`, `settingsNote` |
| 6 | "Status: Not linked" takes a bordered box as wide as a field and looks like one. | `.settings-status` |
| 7 | Clear is offered when there is no key to clear. | `modals.js` |
| 8 | The title scrolls away. | `.settings-modal-title` |

## The new window
```
Settings                                   x     (stays on top while scrolling)
Account
name@example.com                  [Sign out]
Signing out removes your settings and key from this device.
> Manage account
    [Sign out everywhere]    note under it
    [Download my data]       note under it
    [Delete account]         red text, last, on its own line
-------------------------------------------
Provider   [OpenAI                       v]
API key    Not linked
[sk-...                        ] [Save key]      (Clear appears only with a saved key)
Stays in this browser, goes only to the provider. Privacy policy
Model      [default model                 ]
Leave empty to use the default model.
> Advanced
```
The offer to use this browser's settings stays visible outside "Manage account", since it shows only when it applies.

## Scope
- `index.html`: the Account section and the key block in the new order; `<details>` for Manage account, as Advanced already is.
- `style.css`: notes start at the left, close to their control; the title row sticks; Delete in `--negative`; rules of the removed parts go.
- `modals.js`: Clear hidden without a key; Manage account closes when Settings opens; the info button's code goes.
- `i18n.js`: "Manage account" and one key note, EN and GR; `privacyTooltip` and `privacy_label` go.
- `tests/engine.test.js`: what it checks today about the info button; Clear without a key; Delete inside Manage account.
- `map/`: where it describes the info button.

What each button does, the typed-email check before Delete and all ids the code uses stay the same.

## How it is checked
- The suite and lint.
- Browser: signed out, code step, signed in, delete step, and each provider; EN and GR; both themes; 320px, 375px and desktop; keyboard only.

## Added during the work (owner, 2026-12-21)
- The header's Settings button shows its gear icon instead of the word, at every width; the word is its tooltip and its accessible name.

## Out of scope
Tabs or a separate account page; saving settings to the account.
