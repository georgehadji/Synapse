---
status: done      # planned | approved | done
commits: [8b7367b]
---

# Do not show which LLM model is speaking

## Goal
Nowhere in a run does the user see a model's name (Sonnet 5.5, Gemini 4 Carbon, GPT-6.2 Sol, …). The three council seats are called "Model A", "Model B", "Model C" (Greek "Μοντέλο Α", "Μοντέλο Β", "Μοντέλο Γ") in every mode, in Copy and in the PDF.

## Scope
- Files touched, and why each:
  - `api.js`: `councilSeats()` gives every seat the neutral name (`name` and `label`) on every provider; `model` stays for the API call. This is the one home of a seat's name, so the seat strip, Decide's proposals and jury, Critique, Refine, Pythia, the Brainstorm failure note, Copy and the PDF all follow without their own change.
  - `i18n.js`: one key `seat_name` ("Model {letter}" / "Μοντέλο {letter}"), with the Greek letters Α, Β, Γ.
  - `tests/engine.test.js`: the council-seat tests expect the neutral names.
  - `map/architecture.md`: the council paragraph says seats are shown by letter, never by model.
- Behaviour that changes:
  - The seat strip discs show A, B, C (or Α, Β, Γ).
  - The judge prompts get the neutral names too, so a verdict that quotes a speaker quotes "Model B", not a model name.
  - The note "{name} could not answer" names the seat ("Model B could not answer"), not the model.
  - Other providers: "Panelist A · gpt-…" in Pythia becomes "Model A".

## How it is checked
- Tests: the whole suite, with the seat tests updated.
- Browser (mock): Decide, Brainstorm, Critique, Refine and Pythia in EN and GR; no model name in the page text (search the page for each `TIER_MODELS` name), Copy text and the PDF HTML.
- Lint and inspect at baseline.

## Out of scope
- Settings: the Model fields the user fills in and the tier choice stay as they are.
- `TIER_MODELS` names stay in `config.js` (code only).
- The run cost line names the provider (OpenRouter, OpenAI), not a model: unchanged.

## Changes during the work
- Latin letters A, B, C in both languages ("Μοντέλο A"), not Α, Β, Γ: the jury and Pythia already letter the seats A, B, C (`DELPHI_LETTERS`), so a Greek Γ would not match proposal C.
- Critique and Refine have their own seats (`critiqueSeats()`, `refineSeat()`), named by the model's short id; they now read "Model A" and "Model B" (Refine: "Model A") through the same `seat_name` key.
- A seat carries `letter`; the seat strip's disc shows it (it showed the name's first character, which would now be "M" on all three).

## Check results
- Tests all passed; lint 0 FAIL, 10 WARN and inspect 0 FAIL, 2 WARN (both baseline).
- Browser (mock, Standard tier): all five modes in EN and Decide, Critique, Refine and Pythia in GR ran to the end. No model name or id appeared on the page outside the mock's own reply text (which quotes the model id it was asked as). Seat strip: discs A, B, C, names "Μοντέλο A/B/C".
- Not checked: the PDF and Copy text by eye (both read the same seat names), Brainstorm in Greek, a real (non-mock) run.
