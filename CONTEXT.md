# How work moves in Synapse

One unit of work is a **change**: a feature, a fix, or a refactor. Each change is one folder in `changes/`, and moves through five steps. Two of them stop for the owner.

1. **Plan.** Copy `changes/_templates/change/` to `changes/NN_slug/` (next free number). Fill in `plan.md`: goal, scope, files touched, how it is checked, out of scope. Read `map/CONTEXT.md` to find what the change hits.
   **Gate:** the owner reads `plan.md`, edits it in place, and approves (`status: approved`). No code before that.
2. **Implement.** Code and tests as the plan says. Run `node tests/engine.test.js` and the mock browser check (`tests/CONTEXT.md`). When a fact in `map/` changes, update it there; `map/` is its only home.
3. **Review.** Write the findings into `review.md`, one row each.
   **Gate:** the owner picks which findings to fix.
4. **Fix.** Apply the chosen fixes; record each finding's outcome (`fixed`, `skipped`, `no_change_needed`) in `review.md`.
5. **Commit.** Only when the owner asks. Set `status: done` and list the commits in `plan.md`.

Small changes (a typo, one line) may skip the record; say so in the commit message.

Status of any change: the `status` field in its `plan.md` (`planned`, `approved`, `done`), and whether `review.md` exists.
