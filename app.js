/* ============================================
   SYNNOUS - First Principles Thinking Engine
   ============================================ */

// ============================================
// Language Management
// ============================================

function setLanguage(lang) {
    if (!translations[lang]) lang = 'EN';
    // Update global variable and save to localStorage
    currentLang = lang;
    UserStore.device.set(CONFIG.STORAGE.lang, lang);
    
    // Update UI elements
    document.querySelectorAll('[data-i18n]').forEach(el => {
        const key = el.getAttribute('data-i18n');
        // translations is the only home of UI text: index.html elements carry the key, not the words.
        const text = tr(key, lang);
        if (!text) return;
        if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') el.placeholder = text;
        else el.innerText = text;
    });
    
    // Toggle state: style.css styles [aria-pressed="true"]
    const langEn = document.getElementById('lang-en');
    const langGr = document.getElementById('lang-gr');
    if (langEn && langGr) {
        langEn.setAttribute('aria-pressed', String(lang === 'EN'));
        langGr.setAttribute('aria-pressed', String(lang === 'GR'));
    }
    // Names of icon-only controls: the same home, set as the accessible name (and tooltip)
    document.querySelectorAll('[data-i18n-aria]').forEach(el => {
        const text = tr(el.getAttribute('data-i18n-aria'), lang);
        el.setAttribute('aria-label', text);
        if (el.tagName === 'BUTTON') el.title = text; // not the mode fieldset: its name is not shown (change 67)
    });
    document.documentElement.lang = langTag(lang);
    // Privacy and Terms hold both languages in one page, the Greek under #el
    document.querySelectorAll('a[href^="privacy.html"], a[href^="terms.html"]').forEach(a => {
        a.href = a.getAttribute('href').split('#')[0] + (lang === 'GR' ? '#el' : '');
    });
    // The landing page is one page per language
    document.querySelectorAll('a[href^="welcome"]').forEach(a => {
        a.href = lang === 'GR' ? 'welcome-el.html' : 'welcome.html';
        a.hreflang = langTag(lang);
    });

    showStartError(null); // written in the other language
    updateThemeToggle();
    labelHistory(); // its dates and Delete names are not single strings
    renderCredits(); // nor are its numbers
}

// The page language as a lang attribute writes it
const langTag = lang => (lang === 'GR' ? 'el' : 'en');

// A council seat's colour: ids 1-3 have a --color-<id> in style.css.
function thinkerColor(thinker) {
    return `var(--color-${thinker.id})`;
}

// Design tokens live in style.css :root; read them instead of repeating values here.
// A themed colour is light-dark(a, b): it is resolved to the one in use, as #rrggbb (the chart appends alpha).
function cssVar(name) {
    const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    if (!value.startsWith('light-dark(')) return value;
    const probe = document.body.appendChild(document.createElement('span'));
    probe.style.color = `var(${name})`;
    const rgb = getComputedStyle(probe).color.match(/\d+/g).slice(0, 3);
    probe.remove();
    return '#' + rgb.map(n => Number(n).toString(16).padStart(2, '0')).join('');
}

// The theme in use: the saved choice (theme.js), else the device's
function currentTheme() {
    return document.documentElement.dataset.theme
        || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
}

// The theme button: its name says what it switches to (the icon too, style.css .theme-toggle)
function updateThemeToggle() {
    const label = tr(currentTheme() === 'dark' ? 'theme_to_light' : 'theme_to_dark');
    document.querySelectorAll('.theme-toggle').forEach(btn => {
        btn.setAttribute('aria-label', label);
        if (!btn.classList.contains('rail-button')) btn.title = label; // the rail shows its own names (style.css)
    });
}

function initThemeToggle() {
    const redraw = () => {
        updateThemeToggle();
        // The chart read its colours when drawn: draw it again in the new ones
        if (window.insightChartInstance) createInsightChart(window.insightChartInstance.dimensions);
    };
    document.getElementById('theme-toggle').addEventListener('click', () => {
        const next = currentTheme() === 'dark' ? 'light' : 'dark';
        const apply = () => {
            document.documentElement.dataset.theme = next;
            try { UserStore.device.set(CONFIG.STORAGE.theme, next); } catch (err) { /* this visit only */ }
            redraw();
        };
        // The whole page changes brightness: a cross-fade instead of a one-frame flash. Opacity only, so it
        // also runs under reduced motion; browsers without view transitions switch at once.
        if (document.startViewTransition) document.startViewTransition(apply);
        else apply();
    });
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', redraw);
}

// ============================================
// State Management
// ============================================

// The mode a visit and a New Inquiry start in: one that every provider's key can run (MODES, `minLlms`).
const DEFAULT_MODE = 'refine';

const state = {
    question: '',
    verdict: '',
    verdictData: null, // checked verdict object from parseVerdict, or null
    verdictLang: 'EN', // language the verdict was requested in
    evidenceText: '', // the verdict's evidence note as plain lines, for Copy and the PDF (renderVerdict, change 79)
    // Current run of any mode. status: idle | debating | judging | done | error
    run: { id: 0, status: 'idle', controller: null },
    socratic: newSocratic(), // the Socratic dialogue after the verdict
    chat: newChat(), // the questions about the result on screen (chat.js)
    mode: DEFAULT_MODE, // 'debate' (Decide, which runs the jury) | 'brainstorm' | 'critique' | 'refine' | 'delphi', from the question phase's switch
    brainstorm: null, // { ideas, map, lang } of the last brainstorm (startBrainstorm)
    critique: null, // { steps, reason, lang, proposer, critic, sameLab } of the last critique (startCritique); proposer and critic are { model, name, color }
    refine: null, // { rounds, reason, lang, seat, grader, independent } of the last Refine run (startRefine); rounds: [{ round, answer, score, flaws, rationale, degraded }]
    delphi: null, // { rounds, dissent, result, converged, lang } of the last Delphi run (startDelphi, changes/60_delphi)
    jury: null, // { proposals, critiques, judge, ranking, sources, lang } of the last Decide run (startDebate, changes/62_jury)
    sources: [], // [{ id, title, url, excerpt }] the Decide question carries (initSources, changes/79_evidence-grounded-answers); never stored, but for keepDraft()
};

