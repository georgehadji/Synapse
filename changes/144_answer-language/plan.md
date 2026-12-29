---
status: approved   # planned | approved | done
commits: []
---

# Answer in the language of the question

## Goal
A question in Greek gets a Greek answer, and one in English an English answer, whatever language the menus are in. Today every prompt names the language of the menus.

Seen on 2026-12-29, on the owner's phone: a Greek question in Refine with the app in English. The answer came in English, and the grader gave it 5/10 with one flaw left, the wrong language. The model that writes is told to use English, so no round could mend it.

## How it works
Each run already takes one language at its start, and its prompts, headings, copied text, PDF and saved row all follow it. Only the way that language is chosen changes.

`questionLang(text, otherwise)` in `engine.js` decides, in code and without a model call:

1. **Greek**, when at least a third of the words are Greek. "Τι είναι το OAuth refresh token rotation;" is Greek; "What does the word λόγος mean?" is not.
2. **English**, when at least one word in six is a common English one (the, what, how, should ...).
3. **Otherwise the language of the menus, as today**: one word, a name, Greek in Latin letters ("giati to diastima..."), French or German.

A draft of it was right in 24 of 25 questions. It takes "Translate «Καλημέρα σε όλους» to English" for Greek, because more than half of its words are.

After the review (finding 1 and 4), two steps come before these: an order in the text ("Answer in Greek") decides, then the first part of the question alone, by the same counting. So a pasted text does not outvote the question before it.

## What the person sees
- The answer **and the headings inside the result** are in the language of the question. The app keeps those two together on purpose (`trVerdict()` in `i18n.js`), and the models call the proposals by the name in the heading ("Πρόταση Β").
- Menus, Settings and buttons outside the result stay as they are.
- In the chat below a result and in "Question the verdict", each reply is in the language of the person's last message; when that does not tell ("ok"), in the language of the result. Today it is the language of the menus.
- Results that are already saved do not change.

## Scope
- `engine.js`: `questionLang()`, exported.
- `debate.js`, `brainstorm.js`, `critique.js`, `refine.js`: the run's language comes from it. The notes and errors of a run follow the run.
- `api.js`: `councilSeats()` is given the language, for the names of the proposals.
- `chat.js` and `askSocrates()` in `debate.js`: the language of the reply, and its token limit.
- `delphi.js`: the same line. Its mode still exists in the code, so it must not keep the old rule.
- `map/architecture.md`: where the language of a run comes from.
- No prompt text changes, only which of its two languages is used. No new model calls.

## The Android app
Its own change (21, in `synnous-android`) after this one is pushed: it moves to this version of the shared code and calls the same function where a run starts, in the chat and in the questions on a verdict.

## How it is checked
- `tests/engine.test.js`: `questionLang()` on the 25 questions of the draft and more: capitals, no accents, code, links, only symbols, empty, very long. Each mode with a Greek question under English menus, and the other way round: every request, every heading and the saved row have the language of the question. Each test fails on today's code.
- The mock sweep in the browser, all four modes in both directions: the result, the chat, the PDF, reopening from the history. At 375 pixels and desktop width.
- With a real model, by the owner: the same Greek question in Refine with the menus in English. It is paid, so no agent starts it.

## Out of scope
- Answers in other languages. The app has words for two, and nothing changes for the rest.
- A setting for the language of the answer.
- Changing the language of a result after it was made.
