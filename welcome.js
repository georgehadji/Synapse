// The page reads and works without this file: the vote, the sheets and the modes are plain HTML and CSS.
document.documentElement.classList.add('js'); // only now may the sections start hidden and rise as they enter

const seen = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        target.classList.add('is-in');
        target.querySelectorAll('img[loading=lazy]').forEach(img => { img.loading = 'eager'; }); // folded ones too: no wait when they open
        seen.unobserve(target);
    }
}, { rootMargin: '0px 0px -8% 0px' });
document.querySelectorAll('[data-reveal]').forEach(el => seen.observe(el));

document.getElementById('menu').addEventListener('click', (e) => {
    if (e.target.closest('a') && e.currentTarget.matches(':popover-open')) e.currentTarget.hidePopover();
});

// The verdict, whichever picture was picked there last.
document.querySelector('.after').addEventListener('click', () => { document.querySelector('[name="sheet"][value="verdict"]').checked = true; });

// On a phone the picture stands below the choices: a tap brings half a screen of it into sight, and keeps the tapped row there.
// An arrow key (detail 0) only picks: it may be on its way to the next row.
document.querySelector('.picks').addEventListener('click', (e) => {
    const top = Math.min(document.querySelector('.sheets').getBoundingClientRect().top - innerHeight / 2, e.target.closest('label')?.getBoundingClientRect().top ?? 0);
    if (e.detail && top > 0) scrollBy({ top });
});

// The app opens in the language of the page it is entered from (app.js, takePageLanguage).
function takeLanguage() {
    try { sessionStorage.setItem('synnous_lang', document.documentElement.lang === 'el' ? 'GR' : 'EN'); } catch (err) { /* storage blocked: the app keeps its own */ }
}
document.querySelectorAll('a[href="./"]').forEach(a => a.addEventListener('click', takeLanguage));

// The question reaches the app (app.js, takeAskedQuestion) through this tab's storage, never through the address, which servers log.
document.getElementById('ask').addEventListener('submit', (e) => {
    e.preventDefault();
    const typed = document.getElementById('ask-input').value.trim();
    try { if (typed) sessionStorage.setItem('synnous_ask', `${document.querySelector('label[for="ask-input"]').textContent} ${typed}`); } catch (err) { /* storage blocked: the app opens empty */ }
    takeLanguage();
    location.href = './';
});
