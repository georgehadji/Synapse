# changes/ — one folder per change

One job: hold the record of every change made to Synapse, in order. The steps are in `../CONTEXT.md`.

## Inputs
- Template (every change): `_templates/change/plan.md`, `_templates/change/review.md`
- Reference (every change): `../map/CONTEXT.md`, to name what the change hits

## Process
The five steps of `../CONTEXT.md`: `plan.md` from the template at step 1, `review.md` at step 3.

## Outputs
- `NN_slug/plan.md` — frontmatter `status`, `commits`
- `NN_slug/review.md` — findings and their outcomes

## Human check
The two gates of `../CONTEXT.md`.
