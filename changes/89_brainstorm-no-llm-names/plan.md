---
status: done   # planned | approved | done
commits: [b39dd7c]
---

# Brainstorm: no model names on the ideas

## Why
The owner asked that Brainstorm's answers do not show which LLM proposed them.

## What
No idea card, top-ideas item, theme list entry or Copy text (`formatIdeaMapText`) names a model; the `.idea-thinker` CSS is gone. The idea keeps its `thinker` for the shortlist's one-per-voice rule and the converge prompt. The failure note ("{name} could not answer") still names the model that failed.

## Check results
Tests all passed (the Copy test also checks no idea names its model). Browser (mock): 12 cards, 3 top ideas, 0 `.idea-thinker` elements.
