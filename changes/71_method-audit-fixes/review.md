# Review: Change 71, fixes from the audit of the five methods

Review of commit c32f58e: the audit of the five methods (Decide, Brainstorm, Critique, Refine, Pythia), one subagent per method, each finding checked in the code. Outcome is filled in after the fixes: `fixed`, `skipped` (with the reason) or `no_change_needed`.

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| A | Medium | `refine.js` refineCall | A passing API error became `null`, so jury and Pythia notes and Refine's first answer lost the cause | fixed |
| B | Medium | `refine.js`, `critique.js` | A reply cut off at the token limit was kept as finished | fixed |
| C | Medium | `critique.js` critiqueStep | A 429 or 5xx was retried again after openaiStream's retry | fixed |
| D | Medium | `delphi.js` startDelphi | The panel could shrink to one expert after round 1 | fixed |
| E | Medium | `brainstorm.js` converge | An API error on the map hid the paid ideas behind an error box | fixed |
| F | Medium | `engine.js` juryLetter, parseDelphiSummary | "Proposal: B", "(B)", "Πρόταση B" and Greek "Β" were dropped | fixed |
| G | Low | `api.js` errorMessage | Error text followed the page language, not the run's | fixed |
| H | Low | `engine.js` delphiOutlier | An estimate on the median could be named the outlier | fixed |
| I | Low | `engine.js` parseCritiqueRelay | "NO CHANGES NEEDED" after a review, or as the improved answer, was misread | fixed |
| J | Low | `engine.js` Refine grade | "minor" read as MED; a score of 10 to 20 capped to 10 | fixed |
| K | Low | `delphi.js`, `i18n.js` | A round with no estimates was lost without a note; "after 1 rounds" | fixed |
| L | Low | `engine.js` parseIdeas | An idea with probability "5%" was dropped | fixed |
| M | Low | `app.js` resetApp | A late Chart.js load could draw the previous verdict's chart | fixed |
| N | Negligible | `engine.js` Pythia rounding | Estimates below one millionth round to 0 | skipped: the schema asks for percent |
| O | Low | `critique.js` | A provider switch mid-run sends the old model to the new provider | skipped: out of this change |