// turns: [{ role: 'socrates' | 'person', text, close }] (SynnousEngine.socraticTurn); ended: no
// answer may follow; maxTokens: a budget raised after a cut-off reply (0 = the default).
function newSocratic() {
    return { turns: [], ended: false, busy: false, maxTokens: 0, controller: null };
}

// Starts a new run, cancelling any run still in flight.
function beginRun() {
    cancelRun();
    resetChat();
    document.querySelectorAll('.inquiry-status').forEach(n => { n.textContent = ''; }); // the last result's "Saved"
    state.run = { id: state.run.id + 1, status: 'debating', controller: new AbortController(), cost: { usd: 0, priced: 0, unpriced: 0 },
        lang: SynnousEngine.questionLang(state.question, currentLang), // of the prompts, the result and the chat under it (change 144)
        provider: getProvider(), tier: getTier() }; // kept to its end (api.js runSettings)
    return state.run;
}

// What the current run's requests cost (reportUsage() in api.js), the dialogue after the verdict
// and the chat included. A request from an earlier, cancelled run carries that run's signal and is not counted.
window.addEventListener('synnous:usage', ({ detail }) => {
    const run = state.run;
    if (!run.cost || (detail.signal !== run.controller.signal && detail.signal !== state.socratic.controller?.signal && detail.signal !== state.chat.controller.signal)) return;
    if (detail.cost === null && detail.provider === 'credits') readCreditsLater(); // charged all the same: the server knows how much
    if (detail.provider !== run.provider) return; // the dialogue goes on with another provider: the line names the run's
    if (detail.cost === null) run.cost.unpriced++;
    else { run.cost.usd += detail.cost; run.cost.priced++; }
    document.querySelectorAll(`.run-cost[data-run="${run.id}"]`).forEach(updateRunCost);
});

// The lines under a result: that AI models wrote it, then what the run cost.
// The cost line, in dollars or in credits, stays hidden until a request reports a price (OpenRouter does; OpenAI reports tokens only), and says
// "at least" when some request reported none.
function runCostLine(lang) {
    const line = el('p', 'ai-disclaimer run-cost');
    Object.assign(line.dataset, { run: state.run.id, lang, provider: state.run.provider });
    updateRunCost(line);
    const notes = document.createDocumentFragment();
    notes.append(el('p', 'ai-disclaimer', tr('ai_note', lang)), line);
    return notes;
}

function updateRunCost(line) {
    const cost = state.run.cost;
    line.hidden = !cost || !cost.priced;
    if (line.hidden) return;
    const { lang, provider } = line.dataset;
    if (provider === 'credits') {
        const used = Math.max(1, Math.round(cost.usd * CONFIG.PROVIDERS.credits.perDollar));
        line.textContent = tr(cost.unpriced ? 'credits_used_at_least' : 'credits_used', lang).replace('{n}', creditsText(used, lang))
            + (Credits.state?.open ? ' ' + tr('credits_left', lang).replace('{n}', creditsText(Credits.state.balance, lang)) : '');
        return;
    }
    line.textContent = tr(cost.unpriced ? 'run_cost_at_least' : 'run_cost', lang)
        .replace('{cost}', SynnousEngine.formatCost(cost.usd)).replace('{provider}', CONFIG.PROVIDERS[provider].name);
}

// While a request is open and nothing streams yet (before the first turn, while the verdict is
// written), the progress track sweeps: the one loop in the app.
function setWaiting(on) {
    elements.consensusBar?.classList.toggle('is-waiting', on);
}

const runInFlight = () => state.run.status === 'debating' || state.run.status === 'judging';

// Stops everything that is paid for: the run in flight (fetch, typewriter, sleeps), the dialogue and the chat (change 125).
// Their texts stay until resetChat() or clearRun(). Safe to call when idle.
function cancelRun() {
    if ((runInFlight() || state.socratic.busy || state.chat.busy) && getProvider() === 'credits') readCreditsLater(); // the calls under way are charged to their end
    for (const { controller } of [state.run, state.socratic, state.chat]) controller?.abort();
    state.run = { id: state.run.id, status: 'idle', controller: null };
    document.getElementById('run-ready').textContent = '';
}

// ============================================
// DOM Elements
// ============================================

const elements = {
    // Phases
    questionPhase: document.getElementById('question-phase'),
    
    // Question Phase
    questionInput: document.getElementById('question-input'),
    questionSubmit: document.getElementById('question-submit'),
    
    // Selection Phase
    
    // Debate Phase
    arena: document.getElementById('arena'),
    currentSpeaker: document.getElementById('current-speaker'),
    
    // Verdict Phase
    verdictContent: document.getElementById('verdict-content'),
    
    // Footer
    currentYear: document.getElementById('current-year'),
    
    // Main Content (for print footer)
    mainContent: document.querySelector('.main-content'),
    
    // Consensus Bar
    consensusBar: document.getElementById('consensus-bar'),
    statusMessage: document.getElementById('status-message'),
    consensusPercentage: document.getElementById('consensus-percentage'),
    
    // Insight Chart
    insightChart: document.getElementById('insightChart'),
    
    // About Modal
    aboutBtn: document.getElementById('about-btn'),
    aboutModal: document.getElementById('aboutModal'),
    aboutClose: document.getElementById('about-close'),
    
    // Settings Modal
    apiKeyBtn: document.getElementById('api-key-btn'),
    settingsModal: document.getElementById('settingsModal'),
    settingsClose: document.getElementById('settings-close'),
};

