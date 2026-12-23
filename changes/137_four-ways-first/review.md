# Review: The landing page opens with all four modes

Review of the working tree on 2026-12-23, before the commit. Browser: Chrome, with the headers of `vercel.json`.

| Check | Result |
|---|---|
| Each of the four links, on both pages, at 1440 and 390px | the app opens in that mode, in the page's language; a general button opens Refine; the form opens Decide with the question; no console error |
| The title | two lines from 390 to 2200px in both languages |
| 13 sizes, 300x600 to 1920x1080, both pages | nothing overflows, is clipped or is too small to touch |
| Keyboard, high contrast, no script | every link is reached with a visible ring; the four links keep their edge; the page reads whole |
| The vote and "Read the verdict" in their new place | work |
| Both suites | pass |

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 1 | Medium | `welcome.css` | The English title broke into three lines, and the accent before a Greek capital was cut | fixed: a size per language, room before the line |
| 2 | Low | the example's heading | "One mode up close: Decide" took three or four lines in Greek on phones | fixed: shorter words |
| 3 | Low | the title | In Brainstorm the model that scores may have written some of the ideas; in Refine a second model grades only on OpenRouter | accepted in the plan |
| 4 | Medium | `welcome.css`, print | The dark fields' grey text came out at 2.1:1 on paper, and with printed backgrounds the four names were black on near-black | fixed: on paper the two dark tokens take their light values; both PDFs looked at |
| 5 | Low | `welcome.css`, tablets | Four narrow tiles broke the questions into two or three lines | fixed: two by two from 600px, four in a row from 1200px |
| 6 | Low | `welcome.css` | The four links changed colour at once and faded on a press, unlike the buttons | fixed: they follow the buttons' rules |

Not checked: Safari and Firefox, a real phone, the new link cards in Messenger (they show only after a release).
