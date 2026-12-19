---
status: done   # planned | approved | done
commits: [df8d784, 7713e7c]
---

# Brainstorm: make clear that more stages are coming

## Problem
Brainstorm runs in three stages: the models' ideas (cards appear one model at a time), then the Idea Map (grouping and scoring), then the development of the shortlist. The cards look finished, and the only sign that the run goes on is a small grey status line, so a user takes the first cards, or the map before the developments, for the final result. Change 85 fixed the same problem in Critique, Refine and Pythia.

## Goal
While a run is going, nothing on screen reads as final; when it ends, the Idea Map is unmistakably the result.

## Scope
Reuse change 85's code in `app.js` (`setRunStatus`, `draftTag`, `pendingFinal`, `endRun`) and its CSS (`.run-banner`, `.draft-tag`, `.final-pending`); no new styles except where the Brainstorm layout needs one.
- The status line `#brainstorm-status` becomes the banner: each of its three texts (ideas, grouping, developing) is followed by the existing note that this is a draft and the result appears in its place at the end. Same `role="status"`.
- Each idea card carries the draft tag while the run goes; at the end the tags read "Earlier version" (the cards stay under the map, headed "All ideas").
- `#idea-map` shows the "Final answer: not ready yet" box from the first idea until the map is drawn. The copy needs a Brainstorm wording ("The Idea Map: not ready yet"), EN and GR.
- Copy and the action buttons stay hidden until the end (already so).
- An error or cancel clears the banner and the box, as in change 85.
- `map/design.md`: one clause naming Brainstorm among the modes that use the banner.

## How it is checked
Tests: the whole suite (the helpers already have no test of their own; the new string pair is covered by the EN/GR parity test). Browser with the mock and a raised delay: banner and tags during each stage, the box in the map's place, none of them after the end, nothing left after an error; Greek and a narrow width; lint and inspect at baseline.

## Out of scope
Decide (single pass), the number of stages, streaming partial text, time estimates.

## Changes during the work
- `pendingFinal(boxId, lang, key)` takes an optional string key so Brainstorm can say "The Idea Map: not ready yet" (`final_pending_map`, EN and GR). Nothing else in change 85's code changed.
- `renderIdeaMap()` calls `endRun()` first, so the box goes and the tags turn to "Earlier version" whenever the map is drawn.

## Check results
- Tests all passed. Browser (mock, EN, 700 ms delay): the banner and the "Idea Map: not ready yet" box showed through all three stages (ideas 0/3, 1/3, 2/3, grouping, developing) with one draft tag per card (4, 8, 12); at the end the banner and box were gone, all 12 tags read "Earlier version", Copy appeared and the map had 3 top ideas.
- Not checked in the browser: an error or cancel mid-run (the error path calls `endRun`), Greek, a narrow width.

## Fix after review
- The code review found that the draft tag on idea cards was untrue: no idea is ever revised, so "Draft, still improving" and then "Earlier version" misled, and after an error or without a map "Earlier version" pointed at a version that did not exist. Idea cards now carry no draft tag; the banner and the "Idea Map: not ready yet" box stay.
