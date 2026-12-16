# changes/ — one folder per change

One job: hold the record of every change made to Synapse, in order. The steps are in `../CONTEXT.md`.

## Inputs
- Template (every change): `_templates/change/plan.md`, `_templates/change/review.md`
- Reference (every change): `../map/CONTEXT.md`, to name what the change hits

## Process
1. Copy `_templates/change/` to `NN_kebab-slug/`, with NN the next free number.
2. Fill in `plan.md`; add `review.md` only when the change is reviewed.

## Outputs
- `NN_slug/plan.md` — frontmatter `status`, `commits`
- `NN_slug/review.md` — findings and their outcomes

## Human check
The owner approves `plan.md` before implementation, and picks the findings to fix in `review.md`.