// ============================================
// Utility Functions
// ============================================

function updateConsensus(progress) {
    // Clamp progress between 0 and 100
    const clampedProgress = Math.min(100, Math.max(0, progress));
    
    if (elements.consensusBar) {
        // Get or create the fill element
        let fillElement = elements.consensusBar.querySelector('.consensus-bar-fill');
        if (!fillElement) {
            fillElement = document.createElement('div');
            fillElement.className = 'consensus-bar-fill';
            elements.consensusBar.appendChild(fillElement);
        }
        fillElement.style.width = `${clampedProgress}%`;
        elements.consensusBar.setAttribute('aria-valuenow', Math.round(clampedProgress));
    }
    
    // This bar is the jury's progress, not agreement; the verdict reports agreement separately.
    if (elements.statusMessage) {
        elements.statusMessage.textContent = tr(clampedProgress < 100 ? 'status_debating' : 'status_complete');
    }
    
    if (elements.consensusPercentage) {
        elements.consensusPercentage.textContent = `${Math.round(clampedProgress)}%`;
    }
    
    // Trigger success effect when reaching 100%
    if (clampedProgress >= 100) {
        const consensusContainer = document.querySelector('.consensus-container');
        if (consensusContainer && !consensusContainer.classList.contains('complete')) {
            consensusContainer.classList.add('complete');
            // Remove the class after animation completes
            setTimeout(() => {
                consensusContainer.classList.remove('complete');
            }, 600);
        }
    }
}

// Scripted scrolls honour the reduced-motion setting, which the CSS rule cannot reach.
function scrollBehavior() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
}

// Rejects with an AbortError as soon as `signal` aborts, so a cancelled run
// stops at its next await and never writes to the page again.
function sleep(ms, signal) {
    return new Promise((resolve, reject) => {
        if (signal && signal.aborted) return reject(new DOMException('Aborted', 'AbortError'));
        const onAbort = () => {
            clearTimeout(timer);
            reject(new DOMException('Aborted', 'AbortError'));
        };
        const timer = setTimeout(() => {
            if (signal) signal.removeEventListener('abort', onAbort);
            resolve();
        }, ms);
        if (signal) signal.addEventListener('abort', onAbort, { once: true });
    });
}

// ============================================
// Phase Management
// ============================================

// Shows `<name>-phase` and hides every other <section class="phase">. Focus moves to the new screen's heading,
// so it is not left on a hidden button (change 51). The question screen focuses the question box, except after a
// tap on a touch screen, where that would open the keyboard: then its label (changes 52, 53).
function showPhase(phaseName) {
    const byKeyboard = document.activeElement?.matches(':focus-visible');
    document.querySelectorAll('.phase').forEach(p => p.classList.toggle('active', p.id === `${phaseName}-phase`));
    if (phaseName === 'question') applyModes(); // a mode hidden while away is re-picked here (change 67)
    markOpenInquiry();
    (document.querySelector(`#${phaseName}-phase h2[tabindex="-1"]`)
        || (byKeyboard || !matchMedia('(pointer: coarse)').matches ? elements.questionInput : document.getElementById('question-label')))?.focus();
}

// ============================================
// Question Phase
// ============================================

function initQuestionPhase() {
    // Auto-focus textarea on page load
    if (elements.questionInput) {
        elements.questionInput.focus();
        // As on Grok (changes/54_grok-composer): once the question wraps, it takes the box's whole width and
        // the buttons drop to a row below. Back to one row only when the question is empty, so a text that
        // fits the wider line cannot flip the layout to and fro. Only with text: an empty box is one row
        // (style.css), and a tall empty box would flip on every resize (change 56).
        const composer = elements.questionInput.closest('.composer');
        new ResizeObserver(() => composer.classList.toggle('is-tall', elements.questionInput.value !== ''
            && (composer.classList.contains('is-tall') || elements.questionInput.offsetHeight > 40))).observe(elements.questionInput);
    }
    
    document.querySelectorAll('input[name="mode"]').forEach(radio => {
        radio.addEventListener('change', () => applyMode(radio.value));
    });

    // The mode menu (changes/72_mode-menu): open, focus is on the chosen mode, so the arrow keys move between
    // modes (each one applied as it is reached); a click or tap, Enter or Space chooses and closes it, and
    // the question takes the focus. Arrow keys also fire a click on the radio, so only a pointer's click closes.
    const modeMenu = document.getElementById('mode-menu');
    let byPointer = false;
    modeMenu.addEventListener('pointerdown', () => { byPointer = true; });
    modeMenu.addEventListener('toggle', (e) => {
        byPointer = false;
        if (e.newState === 'open') modeMenu.querySelector('input[name="mode"]:checked')?.focus();
    });
    const chooseMode = () => { modeMenu.hidePopover(); elements.questionInput.focus(); };
    modeMenu.addEventListener('click', (e) => { if (byPointer && e.target.matches('input[name="mode"]')) chooseMode(); });
    modeMenu.addEventListener('keydown', (e) => {
        byPointer = false;
        if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('input[name="mode"]')) { e.preventDefault(); e.target.checked = true; applyMode(e.target.value); chooseMode(); }
    });

    document.getElementById('premium-toggle').addEventListener('click', () => {
        UserStore.set(CONFIG.STORAGE.tier, getTier() === 'premium' ? 'standard' : 'premium');
        applyTier();
    });
    applyTier();
    initSources();

    elements.questionSubmit.addEventListener('click', () => {
        const question = elements.questionInput.value.trim();
        if (question && collectSources()) {
            const provider = getProvider();
            if (provider !== 'credits' && !getApiKey(provider)) { // credits: the server asks for the sign-in
                return canConnect(provider) ? showStartError(tr('connect_intro'), true, true) : showStartError(errorMessage(new ApiError('no_key')));
            }
            dropDraft();
            state.question = question; // as typed: every sink escapes it (textContent, escapeHtml, fenceSafe)
            MODES[state.mode].start(); // fixed models, no council to pick (change 84)
        }
    });
    
    // Enter starts the run in every mode; Shift+Enter is a new line, and so is Enter while an IME is composing.
    elements.questionInput.addEventListener('input', () => showStartError(null));
    elements.questionInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
            e.preventDefault();
            elements.questionSubmit.click();
        }
    });
}

