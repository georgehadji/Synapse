# Review: Synnous for Android, the skeleton

Review of the uncommitted work of 2026-12-24 (repository `synnous-android`, and here `tests/engine.test.js` and `map/architecture.md`), by a fresh reviewer, by reading the code. Outcome is filled in after the fixes: `fixed`, `skipped` (with the reason) or `no_change_needed`.

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 1 | medium | app `app/build.gradle.kts`, `SharedFilesTest` | The test task does not declare `web/style.css` or the copied assets as inputs, so after a web change the PC tests can report UP-TO-DATE and not run. Fix: declare both as inputs. | fixed |
| 2 | medium | app `web` submodule, `CLAUDE.md` | The pin (`9948b29`) has no plan 139, no load test and no map paragraph. Fix: commit and push here first, then move the pin, then make the app's first commit. | fixed (pin moved to `2d43c21`; a fresh clone needs that commit pushed) |
| 3 | medium | app `SynnousJs.create` | If anything throws after the connect, the sandbox is never closed, and later tries in the same process should fail. Fix: close it on failure. | fixed |
| 4 | medium (later work) | `engine.js` `isHttpsUrl` | In the sandbox `URL` does not exist, so it is always false: source links would be refused in Decide, and saved inquiries with links would fail. Fix: a check with built-ins only, and a test in a bare `vm` context that calls it. | fixed (with a test) |
| 5 | low (later work) | `app.js` `escapeHtml` | `buildReportHtml` needs it, and the app cannot load `app.js`. Fix: move it to `engine.js`. | fixed |
| 6 | low | app `app/build.gradle.kts` | Without the submodule, Gradle's input check fails before the "git submodule update --init" hint. Fix: make `fonts` a file collection that the `require` also checks. | fixed (not run without the submodule) |
| 7 | low | app `StartScreen` | The question field has only a placeholder, so it has no name for TalkBack once text is typed. Fix: give it the web's label. | fixed (TalkBack not tried) |
| 8 | low | app `gradlew` | Made on Windows, it would be committed without the executable bit. Fix: `git add --chmod=+x gradlew`. | fixed (staged with the executable bit) |
| 9 | low | app `MainActivity` | `runCatching` also catches coroutine cancellation. Fix: rethrow it. | fixed |
| 10 | low | `map/architecture.md` | It says the app loads `pdf.js`. It only copies it for now. Fix: say so. | fixed |

Not checked by the review: the web files as a whole, the wrapper jar, the merged TTF files, library versions, anything on a device.
