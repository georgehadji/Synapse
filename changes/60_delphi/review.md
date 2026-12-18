# Review: Delphi, a fifth mode

Review of commits <sha>. Outcome is filled in after the fixes: `fixed`, `skipped` (with the reason) or `no_change_needed`.

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|

Checks run:
- `node tests/engine.test.js`: all passed (8 new Delphi tests). Lint 0 FAIL, 11 WARN (baseline). Inspect 0 FAIL,
  1 WARN (the accepted `hero-void`).
- Local page, OpenRouter with a mock key and the mock fetch, "Logic" council (4 thinkers):
  - numeric, converges in round 2: 4 estimates, 4 revisions, 1 result (9 requests);
  - `delphiopen`: 3 rounds, not converged, minority report by Artemisia Gentileschi, 14 requests;
  - `delphiwords`: each round summarised by the judge model (2 summaries), converged in round 2;
  - `delphifail` (Greek, 390px touch): one thinker unreadable twice, drops out ("Χωρίς εκτίμηση: 1"), the other
    three converge; request text in Greek;
  - `401`: the run ends with the key error;
  - Back mid-run asks, cancels the 4 open requests and returns to the council.
  No overflow at 390px (the fifth mode button wraps to a second row, centred); no console errors. No paid call.
