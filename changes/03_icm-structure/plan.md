---
status: done   # approved and committed on 2026-12-16
commits: []   # the commit that added this file: git log --diff-filter=A -- changes/03_icm-structure/plan.md
---

# Restructure the repo to the ICM method

## Goal
A cold agent finds where it is, where each fact lives, and how a change moves, by reading `CLAUDE.md` and at most two more files.

## Scope
- `CLAUDE.md`: reduced to a router (what Synapse is, run/test, always-on rules, routing table).
- `map/architecture.md`, `map/design.md`: the Architecture and Design sections of `CLAUDE.md`, moved unchanged; `map/CONTEXT.md` routes to them.
- `CONTEXT.md`: the development method (plan, gate, implement, review, gate, fix, commit).
- `changes/`: one folder per change, with a contract and templates. `ENGINE_PLAN.md` became `01_debate-engine/plan.md`; `02_socratic-dialogue` recorded after the fact.
- `Thinkers/` moved to `_archive/Thinkers/`; referrers updated (`personas.js` comment, change 01's plan).
- `tests/CONTEXT.md`, `_archive/CONTEXT.md`: folder contracts.

## How it is checked
- Every old path still referenced anywhere resolves (grep for `ENGINE_PLAN`, `Thinkers/`).
- `node tests/engine.test.js` passes (no code paths changed).
- Walk test: from `CLAUDE.md`, each task row reaches its answer in two reads.

## Out of scope
- Moving the app code out of the root (it is served from there).
- `AGENTS.md` (Claude Code only) and a generated change index (`ls changes/` is enough for now).
