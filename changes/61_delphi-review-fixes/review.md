# Review: Delphi (change 60)

Review of commit a174619 (/code-review high, 2026-12-18). Outcome is filled in after the fixes: `fixed`, `skipped` (with the reason) or `no_change_needed`.

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 1 | important | `delphi.js:96` | Mixed number/word rounds are judged on the numbers only | fixed |
| 2 | important | `engine.js:1659` | "1,500" parses as 1.5 | fixed |
| 3 | nit | `delphi.js:101` | An API error from the judge's summary ends the whole run | fixed |
| 4 | nit | `engine.js:1511` | `planDelphi().resultMaxTokens` is never used | fixed |
| 5 | nit | `map/architecture.md:18` | Phase flow says seven phases, omits `delphi-phase` | fixed |
| 6 | nit | `map/architecture.md:27` | The map copies code values (3 rounds, 20%, prompt lines) | fixed |
| 7 | nit | `delphi.js:80` | A member dropped by an API error in rounds 2 and 3 shows no reason | fixed |

Checks run:
- `node tests/engine.test.js`: all passed (2 new tests: `delphiNumber`, `delphiRoundStats`). Lint 0 FAIL, 11 WARN
  (baseline). Inspect 0 FAIL, 1 WARN (the accepted `hero-void`).
- Local page, OpenRouter with a mock key and the mock fetch, "Logic" council (4), 1440px EN and 390px GR:
  - `ok`, `delphiopen`, `delphiwords`: unchanged (9, 14 and 11 requests);
  - `delphimixed`: both rounds summarised by the judge (2 summary requests), converged in round 2;
  - `delphisummary401`: every summary fails; 3 rounds show "The estimates could not be summarised.", the result is
    still written;
  - `delphi401late`: round 2's note reads "(No estimate from 1: OpenRouter rejected the API key. Check it in
    Settings.)", in Greek "(Χωρίς εκτίμηση: 1. Το OpenRouter απέρριψε το κλειδί API. Ελέγξτε το στις Ρυθμίσεις.)".
  No overflow at 390px, no console errors. No paid call.
