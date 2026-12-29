---
status: approved   # part 1, on 2026-12-29; planned | approved | done
commits: [50b8b9d]   # part 1; part 2 waits for the checks on an iPhone
---

# Synnous on the iPhone home screen

## Goal
Whoever adds Synnous to an iPhone's home screen gets our icon and the name "Synnous", and nothing in it fails without saying what to do instead.

## What happens today
- From iOS 26, [every site added to the home screen opens as an app](https://webkit.org/blog/17333/webkit-features-in-safari-26-0/), without the browser's bars, unless the person turns that off. So this already happens to Synnous, untested.
- The site gives iOS no icon of its own (`apple-touch-icon`) and no short name.

## Scope
Two parts, because the second depends on what a real iPhone shows.

| # | Part | Change |
|---|---|---|
| 1 | Icon | `apple-touch-icon.png`, 180x180: the drawing of `favicon.svg` in white on its dark tile, as on Android. Square corners and no transparency, because iOS rounds the corners itself. The drawing is a little smaller than in the favicon, so that nothing touches them. |
| 1 | Name | "Synnous" (`apple-mobile-web-app-title`). |
| 1 | Pages | Both lines go in `index.html`, `welcome.html` and `welcome-el.html`: people may add any of the three. |
| 2 | What fails on the iPhone | Only what the checks below find, each fix with its texts in English and Greek. |

### No manifest
The research spoke of "icon and manifest". The manifest is now left out:
- iOS 26 no longer needs one.
- On an older iPhone the icon then opens Safari, where everything works as today, with the same saved keys and questions.
- On Android a manifest makes Chrome offer to install the website, beside our own Android app.

The price: the icon opens the page it was added from. Whoever adds the landing page starts there each time.

## To be found out first
On an iPhone with iOS 26 or later, on the published site after part 1. The sources disagree or are silent, so reading does not settle any of this.

| Check | Why it may fail | If it fails |
|---|---|---|
| Export to PDF | Developers report that [printing did nothing in home screen apps from iOS 27.0, and works again in 27.3](https://www.reddit.com/r/PWA/comments/1wtb0h3/windowprint_does_nothing_in_standalone_pwa_on_ios/). `pdf.js` also opens a new window first, and [Google says](https://web.dev/learn/pwa/windows) that this does not work there on any version. Our message would then be the wrong one: "Allow pop-ups". | Say that PDF works in Safari, or hand over the report through the share sheet. Decided then. |
| Top of the page | iOS 27 can [blur the top strip](https://github.com/rexdotsh/ios-pwa-top-blur) of home screen apps. On a phone our header stands there, with the sidebar button and the name. | A full-width bar in the page's colour behind the status bar, which that source tried on iOS 27. |
| Keyboard | A [report to WebKit](https://bugs.webkit.org/show_bug.cgi?id=329518) says that after typing in a dialog the page can stay about 50 pixels shorter (iOS 26.6 and 27.2). Settings is a dialog. | Nothing sure is known. If a control becomes unreachable, decided then. |
| Connect with OpenRouter | The approval page opens [on top of the app](https://developer.apple.com/videos/play/wwdc2023/10120/). Apple does not say how it comes back. The secret of the try stays in the app (`connect.js`), so a return anywhere else is refused and no key is saved. | Point to pasting a key. |
| Sign in with Google | The same way out and back. | Point to the email code, which never leaves the page. |
| Leaving during a run | iOS can stop the page in the background. | Say before a run that Synnous must stay open. |

## Known limits
- The app on the home screen has its own storage. Keys and saved questions from Safari are not in it; whoever signs in gets the questions of the account.
- A home screen app cannot be tested on Windows. Without an iPhone only part 1 can be finished, and the site promises nothing about the rest.

## Best practices used
From the pages the owner sent and Apple's rules for icons.

| Practice | Here |
|---|---|
| [Icon](https://developer.apple.com/design/human-interface-guidelines/app-icons): simple, centred, no needless text, square and unmasked, the same on every platform | Part 1 |
| [Icon readable at every size](https://developer.apple.com/app-store/asset-best-practices/) | Looked at in 180, 120 and 60 pixels |
| [Test on real devices, in different situations](https://www.iubenda.com/en/blog/best-practices-for-ios-and-android-app-development/) | The checks on an iPhone come before any fix |
| Do not overload with features (same page) | No install banner, offline mode or notifications |
| Privacy (same page) | Nothing new is collected or sent, so `privacy.html` stays as it is |
| [Vector drawings](https://medium.com/programming-with-pierre/discussing-best-practices-for-ios-app-development-1e4ffbe8e320) | `favicon.svg` stays the source; the PNG is made from it, because this icon has long been a PNG |
| Small reviewed changes, automatic tests (same page) | Our own steps in `CONTEXT.md` |
| [No outside libraries without a real need](https://www.reddit.com/r/iOSProgramming/comments/191nlax/beginning_ios_development_what_best_practices_and/) | None added |

The rest of these pages is about App Store pictures and Swift code. It belongs to the later iPhone app.

## Files
Part 1: `apple-touch-icon.png` (new), `index.html`, `welcome.html`, `welcome-el.html`, `tests/engine.test.js`, `map/design.md`.
Part 2, only if needed: `pdf.js`, `modals.js`, `app.js`, `i18n.js`, `style.css`, `index.html`.

## How it is checked
- **Test**: the icon is a 180x180 PNG without transparency, and the three pages carry it and the name.
- **Browser**: the `verify` skill; the icon loads under the real Content-Security-Policy.
- **By the owner, on an iPhone**: add from Safari in both languages; icon and name; light and dark; the six checks above; rotate the phone. The iOS version is written down with the result.

## Out of scope
- A manifest, offline use, notifications.
- Instructions on the site for adding it. They make sense once the checks have passed.
- The App Store app.
