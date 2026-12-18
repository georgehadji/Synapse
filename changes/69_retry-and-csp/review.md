# Review: Change 69, retries after a rate limit and the CSP upgrade

Review of the code by /code-perf-review (LI-01, SE-01). Outcome is filled in after the fixes: `fixed`, `skipped` (with the reason) or `no_change_needed`.

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 1 | Medium | `refine.js` `refineCall()` | After a 429 or 5xx, `refineCall` retries at once what `openaiStream` already retried: up to 4 requests per seat. | fixed: `rate_limit` and `server` return null without a second call |
| 2 | Medium | `vercel.json` CSP | `upgrade-insecure-requests` might turn FreeLLMAPI's `http://localhost` calls into `https://`. | no_change_needed: checked on the live site, Chrome keeps `http://localhost` |