// ============================================
// Source excerpts (Decide; changes/79_evidence-grounded-answers)
// ============================================

// Rows of title, https link and pasted excerpt, built here and held in the page only (never stored); the
// Decide question carries what collectSources() accepted as state.sources.
function initSources() {
    const list = document.getElementById('sources-list');
    const add = document.getElementById('sources-add');
    const field = (key, input, max) => {
        const label = document.createElement('label');
        label.className = 'sources-field';
        const text = document.createElement('span');
        text.setAttribute('data-i18n', key);
        text.textContent = tr(key);
        if (max) input.maxLength = max; // title and excerpt have none: over a limit, collectSources refuses instead of the browser cutting the paste
        label.append(text, input);
        return label;
    };
    const addRow = () => {
        if (list.children.length >= CONFIG.SOURCES.max) return;
        const row = document.createElement('div');
        row.className = 'sources-row';
        const title = Object.assign(document.createElement('input'), { type: 'text', className: 'sources-title' });
        const url = Object.assign(document.createElement('input'), { type: 'url', className: 'sources-url', inputMode: 'url' });
        const excerpt = Object.assign(document.createElement('textarea'), { className: 'sources-excerpt', rows: 4 });
        const remove = document.createElement('button');
        remove.type = 'button';
        remove.className = 'btn-secondary sources-remove';
        remove.setAttribute('data-i18n', 'sources_remove');
        remove.textContent = tr('sources_remove');
        remove.addEventListener('click', () => { row.remove(); clearSourcesError(); add.hidden = false; (list.lastElementChild ? list.lastElementChild.querySelector('input') : add).focus(); });
        row.append(field('sources_title', title), field('sources_url', url, 2048),
            field('sources_excerpt', excerpt), remove);
        list.appendChild(row);
        add.hidden = list.children.length >= CONFIG.SOURCES.max;
        title.focus();
    };
    add.addEventListener('click', addRow);
    list.addEventListener('input', e => { if (e.target.hasAttribute('aria-invalid')) clearSourcesError(); });
    document.getElementById('sources-box').addEventListener('toggle', (e) => { if (e.target.open && !list.children.length) addRow(); });
}

// The rows of the page as [{ title, url, excerpt }].
function sourceRows() {
    return [...document.querySelectorAll('#sources-list .sources-row')].map(row => ({
        title: row.querySelector('.sources-title').value, url: row.querySelector('.sources-url').value, excerpt: row.querySelector('.sources-excerpt').value,
    }));
}

// The question, its mode and sources, kept in this tab while the person is on Stripe's page (modals.js buyCredits()) or
// OpenRouter's (connectOpenRouter()): the one in the box, or the one a run that did not finish was about. Put back, once, when the same person returns.
const DRAFT_KEY = 'synapse_draft';
function keepDraft() {
    const { draftMode, status } = state.run, typed = elements.questionInput.value; // draftMode: it waits behind a saved inquiry (history.js)
    const [question, mode] = elements.questionPhase.classList.contains('active') ? [typed, state.mode] : draftMode ? [typed, draftMode] : [status === 'done' ? '' : state.question, state.mode];
    if (!question.trim()) return;
    try { sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ user: Auth.state.user?.id ?? null, question, mode, sources: sourceRows() })); }
    catch (err) { /* storage blocked or full: the question is lost, what they went for is not */ }
}
// Another question is asked: one still kept from a trip that ended with the browser's Back is old.
function dropDraft() {
    try { sessionStorage.removeItem(DRAFT_KEY); } catch (err) { /* storage blocked: nothing is kept */ }
}
function restoreDraft() {
    let draft = null;
    try {
        draft = JSON.parse(sessionStorage.getItem(DRAFT_KEY));
        if (awaitsAccount(draft?.user)) return;
        sessionStorage.removeItem(DRAFT_KEY);
    } catch (err) { /* none */ }
    if (!draft || draft.user !== (Auth.state.user?.id ?? null) || (elements.questionInput.value && elements.questionInput.value !== draft.question)) return; // the browser may have put the question back itself
    applyMode(draft.mode);
    elements.questionInput.value = draft.question;
    elements.questionInput.dispatchEvent(new Event('input')); // its height follows
    for (const { title, url, excerpt } of draft.sources) {
        if (!title && !url && !excerpt) continue;
        document.getElementById('sources-add').click();
        const row = document.getElementById('sources-list').lastElementChild;
        row.querySelector('.sources-title').value = title;
        row.querySelector('.sources-url').value = url;
        row.querySelector('.sources-excerpt').value = excerpt;
        document.getElementById('sources-box').open = true;
    }
}

