---
status: done
commits: [22fff2a, 9003be6]
---

# Socratic dialogue after the verdict

Recorded after the fact: this change was planned in chat before the change records existed.

## Goal
After the verdict, Socrates questions the user, one question per reply and never his own answer, until the user reaches a conclusion of their own.

## Scope
- `engine.js`: `buildSocraticMessages()`, `SOCRATIC_SCHEMA`, `parseSocraticReply()`, `socraticTurn()`, `SOCRATIC_MAX_ANSWERS`.
- `app.js`: "Question it with Socrates" button, dialogue state (`state.socratic`), requests, reset and leave confirmations.
- `index.html`, `style.css`, `i18n.js`: dialogue box, answer form, EN and GR strings.
- `personas.js`: comment on Socrates (the method comes from Reasoner's `SocraticFlow`).
- `tests/engine.test.js`, `tests/mock-fetch.js`: prompt, parser and turn tests; mock modes `socraticnoclose`, `socraticcutonce`.

## How it is checked
- `node tests/engine.test.js`.
- Mock browser check: full dialogue to a conclusion, the answer limit, a cut-off reply, a failed request, reset mid-request, language switch, mobile layout.

## Out of scope
- The dialogue in Copy or the PDF export.
- A test with a real model.
