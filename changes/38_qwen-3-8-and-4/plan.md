---
status: done       # planned | approved | done
commits: [e20381b]
---

# Qwen 3.8 and 4 only

## Goal
The owner asked: "qwen models: only use qwen 3.8 and 4".

## Scope
`config.js`, OpenRouter: the Qwen entries are `qwen/qwen4-max`, `qwen/qwen4-35b-a3b`, `qwen/qwen3.8-max-0902`, `qwen/qwen3.8-flash` and `qwen/qwen3.8-27b`; the 15 Qwen 3.7, 3.6, 3.5 and 3 entries are removed.

## How it is checked
Tests and lint.

## Out of scope
The catalogue's tail, which still offers older Qwen models below the curated names (as in changes 34 to 37).
