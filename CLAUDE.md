# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Where you are

Synapse is a static single-page web app: the user describes a dilemma, picks 3–5 historical thinkers ("Council"), and the app has a model (OpenAI or OpenRouter) generate a debate between them, a final verdict, and an optional Socratic dialogue with the user; in Brainstorm mode the council proposes ideas instead and the app builds an Idea Map. UI is bilingual (English/Greek). No build step, package manager, or linter: `index.html`, `style.css` and classic scripts at the repo root.

## Run and test

```bash
python -m http.server 8000      # then open http://localhost:8000
node tests/engine.test.js       # pure-logic tests (engine.js)
```

Browser checks without a key: inject `tests/mock-fetch.js` (see `tests/CONTEXT.md`).

## Rules that always apply

- Two providers, OpenAI (default) and OpenRouter, are defined in `CONFIG.PROVIDERS`; Settings picks one (`localStorage['synapse_provider']`). `getApiKey()` reads the provider's own key (`synapse_api_key` for OpenAI, `synapse_openrouter_key` for OpenRouter, set via the Settings modal), then `CONFIG.API_KEY` for OpenAI only. For development, `?api_key=...` in the URL is copied into localStorage on load if none is stored (an `sk-or-` key as the OpenRouter key), only on `file://` or localhost, and is always removed from the address bar. Keep `CONFIG.API_KEY` empty in committed code; `api key.txt` is git-ignored. The model comes from `getModel()`: the provider's stored model (the Settings Model field; empty means default), then the provider's `model`.
- Never read, print or commit `api key.txt`.

## Where to go

| Task | Read first |
|---|---|
| Any change (feature, fix, refactor) | `CONTEXT.md` — the development method |
| What a part of the app is, what else moves with it | `map/CONTEXT.md` |
| Visual or layout change | `map/design.md` |
| Writing or running tests | `tests/CONTEXT.md` |
| Measuring prompt quality with a real model (paid) | `evals/CONTEXT.md` |
| Past changes, their plans and reviews | `changes/` (one folder per change) |
| Original Greek persona notes (archived) | `_archive/CONTEXT.md` |
