---
status: done   # planned | approved | done
commits: [225e274]
---

# Change 65: show only the modes the saved key can run

## Goal
When the key in use reaches one LLM (OpenAI, FreeLLMAPI), the user sees only the modes that work with one model:
Brainstorm and Refine. A key that reaches many LLMs (OpenRouter) shows all five modes.

## Decisions (the owner's answers)
- "Number of LLMs" means the models the active provider's key reaches, not a count of keys: Synapse uses one
  provider at a time. OpenAI = 1 (every thinker speaks through the Settings model), FreeLLMAPI = 1 (one server, its
  router picks), OpenRouter = many.
- With one LLM, Decide (one model scoring itself), Critique (needs two models) and Pythia (one model as the whole
  panel) are hidden.

## How it works
- `config.js`: each provider says how many LLMs it reaches: `llms: 1` on `openai` and `freellmapi`; `openrouter` has
  none (many). Each mode's minimum lives once, in `app.js` beside `RUNS`:
  `MODE_MIN_LLMS = { debate: 2, critique: 2, delphi: 2 }` (Brainstorm and Refine need 1).
- `app.js`: `applyModes()` hides the mode buttons (`label.mode-option`, `hidden`) whose minimum is above
  `CONFIG.PROVIDERS[getProvider()].llms ?? Infinity`. If the chosen mode is hidden, it switches to the first shown
  one (Brainstorm) through `applyMode()`. `resetApp()` and `init()` pick Decide only if it is shown, else the first
  shown mode.
- When it runs: at `init()`, on a provider switch (`setProvider()` in `modals.js`, beside `applyTier()`), and when a
  key is saved or cleared (`updateApiKeyStatus()`).
- No key saved for the active provider: all five modes are shown, as now. A first visitor sees Decide, and the run
  asks for a key as it does today. (Proposed: hiding modes before any key is saved would hide Decide from every new
  visitor, since the default provider is OpenAI.)
- No new strings. Hidden buttons are `hidden`, so keyboard and screen readers skip them too.

## Scope
- `config.js` (`llms`), `app.js` (`MODE_MIN_LLMS`, `applyModes()`, the default mode in `resetApp()`/`init()`),
  `modals.js` (two calls), `tests/engine.test.js`, `map/architecture.md` (the mode switch and Settings entries).

## How it is checked
- Tests: every provider's `llms` is 1 or absent; `MODE_MIN_LLMS` names only modes in `RUNS`; `applyModes` is called
  from `init`, `setProvider` and `updateApiKeyStatus`.
- Gates: `node tests/engine.test.js`; lint 0 FAIL (11 WARN baseline); inspect 0 FAIL (1 accepted WARN).
- Browser (no paid calls): no key → five modes; an OpenAI key → Brainstorm and Refine, Brainstorm chosen; switch to
  OpenRouter with a key → five modes; clear the key → five modes; New Inquiry with an OpenAI key keeps Brainstorm;
  a chosen Pythia hidden by a switch to OpenAI falls back to Brainstorm; English and Greek; 1440px and 390px (the
  two buttons sit on one row); no console errors.

## Out of scope
- Using several providers' keys at once (thinkers routed to different labs' own keys).
- Telling the user why modes are hidden.

## Changes during the work
- One call site instead of three: `updateApiKeyStatus()` already runs at start (Settings set-up), on a provider
  switch (`loadProviderFields()`) and after a key is saved or cleared, so `applyModes()` is called there only, as its
  first line (before the function's early return).
- `init()` needed no change: the HTML checks Decide, and the start-up `applyModes()` moves the choice when Decide
  is hidden. `resetApp()` uses `applyMode(shownModes()[0])`.

## Check results
- `node tests/engine.test.js` all passed; lint 0 FAIL, 11 WARN; inspect 0 FAIL, 1 WARN (`hero-void` at 1440px).
- Browser (mock keys, no requests): no key → five modes, Decide; an OpenAI key at page load → Brainstorm and Refine,
  Brainstorm chosen, its label and placeholder; New Inquiry keeps Brainstorm; an OpenRouter key → five modes; a
  chosen Pythia with a switch to OpenAI falls back to Brainstorm; key cleared → five modes; New Inquiry with no key
  → Decide. The Settings provider menu (OpenAI → OpenRouter → FreeLLMAPI → OpenAI) updates the buttons. Greek
  labels "Ιδέες", "Βελτίωση". 390px: the two buttons on one row. No console errors.
- Found, not fixed (out of scope): the Premium button shows on OpenAI. `applyTier()` sets `hidden`, but
  `.premium-toggle { display: flex }` overrides it. Was there before this change.
