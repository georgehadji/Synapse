# Review: Fixes from the review of changes 22-25

The seven findings came from `/code-review` (high) of `544093e..5e0842d`; the owner chose "Fix all".

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 1 | Important | `engine.js` `critiqueConvergence()` | Two failed revisions stopped the run as `critic_unavailable`, saying the answer was not independently reviewed although the critic had reviewed it. | fixed: `proposer_unavailable` with its own outcome text. Checked: `regen500` stops with it; `critic500` still stops with `critic_unavailable`. |
| 2 | Minor | `engine.js` `critiqueConvergence()` | A round whose revision failed but whose critic accepted the answer that stands did not end the run: one more paid recheck followed. | fixed. Checked: `revision500` now ends in round 2 (`answer review revision revision review`), before it took a third round. |
| 3 | Pre-existing | `critique.js` `critiqueRound()` | A failed fresh answer after a REJECT kept the rejected answer, said "the previous answer stands", and had the critic review it again. | fixed: the review is skipped and the next round asks for a fresh answer again. The "A new approach" note now shows only when a fresh answer arrived. Checked: `regen500` sends one review in three rounds. |
| 4 | Minor | `critique.js` | The comment above `critiqueRound()` named only unreadable replies. | fixed |
| 5 | Minor | mode files | The file headers said all other code runs after `init()`; `DEBATE_STRATEGIES` runs at load. | fixed |
| 6 | Minor | `tests/engine.test.js` | The script test missed a top-level `const` or `let` declared twice, which stops a script with a SyntaxError. | fixed: it also matches `const`, `let` and `class` |
| 7 | Minor | `map/design.md` | "full Greek" contradicted the font files, which do not cover polytonic Greek. | fixed |

Checks:
- `node tests/engine.test.js`: all passed, including the new convergence cases (a proposer-only ACCEPT, `proposer_unavailable`, and a mix naming the critic).
- Browser, mock values, OpenRouter:
  - `regen500` → `proposer_unavailable` after three rounds, the round-1 answer with its two open flaws, and Copy gives the same.
  - `revision500` → accepted in round 2.
  - `critic500` → `critic_unavailable`, unchanged.
  - `critiquereject` → accepted in round 3, unchanged.
  - `ok` → accepted in round 2.
  - The Greek outcome text is present, and the console shows no errors.
- Lint (`--app`): 0 FAIL, 11 WARN, as before.
