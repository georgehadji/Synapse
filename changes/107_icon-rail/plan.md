---
status: done   # planned | approved | done
commits: [101dee6]
---

# An icon rail while the sidebar is closed

## Goal
On a wide window, a closed sidebar leaves a narrow column of icons, so the common actions stay one press away.

## What the research says
- **ChatGPT, Perplexity and Gemini** (the owner's screenshots): a narrow column with a thin edge; the logo at the top; the new-conversation action first and marked; four to six icons for search, history and libraries; the account at the bottom. No visible words.
- **Nielsen Norman Group** ([Icon Usability](https://www.nngroup.com/articles/icon-usability/)): most icons are ambiguous and need a visible text label; a label shown only on hover costs effort and fails on touch.
- **What follows:** an icon-only rail is acceptable here only if it holds few, well-known icons, each with a name on hover and on keyboard focus and an accessible name, and the full sidebar with words stays one press away.

## Approach
Top to bottom:

| Icon | Does |
|---|---|
| Sidebar (today's button, same place) | opens the sidebar |
| Logo | home |
| Pencil (marked) | New Inquiry |
| Magnifier | opens the sidebar with the cursor in search |
| Sun / moon, at the bottom | switches the theme |
| Account, at the bottom | opens Settings |

- Left out: the four mode filters (they filter the list, which the rail does not show), EN/GR and About. They stay in the sidebar.
- No history icon: the owner dropped it after the build, since it did what the sidebar button does.
- The magnifier shows only when the sidebar has something to search or list (signed in).
- From 840px wide. Above 1080px the icons open the sidebar beside the page; from 840px to 1080px they open the drawer. Narrower screens keep today's single button: a rail would take reading width.
- The rail's buttons press the existing ones, so no action is written twice.
- Names: a small CSS label from each button's `aria-label`, which is already translated. No new script and no library.

## Files and areas
`index.html` (the rail), `sidebar.js` (when it shows, what its buttons press), `style.css` (rail, labels, the page's left space, print), `i18n.js` (names not there yet), `tests/engine.test.js`, `map/design.md` (the "No bar over the page" and sidebar rules), `map/architecture.md`.

## Checks
- Tests: every rail button has an accessible name in both languages and a target that exists.
- Browser with the mock at 390, 900 and 1280px, light and dark, both languages: rail shown or hidden at the right widths, each icon does its action, keyboard focus and labels visible, nothing covered, no sideways scroll, reduced motion.

## Out of scope
Pinning or reordering icons, a second rail on the right, changes to the open sidebar.

## Open question
Words under the icons (a wider rail, about 80px) instead of labels on hover. It follows the research more closely and looks less like the screenshots. The plan assumes icons only.
