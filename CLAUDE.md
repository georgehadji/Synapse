# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Where you are

Synapse is a static single-page web app: the user describes a dilemma, picks a council of historical thinkers, and in Decide mode each thinker's model (OpenAI or OpenRouter) proposes an answer, the thinkers score each other's proposals as a jury, and a final verdict follows, with an optional Socratic dialogue with the user; in Brainstorm mode the council proposes ideas instead and the app builds an Idea Map. UI is bilingual (English/Greek). No build step, package manager, or linter: `index.html`, `style.css` and classic scripts at the repo root.

## Rules that always apply

- Never read, print or commit `api key.txt` (git-ignored; it holds a real key).
- Keep `CONFIG.API_KEY` empty in committed code (a test checks it). How keys reach the app: `map/architecture.md`, API client.
- Every fact has one home: point at it, never copy it (`map/` for what the app is, the code for its values).

## Where to go

| Task | Read first |
|---|---|
| Any change (feature, fix, refactor) | `CONTEXT.md` — the development method |
| What a part of the app is, what else moves with it | `map/CONTEXT.md` |
| Visual or layout change | `map/design.md` |
| Running the app, writing or running tests | `tests/CONTEXT.md` |
| Measuring prompt quality with a real model (paid) | `evals/CONTEXT.md` |
| Past changes, their plans and reviews | `changes/` (one folder per change) |
| Original Greek persona notes (archived) | `_archive/CONTEXT.md` |
