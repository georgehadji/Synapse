/* ============================================
   SYNNOUS sidebar: the saved questions, and at its foot what is not about one question: language, theme, About,
   Settings (changes/101_sidebar, changes/103_settings-in-sidebar). A classic script: it shares the global
   scope with the other scripts (see index.html for the order). init() in app.js calls initSidebar(); history.js fills
   the panel and calls renderSidebar() whenever the account is known or changes.
   There is one panel (#history-panel) and two places for it: beside the page on a wide screen, and on a narrow one the
   dialog #historyModal, where the browser keeps the focus in, closes on Escape and gives the focus back.
   ============================================ */

const SIDEBAR_WIDE = '(width > 1080px)'; // the rail, the reading column and its margins; the same width as in style.css
let sidebarWide = null; // the media query of SIDEBAR_WIDE, live
let sidebarOpen = false;

const sidebarEl = id => document.getElementById(id);
const sidebarShown = () => sidebarOpen;
// A rail stays as it was left on this device, and starts open, since Settings is in it. A drawer covers the page, so it
// never starts open.
const sidebarAtRest = () => sidebarWide.matches && UserStore.device.get(CONFIG.STORAGE.sidebar) !== 'closed';

// The page's own columns, and where the middle of each is now. They stay centred, so that is what moves.
const pageColumns = () => [...document.querySelectorAll('#main, .footer-text')];
const middleOf = column => { const box = column.getBoundingClientRect(); return box.left + box.width / 2; };

// The page is at its new place at once and only looks as if it still came from the old one. The offset is added to
// whatever is still under way, so a second press half-way turns it round without a jump.
function glideFrom(before) {
    const timing = { duration: parseFloat(cssVar('--dur-screen')), easing: cssVar('--ease-out'), composite: 'add' };
    pageColumns().forEach((column, i) => column.animate({ translate: [`${before[i] - middleOf(column)}px 0`, '0 0'] }, timing));
}

// Sets the page from the state above; every change goes through here. It moves only when a person asked for it.
function renderSidebar(moving = false) {
    const wide = sidebarWide.matches, shown = sidebarShown();
    const rail = sidebarEl('sidebar'), drawer = sidebarEl('historyModal'), panel = sidebarEl('history-panel'), toggle = sidebarEl('sidebar-toggle');
    const before = moving && wide && scrollBehavior() === 'smooth' ? pageColumns().map(middleOf) : null;
    if (drawer.open && (wide || !shown)) drawer.close();
    const host = wide ? rail : drawer;
    if (panel.parentElement !== host) host.append(panel);
    rail.classList.toggle('is-moving', moving);
    rail.hidden = !(wide && shown);
    if (!wide && shown && !drawer.open) {
        drawer.showModal();
        sidebarEl('history-title').focus(); // else the browser focuses the scrolling panel and draws a ring around it
    }
    toggle.parentElement.hidden = wide && shown; // the panel has the same button and name in the same place
    sidebarEl('rail-search').hidden = !signedInId(); // else there is nothing to find
    toggle.setAttribute('aria-expanded', String(shown));
    if (before) glideFrom(before);
}

function setSidebar(open) {
    sidebarOpen = open;
    if (sidebarWide.matches) UserStore.device.set(CONFIG.STORAGE.sidebar, open ? 'open' : 'closed');
    renderSidebar(true);
    if (open) loadHistory(); // another device may have added to it
}

// After a choice in the drawer the page is what matters; a rail stays.
function closeDrawer() {
    if (!sidebarWide.matches) setSidebar(false);
}

function initSidebar() {
    sidebarWide = window.matchMedia(SIDEBAR_WIDE);
    sidebarOpen = sidebarAtRest();
    sidebarWide.addEventListener('change', () => {
        sidebarOpen = sidebarAtRest();
        renderSidebar();
        if (sidebarShown()) loadHistory();
    });
    const drawer = sidebarEl('historyModal');
    wireDialog(drawer); // a click beside the drawer closes it
    drawer.addEventListener('close', () => { if (!sidebarWide.matches && sidebarOpen) setSidebar(false); }); // Escape too
    makeDrawerDraggable(drawer, sidebarEl('history-panel'), setSidebar);
    // The rail's icons (changes/107_icon-rail): each opens the sidebar or presses the button that already does the thing
    const openAt = id => () => {
        setSidebar(true);
        if (id) sidebarEl(id).focus();
    };
    sidebarEl('sidebar-toggle').addEventListener('click', () => openAt(sidebarWide.matches && 'history-close')());
    sidebarEl('rail-search').addEventListener('click', () => {
        sidebarEl('history-find').hidden = false; // the list may still be on its way (history.js loadHistory)
        openAt('history-search')();
    });
    for (const [icon, button] of [['rail-new', 'sidebar-new'], ['rail-theme', 'theme-toggle'], ['rail-account', 'api-key-btn']]) {
        sidebarEl(icon).addEventListener('click', () => sidebarEl(button).click());
    }
    sidebarEl('history-close').addEventListener('click', () => { setSidebar(false); sidebarEl('sidebar-toggle').focus(); });
    // Settings and About open over the page, not over the drawer, and give the focus back to the button that is still
    // there. Before their own listeners (capture), so that button is the one the dialog remembers.
    sidebarEl('history-panel').addEventListener('click', event => {
        if (!drawer.open || !event.target.closest('#api-key-btn, #about-btn')) return;
        closeDrawer();
        sidebarEl('sidebar-toggle').focus();
    }, true);
    sidebarEl('sidebar-new').addEventListener('click', () => {
        if (elements.questionPhase.classList.contains('active')) { // already there: what is typed stays
            closeDrawer();
            elements.questionInput.focus();
            return;
        }
        if (!confirmDiscard()) return;
        closeDrawer();
        resetApp();
    });
    renderSidebar();
}
