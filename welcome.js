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

// The app opens in this page's language and in the mode picked here, or in its own default (app.js, takePageLanguage and
// takeAskedQuestion). A question goes with it through this tab's storage, never through the address, which servers log.
function enterApp(mode = '', asked = '') {
    try {
        sessionStorage.setItem('synnous_lang', document.documentElement.lang === 'el' ? 'GR' : 'EN');
        sessionStorage.setItem('synnous_mode', mode);
        sessionStorage.setItem('synnous_ask', asked);
    } catch (err) { /* storage blocked: the app opens as it would on its own */ }
}
document.querySelectorAll('a[href="./"]').forEach(a => a.addEventListener('click', () => enterApp(a.dataset.mode)));

document.getElementById('ask').addEventListener('submit', (e) => {
    e.preventDefault();
    const typed = document.getElementById('ask-input').value.trim();
    enterApp('debate', typed && `${document.querySelector('label[for="ask-input"]').textContent} ${typed}`);
    location.href = './';
});
