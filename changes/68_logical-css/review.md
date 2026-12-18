# Review: Change 68, logical properties in style.css

Review of style.css by /modern-css. Outcome is filled in after the fixes: `fixed`, `skipped` (with the reason) or `no_change_needed`.

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 1 | nit | `style.css` screen rules | Physical sides (`margin-left`, `border-left`, `left/right`, `text-align: left`) do not follow a right-to-left translation. | fixed: logical properties |
| 2 | nit | `style.css` `.app-container` | `min-height: 100vh` fallback before `100dvh` is dead. | fixed: removed |
