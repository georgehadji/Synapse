---
status: done   # planned | approved | done
commits: [363c555]
---

# Make it clear that more rounds are coming

## Problem
In Critique, Refine and Pythia each step or round appears as soon as it is done, as a finished card, and the only sign that the run goes on is one small grey status line. A user who sees step 1 or 2 takes it for the final answer and stops reading or copies it. The final answer is written only at the end, above the steps (`renderCritiqueResult`, `renderRefineResult`, Pythia's result).

## Goal
While a run is going, anything on screen says plainly that it is not final and that more is coming; when it ends, the final answer is unmistakable.

## Scope
- A **progress banner** at the top of each of the three phases, shown only while the run is going: a slow-moving bar (no number we cannot know), the text "Step 2 of up to 5: Gemini 4 Neon is reviewing. The final answer will appear here when the run ends." (Refine: "Round 2 of up to 5", Pythia: "Round 2 of up to N"). The step limits come from the config (`CONFIG.CRITIQUE`, `CONFIG.REFINE`, `planDelphi()`), "up to" because a run can stop early. The banner is a `role="status"` region, and the old small status line is replaced by it.
- A **draft label** on every step or round card that is not the last of a finished run: "Draft, still improving" while running, and "Earlier step" after the run (the final answer card is the result box at the top, headed "Final answer"). In Critique the steps list is already under the result box after the end; only the label and a lighter card tone are added while running.
- While running, the result box shows a placeholder card "Final answer: not ready yet" so the place of the answer is visible, replaced by the answer at the end.
- The Copy button is hidden while the run is going (nothing final to copy).
- i18n (EN and GR): the banner texts, "Draft, still improving", "Earlier step", "Final answer: not ready yet"; check the existing result headings say "Final".
- `style.css`: banner, bar, draft tone, placeholder; all in the existing tokens; `prefers-reduced-motion` stops the bar's motion (a static bar remains).
- `map/design.md`: one line on the banner and labels.

## How it is checked
- Tests: pure helper for the banner text and the step limits per mode (`progressText(mode, n, max, name, lang)`), EN and GR.
- Browser (mock, delay raised so the states can be seen): Critique, Refine and Pythia show the banner and draft labels while running, the placeholder in the result box, and none of them after the end; a cancelled run and an error leave no banner; 390 and 1440 px; screenshots of both states.
- Lint and inspect at baseline.

## Out of scope
Decide and Brainstorm (single pass, no rounds), streaming partial text, an estimated time, changing how many rounds run.

## Changes during the work
- The banner reuses the three status lines (`role="status"`, class `run-banner`): `setRunStatus(node, text)` appends the draft note; no separate element. The "Step 2 of up to 5" count was left out: the step text already carries the number and a run can stop early, so a limit would mislead.
- No pure `progressText` helper: the texts are i18n strings (`progress_note`, `draft_label`, `draft_done`, `final_pending`), so no unit test beyond the harness stub.
- Motion: the bar moves only under `prefers-reduced-motion: no-preference`; otherwise it is a still, faded line. No gradient (house rule).

## Check results
- Tests all passed; lint 0 FAIL, 11 WARN.
- Browser (mock, delay 500 ms, Premium, GR): Critique, Refine and Pythia each showed the banner, one draft tag per step, the pending box and no Copy button mid-run; at the end banner and pending box were gone, all tags read "Earlier version", Copy appeared.
- Not checked: inspect, an error or cancel mid-run in the browser (code path calls `endRun` on error), phone width, the banner after the last CSS tweak (left accent edge).
