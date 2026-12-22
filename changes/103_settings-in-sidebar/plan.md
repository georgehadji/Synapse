---
status: done   # planned | approved | done
commits: [f787f19]
---

# Settings and the rest of the header move into the sidebar

## Goal
Everything that is not the question or the answer lives in one place, the sidebar, as in ChatGPT, Claude, Gemini and Perplexity. The page itself keeps only the work.

## What the four sites do
From the owner's screenshots of 22 December 2026 (wide screens, dark), and the help pages named below. The menus behind the account rows were not opened, and their phone drawers were not seen.

| | ChatGPT | Claude | Gemini | Perplexity (signed out) |
|---|---|---|---|---|
| Top row | name, search, close | close, name | name, search, close | name, search, close |
| First action | New chat | New | New chat | New session |
| Middle, scrolls | pinned, projects, chats | recents | notebooks, chats | projects, sessions |
| Foot, always in view | person, name, plan | person, name, plan (opens a menu) | person, name, plan, **gear** | person, **Sign in**, plans |
| Bar over the page | none | none | none | none |

- Claude: the menu of the initials or name in the lower left corner holds Help (support.claude.com, "How to get support").
- Gemini for teams: the avatar in the navigation panel opens the account menu, with Theme in it; Settings is in the same panel (docs.cloud.google.com, "Configure settings and preferences").
- ChatGPT: the profile in the bottom left corner opens a menu with Settings (a third-party guide; not an official page).

Common to all: the foot does not scroll, the person is at its start, Settings is one or two presses from there, and the sidebar exists for signed-out people too.

## What fits here
Synnous has five small things in its header: EN/GR, theme, Settings (which already begins with Account), About and the logo. That is too few for a menu, which would only add a press. Gemini's visible gear is the closest model.

```
┌──────────────────────────┐
│ [▯]  Synnous             │  close, name (step B; History until then)
│ [ New Inquiry          ] │
│ [ Search               ] │
│  Decide Brainstorm ...   │
│  Today                   │
│   question            ×  │  scrolls
│   ...                    │
├──────────────────────────┤
│  EN | GR      ☾    About │  the foot, always in view
│  (o) name@mail.com    ⚙  │  one button: opens Settings
└──────────────────────────┘
   signed out: (o) Sign in ⚙
```

## Step A: the foot
- `index.html`: the four controls move, with their ids and code, from the header to a foot in `#history-panel`. The list gets its own scrolling box, so the foot stays in view. The account button shows the address, or "Sign in"; with accounts off, "Settings".
- `sidebar.js`: the sidebar is there for everyone. `signedInId()` decides only what the middle shows: the questions, or one line saying that signing in keeps them. The button in the header is always there.
- First visit on a wide screen: **open**, since Settings now lives there and a new person must add a key; after that as it was left. On a narrow screen it still starts closed.
- From the drawer, Settings and About close it first, and closing them gives the focus back to the button that opens the drawer.
- "Add your API key in Settings" gets a Settings button of its own, so nobody has to look for it. The same for the other errors that name Settings.
- `history.js`, `modals.js`, `app.js`: the address in the account button; the person mark in the header goes.
- `map/`: the sidebar, header and touch-target entries; the 320px rule for the header is no longer needed (the logo comes back on small phones).

## Step B: the name, and no bar
- The logo and name go to the top of the panel in place of the title "History" (for screen readers the panel is now called Menu, since it holds more than the history). Pressing it goes home, as now.
- The header has no ground and no border: with the sidebar closed it is the opening button and the name at the window's edge; with the rail open it is empty and takes no room.
- The tagline goes: About already has the mission. Alternative: under the logo of the question screen.

## How it is checked
- Tests: every control keeps its id and one place in the page; the panel for signed in, signed out and accounts off; open on a first wide visit, closed on a narrow one; a remembered choice wins; the focus after Settings; strings in both languages.
- Browser, mock mode, 320, 375, 1024 and 1440px, both themes and languages: each control from the rail and from the drawer; a first visit without a key, from the error to the saved key; a short screen (640px high) with the foot in view; sign in and out; print.

## Known effect
On a phone, or with the sidebar closed, language, theme, Settings and About are one press further away than today. All four sites accept the same cost.

## Out of scope
A menu behind the account button; a strip of icons when the rail is closed; pinned questions, projects and folders; new settings.
