---
status: approved  # planned | approved | done
commits: [1bfff82]   # steps A and B; step C is implemented, not committed
---

# A landing page

## Goal
A newcomer learns in one screen what Synnous does, tries the idea by voting on three unnamed answers, and enters the app with a question already typed.

The owner approved steps A and B on 2026-12-23, to be published together: the page promises that the question arrives in the app, so step A alone would not be true. The prototype became `welcome.html`.

## What the design decides
- **Idea.** The Athenian juror's secret ballot becomes the vote the visitor casts. The name is Greek, and the council votes the same way: it sees letters, not names.
- **Copy.** Ten sections, each one claim: the promise and the vote, no names, eight calls, what comes back, four modes, why not one model (three studies, linked, with the line that none of them tested Synnous), price, questions, ask, footer. Labs are named; models are not.
- **Phone first.** The base styles are the phone's. Wider screens add to them at 48em, 64em and 75em. Phones get a menu, their own screenshots and smaller photographs.
- **Look.** The app's own typeface, blue and seat hues. Direction "Type and nothing else", seed 1764561803; the showcase was redrawn, because the dealt one needed a live model answer.

## Scope
**Step A: publish it beside the app, at `/welcome.html`.** The app stays at `/`, so saved links, sign-in and history do not move.
- `welcome.html`, `welcome.css`, `welcome.js`, `welcome/`: the prototype's files, moved to the root. Fonts and logos come from the app's own files, not copies.
- `welcome.html`: `noindex` goes; a link card and a canonical address come in; links to the app become relative.
- `map/architecture.md`, `map/design.md`, `README.md`: one entry each.

**Step B: carry the question into the app.**
- `app.js`: on opening, read the key `synnous_ask` from the tab's storage once, remove it, and put the question in the box in Decide mode. It never replaces text that is already there, and it never sends.
- It stays separate from `restoreDraft()`, which belongs to a signed-in person returning from a payment.

**Step C: Greek.**
- The same page in Greek, with the app's language choice. The app screenshots are taken again in Greek.

## How it is checked
- Tests: no inline script (the security header blocks it), every local file it names exists, no model names, no key; the question is put in the box once, is not sent, and does not replace typed text.
- Browser check: the 11 screen sizes below, and the step from the page into the app in mock mode.

Done on `welcome.html` on 2026-12-23, in Chrome with emulated screens and the response headers of `vercel.json`:

| Check | Result |
|---|---|
| 320, 360, 390, 430, 600, 768, 844 (phone on its side), 1024, 1280, 1440, 1920 px: overflow, cut text, touch targets under 44px, fields that make a phone zoom, headings over two lines | none found |
| Phone, by touch and keyboard: menu, vote, screenshots, modes, questions; the question arrives in the app once, in Decide, unsent; no blocked file, no error | 19 of 19 pass |
| Design lint and inspector | 0 fail, 1 warning (no video: none found that fits) |

## Last critique
Seen in one second: the headline, then the three lettered ballots.
Idea: the juror's secret ballot is the visitor's vote. Live thing: the vote.
Scores (own judgement): design 8, usability 8.5, creativity 8, content 8.5.
What still falls short:
1. On a phone, "What comes back" shows the screenshot below all three choices, so a tap on the first one changes something further down.
2. The page is long on a phone: about 12 screens.
3. The first screen has no picture; the photograph starts on the second.

## To keep in mind
- The bakery, oven and café examples are written by hand. The page says so under the vote, not under the other screenshots.
- "Synnous is free" stops being true when credit packs go on sale: the price section must change with them.

## Out of scope
- Making the landing page the first page at `/`. It moves the app to another address, with its sign-in return address and many tests; a change of its own, once the page has shown its worth.
- Visitor statistics.
