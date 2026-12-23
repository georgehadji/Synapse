---
status: done  # planned | approved | done
commits: [c2492e6]
---

# Colours that stay apart

Found on 2026-12-23 by calculation from the values in the stylesheets: contrast (WCAG 2 and APCA), distance in OKLab, and the same distance under simulated colour blindness (Machado 2009).

## Goal
Each colour means one thing, and every pair that must be told apart can be, in both themes and with colour blindness.

## Scope
| # | Gap, as found | Change |
|---|---|---|
| 1 | Decide's first and third seat are 0.058 apart for a person with deuteranopia, and the third has the hue of the errors | amber, cyan and violet, each with its own lightness: 0.13 at worst. The landing page's three hues follow, a step lighter |
| 2 | The first model of Critique and Refine, and Delphi's final answer, are blue: the hue that means "happening now" | the violet and the amber of the seats |
| 3 | Secondary text in the dark theme passes WCAG (6.2:1) but reads weakly at small sizes (APCA 46) | the landing page's value, APCA 60 |
| 4 | The edge of the question box is 2.74:1 against the light page | at least 3:1 on every ground, both themes |
| 5 | The green after Copy is 4.49:1 on its own tint | above 4.5:1 |

The landing page's app pictures that show a seat colour, and both landing cards, are made again.

## How it is checked
A test reads the values from the stylesheets and measures all five. Then Chrome: both themes, a wide window and a phone.
