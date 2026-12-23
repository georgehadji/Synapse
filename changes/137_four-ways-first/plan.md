---
status: done  # planned | approved | done
commits: [8c8d8f7]
---

# The landing page opens with all four modes

The owner, on 2026-12-23: the first screen describes Decide, which is one of the things Synnous does and not the main one.

## Goal
The first screen says what every mode does and lets the visitor pick one. Decide stays on the page as the worked example.

## Words
| | English | Greek |
|---|---|---|
| Title | One AI answers. Another checks it. | Ένα AI απαντά. Ένα άλλο το ελέγχει. |
| Below it | Synnous puts models from different labs to work together on your question. You pick what you need: a better answer, a hard review, new ideas or a decision. | Το Synnous βάζει μοντέλα από διαφορετικά εργαστήρια να δουλέψουν μαζί στην ερώτησή σας. Εσείς διαλέγετε τι χρειάζεστε: καλύτερη απάντηση, αυστηρή κριτική, νέες ιδέες ή μια απόφαση. |

Why not "several models, one verdict": Ask Consensus and Perplexity's Model Council already say nearly that. The choice of four ways is ours.

## Scope
| # | Now | Change |
|---|---|---|
| 1 | Title, lead, tab title, description and link card tell of three AIs and a verdict | the words above, in all of them, in both languages |
| 2 | The vote on the bakery stands on the first screen | four links in its place, one per mode, in the order of the app's menu, each with its name and the question it answers (the words of "Four ways to ask"). Each opens the app in its mode |
| 3 | "Four ways to ask" comes fifth | it comes right after the first screen, in the same order, Refine open |
| 4 | The parts on Decide stand as if they were all of Synnous | they follow as one worked example under a heading that says so: the vote, no names, eight calls, what comes back |
| 5 | Every button opens Decide (change 136) | a general button opens the app's own default; a button inside the Decide example, and the closing "Should I" form, open Decide |
| 6 | The two link cards show the old title and three ballots | new cards with the new title, under new file names, so that Messenger and the rest do not show a stored one |

## Design
- The page passes the mode as it passes the language and the question: through this tab's storage (`synnous_mode`), read once and removed. `app.js` checks it against `shownModes()`: an unknown mode, or one the provider cannot run, leaves the default.
- A link names its mode in `data-mode`; one without it leaves none. Without script the links still open the app.
- The first screen keeps its one motion, the title. The ballots' colours stay with the Decide example; the four links are neutral.
- In the menu and the foot "An example" stands for "How it works": the modes already have a link.

## Limits of the title
In Brainstorm the model that scores the ideas may have written some of them, without being told which. In Refine a second model grades only on OpenRouter, which is what the page tells visitors to use. The page's text on each mode stays exact about this.

## Files
`welcome.html`, `welcome-el.html`, `welcome.css`, `welcome.js`, `app.js` (`takeAskedQuestion()`), two card images, `tests/engine.test.js`, `map/architecture.md`, `map/design.md`.

## How it is checked
Tests first: each link's mode reaches the app and is used once; an unknown or missing mode leaves the default; a question from the form still opens Decide; the four names and questions on the first screen are those of the section below; both pages keep the same markup. Then Chrome with the real headers: both pages at 1440 and 390 pixels, light and dark, by keyboard and without script, and each of the four links into the app.

## Not in this change
The app's own tagline, the prompts, the pictures of the app.