// Something kept in the tab belongs to `user`, and the sign-in service has not answered: it may still be them, and then the page starts over.
const awaitsAccount = user => Boolean(user) && Auth.unavailable && !Auth.state.user;

// The language of the landing page this tab came from (welcome.js), read once; null when it came from elsewhere.
function takePageLanguage() {
    try {
        const lang = sessionStorage.getItem('synnous_lang');
        sessionStorage.removeItem('synnous_lang');
        return lang;
    } catch (err) { return null; } // storage blocked
}

// Who comes from the landing page (welcome.js) finds the mode picked there; the question typed there, if any, is put in the
// box once. It is not sent, and it never replaces what the box holds.
function takeAskedQuestion() {
    let asked = null, mode = '';
    try {
        asked = sessionStorage.getItem('synnous_ask');
        mode = sessionStorage.getItem('synnous_mode');
        for (const key of ['synnous_ask', 'synnous_mode']) sessionStorage.removeItem(key);
    } catch (err) { /* storage blocked: the box stays empty */ }
    if (asked === null || elements.questionInput.value) return;
    if (shownModes().includes(mode)) applyMode(mode);
    if (!asked) return;
    elements.questionInput.value = asked;
    elements.questionInput.dispatchEvent(new Event('input')); // its height follows
}

// Takes the rows into state.sources (none outside Decide). A broken limit shows its message, opens the box and
// returns false, so the question does not go on. The field that broke it is marked and takes the focus.
function collectSources() {
    const error = document.getElementById('sources-error');
    clearSourcesError();
    if (!MODES[state.mode].sources) { state.sources = []; return true; }
    const result = SynnousEngine.normalizeSources(sourceRows(), CONFIG.SOURCES);
    if (!result.error) { state.sources = result.sources; return true; }
    const limit = { too_many: CONFIG.SOURCES.max, title_long: CONFIG.SOURCES.titleChars, excerpt_long: CONFIG.SOURCES.excerptChars, total_long: CONFIG.SOURCES.totalChars }[result.error];
    error.textContent = tr('sources_err_' + result.error).replace('{n}', limit);
    error.hidden = false;
    document.getElementById('sources-box').open = true;
    const field = { title_long: '.sources-title', excerpt_long: '.sources-excerpt', bad_url: '.sources-url' }[result.error]; // the others are about all rows
    if (field) {
        const input = document.querySelectorAll('#sources-list .sources-row')[result.row].querySelector(field);
        input.setAttribute('aria-invalid', 'true');
        input.setAttribute('aria-describedby', 'sources-error');
        input.focus();
    }
    error.scrollIntoView({ behavior: scrollBehavior(), block: 'nearest' }); // on a phone the line sits below the fold
    return false;
}

function clearSourcesError() {
    document.getElementById('sources-error').hidden = true;
    document.querySelectorAll('#sources-list [aria-invalid]').forEach(input => {
        input.removeAttribute('aria-invalid');
        input.removeAttribute('aria-describedby');
    });
}

// New Inquiry: no excerpt carries over to the next question.
function clearSources() {
    state.sources = [];
    document.getElementById('sources-list').textContent = '';
    document.getElementById('sources-add').hidden = false;
    document.getElementById('sources-error').hidden = true;
    document.getElementById('sources-box').open = false;
}

// Consolidated function to trigger debate start (used by both Magic Start and manual button)
function triggerDebateStart() {
    const debateQuestion = document.getElementById('debate-question');
    if (debateQuestion) debateQuestion.textContent = state.question;

    showPhase('debate');
    setTimeout(() => window.scrollTo({ top: 0, behavior: scrollBehavior() }), 100);

    startDebate();
}

// ============================================
// Shared UI helpers (all modes)
// ============================================

// A Copy button for the text getText() returns when clicked, labelled in the given language.
function copyButton(getText, lang) {
    const button = el('button', 'btn-copy');
    button.type = 'button';
    button.title = tr('copy', lang);
    const label = el('span', 'copy-text', tr('copy', lang));
    const icon = el('span', 'copy-icon');
    icon.setAttribute('aria-hidden', 'true');
    icon.append(document.getElementById('copy-icon').content.cloneNode(true));
    button.append(icon, label);
    button.addEventListener('click', async () => {
        const text = getText();
        try {
            await navigator.clipboard.writeText(text);
        } catch (err) {
            // Fallback for older browsers
            const textArea = document.createElement('textarea');
            textArea.value = text;
            document.body.appendChild(textArea);
            textArea.select();
            const copied = document.execCommand('copy');
            document.body.removeChild(textArea);
            if (!copied) { showNotice(tr('copy_failed', lang)); return; }
        }
        button.classList.add('copied');
        label.textContent = tr('copied', lang);
        setTimeout(() => {
            button.classList.remove('copied');
            label.textContent = tr('copy', lang);
        }, 2000);
    });
    return button;
}

