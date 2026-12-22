---
status: done   # planned | approved | done
commits: [430bc4b, e39b806]
---

# Chat after the answer

## Goal
When a result is ready, the user can go on talking about it on the same page, in every mode. Today only Decide goes on, and there the model asks and the user answers; the other modes offer only "New inquiry" (owner, 2026-12-22).

## What the research says
- Gemini Deep Research takes follow-up questions in the same chat and either answers at once from the research it has done, or goes back for more (blog.google, "6 tips to get the most out of Gemini Deep Research"). The costly first step is not repeated by default.
- Karpathy's llm-council does repeat it: each message runs all three stages, and only the last message is sent, so the council does not know what was said before (`backend/main.py`, `run_full_council(request.content)`). Slow, dear, and it forgets.
- Perplexity's help page on Model Council does not say what a follow-up does.
- Models do worse when a task arrives piece by piece: 39% lower on average over six tasks, in 200,000+ simulated conversations (arXiv 2505.06120, abstract). A changed question is better asked again whole than patched in a chat.
- Models give in to a user who insists: 0-57% within 5 turns, 20-97% within 25, by model and scenario (arXiv 2609.09090, abstract). So: a limit on turns, and a prompt that keeps the answer unless there is a new fact.

## Decision
One model answers in the chat, not the council. A reply is one call, against up to 8 (Decide), 5 (Critique) or 10 (Refine) for a run. The council runs again only when the user asks for it (step B).

## Step A: the chat
- Under every finished result, a box "Ask about this answer" and a send button; the questions and replies stack above it, the replies as Markdown, written out as they stream. Enter sends as on the question screen.
- What the model gets: the question, the final result as Copy gives it (`formatVerdictText()`, `formatIdeaMapText()`, `formatCritiqueText()`, `formatRefineText()`), and the chat so far. In Decide also the proposals by letter, so "why not B?" can be answered. Not the reviews or rounds.
- Prompt rules: answer the question directly; keep the result's position unless the user brings a new fact or finds a mistake, then say what changes and why; say so when it does not know; no model or person names; the safety rule.
- Model: Decide's dialogue model of the tier (Sonnet 5.6 / Opus 5.6) for every mode on OpenRouter and credits, else the Settings Model. Effort low, as in the dialogue.
- At most 10 questions; at the limit the box gives way to "New inquiry".
- Decide keeps "Question the verdict". Both can be open, each in its own sheet (changed while building: a hidden box would shut out a person who starts the dialogue and then only wants to ask); the chat's model also gets the dialogue.
- A failed request gives the text back to send again. New Inquiry asks before it drops an unsaved chat. The cost line counts each reply, as it does for the dialogue.
- Saved in the account with its question (`result.chat`), and a saved question opened from History can go on. Old rows have no chat and open as before. No SQL: the row's `result` is JSON, with a limit of 512 KB.

## Step B: ask the council again
- Beside the box, "Run again with this": it opens the question screen with the first question and the user's follow-ups put together as one text, to edit and send. No model is called until the user sends it. It is a new inquiry; the old one stays in History.

## Scope
- New `chat.js` (state, box, requests), loaded after the modes; `index.html` one chat block that moves to the active result, `style.css` (the dialogue's classes), `i18n.js` (EN, GR).
- `engine.js`: `buildFollowUpMessages()`, the saved shape, `PACK` / `UNPACK`. The mode files only say that a result is ready (`announceInquiry()`, as now).
- `history.js` (reopen, save), `app.js` (`resetApp()`, `confirmDiscard()`, usage), `privacy.html` (the chat is sent and saved), README, `map/`, `tests/mock-fetch.js`.

## How it is checked
- Tests: the messages sent (result, chat, letters, no names, the limit), a row with and without a chat saved and read back, a failed reply gives the text back, both languages.
- Browser check (mock mode): each mode in EN at 1100px and GR at 390px: ask, follow up, fail, reach the limit, reset, reopen from History; focus and what a screen reader hears.

## Out of scope
- The whole council on every message; web search; editing or branching earlier messages; suggested questions; the chat in Copy or the PDF.
