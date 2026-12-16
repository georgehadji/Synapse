---
status: done   # asked for and committed on 2026-12-16
commits: []   # the commit that added this file: git log --diff-filter=A -- changes/04_ci-engine-tests/plan.md
---

# Run the engine tests in CI

## Goal
Every push and pull request runs `node tests/engine.test.js` on GitHub, so a broken engine shows up without a local run.

## Scope
- `.github/workflows/tests.yml`: one job on `ubuntu-latest`, read-only token, `actions/checkout` pinned to a commit SHA, then the test command. Uses the runner's preinstalled Node (the tests need only `node:` built-ins).
- `tests/CONTEXT.md`: says CI runs step 1.

## How it is checked
- The test script exits 1 on any failure, so the job fails with it.
- After the push: the run for the pushed commit passes on GitHub.

## Out of scope
- The mock browser check (needs a browser; stays manual).
- A Node version matrix.
