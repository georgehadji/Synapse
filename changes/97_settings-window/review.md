# Review: a calmer Settings window

Self-review of the uncommitted change, against the plan and in the browser.

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 1 | low | `style.css`, `.settings-modal-content` | With a title that stays on top, a field focused by keyboard could stop underneath it. | fixed (`scroll-padding-top`) |
| 2 | low | `modals.js`, Clear | Clear now disappears when used, which would drop the keyboard focus. | fixed (focus goes to the key field) |

Checked: the suite and lint; signed out, code step, signed in, delete step, saved and cleared key, FreeLLMAPI with an address error; dark theme on desktop in English, light theme at 320px in Greek; at 375px every control is at least 44px, nothing overflows, and Escape returns focus to the gear.

Not checked: a real account (the signed-in state was simulated), a real phone, a screen reader.