// The progress banner of a multi-round run (Critique, Refine, Pythia, Brainstorm; changes 85, 90, 92): the status line, then the plain
// statement that this is a draft; empty text clears it. Draft tags mark each step until the run ends (endRun), and
// the final answer's place says it is not ready.
function setRunStatus(node, text, lang = currentLang) {
    if (!text) { node.textContent = ''; return; }
    if (node.children.length !== 2) node.replaceChildren(el('span', 'run-line'), ' ', el('span', 'run-note-text'));
    node.lang = langTag(lang);
    const [line, note] = node.children;
    line.textContent = text;
    const noteText = tr('progress_note', lang);
    if (note.textContent !== noteText) note.textContent = noteText; // unchanged text is not announced again
}
function draftTag(lang) { return el('span', 'draft-tag', tr('draft_label', lang)); }
// The steps of the run whose answer goes in `boxId`: a <details> above it (index.html).
const runSteps = boxId => document.getElementById(boxId).closest('.phase').querySelector('.run-steps');
// The steps and the answer stay in the run's language when the page changes its own: a screen reader needs to know which (change 121).
function markRunLang(boxId, lang) {
    for (const node of [document.getElementById(boxId), ...runSteps(boxId).querySelectorAll(':scope > :not(summary)')]) node.lang = langTag(lang);
}
function pendingFinal(boxId, lang, key = 'final_pending') {
    markRunLang(boxId, lang);
    document.getElementById(boxId).appendChild(el('p', 'final-pending', tr(key, lang)));
    runSteps(boxId).open = true;
}
// Whether a run stopped because replies failed (Critique, Refine). The line that says so then stands before the answer it
// warns about; any other reason to stop comes after it.
const stoppedByFailure = reason => /error|unavailable$/.test(reason);
// The steps fold so the answer is at once in view, but not under a reader who has scrolled, nor after an error,
// when they may be all there is. An inquiry from History ('done' before it is drawn) opens folded.
// `finalStep` is the place in the list of the step that became the answer: it is no "Earlier version" (change 118).
// A run that ends with a result says so to a screen reader; an error has its own alert, and Decide moves the focus instead.
function endRun(boxId, listId, lang, finalStep = -1) {
    const { status } = state.run;
    markRunLang(boxId, lang);
    if (runInFlight()) {
        const ready = document.getElementById('run-ready');
        ready.lang = langTag(lang);
        ready.textContent = tr('run_ready', lang);
    }
    runSteps(boxId).open = status === 'error' || (status !== 'done' && window.scrollY > 0);
    document.querySelectorAll(`#${boxId} .final-pending`).forEach(n => n.remove());
    if (finalStep >= 0) document.getElementById(listId).children[finalStep]?.querySelector('.draft-tag')?.remove();
    document.querySelectorAll(`#${listId} .draft-tag`).forEach(n => { n.textContent = tr('draft_done', lang); n.classList.add('is-done'); });
}

// A model's answer as formatted text (trusted.js; change 134).
function markdownBlock(text, className = '') {
    const node = document.createElement('div');
    node.className = ('md-answer critique-answer ' + className).trim();
    node.innerHTML = trusted.createHTML(text);
    return node;
}

function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
}

// The alert a failed run leaves (debate arena, brainstorm phase).
function errorBox(error, lang = currentLang) {
    const box = el('div', 'debate-message is-error');
    box.setAttribute('role', 'alert');
    box.lang = langTag(lang);
    box.append(el('div', 'debate-speaker', tr('error_label', lang)), el('div', 'debate-text', errorMessage(error, lang, state.run.provider)));
    // A message that sends one to Settings brings it along (change 103); its texts call it by its title
    if (errorMessage(error, lang, state.run.provider).includes(tr('settings_title', lang))) {
        box.append(settingsButton(lang));
    }
    return box;
}

function settingsButton(lang = currentLang) {
    const open = el('button', 'btn-settings btn-settings-secondary', tr('settings_title', lang));
    open.type = 'button';
    open.addEventListener('click', () => elements.apiKeyBtn.click());
    return open;
}

// A manual popover, so the top layer shows it above an open Settings or About dialog; placed inside
// that dialog, since a modal dialog makes the rest of the page inert (not clickable, not announced).
// One at a time. It stays until closed or replaced, so there is time to do what it asks; `leaves`: it asks nothing.
function showNotice(message, leaves = false) {
    document.querySelectorAll('.notice-toast').forEach(old => old.remove());
    const toast = el('div', 'notice-toast'), text = el('span', '', message), host = document.querySelector('dialog[open]'), before = document.activeElement;
    text.setAttribute('role', 'alert');
    toast.popover = 'manual';
    const close = () => {
        if (toast.contains(document.activeElement)) before?.focus();
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    };
    const button = el('button', 'notice-close', '×');
    button.type = 'button';
    button.setAttribute('aria-label', tr('close_label'));
    button.addEventListener('click', close);
    toast.append(text, button);
    (host || document.body).appendChild(toast);
    host?.addEventListener('close', () => toast.remove(), { once: true }); // else it is there when the dialog opens again
    toast.showPopover();
    requestAnimationFrame(() => toast.classList.add('show'));
    if (leaves) setTimeout(close, 4000);
}

// Under the chat box: why Send started nothing, with the way to Settings and, with `connect`, to OpenRouter first. A `note` explains, nothing went wrong. null clears it.
function showStartError(message, connect = false, note = false) {
    const line = document.getElementById('start-error');
    if (line.contains(document.activeElement)) elements.questionSubmit.focus(); // its button goes: Send is the next step
    line.hidden = !message;
    line.classList.toggle('sources-error', !note);
    line.textContent = message || '';
    if (message && connect) line.append(connectButton());
    if (message) line.append(settingsButton());
}

// A result is final (changes/98_saved-inquiries): history.js saves it for a signed-in person.
function announceInquiry(mode) {
    window.dispatchEvent(new CustomEvent('synnous:inquiry', { detail: { mode } }));
}

