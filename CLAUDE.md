# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Where you are

Synnous is a static single-page web app: the user asks a question and AI models take it up, in one of the menu's modes: Critique (two models improve an answer in turn), Refine (one answers and revises, a second grades), Brainstorm (a council of three proposes ideas and the app builds an Idea Map) or Decide (the council proposes, scores each other as a jury and gives a verdict). The providers, the other modes and the rest: `map/architecture.md`. UI is bilingual (English/Greek). No build step, package manager, or linter: `index.html`, `style.css` and classic scripts at the repo root.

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
| Deciding what the app should do or say | `map/product.md` |
| Keys, accounts, payments, stored data, or a security review | `map/security.md` |
| Checking that a change works | the `verify` skill (`.claude/skills/verify/`) |
| Running the app, writing or running tests | `tests/CONTEXT.md` |
| Measuring prompt quality with a real model (paid) | `evals/CONTEXT.md` |
| Past changes, their plans and reviews | `changes/` (one folder per change) |
| Original Greek persona notes (archived) | `_archive/CONTEXT.md` |
