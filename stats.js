// What Vercel's visit counter (/_vercel/insights/script.js, loaded after this file) may send; it reads window.vaq when it starts.
// Only the page: an address can carry a sign-in code or a payment's outcome after its ? or #, and those never leave.
// Nothing at all from a browser that asks not to be tracked. The counter keeps no cookie, as privacy.html says: never call its
// "identify", "group" or "enableCookie".
window.vaq = [['beforeSend', (event) => navigator.globalPrivacyControl || navigator.doNotTrack === '1' ? null
    : { ...event, url: event.url.split(/[?#]/)[0] }]];
