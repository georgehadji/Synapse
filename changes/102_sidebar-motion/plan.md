---
status: done   # planned | approved | done
commits: [f787f19]
---

# The sidebar and drawer move as one thing with the hand

## Goal
Opening, closing and choosing in the saved questions feels immediate and continuous: the panel comes from its edge and goes back to it, the page moves with it, every press answers at once, and on a phone the drawer can be pushed away with a finger.

## What is wrong now
Measured in mock mode at 375 and 1440px, or read in the code.

| # | Now | Effect |
|---|---|---|
| 1 | The drawer has no first frame (`@starting-style`), so it only fades in. It leaves with a 16px slide | It arrives one way and leaves another |
| 2 | The whole drawer fades, so for a moment the page's text shows through the panel's | Two texts on top of each other |
| 3 | The rail appears in one frame and the page jumps 136px (1440px wide) | The reader loses the place |
| 4 | The button that opens the rail moves 136px with the page, and the × is somewhere else | Open and close are never under the pointer twice |
| 5 | Rows, × and the mode buttons are not in the press rule | A tap shows nothing until something else happens |
| 6 | While a saved question is read from the account, its row looks as before | On a slow connection the tap seems lost |
| 7 | The drawer cannot be dragged | The usual way to put a drawer away does nothing |

## Step A: motion, place and press
- `index.html`: the panel's close button goes to the start of its title row and takes the icon of the button that opens it, so on both sizes one place opens and closes. Its name stays "Close".
- `style.css`:
  - Drawer: an opaque panel travels its full width from the edge and back by the same path; only the dimming behind it fades (the dialog's own ground, since the dialog is the full-screen frame).
  - Rail: the same travel, with `@starting-style` and `allow-discrete`, as the dialogs do.
  - The opening button is at the window's edge on a wide screen, where the panel's button will be.
  - Rows, × and mode buttons join the press rule; a row is tinted while pressed and while it is being read (`aria-busy`).
  - Reduced motion: no travel, a short fade. Tokens `--dur-screen` and `--ease-out`; no new ones.
- `sidebar.js`, `renderSidebar()`: when the rail opens or closes on a press, the page takes its new place at once and an additive animation (`composite: 'add'`) carries it there. A second press half-way adds to the first, so it turns round without a jump. Nothing moves on load or when the window crosses 1080px.
- `history.js`, `openSaved()`: sets and clears `aria-busy`.

## Step B: pushing the drawer away
- New `drag.js`, two parts:
  - pure functions, tested without a page: the resting point of a flick (exponential decay), the resistance past the edge, the position of a spring at a time from a starting speed;
  - `makeDrawerDraggable()`, pointer events on the panel, for touch and pen only.
- It starts after 10px, and only if the movement is more sideways than up or down (`touch-action: pan-y` leaves scrolling to the browser). Not from the search field.
- The panel follows the finger 1:1 from where it was held, the dimming with it. Past the open position it resists.
- On release the flick decides: it closes if its resting point is past half the panel, else it returns. The spring starts at the finger's speed, and can be caught again on its way.
- A drag never opens the row it began on. Escape, the button and a tap beside the drawer work as before.
- Reduced motion: it follows the finger and settles at once, without a spring.

## How it is checked
- Tests: the three pure functions (a slow release returns, a flick closes, the spring starts at the given speed and ends at rest); script order; the state tests of change 101 still pass with the animation present and absent.
- Browser, mock mode, 320, 375, 1024 and 1440px, both themes: open, close, press twice quickly, cross 1080px while open, long list scrolled and then dragged, drag released half-way, drag started on a row and on the search field, reduced motion, keyboard only.
- By the owner: a real phone, since how a drag feels cannot be judged with a mouse.

## Out of scope
- Opening the drawer with a swipe from the edge: iPhones use that swipe to go back.
- Glass and gradients behind the title: `map/design.md` rules them out.
- Undo in place of "Delete this?": the row would have to stay in the account for a while after Delete, which is a decision of its own.
