# Review: An icon rail while the sidebar is closed

Review of the working tree before its commit. Outcome is filled in after the fixes: `fixed`, `skipped` (with the reason) or `no_change_needed`.

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 1 | nit | `sidebar.js`, `rail-history` | The clock does the same as the sidebar button: the saved questions are already in view when the sidebar opens. | `fixed` (the owner dropped the icon) |
| 2 | nit | `sidebar.js`, `rail-search` | Signed in with no saved questions, the search field goes away once the list is read; focus moves to the sidebar's title. | `skipped` (not picked before the commit) |
| 3 | nit | `style.css`, `.header button::after` | An icon's name cannot be dismissed with Escape while the pointer or focus stays on it (WCAG 1.4.13). | `skipped` (not picked before the commit) |
| 4 | unverified | rail on a touch tablet | Not tried on a real touch screen, where no name shows before the press. | `skipped` (not picked before the commit) |
