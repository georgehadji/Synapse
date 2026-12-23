# Review: Security, safety and link cards, completed

Review of the working tree on 2026-12-23, before the commit. Browser: Chrome, with the headers of `vercel.json` and mock models.

| Check | Result |
|---|---|
| The five pages, scrolled to the end | no policy error, fonts and pictures load |
| Decide, Refine, Critique, Brainstorm, a chat follow-up | results shown, no policy error, no request to another site |
| The verdict's chart | Chart.js 4.4.0 from `vendor/`, accepted by its hash |
| The PDF window | written through its policy; its foot says that AI wrote it and can be wrong |
| The sign-in library through the policy | loads |
| A plain string as markup, another script, another policy | refused by the browser |
| Both suites | pass |

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 1 | Low | `README.md`, foot of the pages | The maker's link says `utm_source=tourkikanea`, here and in `CONFIG.CREDIT`: visits from Synnous count as another site's | fixed: `utm_source=synnous`, in `CONFIG.CREDIT` and on both landing pages |
| 2 | Medium | `engine.js` | The new safety lines change prompts; what the models do with them is not measured | open: a paid eval, with its own yes |

Also in this change, asked for on the same day: the landing pages' foot carries the app's own credit line.

Not checked: Safari and Firefox (without Trusted Types the same code runs, unenforced), the live headers until the push, that privacy@polytonik.co receives mail.
