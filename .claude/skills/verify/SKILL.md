---
name: verify
description: "Check a change to Synnous by running the app and trying to break it. Use before calling any change to the page, the engine, the server functions or the SQL done, but not for notes alone."
user-invocable: true
---

Run everything from the repository's root. No real key and no paid call: `tests/CONTEXT.md` explains the mock.

1. Tests, at the same time: `node tests/engine.test.js`, `node tests/credits.test.mjs` and, when `supabase/` or `api/` changed, `bash tests/credits-sql.sh` (Docker must run).
2. Start the `synapse` server of `.claude/launch.json` and open it. If port 8000 is taken, another session is serving its own copy: use another port, never that one.
3. In the page, set a mock key and reload:
   ```js
   localStorage.setItem(CONFIG.STORAGE.provider, 'openrouter'); localStorage.setItem(CONFIG.PROVIDERS.openrouter.storage.key, 'mock-key'); location.reload()
   ```
4. In the page, run the sweep: every mode, failures, a long question with markup, two presses, leaving halfway, the other language. It takes about 20 seconds, longer when something fails, so start it and read `__sweep` afterwards:
   ```js
   (0, eval)(await (await fetch('/.claude/skills/verify/sweep.js', { cache: 'no-store' })).text()); window.__sweep = null; verifySweep().then(r => __sweep = r, e => __sweep = { crash: String(e) }); 'started'
   ```
   Give it the scenarios nearest the change too: `verifySweep([['debate', 'jury401late', 'done']])` (mode, scenario, expected end). The scenarios are listed at the top of `tests/mock-fetch.js`.
5. Try to break the change itself: empty and huge input, Stop or Back halfway, the same thing twice, reload in the middle, keyboard only. If it can be seen, look at it at 375 pixels and at desktop width, in both themes and both languages.
6. If scripts, markup or headers changed, check the Content-Security-Policy; for sign-in or credits, use the mock accounts. The local server does neither by itself: `tests/CONTEXT.md`, step 3.
7. Remove the mock key and stop the server you started.

Say what you ran and what it showed, and name what was not checked. If something failed, give the error. A new way to break the app that can come back belongs in `sweep.js` or `tests/engine.test.js`.
