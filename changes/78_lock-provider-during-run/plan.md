---
status: done   # planned | approved | done
commits: [b4d5e06]
---

# Change 78: keep the provider stable during a run

## Goal
Prevent provider settings from changing while a mode is making requests. A provider switch during an active run can send a model selected for one provider to another provider's endpoint and can misattribute the run's error or cost.

## Scope
- `modals.js`: reject provider changes while `state.run` is `debating` or `judging`; restore the provider selector and cover both direct selection and key-prefix auto-switch paths.
- `i18n.js`: add the notice in English and Greek.
- `map/architecture.md`: document that provider changes are held until the active run finishes.
- Behaviour that changes: Settings no longer switches providers during an active mode run; the current run continues with its original provider.

## How it is checked
- Trace every `setProvider()` call site, including the key-owner path, and verify each blocked switch leaves the active run untouched.
- Check the new notice and selector restoration in English and Greek.
- No tests will be added or run in this task.

## Out of scope
- Pinning or changing model, key, server address, or tier settings during an active run.
- Changing the provider policy during Socratic dialogue.

## Check results
- Call sites traced: the selector `change` handler and `setProvider()`, whose key-owner caller (`modals.js` line ~310) returns on `false`.
- `node tests/engine.test.js`: all passed (run at commit time; none added).
- Lint (app files): 0 FAIL, 11 WARN (baseline).
