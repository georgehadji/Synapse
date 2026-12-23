# Review: The landing page answers the hand, loads less, and follows the theme

Measured in Chrome before the commit, with the response headers of `vercel.json`. "Slow phone" is 1.6 Mbit/s, 150 ms and a processor four times slower.

| Check | Before | After |
|---|---|---|
| Place of the mode just pressed, from the top of a phone's screen | 381px, then -142px | 381px, then 381px |
| Kinds of control that answer a press | 2 | all |
| First button in view on a slow phone | 1956 ms | 840 ms |
| Largest paint on a slow phone | 2068 ms | 864 ms |
| Loaded before any scroll: phone; desktop | 1012KB; 1319KB | 183KB; 183KB |
| Menu to its button after 40px of scroll | 57px | 16px |
| Longest way on a phone without a button to ask | 7,300px | 4,200px |
| A mode closed again halfway through opening | jumps | turns round from where it is |
| Cross-fade into the app and back; with reduced motion | no | yes; none |
| Lowest text contrast: light; dark | 5.17 | 5.17; 6.10 |
| A theme saved in the app against the device's | ignored | followed, both ways |
| Print with the dark theme saved | | light, text on all 12 pages |
| 11 screen sizes; phone checks | ok; 19 of 19 | ok; 19 of 19 |

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 1 | Medium | `welcome.css`, `.bar nav` | The menu still hung 56px from its button: only a default anchor follows the scroll | fixed: `position-anchor` |
| 2 | Low | `welcome.css`, `@media print` | "Ask" printed pale: the new rule for buttons on blue beat the print rule | fixed |

One phone check changed with the plan: opening a mode no longer closes the others.

Not checked: a real phone, Safari, Firefox. Where a browser lacks a feature, the page falls back: no cross-fade, folds that open at once, the menu at a fixed place under the bar.
