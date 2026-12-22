---
status: done   # planned | approved | done
commits: [6c10130]
---

# The Google photo in place of the person icon

## Goal
The owner asked: "at the user place use the google's photo". A person signed in with Google sees their own photo where the person icon is: on the account button at the foot of the sidebar and on the rail.

## How
- `auth.js`: `googlePhoto()` takes the address from the sign-in's `avatar_url`. A person can edit that field, so only `https://lh3.googleusercontent.com/` counts. The account state's user is now `{ id, email, photo }`.
- `modals.js`: `renderPhoto()` puts the photo in place of the icon once it has loaded. Until then, when it fails, and for a person who signed in with an emailed code, the icon stays.
- `style.css`: a 24px circle in the room of the 20px icon, so nothing moves.
- `vercel.json`: `img-src` allows that one host.
- `privacy.html`: Google's servers see the IP address when the photo loads.

## Not done
- Copying the photo to our own storage: more to keep and delete, for a picture that Google already serves.
- A letter in a circle for people without a photo: not asked.
