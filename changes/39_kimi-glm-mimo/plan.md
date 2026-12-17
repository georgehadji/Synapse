---
status: done       # planned | approved | done
commits: [e20381b]
---
# Change 39: Kimi 3.1, GLM above 5.2, MiMo 2.6 only

The owner asked: "moonshot kimi: only varsion 3.1", "only glm > 5.2", "xiaomi mimo only versions 2.6".

- `config.js`, OpenRouter curated list:
  - Kimi: keep `moonshotai/kimi-k3.1-pro`. Remove `kimi-k3`, `kimi-k2.6`, `kimi-k2.5`.
  - GLM: keep `glm-5.4`, `glm-5.3`, `glm-5.3-flash`. Remove `glm-5.2` (5.2 is not above 5.2).
  - MiMo: both entries (`mimo-v2.6-pro`, `mimo-v2.6-flash`) are already 2.6. Only a comment is added.
- All kept ids are in OpenRouter's live catalogue (checked 2026-12-17).
- Older models still appear in the catalogue tail of the model field, as for changes 34-38.
