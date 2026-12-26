# Review of change 142

The owner chose "Fix all".

An independent reading of the change against its plan, the security notes and the documentation of OpenRouter, with the tests run on a copy where one line at a time was taken out. No finding of high severity: no key for the wrong person, no forged return that is accepted, and the returns from Google and Stripe work as before.

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 1 | medium | `tests/engine.test.js` | The tests still pass when the parts are disconnected: without the call of `finishConnect()`, without either button's action, without the line that shows the button in Settings, and without the check that the person is still the same after the exchange. The planned test for a lost connection during the exchange is missing. Add them. | Fixed: three more tests. Taking out any one of those lines now makes a test fail. |
| 2 | medium | `finishConnect()` in `modals.js` | Who opens Settings while the key is being fetched, and it fails, never reads why: the message stands behind the window and is cleared when the window closes. Show a notice too. | Fixed. |
| 3 | medium | `welcome.html`, `welcome-el.html`, the questions | "What do I need to start?" now says an OpenRouter account, and the next question, "Do I need an account?", says no. Ask "Do I need a Synnous account?". | Fixed, in both languages. |
| 4 | low | `Connect.take()` in `connect.js` | A reload while the key is being fetched loses it without a word. Keep the record without its code until the exchange ends, so that the reload says it failed. | Fixed: after such a reload the page says that OpenRouter was not connected. |
| 5 | low | `connect.js`, `restoreDraft()` in `app.js` | Who left signed in and returns while the sign-in service is silent sees an empty page: the key and the question wait in the tab, but nothing says so. Show a notice. | Fixed: a notice says that it is not connected yet and to reload in a minute. |
| 6 | low | `keepDraft()`, `restoreDraft()` | After the browser's Back from OpenRouter the kept question stays in the tab and can reappear at a later reload. And approving a second time on the old page says "not connected" although a working key is saved. | Fixed: sending another question drops the kept one, and a second approval with a key saved says nothing. |
| 7 | low | `connect.js` | Suspected, it depends on OpenRouter: if our mark in the return address does not survive and a refusal comes back as an error, the page says that the sign-in failed. The try with a real account answers it. | Half answered: after publishing, the owner connected a real account on the live site and it said connected. What a refusal shows was not reported. |
| 8 | low | `map/architecture.md` | It says that connecting is offered to anyone without a key; who chose FreeLLMAPI or credits is not offered it, which is right. Correct the sentence. | Fixed. |

## Checked
- `node tests/engine.test.js` and `node tests/credits.test.mjs` pass.
- In the browser, with a fake OpenRouter and the Content-Security-Policy on: leaving and coming back with the question and its mode, a refusal, a refused code, a used-up spending limit, and the questions before leaving a stopped run or replacing a key. The button at 375 pixels (light in Greek, dark in English) and at desktop width.
- `sweep.js`: 15 of 15.

## Not checked
- A refusal on the real OpenRouter page. Approving was tried by the owner on the live site, after publishing. In the browser inside the Claude app OpenRouter's check for robots fails, so it has to be tried in an ordinary browser. The local server's log never showed a return from OpenRouter.
- A screen reader.

## After the fixes
`node tests/engine.test.js` passes (11 tests of this change) and `sweep.js` gives 13 of 13. In the browser, with the fake OpenRouter: a signed-in person who returns while sign-in is silent reads the notice, and after a reload has the key, the question and its mode; a failure with Settings open is said over it; a second approval with a key saved says nothing.
