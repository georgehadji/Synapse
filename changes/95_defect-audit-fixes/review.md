# Review: Fix four defects found by the defect audit

The findings come from the audit; each was reproduced before the fix.

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 1 | high | `modals.js` `setProvider()` | Saving a key that belongs to another provider switched the provider but lost the key, with no message. Changing the provider wiped a typed key. | fixed |
| 2 | medium | `debate.js` Back | Back dropped a Pythia run without asking while its result was being written. | fixed |
| 3 | low | `engine.js` `markdownToHtml()` | Numbered lists restarted at 1 after a paragraph or nested bullets. | fixed |
| 4 | low | `engine.js` `mdInline()` | Bold around code or a link showed `**`; a link with brackets in its URL was cut short. | fixed |

Checked: the suite passes (182 ok), lint at baseline (0 FAIL, 10 WARN), the browser checks in `plan.md` pass. Not checked: a real provider key or a real model's answer.
