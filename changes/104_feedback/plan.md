---
status: done   # planned | approved | done
commits: [0ae4361]
---

# Delete with undo, a list that does not jump, messages that wait

## Goal
Three moments where the app answers a press badly: deleting a question interrupts with the browser's own box, the list of questions arrives with a jump, and a message that asks for something leaves before it can be done.

## Step A: delete with undo
Today: × asks through `confirm()`, "This cannot be undone", then the row goes.

- Press ×: the row turns at once, in its own place, into "Deleted" with an **Undo** button. The focus goes to Undo. No box, nothing elsewhere on the screen.
- After 6 seconds the row closes up and the question is deleted from the account. The time stands still while the pointer or the focus is on the row, so nobody has to hurry (WCAG 2.2.1). Undo puts the row back as it was.
- `history.js`: `deleteSaved()` splits in two, the promise on screen and the delete itself. Questions waiting to be deleted are kept in one map, so a new search or a list read again shows them in the same state. Several can wait at once.
- The delete waits for a save of the same question that is on its way, as Delete all does. If it fails, the row comes back with "Not deleted".
- Leaving the page or signing out deletes at once what is waiting. A browser that is closed may drop that last request: then the question is still there on the next visit.

**Why wait instead of deleting at once and putting it back on Undo:** a put-back can fail (no connection, saving turned off), and then the question is lost. With the wait, the worst case is that a question is still there. No change to the database.

"Delete all history", "Clear the key" and leaving a run keep their question: they lose more than one thing, or something paid for.

## Step B: a list that does not jump
Today: "Loading…", then all rows at once.

- The first time the list is read, four empty rows in the size of real ones (two quiet bars each, `--raised`), so what arrives takes their place.
- Only after 200ms: a quick answer shows no flash.
- They breathe slowly in opacity; still with reduced motion. No moving shine: `map/design.md` has no gradients.
- "Loading…" stays for screen readers. A new search keeps the old rows until the answer is here, as now.

## Step C: messages that wait
Today every message leaves after 4 seconds and cannot be closed or pressed.

- Critique without two fitting models: the message goes **under the chat box**, where the press was, with a **Settings** button (the same as in the error box, change 103). It stays until the mode, the model or the question changes. Since the chat box is now placed by its top, nothing moves.
- The other messages keep their place at the foot of the window, but those that report a problem stay until closed with × or replaced by a newer one. Only the note that an answer was cut short during a run still leaves by itself, since it asks for nothing.
- `app.js`: `showNotice()` gets the × and one message at a time; `critique.js` writes to the new line.

## Motion
Only from the scale in `style.css` (`--dur-fast`, `--dur-base`, `--ease-out`). The row closes in `--dur-base`; with reduced motion it is gone at once.

## How it is checked
- Tests: Undo in time and too late; two deletes at once; a list read again meanwhile; a failed delete; the open question deleted and undone; leaving the page; no placeholder for a quick answer; which messages stay; strings in both languages.
- Browser, mock mode, 320 to 1440px, both themes: with the mouse, with made-up touches and with the keyboard only; reduced motion.

## Known effect
A question goes 6 seconds after the press, not at once. If the browser is closed in that time, it may still be there.

## Out of scope
A bin with deleted questions; undo for Delete all; other loading states.
