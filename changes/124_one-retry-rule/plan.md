---
status: approved   # planned | approved | done
commits: [14c5256]
---

# One rule for a second try, and no release before the tests pass

From the architecture audit of 2026-12-23: findings A04 and A14 (step A), A08 (step B), A11 and A12 (step C). The steps do not depend on each other.

## Goal
- A model call that fails in passing is handled the same way in every mode, so a dropped connection no longer costs a proposer's ideas in Brainstorm.
- A commit whose tests fail does not reach the live site.
- The notes and the settings file say only what the code does.

## Step A: one rule, in one place

### Today
`openaiStream()` (`api.js`) already waits and asks again once after a 429 or a 5xx. Above it, six functions each hold their own loop of two tries, and they differ:

| Function | Unreadable or cut off | Timeout, dropped connection | 429 or 5xx, already repeated by `openaiStream()` |
|---|---|---|---|
| `refineCall()` (Refine, Decide's rounds, Pythia) | again | again | stops |
| `critiqueStep()` | again | again | stops |
| `requestVerdict()`, `converge()` (verdict, Idea Map) | again | again | **again** |
| `askIdeas()` | again | **stops: that model's ideas are lost** | stops |
| `developShortlist()` | again | **stops: the shortlist stays undeveloped** | stops |

Change 116 meant to give the verdict and the Idea Map the rule of the others. They also repeat a 429 or a 5xx, which changes 69 and 71 had stopped in the others, and no test covers that.

### Decision
Every step is asked at most twice. The second try comes after a reply that is unreadable or cut off, a timeout or a dropped connection. After a 429 or a 5xx there is none.

**One exception, kept as it is today:** the verdict and the Idea Map are also asked again after a 429 or a 5xx. They are the last call of a paid run: without the verdict the whole Decide run is lost and not saved. Changes 69 and 71 stopped the repeat because up to 20 calls went out at once; here it is one call. It becomes a named option instead of a difference nobody sees.

### What changes in the code
- `refineCall()` moves from `refine.js` to `api.js`, next to `openaiText()`, and is called `askTwice()`: five files use it, and it is not Refine's. It gets one new option, `last` (the exception above), and passes `onFinish` on to the caller.
- `critiqueStep()`, `askIdeas()`, `converge()`, `developShortlist()` and `requestVerdict()` call it. Their own loops go. What each does with a failure stays where it is:
  - Critique: a first answer that fails ends the run, a review that fails leaves the last good answer.
  - Ideas: a failure costs only that model's ideas.
  - Idea Map: the error is kept in `mapError` and the ideas are listed.
  - Shortlist: what was read in the first reply is kept and joined with the second.
  - Verdict: an unreadable reply is shown as text, also when the second try fails; the "cut off" notice stays.
- `engine.js`: `VerdictFormatError`, `IdeasFormatError` and `IdeaMapFormatError` extend `CritiqueFormatError`, as Pythia's and the jury's already do, so `critiqueSurvives()` knows them. `CritiqueFormatError` moves above them, because a class must be declared before another extends it.

### What a user may notice
- Brainstorm: after a dropped connection the ideas and the shortlist are asked for once more. When a model sends nothing at all, the Idea Map can start up to 90 seconds later than today.
- Verdict, Idea Map and shortlist: after a cut-off reply the second try gets twice the room, not 1.5 times, as in the other steps. Only the tokens used are paid.
- Ideas, Idea Map and verdict: a reply that was cut off and can still be read is asked for once more, as in the other steps; today it is taken as it is. It should be rare: these replies are JSON, and JSON cut in the middle cannot be read. If the second try fails, the first reply stands.
- Nothing else: same models, prompts, temperatures and thinking levels.

### Not included
- The dialogue (`askSocrates()`) and the chat (`askChat()`): a person is there, gets the text back and can send it again.
- `openaiStream()` and `openaiText()` keep their own repeats.

## Step B: the live site waits for the tests

### Today
Vercel and the tests start on the same push and do not know of each other. On the last four pushes Vercel reported the site ready 19 to 30 seconds before the test job `engine` ended. `main` has no protection and no ruleset. Whether Vercel holds the release in its own settings cannot be seen from the repository.

### Decision
Vercel's Deployment Checks: a production build waits until the chosen GitHub check passes, and only then gets the site's domains (vercel.com/docs/deployment-checks). No code and no new workflow; the check is the job we already have. Vercel's announcement says it is there for every project connected to GitHub.

**Owner, in the Vercel dashboard, project `synapse`:**
1. Settings, Environments, Production: automatic assignment of the domains is on.
2. Settings, Build and Deployment, Deployment Checks: Add Checks, GitHub, choose `engine`.

**Not known:** the guide speaks of "custom production domains" and does not say whether the `vercel.app` address, which the site uses now, is held too. The next push shows it (see the checks).
**If it is not held:** a second plan, not part of this one: a job that runs after `engine` moves a `release` branch to the tested commit, and Vercel releases from that branch. It needs write access for the workflow, so the owner decides then.

### Consequences
- A release comes about 30 seconds later.
- While GitHub Actions is down nothing is released, unless the owner promotes the build by hand in Vercel.
- The job keeps its name: a renamed `engine` would leave every release waiting. A comment in `tests.yml` says so.

## Step C: unused values and wrong notes
- `config.js`: `AUTO_START_DELAY` goes, with its assertion in the tests. `app.js`: `state.autoStartTimeout` and its clean-up in `clearRun()` go. Nothing sets it any more.
- `config.js`, the comment at the top of `CONFIG`: the advice to use a proxy one day goes, since paid calls already go through `api/chat.mjs`. That `?api_key=` works only in development stays, said clearly.
- `CLAUDE.md`, "Where you are": all the providers and all the modes of the menu, instead of "OpenAI or OpenRouter" and two modes. One sentence that points to `map/architecture.md` for the rest.
- `map/architecture.md`: `councilSeats(provider)`, not `councilSeats(mode, provider)`.

## Files

| File | Step | What |
|---|---|---|
| `api.js`, `refine.js` | A | `askTwice()` moves in, `refineCall()` goes |
| `critique.js`, `brainstorm.js`, `debate.js`, `delphi.js` | A | call it; six loops become one |
| `engine.js` | A | three error classes, the order of one, two comments |
| `.github/workflows/tests.yml` | B | a comment |
| `config.js`, `app.js`, `CLAUDE.md` | C | above |
| `map/architecture.md` | all | the rule once, under API client; the mode entries point there. The deploy line says what a release waits for |
| `tests/engine.test.js`, `tests/mock-fetch.js` | A, C | below |

`README.md`, `privacy.html`, the SQL and the server functions do not change.

## How it is checked
Each new test is run once against the old code. Those for a changed behaviour must fail there; those that guard what stays must pass.

- **One table test** over all the steps (a Refine answer, a Critique review, ideas, Idea Map, shortlist, verdict): number of calls and result after a timeout, a dropped connection, a 429, a 5xx, no credits, an unreadable reply, a cut-off reply and a cancel.
- **Kept behaviour:** the tests of changes 69, 71, 105 and 116 stay; only the function's name and the scripts they load change.
- **Shortlist:** two of three ideas in the first reply and the third in the second give all three; a second try that fails keeps the two.
- **No loop left behind:** `for (let attempt` stays only in `api.js` and in `askSocrates()`.
- **Browser, mock replies, no paid calls:** `droplastonce` also drops the first idea request and the first shortlist request: all three models' ideas are shown. Then one normal run of Decide, Critique, Refine and Brainstorm, in English at 1100px and in Greek at 390px, and the modes `429rate`, `ideasfail` and `badmap`, compared with today's screens.
- **Step B, at the next push:** the live files are compared with the commit before and after `engine` ends. They must change only after it. That a failed test holds the release is not tried on the live site, because it needs a broken commit on `main`; Vercel shows the waiting check on the deployment.

## Risks
- `requestVerdict()` has the most special cases of the six. It is changed last, on its own, with its tests from change 116 as the guard.
- The verdict's tests replace parts of the engine. They must give the function real format errors, or they prove nothing.

## Out of scope
- A05 and A06 (one way out of a result), A03 (one table for each mode), A09 (an id for each call): the audit's next step, each with its own plan.
- New names for `critiqueSurvives()` and `CritiqueFormatError`.
- Browser checks in CI.
