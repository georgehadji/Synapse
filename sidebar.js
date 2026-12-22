/* ============================================
   SYNNOUS sidebar: where the saved questions are shown (changes/101_sidebar). A classic script: it shares the global
   scope with the other scripts (see index.html for the order). init() in app.js calls initSidebar(); history.js fills
   the panel and calls renderSidebar() whenever the account is known or changes.
   There is one panel (#history-panel) and two places for it: beside the page on a wide screen, and on a narrow one the
   dialog #historyModal, where the browser keeps the focus in, closes on Escape and gives the focus back.
   ============================================ */

const SIDEBAR_WIDE = '(width > 1080px)'; // the rail, the reading column and its margins; the same width as in style.css
let sidebarWide = null; // the media query of SIDEBAR_WIDE, live
let sidebarOpen = false;

const sidebarEl = id => document.getElementById(id);
// Only a signed-in person has saved questions to show.
const sidebarShown = () => sidebarOpen && Boolean(signedInId());
// A rail stays as it was left on this device. A drawer covers the page, so it never starts open.
const sidebarAtRest = () => sidebarWide.matches && UserStore.device.get(CONFIG.STORAGE.sidebar) === 'open';

// Sets the page from the state above; every change goes through here.
function renderSidebar() {
    const wide = sidebarWide.matches, shown = sidebarShown();
    const rail = sidebarEl('sidebar'), drawer = sidebarEl('historyModal'), panel = sidebarEl('history-panel'), toggle = sidebarEl('sidebar-toggle');
    if (drawer.open && (wide || !shown)) drawer.close();
    const host = wide ? rail : drawer;
    if (panel.parentElement !== host) host.append(panel);
    rail.hidden = !(wide && shown);
    if (!wide && shown && !drawer.open) {
        drawer.showModal();
        sidebarEl('history-title').focus(); // else the browser focuses the scrolling panel and draws a ring around it
    }
    toggle.hidden = !signedInId();
    toggle.setAttribute('aria-expanded', String(shown));
}

function setSidebar(open) {
    sidebarOpen = open;
    if (sidebarWide.matches) UserStore.device.set(CONFIG.STORAGE.sidebar, open ? 'open' : 'closed');
    renderSidebar();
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
    sidebarEl('sidebar-toggle').addEventListener('click', () => setSidebar(!sidebarOpen));
    sidebarEl('history-close').addEventListener('click', () => { setSidebar(false); sidebarEl('sidebar-toggle').focus(); });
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
