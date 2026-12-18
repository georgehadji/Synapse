---
status: done   # planned | approved | done
commits: [30cd485]
---

# Change 69: retries after a rate limit, and the CSP upgrade

## Goal
The two Medium findings of the `/code-perf-review` audit (LI-01, SE-01) are fixed.

## Fixes
1. **LI-01: retries pile up after a 429 or a 5xx.** `openaiStream()` (`api.js`) already waits and retries a
   `rate_limit` or `server` error once. `refineCall()` (`refine.js`) then retries the same request at once, with no
   wait, so one seat sends up to 4 requests and the last ones meet the rate limit again. With 5 jurors that is up to
   20 requests. Fix in `refineCall()`: after `critiqueSurvives(error)`, return `null` for `rate_limit` and `server`,
   so the seat degrades as it does after its second failure today. `timeout`, `network`, an unreadable reply and a
   cut-off reply keep their one retry. `critiqueSurvives()` is unchanged.
2. **SE-01: `upgrade-insecure-requests` may turn FreeLLMAPI's `http://localhost` calls into `https://`.**
   First check it on the live site, in an isolated browser page: set the FreeLLMAPI provider and address
   `http://localhost:3001` in that page's storage (no key of the user's: a mock value), send a question, and read the
   URL the request went to. Nothing needs to listen on the port: the URL shows the upgrade either way.
   - Upgraded to `https://`: remove `upgrade-insecure-requests` from the CSP in `vercel.json`. HSTS already keeps
     the site on HTTPS, `connect-src` names each HTTPS host, and every other directive is `'self'` or `'none'`.
   - Left as `http://`: no change to `vercel.json`; record the result in this plan and close SE-01 as
     `no_change_needed`.

## Scope
- `refine.js` (fix 1), `vercel.json` (fix 2, only if the check shows the upgrade), `tests/engine.test.js`,
  `map/architecture.md` (the CSP sentence, only if the directive goes), `changes/69_retry-and-csp/review.md`.

## How it is checked
- Tests: `refineCall()` makes one request and returns `null` after a `rate_limit` or `server` error, and two after
  a `timeout` (run in the test's `vm` with a stubbed `openaiText`); if the directive goes, the CSP test asserts it is
  absent.
- Browser, mock fetch, no paid calls: a Decide run where one juror's model gets a 429 twice. The console shows two
  `[synapse] api` lines for that model (today four), and the run ends with that juror named as dropped.
- Gates: `node tests/engine.test.js`; lint 0 FAIL (11 WARN); inspect 0 FAIL (1 accepted WARN).
- After the push: the live response headers carry the new CSP (if changed), and the FreeLLMAPI check is repeated.

## Out of scope
- The two Low notes of the audit (`juryJudge` hiding a 401/402, no cache headers on scripts).

## Changes during the work
- SE-01 needed no change: on the live site, Chrome sent `POST http://localhost:3001/v1/chat/completions` as
  `http://` (localhost is exempt from `upgrade-insecure-requests`). `vercel.json` and the map are unchanged.
- The test runner's `test()` does not await, so the `refineCall` check is a small `testAsync` that reports itself and
  sets `process.exitCode`. Checked: with the fix removed the run fails (`rate_limit`, exit 1).
- The plan's browser numbers counted HTTP requests as log lines. `openaiStream` logs one line per call, its inner
  retry included: so one line now (2 requests), two lines before (4 requests).

## Check results
- `node tests/engine.test.js` all passed, the async check ok; lint 0 FAIL, 11 WARN; inspect 0 FAIL, 1 WARN.
- Browser, mock fetch, OpenRouter: Decide with the Logic preset, Feynman's model (`x-ai/grok-4.7`) always 429 with
  `Retry-After: 1`. One `[synapse] api` line for that model (`rate_limit`), 9 lines in all, the verdict came, and the
  note says "No proposal from Richard Feynman." No console errors.
