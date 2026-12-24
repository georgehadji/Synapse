---
status: done   # planned | approved | done
commits: [2d43c21]   # and 726835d in synnous-android
---

# Synnous for Android: a native app, first the skeleton

The owner, on 2026-12-24: start developing an Android app for Synnous. Chosen in answer to the questions: a native Kotlin/Compose app, in a repository of its own. The first version must have the four modes, sign-in, Export PDF, sharing text into Synnous, and a signed release for Google Play. Built with Android Studio.

## Goal
Synnous runs on Android as an app of its own, with the four modes of the menu, in English and Greek. This change gives only the skeleton: an app that builds, installs on the owner's phone and opens on Synnous's start screen. It proves the one idea the whole app rests on: the prompts, the parsing and the strings are not copied into Kotlin. The app runs the web repository's own files.

## The idea: one home for the logic, two screens
A native app would normally rewrite everything. Here most of what Synnous knows is pure JavaScript, without DOM or fetch, and a phone can run it:

- `engine.js`: prompts, request bodies (`requestBody`, `providerHeaders`), the stream decoder (`createSseDecoder`), parsing, scoring, error codes (`classifyHttpError`).
- `config.js`: providers, models, tiers, limits (`CONFIG`).
- `i18n.js`: every UI string in EN and GR (`translations`). Its one browser call at top level is `localStorage.getItem` for the language, so the app gives it a stub.
- `pdf.js`: `buildReportHtml()` writes the PDF's HTML.

The app loads these files in Jetpack's JavaScript sandbox (`androidx.javascriptengine`, a V8 isolate run by the phone's WebView, with no DOM and no network). Kotlin calls them with JSON in and JSON out. Kotlin does only what a browser did: the screens, the network, storage, sign-in, printing.

What Kotlin must still do again: each mode's order of steps (`critique.js`, `refine.js`, `brainstorm.js`, `debate.js`, `chat.js`, the DOM parts of `api.js`). These touch the page, so the app writes them in Kotlin. A change to a mode's flow on the web then needs the same change in the app. That is the cost of a native app. A change to a prompt, a model, a limit or a string needs no change in the app, only a new pin of the web repository.

