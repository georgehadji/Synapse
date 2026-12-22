# Review: the Google photo

## Checked
- Tests: addresses from other hosts are refused; the icon stays until the photo loads; a photo that arrives after the sign-out is not shown; the page policy allows the host.
- Browser, mock mode, with a drawn picture: 24px circle on the sidebar's button and on the rail, centred, the buttons still 44px, the name in the same place. An address of Google's that does not exist leaves the icon.

## Not checked
- A real Google photo under the live page policy: only the deployed site sends that header. To look at after the push.

## Accepted limits
- A photo changed at Google appears at the next sign-in, when Supabase reads it again.
