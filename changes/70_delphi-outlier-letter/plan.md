---
status: done   # planned | approved | done
commits: [adde90b]
---

# Change 70: the Pythia outlier letter

## Goal
Pythia's round summary names the outlier the model meant, so the right expert writes the minority report.
Found by `/defect-hunt` (D1).

## The defect
`parseDelphiSummary()` (`engine.js`) upper-cases the model's `outlier` text and takes the last single-letter word.
`"B (a high outlier)"` reads as A, and `"Expert B, I think"` reads as I, which no expert has. On a round whose
estimates are not all numbers, `delphi.js` takes the outlier from this summary, so the wrong expert writes the
minority report, or none does. It is the bug change 67 fixed in `juryLetter()`.

## Fix
In `parseDelphiSummary()`, read the letter at the start, after an optional "Expert" or "Estimate" (the prompt calls
them estimates, the comment experts):
`/^\s*(?:expert|estimate)?\s*([A-J])\b/i`, upper-cased. Two lines change; the function keeps its shape.
`"B"`, `"b"`, `"Expert B"`, `"Estimate B:"` and `"B (a high outlier)"` give B; `"none"` and `"the outlier is B"` give
none, and then no minority report is written (as today when the letter is unknown).

## Scope
- `engine.js` (`parseDelphiSummary`), `tests/engine.test.js`, `changes/70_delphi-outlier-letter/review.md`.

## How it is checked
- Test: the cases above, in the existing test style; it fails before the fix (`"B (a high outlier)"` → A).
- Gates: `node tests/engine.test.js`; lint 0 FAIL (11 WARN); inspect 0 FAIL (1 accepted WARN).
- No browser check: the parser is pure and the page code that reads `summary.outlier` does not change.

## Out of scope
- The other candidates of the hunt (all cleared, or the low `delphiNumber("0.125")` one).

## Changes during the work
- None. The test also covers `"Expert B, I think"` (the "I" case) and an empty outlier.

## Check results
- The new test failed before the fix (`"B (a high outlier)"` read as A) and passes after it.
- `node tests/engine.test.js` all passed; lint 0 FAIL, 11 WARN; inspect 0 FAIL, 1 WARN (`hero-void` at 1440px).
