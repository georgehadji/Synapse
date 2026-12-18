---
status: done  # planned | approved | done
commits: [126d1fd]
---

# Change 54: a chat box shaped like Grok's

## Goal
The owner asked (2026-12-18): "make chat box same as https://grok.com". The look and behaviour are taken from
grok.com's composer, measured on 2026-12-18 at its home page (signed out). Its logo, words and colours are not
copied: the box keeps Synapse's own tokens (light and dark themes), labels and placeholder.

## What Grok's chat box does (measured)

| | Grok |
|---|---|
| Empty | One row, 58px high, a full pill (radius 29px). A round 32px button at each end: "+" on the left, send (an up arrow) on the right. The text sits on the same row. |
| Border, fill | 1px border a little lighter than the fill; the fill one step lighter than the page; no shadow. |
| Focus | No outline: the border turns lighter (0.2s transition). |
| Send | Icon only. Dim (dark fill, faint arrow) while empty; accent fill (blue) once there is text. |
| Several lines | The box grows with the text; the text takes the top, the two buttons drop to a bottom row; the radius stays 29px. |
| Font | 15px text, 24px line height. |

## The change

| # | Part | Fix | Where |
|---|---|---|---|
| 1 | Shape | `.composer` becomes a grid: left button, question, send. Radius 28px (`--radius-pill-box`, new token), so it is a full pill at one row and a rounded box when it grows. Padding 12px. Fill `--surface`, border `--control`; no shadow. | `style.css` |
| 2 | Growth | The question starts at one row (`rows="1"`, `min-height: 1lh`) and grows with the text (the `field-sizing: content` it already has), up to `50dvh`, then scrolls. The buttons sit at the bottom of their cells (`align-self: end`), so as the text grows they end up on the box's floor, as in Grok. The `resize` handle goes. | `index.html`, `style.css` |
| 3 | Left button | Grok's "+" (attachments) has no job in Synapse, so it is not added. The Premium toggle (OpenRouter only) takes its place on the left, as a round-ended pill, 32px high. With Premium hidden the question starts at the left padding. | `index.html`, `style.css` |
| 4 | Send | Round, 32px (the touch target stays 44px through padding around it; `min-width`/`min-height` on the hit area), arrow only. The words ("Start the debate", "Start the critique", …, which change 48 relies on) stay as a visually hidden label, so screen readers and the `title` tooltip still say what it starts. Dim while the question is empty (`.composer:has(.question-input:placeholder-shown)`), accent fill once there is text. It stays a working button either way: an empty question already does nothing. | `index.html`, `style.css`, `app.js` (`applyMode` also sets `title`) |
| 5 | Focus | Grok shows no outline, only a lighter border. Here the border turns `--text-secondary` (3:1 or more against the fill in both themes, so the box still shows focus), with no outline. The buttons keep their own focus rings. | `style.css` |
| 6 | Type | Question text 15px / 24px line height on the composer, down from `--fs-lg`. | `style.css` |

Below the box nothing changes: the hint line ("Enter to send …", "Press the button to start …") and the Premium note stay.

## Change during the work
- Fix 2: bottom-aligned buttons alone left the grown question indented past Premium's column. As on Grok, a
  `ResizeObserver` in `initQuestionPhase()` now adds `.is-tall` once the question wraps (taller than one row):
  the question takes the full width and the buttons drop to a row below. It goes back to one row only when the
  question is empty, so a text that fits the wider line cannot flip the layout back and forth.
- The radius token is `--radius-composer: 29px` (half the 58px row), not `--radius-pill-box: 28px`.
- Without `field-sizing` (Firefox) the question gets room for four lines, since it cannot grow.

## Not in scope
Grok's heading over the box ("What's on the agenda today?"), its page colours, its "+" menu and its model picker.
The question label above the box stays (screen readers and change 53 use it).

## Checks
- `node tests/engine.test.js` (a test: the send button has a visually hidden label and no visible text; the question
  has `rows="1"`), lint 0 FAIL (11 WARN baseline), inspect 0/0.
- Local page, light and dark, 1440px and 390px, Greek and English: empty box is one pill row; three lines of text
  grow the box with both buttons on its floor; send dim when empty, accent with text; Premium on the left on
  OpenRouter, absent on another provider; focus shows a lighter border; Enter sends in Decide and Brainstorm, adds a
  line in Critique and Refine; no horizontal overflow at 390px. Screenshots compared with Grok's.
- `map/design.md` updated (the composer).
