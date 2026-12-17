---
status: done   # planned | approved | done
commits: [f20c2d3]
---

# The verdict chart keeps its place and respects reduced motion

## Goal
Two findings from an interaction-design pass over changes 22-27; the owner chose "Fix both".
1. Since change 27 the chart is drawn when Chart.js has downloaded, after the rest of the verdict. Its box had no height, so the legend and everything below jumped down (about 350px) as the reader read.
2. Chart.js draws with a one-second grow-in that the stylesheet's reduced-motion rule cannot reach (a canvas).

## Scope
- `style.css`: `.chart-container` keeps the chart's shape (`aspect-ratio: 1.2`, the chart's `aspectRatio`), and `[hidden]` hides it (its `display: flex` would otherwise win).
- `debate.js` `createInsightChart()`: shows the box. If Chart.js cannot load, it hides the box, so no empty space is left, and the next verdict shows it again. With `prefers-reduced-motion: reduce`, the chart is drawn with `animation: false`.

## How it is checked
Tests; browser with mock values: the legend's position before and after the chart arrives, reduced motion (a stubbed `matchMedia`), a failed download, then a working one.

## Out of scope
Any other motion.
