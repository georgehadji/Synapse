# Review: One home per fact (SSOT)

Review of the working tree before commit a9cf842, against `plan.md`. Outcome is filled in after the fixes: `fixed`, `skipped` (with the reason) or `no_change_needed`.

Checks run: `node tests/engine.test.js` (all passed, five new tests); `node evals/socratic/run.js --dry-run` (builds every request, worst case still 270 calls); mock browser check: every `data-i18n` element filled in EN and GR (none empty, placeholders included), both author links from `CONFIG.AUTHOR`, a debate and verdict ran with the same request fields as before (`model`, `messages`, token and reasoning params, `response_format` on the verdict, stream fields), the PDF document loaded `logo.svg` by URL (150px wide) before printing and showed the author link, the Deeper debate and provider switches stored and cleared the same localStorage keys. The PDF was checked in an iframe, since the preview pane blocks pop-ups.

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 1 | nit | `engine.js` | The plan named `SynapseEngine.providerExtras()`; the code has `providerHeaders()`, because the one body field (`usage.include`) went into `requestBody()` with the rest of the body. Same split of work, one name fewer | no_change_needed: accepted; `map/architecture.md` names `providerHeaders()` |
| 2 | nit | `index.html` | Labels have no text until `init()` runs `setLanguage()`, so with scripts off the page shows empty labels instead of English ones. The app needs scripts for everything, and the scripts load synchronously before first use, so no flash was visible | skipped: accepted, the app needs scripts to do anything |
| 3 | pre_existing | `index.html` About box | "A project by" is English in the Greek UI; it never had a translation key (the dead `aboutSignature` attribute did nothing) | fixed: `about_signature` ("A project by" / "Ένα έργο του") in a `<span data-i18n>`; checked in EN and GR |
| 4 | nit | `logo.svg` | The accent colours are still written twice (`logo.svg` and `style.css`), because an `<img>` cannot read CSS variables. The new test turns a silent drift into a failing test; a true single home would need the logo inline in `index.html` | skipped: accepted, the test pins the copy |
| 5 | nit | not verified | No real browser pop-up or real provider call was used: the PDF ran in an iframe, the requests went to the mock | skipped: accepted, no pop-up or paid call in this check |

## Code review after commit a9cf842

`/code-review` of `a9cf842`; fixes in the next commit.

| # | Severity | Finding | Outcome |
|---|---|---|---|
| 1 | important | The PDF logo, now loaded by URL, might be refused when the app runs from `file://` | no_change_needed: checked in headless Chrome from a `file://` page: an `about:blank` iframe and an `about:blank` pop-up both loaded `logo.svg` (150px) |
| 2 | pre_existing | The PDF print dialog could open twice (DOMContentLoaded listener plus the readyState fallback) | fixed: exactly one of the two runs; mock check counted one `print()` with the logo loaded |
| 3 | nit | Author links are empty until `init()` runs | skipped: keeping the link in the markup would bring the copy back; the app needs scripts anyway (finding 2 above) |
| 4 | nit | The empty-element test checked only the first of identical tags | fixed: uses each match's own position |
| 5 | nit | `api.js` computed the page origin for OpenAI too | fixed: only for OpenRouter |