// A run in flight is paid for, and a dialogue or chat in progress is the user's work: ask before discarding either.
function confirmDiscard() {
    const ask = runInFlight() ? 'confirm_leave_' + state.mode : socraticInProgress() || chatInProgress() ? 'confirm_leave_dialogue' : null;
    return !ask || confirm(tr(ask));
}

// The one way out of a run or a result (change 125): ask, close the drawer, go. Run again asks its own question (chat.js).
function leaveTo(go) {
    if (!confirmDiscard()) return;
    closeDrawer();
    go();
}

// Back, in every mode.
function backToQuestion() {
    const { draftMode, reopened } = state.run;
    cancelRun();
    resetChat();
    state.jury = null;
    // From a saved inquiry: a question that was being written waits in the box, in its own mode; else the saved one goes there
    if (draftMode && (elements.questionInput.value.trim() || sourceRows().length)) applyMode(draftMode);
    else if (reopened) { clearSources(); elements.questionInput.value = state.question; }
    showPhase('question');
}

// New Inquiry and the logo: cancel any run and restore every phase to its first-load state,
// including what startDebate() and triggerDebateStart() hid. `again` ({ mode, question }): what the question box then holds (chat.js runAgain).
function resetApp(again) {
    const appContainer = document.querySelector('.app-container');
    if (appContainer?.classList.contains('is-leaving')) return; // a second click during the fade
    // Leaving an inquiry opened from History: the question box, its sources and mode are from before it, so they stay.
    const { draftMode, reopened } = state.run;
    cancelRun(); // now, not after the fade
    // ============================================
    // Smooth Fade-Out Transition
    // ============================================
    // The page fades out (.is-leaving, --dur-screen in style.css); the question screen then fades in by itself
    appContainer?.classList.add('is-leaving');
    
    setTimeout(() => {
        // 1. Clear userQuery textarea
        if (!draftMode || again) {
            if (elements.questionInput) elements.questionInput.value = again?.question ?? '';
            if (!again || reopened) clearSources(); // a run asked again keeps its own; a saved one has none, and those in the box are another question's
        }
        clearRun();
        const mode = again?.mode ?? draftMode;
        applyMode(shownModes().includes(mode) ? mode : DEFAULT_MODE);
        showPhase('question');
        appContainer?.classList.remove('is-leaving');
        window.scrollTo({ top: 0, behavior: scrollBehavior() });
        elements.questionInput?.focus();
    }, 300); // shortcut: a little over --dur-screen (240ms); change both together
}

// Empties every result screen and its state: what resetApp() and opening a saved inquiry (history.js) start from.
function clearRun() {
    cancelRun();
    resetChat();
    document.querySelectorAll('.inquiry-status').forEach(n => { n.textContent = ''; });
    for (const mode of Object.values(MODES)) mode.clear();
    Object.assign(state, { question: '', jury: null, verdict: '', verdictData: null, verdictResult: null, evidenceText: '', socratic: newSocratic(),
        brainstorm: null, critique: null, refine: null, delphi: null });
}

// An element whose text follows the page language: setLanguage() relabels it via data-i18n.
function i18nEl(tag, className, key) {
    const node = el(tag, className, tr(key));
    node.dataset.i18n = key;
    return node;
}

// The Premium button (changes/44_premium-tier): shown where OpenRouter's models are, pressed on Premium, with
// its note.
function applyTier() {
    const premium = getTier() === 'premium';
    const button = document.getElementById('premium-toggle');
    button.hidden = !SynnousEngine.speaksOpenRouter(getProvider());
    button.setAttribute('aria-pressed', String(premium));
    document.getElementById('premium-note').hidden = button.hidden || !premium;
}

// What the page knows of each mode (change 126); the functions are in the mode's own file. `minLlms`: it needs that many
// models (changes/65_modes-by-llms). `sources`: it reads the excerpts. `clear` empties its screen, not its part of `state`
// (clearRun): its start calls it too. A saved mode (changes/98_saved-inquiries) also has `reopen`, which draws it again,
// `savedLine`, the line under its result, `saved`, what packInquiry() reads, and `text`, the result as the chat gets it. Pythia is not saved.
const MODES = {
    debate: { name: 'mode_decide', start: triggerDebateStart, clear: clearDebatePhase, minLlms: 2, sources: true,
        reopen: reopenDebate, savedLine: 'verdict-saved', saved: savedDebateRun, text: debateText },
    brainstorm: { name: 'mode_brainstorm', start: triggerBrainstormStart, clear: clearBrainstormPhase,
        reopen: reopenBrainstorm, savedLine: 'brainstorm-saved', saved: savedBrainstormRun, text: brainstormText },
    critique: { name: 'mode_critique', start: triggerCritiqueStart, clear: clearCritiquePhase, minLlms: 2,
        reopen: reopenCritique, savedLine: 'critique-saved', saved: savedCritiqueRun, text: critiqueText },
    refine: { name: 'mode_refine', start: triggerRefineStart, clear: clearRefinePhase,
        reopen: reopenRefine, savedLine: 'refine-saved', saved: savedRefineRun, text: refineText },
    delphi: { name: 'mode_delphi', start: triggerDelphiStart, clear: clearDelphiPhase, minLlms: 2 },
};

// The modes the active provider's key can run, in the table's order. Until a key is saved, all of them: the run asks for one.
// Also while the account is unknown: the key read then may be another owner's, and the refresh that follows hides the rest.
function shownModes() {
    const provider = getProvider();
    const llms = Auth.state.status !== 'loading' && getApiKey(provider) ? CONFIG.PROVIDERS[provider].llms ?? Infinity : Infinity;
    return Object.keys(MODES).filter(mode => (MODES[mode].minLlms || 1) <= llms);
}

