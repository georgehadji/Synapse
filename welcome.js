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

// The question reaches the app (app.js, takeAskedQuestion) through this tab's storage, never through the address, which servers log.
document.getElementById('ask').addEventListener('submit', (e) => {
    e.preventDefault();
    const typed = document.getElementById('ask-input').value.trim();
    try { if (typed) sessionStorage.setItem('synnous_ask', 'Should I ' + typed); } catch (err) { /* storage blocked: the app opens empty */ }
    location.href = './';
});
