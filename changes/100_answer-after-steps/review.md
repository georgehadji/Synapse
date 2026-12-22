# Review: the final answer comes after the steps

Self-review of the uncommitted change, against the plan and in the browser.

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 1 | medium | `brainstorm.js`, `renderIdeaMap()` | When the Idea Map fails, the ideas are the answer, but they were folded away. | fixed: they stay open, also from History, with a test |
| 2 | low | `i18n.js`, `map_fallback_note` | The note under a failed Idea Map said the ideas follow; they are now above it. | fixed, EN and GR |

Checked: `node tests/engine.test.js` (207 passed) and lint (0 FAIL, 9 WARN). In mock mode at 375 x 812, for all four modes: with the page kept at its end the answer began on the screen (320 to 508px from its top; before, up to 2,782px above it); without scrolling the steps folded and the answer began at 343 to 480px. Reading in the middle: the text moved by 8px at most when the run ended. Also: an error in each mode (the message comes after the steps), a cancelled run, History in Brainstorm, Critique and Refine, the fold opened and closed from its heading (50px high); a run under way in dark theme at 1280px in English.

Not checked: Safari, which does not hold the reading place by itself as Chromium does; a real phone; a real run.
