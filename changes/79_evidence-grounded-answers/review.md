# Plan audit: Evidence-grounded answers and uncertainty

Scope: reviewed the change plan against `CONTEXT.md`, `tests/CONTEXT.md`, `map/architecture.md`, the existing Decide plan, and the current script inventory. This is a plan review only; implementation and tests have not run.

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 1 | Important | Evidence labels | The plan called claims backed by user-pasted excerpts `VERIFIED`, which overstates what Synapse can establish and conflicts with Decide's existing sound/doubtful/wrong/unknown language. | fixed: use source-relative statuses and explicitly reserve no “verified” claim for model or excerpt matching. |
| 2 | Important | Privacy/data flow | The plan said no external request was introduced while also sending excerpts in existing LLM requests; users could infer excerpts stay local. | fixed: disclose that excerpts are sent to the configured model provider; keep them run-local and out of local persistence/logs. |
| 3 | Important | Decide call design | Sending excerpts to every proposal and adding separate vetting and question-generation calls would repeat sensitive text and inflate cost. | fixed: leave proposal generation source-free; use the existing judge for source assessment and question generation, then bounded isolated verification calls. |
| 4 | Important | Answerability policy | Treating all unsupported claims alike could suppress advice when no sources are supplied or when its recommendation is values-based; no-source behavior was also internally inconsistent. | fixed: distinguish source-backed factual conflicts from absent sources; no sources alone cannot suppress a normative recommendation. |
| 5 | Medium | Ownership and checks | The plan named a possible `verdict.js` that does not exist and assigned reset/storage checks to pure engine tests. | fixed: keep verdict rendering in `debate.js`'s existing `renderVerdict()`; reserve reset, storage, and rendering checks for browser tests. |
| 6 | Medium | Source vetting | The plan risked treating an LLM prompt-injection flag as a security boundary or publisher credibility check. | fixed: keep excerpts untrusted and bounded; model vetting is advisory and does not authenticate sources or guarantee prompt-injection resistance. |

Plan status remains `planned`; no implementation files were changed by this audit.

## Second audit: scope and reuse (2026-12-18)

Checked the plan against `engine.js` (`buildJuryJudgeMessages()`, `JURY_LABELS`, `critiquePair()`), `debate.js` and change 78. The plan was rewritten; the first version is kept outside the repo.

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 7 | Important | Scope | One change touched 14 files, three modes, a new call type and export. Too large to review or check as one unit. | fixed: 79 is Decide + judge only; 79b (verification calls) and 79c (Refine, Critique) follow as their own plans. |
| 8 | Important | Labels | A second status vocabulary (`SOURCE_SUPPORTED` …) duplicated the judge's existing `sound/doubtful/wrong/unknown`. | fixed: keep the labels, add a `sources` field; code derives the four shown states from label + resolved IDs. |
| 9 | Important | Answerability | "Central claims" and "thresholds in config.js" were undefined, so the rule was not deterministic. | fixed: central = the top-ranked proposal's claims; contradiction heads the verdict, other gaps are caveats; no thresholds. |
| 10 | Medium | Limits | "Small limits" gave tests nothing to assert. | fixed: 5 sources, 4000 chars each, 12000 total, title 120. |
| 11 | Medium | Other modes | Entries typed before switching to Brainstorm or Delphi would be silently ignored. | fixed: disclosure shows in Decide only; entries are kept and reappear. |
| 12 | Medium | Verifier choice | `decideModel('verdict')` differs from the thinker models in every curated tier, so "record whether it matches" was mostly dead logic. | moved to 79b. |
| 13 | Low | Greek | The Greek output rule did not keep source IDs as written. | fixed: decision 7. |
| 14 | Low | Order | Change 78 is approved and uncommitted and touches the run start. | fixed: land 78 first. |
