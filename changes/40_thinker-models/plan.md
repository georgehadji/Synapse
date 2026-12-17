---
status: done      # planned | approved | done
commits: [a35437f]
---

# Change 40: each thinker speaks through its own model

## Goal
The owner asked: "A thinker from now on will correspond to a standard llm model." Each thinker has one fixed
model. In a debate, each thinker's turns come from that thinker's model, so a debate is a real exchange
between different models.

## The mapping (proposed; the owner edits it here)
One flagship model per lab where possible, picked from the curated OpenRouter list (changes 34-39). The
reason is a light fit, not a claim about the model.

| Thinker | Model | Why this one |
|---|---|---|
| Socrates | `anthropic/claude-opus-5.5` | careful, question-led reasoning |
| Marcus Aurelius | `anthropic/claude-sonnet-5.5` | steady, measured voice |
| Aristotle | `google/gemini-4-hydrogen` | encyclopedic breadth |
| Alan Turing | `google/gemini-4-neon` | DeepMind, London |
| David Deutsch | `openai/gpt-6.3-astra` | frontier model for a frontier explainer |
| Steve Jobs | `openai/gpt-6.1-terra` | the app's default model; product focus |
| Isaac Newton | `deepseek/deepseek-v4-pro` | maths and rigorous reasoning |
| Richard Feynman | `x-ai/grok-4.7` | playful, irreverent |
| Elon Musk | `x-ai/grok-4.6` | his own lab |
| Marie Curie | `mistralai/mistral-large-4-0` | Paris lab |
| Hannah Arendt | `mistralai/mistral-medium-3-5` | European lab |
| Leonardo da Vinci | `meta/muse-spark-1.3` | "Muse" line; the polymath |
| Artemisia Gentileschi | `meta/muse-ember-1.1` | "Muse" line; the painter |
| Nelson Mandela | `meta-llama/llama-4-maverick` | open weights, open to all |
| Carl Jung | `moonshotai/kimi-k3.1-pro` | long, deep context |
| Confucius | `qwen/qwen4-max` | Chinese lab |
| Sun Tzu | `z-ai/glm-5.4` | Chinese lab |
| Laozi | `minimax/minimax-m4` | Chinese lab |
| Hypatia | `xiaomi/mimo-v2.6-pro` | maths reasoning |
| Charlie Munger | `cohere/command-a-plus` | business pragmatism |
| Nassim Taleb | `nousresearch/hermes-4-405b` | contrarian, lightly filtered |
| Naval Ravikant | `thinkingmachines/inkling` | founder-built lab |
| Ada Lovelace | `nvidia/nemotron-3-ultra-550b-a55b` | the engine makers |
| Buckminster Fuller | `sakana/fugu-ultra` | nature-inspired systems lab |
| Daniel Kahneman | `stepfun/step-5` | no strong fit; owner may change |

## Scope
- `roster.js`: a `model` field on each thinker (its only home). A test checks every thinker has one, and that
  each id is on `CONFIG.PROVIDERS.openrouter.models`.
- `debate.js`: on OpenRouter, the debate always runs turn by turn (`perTurnDebate`), and each turn passes
  `model: thinker.model` to `openaiStream()`. The "Deeper debate" setting then matters only for the other
  providers.
- Verdict and Socratic dialogue: stay on the Model chosen in Settings (the judge is not a council member).
- Brainstorm: each thinker's idea request uses its own model (same rule, OpenRouter only).
- Critique: proposer and critic use their thinkers' models instead of Model/Critic model on OpenRouter.
  `critiquePair()` still refuses a pair from the same lab (Musk with Feynman: both xAI).
- Thinker card: shows its model's short name.
- OpenAI and FreeLLMAPI providers: unchanged (one model for everyone); they cannot reach other labs.
- `map/architecture.md`: `THINKERS`, Debate, Brainstorm and Critique entries.

## Cost and risk
- A debate becomes 3 × n requests (9-15) instead of 1. Slower and dearer; prices vary by model.
- Some models write weaker Greek; a Greek debate may read unevenly.
- No live-provider test without a spend cap from the owner. Checks run on mock fetch.

## How it is checked
- Tests: every thinker has a model on the curated list; per-turn requests carry the speaker's model.
- Browser check (mock mode): a 3-thinker debate sends three different `model` values.

## Out of scope
- Choosing a model per thinker in Settings (the mapping is fixed in `roster.js`).
- Changing the OpenAI or FreeLLMAPI flows.
