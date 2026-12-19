---
status: done       # planned | approved | done
commits: [d550ed0]
---

# Name each seat after the thinker whose method fits its job

## Goal
Where the app now shows "Model A/B/C" (change 91), it shows a thinker whose known way of working matches what that seat does in that mode. The model behind a seat is still never shown.

## The cast (research)
Rules used: one method per seat that the person is known for and that matches the seat's job; the three seats of a council differ in method, so they do not all reason alike; only people who are no longer alive (an AI's words are never put in a living person's mouth); a well-documented method, not fame alone; women included where the fit is as strong.

| Mode | Seat (its job) | Thinker | Why this person fits the job |
|---|---|---|---|
| Decide | A: proposes, then critiques | Aristotle | Practical wisdom (phronesis): weigh ends and means for this case, find the mean between two errors. |
| Decide | B: proposes, then critiques | Hannah Arendt | Judgment as its own faculty: think from the standpoint of those affected, look at consequences for others, not rules. |
| Decide | C: proposes, then critiques | Daniel Kahneman (1934-2024) | The outside view, base rates, the pre-mortem: what usually happens to plans like this and why they fail. |
| Decide | Socratic dialogue | Socrates | Unchanged (`SOCRATES` in `personas.js`). |
| Brainstorm | A, B, C: four ideas each | Leonardo da Vinci, Ada Lovelace, Richard Feynman | Leonardo: ideas from other fields and from nature; Lovelace: "poetical science", what a thing could do beyond its first use; Feynman: play from first principles, try the odd version. |
| Critique | answers first | Charles Darwin | The Origin's method: give the answer with its evidence, then face the difficulties against it (owner's choice, replacing Thomas Aquinas). |
| Critique | reviews first | Karl Popper | Falsification: look for the case that would prove the answer wrong. |
| Refine | answers, grades itself, revises | Benjamin Franklin | Graded himself weekly against his 13 virtues and taught himself to write by rewriting essays and comparing them with the original. |
| Pythia | A, B, C: estimate, then revise | Enrico Fermi, Thomas Bayes, Florence Nightingale | Fermi: break a number into factors you can guess; Bayes: update the estimate by the new evidence each round; Nightingale: count, compare with the record. |
| Pythia | the panel's answer | "The panel" | Unchanged. |

Not shown by name, so not cast: the jury's judge, the verdict, the Idea Map and its development, Pythia's round summary and result. Brainstorm idea cards stay unnamed (change 89); its names show only in the seat strip and the "could not answer" note.

## Scope
- Files touched, and why each:
  - `personas.js`: one cast entry per thinker (`id`, `name` EN and GR, `era`, `field`, `lens`: one sentence of method), next to `SOCRATES`; the one home of the cast.
  - `config.js`: `CAST`: per mode, the ids of its seats in seat order (`debate`, `brainstorm`, `critique`, `refine`, `delphi`).
  - `api.js` `councilSeats(mode)`, `critique.js` `critiqueSeats()`, `refine.js` `refineSeat()`: the seat's `name` (and `label`) from the cast in the current language; `letter` and `model` unchanged. `seat_name` in `i18n.js` goes.
  - `engine.js`: each seat's own prompt gets one line, "Approach the question the way <name> did: <lens>", built by the existing `castBlock()`; no role-play, no voice, `SAFETY_RULE` stays. The jury still sees letters, never names.
  - `tests/engine.test.js`: seats per mode carry their cast names; every cast entry has a death year in `era` (no living person); the lens line is in each seat's prompt.
  - `map/architecture.md`: the council paragraph (names from `CAST`, the lens line).
- Behaviour that changes: seat strip, jury cards, Critique pair, Refine, Pythia cards, Copy and the PDF name the thinker; the discs keep the letter.

## How it is checked
- Tests: the whole suite with the new cases.
- Browser (mock): all five modes in EN and GR; names right per mode, no model name anywhere, the lens line in each request (mock log).
- Lint and inspect at baseline.

## Open questions for the owner
1. Label only, or label plus the one-line lens in the prompt? Recommended: the lens. A name with no effect on the answer would be a costume.
2. A real person's name above text an AI wrote: add back one short line under results ("AI models answering in the manner of these thinkers"), which change 86 removed? Recommended: yes, one line, muted.
3. Living people stay out (recommended), even where one fits well (for example Philip Tetlock for Pythia).

## Out of scope
Which model sits in a seat, the number of seats, Brainstorm card names, the Settings screen.

## Owner's decisions (2026-12-19)
- Thomas Aquinas replaced: the seat that answers first in Critique is Charles Darwin (in the Origin he gives his answer, then a chapter on the difficulties against it, before the critic, Popper, looks for its refutation).
- Name only: no lens line in any prompt. `personas.js` and `engine.js` are unchanged.
- A short muted line under the results: `cast_note`.
- Living people stay out.

## Changes during the work
- The cast lives in `CONFIG.CAST` (`config.js`), not `personas.js`: with name only it is display data, and `personas.js` exports only `SOCRATES`.
- `councilSeats(mode, provider)` takes the mode; `castName(mode, i, lang)` in `api.js` is the one reader. `seat_name` is gone.
- `cast_note` sits above the cost line, from `runCostLine(lang, castNote = true)`; Brainstorm passes `false` (its ideas carry no name, change 89).
- The jury's judge sees the thinkers' names where it saw "Model A/B/C" (as speaker labels only).

## Check results
- Tests all passed (a new one: every mode's seats named in EN and GR, every person has died, no name twice); lint 0 FAIL, 10 WARN; inspect 0 FAIL, 2 WARN.
- Browser (mock): all five modes in EN and GR ran to the end. Decide, Critique, Refine and Pythia show every cast name of the mode and the note; Brainstorm shows neither; no model name and no "Model A/B/C" anywhere.
- Not checked: the PDF (it reads the same names), a real run.
