---
status: done   # planned | approved | done
commits: [dc90d6e]
---

# The model fields show the whole list

## Goal
The owner reported "I cannot change models" and "I don't see GPT 6+ models":
- The Model and Critic model fields suggest names through a datalist, and a datalist offers only the names that contain the field's text.
- A field holding `openai/gpt-5.6-terra` offered only that model and its `-pro` sibling, so the list looked fixed and the GPT-6 models (30 entries in OpenRouter's catalogue since change 31) never showed.

## Scope
- `modals.js` `showWholeList()`, on both model fields:
  - on focus, the field's name moves to the placeholder and the field empties, so the whole list shows;
  - on blur, an untouched field gets its name back, and a field emptied by the owner stays empty (the default, as before).
- `saveModelInput()` reads an untouched focused field as its name, so closing Settings with the cursor still in the field keeps the model.
- `map/architecture.md`: the model suggestions sentence.

## How it is checked
Tests, lint and inspect. Browser with mock values, focus and blur sent as events (the pane runs in the background):
- focus empties the field and shows the name as placeholder;
- blur restores it, and nothing is saved;
- closing while focused keeps the model;
- picking `openai/gpt-6.1-terra` saves it;
- emptying the field on purpose removes the setting.

## Out of scope
Refreshing the curated OpenRouter list and default model (`openai/gpt-5.6-terra`) for GPT-6, and hiding the catalogue's `:batch` variants (89 of 472).
