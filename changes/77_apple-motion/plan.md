---
status: done   # planned | approved | done
commits: [d352a7f]
---

# Apple principles on the site

## Goal
Apply the Apple motion and feel rules (apple-design skill) to the Synapse site, keeping its existing rules where they already match. Scope is the owner's call: the proposals below are ranked by effect for least risk.

## Decision
Owner chose option B: springs on press and drag only. The site has no drag, so only press.

## Conflict to decide first
`map/design.md` says motion is feedback only, on fixed tokens (`--dur-fast`, `--dur-base`, `--dur-screen`, `--ease-out`). Apple's rules add springs, velocity hand-off and momentum, which are new motion. Choose one:
- A. Keep the token rule. Apply only Apple's non-motion rules (type tracking, press response, reduced motion, feel).
- B. Amend the rule. Allow spring easing on the same tokens for press and drag only.

## Proposals (apply under option A unless marked)
1. Type: size-specific tracking on headings (tighten large text, body near 0). Tokens in `style.css`.
2. Press: keep `scale: 0.98` on `:active`, and add the same press feedback on pointer-down, not click (already there for controls; check the thinker cards and mode menu).
3. Easing: `--ease-out` is already close to Apple's curve. Check the few `ease` transitions that should use it.
4. Reduced motion: confirm every new change keeps the existing block (`prefers-reduced-motion`).
5. Spatial: menus and the mode popover open from their trigger (`transform-origin`), exit the way they came.
6. Materials (only with B, not now): translucent bars with `backdrop-filter`. Conflicts with design.md "No glass". Not proposed.

## Scope
- `style.css`: tracking, press states, origins.
- `map/design.md`: the motion sentence, if option B is chosen.
- No JS change planned.

## How it is checked
- `node tests/engine.test.js` prints "all passed".
- Lint: no new FAIL.
- Browser check (mock mode): press and open states, reduced motion.

## Out of scope
- Greek polytonic text, the header logo, the mode menu's behaviour, and any new components.

## Changes during the work
- Spring: `--ease-spring` (linear(), damping 0.8), on press release only through `--transition-magic`'s `scale` term. Overshoot 1.5%.
- Type: `h1` letter-spacing -0.02em. `h2` to `h4` unchanged.
- Menu: `.mode-menu` `transform-origin: top left`.
- Drag: none in the site, so no drag spring.
- design.md motion rule amended for option B.

## Check results
- `node tests/engine.test.js`: all passed.
- Lint (app files): 0 FAIL, 11 WARN (baseline).
- Browser check: not done. The in-app browser tab cap blocked opening a page.
