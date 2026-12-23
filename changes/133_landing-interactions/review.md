# Review: The landing page shows what a choice did

Review of the working tree on 2026-12-23, before the commit.

| Check, in Chrome | Result |
|---|---|
| "Read the verdict" after another picture was picked | the verdict (it was the dialogue) |
| A tap on the third choice at 390px | the page moves 296px: the picture starts at the middle of the screen, the tapped row stays on it |
| The same on a desktop, and an arrow key on a phone | the page does not move |
| Rings, and a second vote midway | they end at 4.8, 8.8 and 7.3, and go on from where they were |
| The plus, closed again midway | turns back from where it was |
| The marking, the bars | the marking ends on the picked row; the bars start one after the other on a wide screen |
| Reduced motion | everything is in its end state at once |
| Both pages at 13 sizes, 19 phone checks each | 12 of 13 (at 300px the title takes three lines, as before), 19 of 19 |
| Dark, high contrast, print | seen; the plus and the rings stay in high contrast |

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 1 | Low | `welcome.css` | The sentences under the bars came in before their bars | fixed: both wait the same time |
| 2 | Low | `welcome.css` | The plan named a registered property for the ring; an SVG stroke does the same without a gradient | fixed: `.ring` |

Not checked: a real phone, Safari, Firefox, a screen reader.