Not chosen (the owner's answers, 2026-12-24): a Trusted Web Activity of the deployed site; Capacitor around the static files.

## Where things live
- The app: a new repository, `synnous-android`, in `C:\Users\tesse\Documents\Vibe Coding\synnous-android`. It stays local until the owner asks for a GitHub remote.
- The web files: this repository is a git submodule of it, at `web/`, pinned to a commit. A Gradle task copies a fixed list of files from `web/` into the app's assets at build time: `engine.js`, `config.js`, `i18n.js`, `pdf.js`, `logo.svg`, `fonts/`. It is a list, not a folder copy, so nothing else from this repository ends up in the app. `api key.txt` is git-ignored here, so a clone never has it.
- Records: this plan lives here, because the change also touches this repository (scope 6 and 7). Later changes that touch only the app keep their records in the app repository's own `changes/`, with the same method (`CONTEXT.md`). That repository gets its own `CLAUDE.md` and a `map/` for what the app is. For what the modes are, it points at this repository's `map/`.

## Scope of this change
| # | Where | What |
|---|---|---|
| 1 | this PC | Install Android Studio (`winget install Google.AndroidStudio`). It brings the JDK, SDK and emulator. The owner runs its first-start wizard and accepts the SDK licences. |
| 2 | `synnous-android/` | New Gradle project (Kotlin, Jetpack Compose, Material 3; one module `app`). `minSdk 26`, `targetSdk 36`. Package id: see Decisions. Gradle wrapper, version catalog, `.gitignore` (keystores, `local.properties`, build output). |
| 3 | `synnous-android/web` | This repository as a submodule, and the Gradle task that copies the fixed file list into the assets. |
| 4 | `synnous-android/app` | `SynnousJs`: opens the sandbox, gives it the `localStorage` stub, evaluates `config.js`, `engine.js`, `i18n.js`, then reads back `translations` and part of `CONFIG`. On a phone whose WebView has no sandbox (`JavaScriptSandbox.isSupported()` false), the app shows a notice instead of crashing. |
| 5 | `synnous-android/app` | Start screen in Compose: logo, the question field (no Run yet), the four modes of the menu with their names and descriptions read from `translations`, and an EN/GR switch (default: the phone's language). The Commissioner font and the colour tokens of `map/design.md`, light and dark. |
| 6 | here, `tests/engine.test.js` | A test that `config.js`, `engine.js`, `i18n.js` and `pdf.js` evaluate in a bare `vm` context, with only a `localStorage` stub, and that `translations`, `CONFIG` and `buildReportHtml` come out. It stops a web change from breaking the app without anyone noticing. |
| 7 | here, `map/architecture.md` | One line under Runtime: the Android app loads these four files as they are, and what each must keep (no DOM or fetch at top level). It is the "what moves with it" for those files. |

## Found while building
- Android cannot read woff2, so `tools/make_fonts.py` of the app makes TTF files (400, 500, 600) from `fonts/`. Run it again when those change.
- Android cannot draw SVG by itself, so the app uses the AndroidSVG library for `logo.svg`, instead of a second drawing of the logo.
- The current Compose libraries need `compileSdk` 37.2 (`targetSdk` stays 36). The Gradle wrapper is 9.9.3.
- The PC already had an SDK, in `C:\Users\tesse\Android\Sdk`. The check before the plan had looked only in the default place.
- 2026-12-24: built and checked on an emulator (`synnous_api36`, Android 16): PC tests 2/2, device test 1/1, EN and GR, light and dark. Then installed and opened on the owner's phone (24095PCADG, Android 16): Greek and dark, following the phone.

## How it is checked
- Here: `node tests/engine.test.js` passes, including the new test (scope 6).
- App: a unit test of the copy task (the asset list has exactly the six entries), and an instrumented test that `SynnousJs` loads and returns both languages' strings for the four modes.
- On the phone (24095PCADG, Android 16, over USB): `./gradlew installDebug`, the app opens on the start screen, the four modes read the same as on the site, EN/GR switches, light and dark follow the phone. A screenshot for the owner.
- Not checked in this change: any model call, keys, sign-in, PDF, share, release. They come later (Next changes).

## Decisions for the owner (edit here before approving)
- **Package id**: proposed `app.synnous.android`. It can never change after the first Play upload. If the new domain is known, its reverse form is better (for example `com.<domain>.app`).
- **App name on the phone**: proposed `Synnous`.
- **Pythia** (Delphi) and FreeLLMAPI: not in the first version. Pythia is not one of the four modes of the menu. FreeLLMAPI runs on a computer, not a phone. The credits stay hidden, as on the web.

## Next changes (each one gets its own plan and approval)
1. **Keys and the first mode.** Settings: provider (OpenAI, OpenRouter), key, model, tier. Keys are typed by the person in the app and kept in DataStore, encrypted with an Android Keystore key, and left out of cloud backup. The streaming client in OkHttp: body and headers from `engine.js`, chunks decoded by `createSseDecoder` (or in Kotlin if the sandbox is too slow per chunk; measured first). Critique from end to end, with Copy.
2. **Refine** and chat after the answer.
3. **Brainstorm** and its Idea Map.
4. **Decide**: source excerpts, the jury, the verdict with its chart, the Socratic dialogue.
5. **Accounts**: email code and Google sign-in through Supabase's Kotlin client (Google through Credential Manager); saved inquiries as on the web; Sign out everywhere, Download my data, Delete account. Google Play requires in-app account deletion when an app creates accounts. The owner's work: an Android OAuth client in Google Cloud (package id and SHA-1 of the debug, upload and Play signing keys), and that client allowed in Supabase's Google provider.
6. **Export PDF and Share**: `buildReportHtml()` gives the HTML, an off-screen WebView prints it through Android's print service (Save as PDF). Text shared from another app opens Synnous with it in the question field.
7. **Release**: a signed AAB with Play App Signing. The owner creates the upload key and types its password; the keystore is never committed. Also what Play asks for: the privacy page names the app, the Data safety answers, a way to report an offensive AI answer inside the app (Play's AI-generated content policy), and the store listing text in EN and GR. The Play Console account and the upload are the owner's.

## Out of scope
- Everything in Next changes.
- Any change to the web app's behaviour. Here this change adds only one test and one line in `map/`.
- iOS.