// Hides the modes the key cannot run in the mode menu. A hidden chosen mode gives way to the first shown one, but only
// on the question screen: the council screen or a run keeps the mode the user chose (change 67).
// Called by updateApiKeyStatus() (modals.js: at start, on a provider switch, a saved or cleared key) and by
// showPhase('question').
function applyModes() {
    const shown = shownModes();
    document.querySelectorAll('input[name="mode"]').forEach(r => { r.closest('label').hidden = !shown.includes(r.value); });
    if (!shown.includes(state.mode) && elements.questionPhase.classList.contains('active')) applyMode(DEFAULT_MODE);
}

// The mode menu on the question phase: the mode button, label and placeholder follow it, and Critique and Refine,
// which have no council, name their own start on the submit button.
function applyMode(mode) {
    state.mode = Object.hasOwn(MODES, mode) ? mode : DEFAULT_MODE;
    showStartError(null);
    const suffix = state.mode === 'debate' ? '' : '_' + state.mode;
    document.querySelector('label[for="question-input"]').setAttribute('data-i18n', 'questionLabel' + suffix);
    elements.questionInput.setAttribute('data-i18n', 'placeholder' + suffix);
    elements.questionSubmit.setAttribute('data-i18n-aria', 'questionSubmit' + suffix);
    document.querySelectorAll('input[name="mode"]').forEach(r => { r.checked = r.value === state.mode; });
    document.getElementById('sources-box').hidden = !MODES[state.mode].sources; // excerpts are kept, not used, in other modes (change 79)
    document.getElementById('mode-button-text').setAttribute('data-i18n', MODES[state.mode].name);
    setLanguage(currentLang);
}

// ============================================
// Initialization
// ============================================

function init() {
    // Set current year
    elements.currentYear.textContent = new Date().getFullYear();
    elements.mainContent?.setAttribute('data-year', new Date().getFullYear().toString()); // the printed footer (style.css)
    elements.mainContent?.setAttribute('data-credit', CONFIG.CREDIT.name);
    document.querySelectorAll('a[data-credit]').forEach(a => { a.href = CONFIG.CREDIT.url; a.textContent = CONFIG.CREDIT.name; });
    
    // Initialize phases
    initQuestionPhase();
    initVerdictPhase();
    initChat();
    
    initThemeToggle();

    // Initialize About modal
    initAboutModal();
    
    // Initialize Settings modal
    initSettingsModal();
    initAccountSection();
    initSidebar();
    initHistory();
    
    // ============================================
    // Language Switcher - Direct Event Listeners
    // ============================================
    const langEn = document.getElementById('lang-en');
    const langGr = document.getElementById('lang-gr');
    
    if (langEn) {
        langEn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            setLanguage('EN');
        });
    }
    
    if (langGr) {
        langGr.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            setLanguage('GR');
        });
    }
    
    // Every button that leaves a run or a result says where to: Back ("question"), New Inquiry and the logos ("new")
    document.addEventListener('click', event => {
        const to = event.target.closest('[data-leave]')?.dataset.leave;
        if (to) leaveTo(to === 'question' ? backToQuestion : () => resetApp());
    });
    
    // The question screen's mode, and with it the page language
    currentLang = takePageLanguage() || currentLang;
    applyMode(state.mode);
    
    // Show initial phase
    showPhase('question');
    takeAskedQuestion();
    
    // Development only: ?api_key=... is stored when no key is set, on file:// or localhost, so a
    // crafted link cannot plant someone else's key on a hosted copy. An "sk-or-" key is an
    // OpenRouter key (and selects OpenRouter if no provider was chosen). Removed from the address
    // bar (and so from history) either way.
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.has('api_key')) {
        const isLocal = location.protocol === 'file:' || ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
        const key = urlParams.get('api_key');
        const provider = key.startsWith('sk-or-') ? 'openrouter' : 'openai';
        const slot = CONFIG.PROVIDERS[provider].storage.key;
        if (isLocal && !UserStore.get(slot)) {
            UserStore.set(slot, key);
            if (provider === 'openrouter' && !UserStore.get(CONFIG.STORAGE.provider)) UserStore.set(CONFIG.STORAGE.provider, provider);
            applyModes(); // the modes were filtered before this key existed (change 67)
        }
        urlParams.delete('api_key');
        cleanAddress();
    }

    // Back from Stripe's payment page (api/credits.mjs names the address): Settings opens once the person is known
    if (urlParams.has('credits')) {
        Credits.returned(urlParams.get('credits') === 'done' ? 'done' : 'cancel');
        urlParams.delete('credits');
        cleanAddress();
    }

    function cleanAddress() {
        const rest = urlParams.toString();
        history.replaceState(null, '', location.pathname + (rest ? '?' + rest : '') + location.hash);
    }

    // Accounts (changes/94_accounts): last, so everything above (the key seeding too) ran before an owner could be
    // set, in the anonymous namespace. While the session is being confirmed, Run and Settings wait.
    startAccounts(Auth, {
        cancelRun,
        reload: () => location.reload(),
        refresh: (account) => {
            const waiting = account.status === 'loading';
            elements.questionSubmit.disabled = waiting;
            elements.apiKeyBtn.disabled = waiting;
            renderAccount(account);
            renderHistoryAccess();
            applyTier();
            applyModes();
            if (waiting) return;
            restoreDraft();
            finishConnect();
            if (account.status !== 'authenticated') return;
            const how = Credits.takeReturn();
            if (how) showPurchase(how);
            else if (getProvider() === 'credits') readCredits(); // the line under a result says what is left
        },
    });
}

// Start the application
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}
