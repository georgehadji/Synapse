# Review: Accounts and per-user settings

Review of commits 77a002b, 0fa29f3, a6ccb84, d2edf67, 85b2eb3 (phases A to C; D was skipped). No important findings. Outcome is filled in after the fixes: `fixed`, `skipped` (with the reason) or `no_change_needed`.

| # | Severity | Where | Finding | Outcome |
|---|---|---|---|---|
| 1 | nit | `modals.js` Delete account handler | After a failed delete the settings are already erased (the registry erases the account last), but the Settings fields still show the saved key and models. | fixed: the fields refill from storage after a failed delete |
| 2 | nit | `auth.js` `deleteAccount` | If the identity is deleted but the local sign-out then fails, the page says the account could not be deleted. | fixed: a failed local sign-out after the delete is ignored |
| 3 | nit | `userdata.js` settings export | The Download file names settings by internal keys (`synapse_provider`, `synapse_critic_model`), not plain names. | fixed: plain names (`provider`, `tier`, `openai.model`) |
| 4 | important | `auth.js` `deleteAccount` (found in a second review, of e8558a2) | The fix for 2 ignored a failed local sign-out, but then no sign-out event arrived: the page stayed on "Deleting…" with the person still shown signed in. | fixed: the adapter drops the stored session and reports the sign-out, so the page wipes this user and starts over |
