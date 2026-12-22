/* ============================================
   SYNNOUS theme: set before the first paint, so a saved dark choice never flashes light.
   A classic script in <head>, after config.js and before style.css; no defer.
   With nothing saved, data-theme stays unset and style.css follows the device (color-scheme: light dark).
   The toggle in the sidebar (app.js initThemeToggle) saves the choice.
   ============================================ */
(function () {
    try {
        const saved = localStorage.getItem(CONFIG.STORAGE.theme);
        if (saved === 'light' || saved === 'dark') document.documentElement.dataset.theme = saved;
    } catch (err) {
        // Storage blocked: follow the device
    }
})();
