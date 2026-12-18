/* ============================================
   SYNAPSE - First Principles Thinking Engine
   ============================================ */

// ============================================
// Language Management
// ============================================

function setLanguage(lang) {
    if (!translations[lang]) lang = 'EN';
    // Update global variable and save to localStorage
    currentLang = lang;
    localStorage.setItem(CONFIG.STORAGE.lang, lang);
    
    // Card text (field, quote) follows the language: redraw the grid if it is on screen.
    if (elements.thinkersGrid.children.length) renderThinkers();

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
    document.documentElement.lang = lang === 'GR' ? 'el' : 'en';

    updateThemeToggle();
    updateSelectionCounter();
    renderEra();
}

// THINKERS (the roster) lives in roster.js. Each id has a --color-<id> in style.css.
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

// The header toggle: its name says what it switches to (the icon too, style.css .theme-toggle)
function updateThemeToggle() {
    const btn = document.getElementById('theme-toggle');
    const label = tr(currentTheme() === 'dark' ? 'theme_to_light' : 'theme_to_dark');
    btn.setAttribute('aria-label', label);
    btn.title = label;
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
            try { localStorage.setItem(CONFIG.STORAGE.theme, next); } catch (err) { /* this visit only */ }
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

const state = {
    question: '',
    selectedThinkers: [],
    verdict: '',
    verdictData: null, // checked verdict object from parseVerdict, or null
    verdictLang: 'EN', // language the verdict was requested in
    evidenceText: '', // the verdict's evidence note as plain lines, for Copy and the PDF (renderVerdict, change 79)
    era: '', // footer era: '' (hidden) or FUTURE_ERA (after a verdict)
    autoStartTimeout: null, // Track auto-start timeout for cancellation
    // Current run of any mode. status: idle | debating | judging | done | error
    run: { id: 0, status: 'idle', controller: null },
    socratic: newSocratic(), // dialogue with Socrates after the verdict
    mode: 'debate', // 'debate' (Decide, which runs the jury) | 'brainstorm' | 'critique' | 'refine' | 'delphi', from the question phase's switch
    brainstorm: null, // { ideas, map, lang } of the last brainstorm (startBrainstorm)
    critique: null, // { steps, reason, lang, proposer, critic, sameLab } of the last critique (startCritique); proposer and critic are { model, name, color }
    refine: null, // { rounds, reason, lang, seat } of the last Refine run (startRefine); rounds: [{ round, answer, score, flaws, degraded }]
    delphi: null, // { rounds, dissent, result, converged, lang } of the last Delphi run (startDelphi, changes/60_delphi)
    jury: null, // { proposals, critiques, judge, ranking, sources, lang } of the last Decide run (startDebate, changes/62_jury)
    sources: [], // [{ id, title, url, excerpt }] the Decide question carries (initSources, changes/79_evidence-grounded-answers); never stored
};

// turns: [{ role: 'socrates' | 'person', text, close }] (SynapseEngine.socraticTurn); ended: no
// answer may follow; maxTokens: a budget raised after a cut-off reply (0 = the default).
function newSocratic() {
    return { turns: [], ended: false, busy: false, maxTokens: 0, controller: null };
}

// Starts a new run, cancelling any run still in flight.
function beginRun() {
    cancelRun();
    state.run = { id: state.run.id + 1, status: 'debating', controller: new AbortController(), cost: { usd: 0, priced: 0, unpriced: 0 } };
    return state.run;
}

// What the current run's requests cost (reportUsage() in api.js), the dialogue after the verdict
// included. A request from an earlier, cancelled run carries that run's signal and is not counted.
window.addEventListener('synapse:usage', ({ detail }) => {
    const run = state.run;
    if (!run.cost || (detail.signal !== run.controller.signal && detail.signal !== state.socratic.controller?.signal)) return;
    if (detail.cost === null) run.cost.unpriced++;
    else { run.cost.usd += detail.cost; run.cost.priced++; }
    document.querySelectorAll(`.run-cost[data-run="${run.id}"]`).forEach(updateRunCost);
});

// The line under a result that says what the run cost. Hidden until a request reports a price
// (OpenRouter does; OpenAI reports tokens only), and "at least" when some request reported none.
function runCostLine(lang) {
    const line = el('p', 'ai-disclaimer run-cost');
    Object.assign(line.dataset, { run: state.run.id, lang, provider: CONFIG.PROVIDERS[getProvider()].name });
    updateRunCost(line);
    return line;
}

function updateRunCost(line) {
    const cost = state.run.cost;
    line.hidden = !cost || !cost.priced;
    if (line.hidden) return;
    line.textContent = tr(cost.unpriced ? 'run_cost_at_least' : 'run_cost', line.dataset.lang)
        .replace('{cost}', SynapseEngine.formatCost(cost.usd)).replace('{provider}', line.dataset.provider);
}

// While a request is open and nothing streams yet (before the first turn, while the verdict is
// written), the progress track sweeps: the one loop in the app.
function setWaiting(on) {
    elements.consensusBar?.classList.toggle('is-waiting', on);
}

// Aborts the in-flight run (fetch, typewriter, sleeps). Safe to call when idle.
function cancelRun() {
    if (state.run.controller) state.run.controller.abort();
    state.run = { id: state.run.id, status: 'idle', controller: null };
}

// ============================================
// DOM Elements
// ============================================

const elements = {
    // Phases
    questionPhase: document.getElementById('question-phase'),
    selectionPhase: document.getElementById('selection-phase'),
    
    // Question Phase
    questionInput: document.getElementById('question-input'),
    questionSubmit: document.getElementById('question-submit'),
    
    // Selection Phase
    thinkersGrid: document.getElementById('thinkers-grid'),
    selectedCount: document.getElementById('selected-count'),
    selectionBack: document.getElementById('selection-back'),
    selectionProceed: document.getElementById('selection-proceed'),
    
    // Debate Phase
    arena: document.getElementById('arena'),
    debateBack: document.getElementById('debate-back'),
    currentSpeaker: document.getElementById('current-speaker'),
    
    // Verdict Phase
    verdictContent: document.getElementById('verdict-content'),
    logoHome: document.getElementById('logo-home'),
    
    // Footer
    currentYear: document.getElementById('current-year'),
    eraDisplay: document.getElementById('era-display'),
    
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

function escapeHtml(text) {
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    };
    return text.replace(/[&<>"']/g, m => map[m]);
}

// ============================================
// Era Mapping & Time-Traveler Footer
// ============================================

// The thinker's year with a translated AD/BC suffix, e.g. '180 AD' or '399 π.Χ.'. The year rule
// is SynapseEngine.eraFacts(), the one the prompt uses; the living get the current year.
function getThinkerEra(thinkerName, lang = currentLang) {
    const thinker = THINKERS.find(t => t.name === thinkerName);
    if (!thinker) return null;
    const { isLiving, knowledgeLimit } = SynapseEngine.eraFacts(thinker.era);
    if (isLiving) return `${new Date().getFullYear()} ${tr('era_ad', lang)}`;
    if (!knowledgeLimit) return null;
    const [year, suffix] = knowledgeLimit.split(' ');
    return `${year} ${tr(suffix === 'BCE' ? 'era_bc' : 'era_ad', lang)}`;
}

const FUTURE_ERA = 'future';

function setEra(era) {
    state.era = era;
    renderEra();
}

function renderEra() {
    if (!elements.eraDisplay) return;
    const era = state.era;
    elements.eraDisplay.textContent = era === FUTURE_ERA ? `${tr('era_synapse')}: ${tr('era_convergence')}` : '';
}

function setFutureEra() {
    setEra(FUTURE_ERA);
}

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
        elements.statusMessage.classList.toggle('is-done', clampedProgress >= 100);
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
        localStorage.setItem(CONFIG.STORAGE.tier, getTier() === 'premium' ? 'standard' : 'premium');
        applyTier();
    });
    applyTier();
    initSources();

    elements.questionSubmit.addEventListener('click', () => {
        const question = elements.questionInput.value.trim();
        if (question && collectSources()) {
            state.question = question; // as typed: every sink escapes it (textContent, escapeHtml, fenceSafe)
            if (PAID_AT_ONCE.includes(state.mode)) return RUNS[state.mode](); // fixed models, no council
            showPhase('selection');
            renderThinkers();
        }
    });
    
    // Enter sends (Shift+Enter: a new line), except in Critique and Refine, which start paid requests at
    // once: there Enter is a new line and only the button starts the run (change 48).
    elements.questionInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey && !PAID_AT_ONCE.includes(state.mode)) {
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
        remove.addEventListener('click', () => { row.remove(); add.hidden = false; (list.lastElementChild ? list.lastElementChild.querySelector('input') : add).focus(); });
        row.append(field('sources_title', title), field('sources_url', url, 2048),
            field('sources_excerpt', excerpt), remove);
        list.appendChild(row);
        add.hidden = list.children.length >= CONFIG.SOURCES.max;
        title.focus();
    };
    add.addEventListener('click', addRow);
    document.getElementById('sources-box').addEventListener('toggle', (e) => { if (e.target.open && !list.children.length) addRow(); });
}

// The rows of the page as [{ title, url, excerpt }].
function sourceRows() {
    return [...document.querySelectorAll('#sources-list .sources-row')].map(row => ({
        title: row.querySelector('.sources-title').value, url: row.querySelector('.sources-url').value, excerpt: row.querySelector('.sources-excerpt').value,
    }));
}

// Takes the rows into state.sources (none outside Decide). A broken limit shows its message, opens the box and
// returns false, so the question does not go on.
function collectSources() {
    const error = document.getElementById('sources-error');
    error.hidden = true;
    if (state.mode !== 'debate') { state.sources = []; return true; }
    const result = SynapseEngine.normalizeSources(sourceRows(), CONFIG.SOURCES);
    if (!result.error) { state.sources = result.sources; return true; }
    const limit = { too_many: CONFIG.SOURCES.max, title_long: CONFIG.SOURCES.titleChars, excerpt_long: CONFIG.SOURCES.excerptChars, total_long: CONFIG.SOURCES.totalChars }[result.error];
    error.textContent = tr('sources_err_' + result.error).replace('{n}', limit);
    error.hidden = false;
    document.getElementById('sources-box').open = true;
    error.scrollIntoView({ behavior: scrollBehavior(), block: 'nearest' }); // on a phone the line sits below the fold
    return false;
}

// New Inquiry: no excerpt carries over to the next question.
function clearSources() {
    state.sources = [];
    document.getElementById('sources-list').textContent = '';
    document.getElementById('sources-add').hidden = false;
    document.getElementById('sources-error').hidden = true;
    document.getElementById('sources-box').open = false;
}

// ============================================
// Selection Phase
// ============================================

// The roster's era string in the page language: "470-399 BCE" → "470-399 π.Χ." in Greek.
function cardEra(era, lang = currentLang) {
    if (lang !== 'GR') return era;
    return era.replace(/\bBCE\b/, tr('era_bc', lang)).replace(/\bCE\b/, tr('era_ad', lang))
        .replace(/present/i, tr('era_present', lang)).replace(/\(traditional\)/i, tr('era_traditional', lang));
}

// A quote in the page's quotation marks, unless it already opens with its own (a Greek original).
function quoted(text, lang = currentLang) {
    if (text.startsWith('«')) return text;
    return lang === 'GR' ? `«${text}»` : `“${text}”`;
}

// The roster: an index grouped by era, THINKERS order within each group.
function renderThinkers() {
    elements.thinkersGrid.textContent = '';
    const groups = {};
    for (const group of SynapseEngine.ERA_GROUPS) {
        const section = el('section', 'era-group');
        groups[group] = el('div', 'roster');
        section.append(el('h3', 'era-title', tr('roster_' + group)), groups[group]);
        elements.thinkersGrid.appendChild(section);
    }

    THINKERS.forEach(thinker => {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'thinker-card';
        card.style.setProperty('--thinker-color', thinkerColor(thinker));

        const isSelected = state.selectedThinkers.some(t => t.id === thinker.id);
        card.setAttribute('aria-pressed', String(isSelected));
        if (isSelected) {
            card.classList.add('selected');
        }
        
        const gr = currentLang === 'GR';
        card.innerHTML = `
            <span class="thinker-dot" aria-hidden="true"></span>
            <span class="thinker-name">${escapeHtml(thinker.name)}</span>
            <span class="thinker-era">${escapeHtml(cardEra(thinker.era))}</span>
            <span class="thinker-field">${escapeHtml(gr ? thinker.fieldGr : thinker.field)}</span>
        `;
        // The model this thinker speaks through on the current tier, where it has its own (OpenRouter),
        // and its cost tier as $ to $$$$$ (roster.js says how the tier is set).
        const seat = thinkerSeat(thinker);
        if (seat.price) {
            const price = el('span', 'thinker-price', '$'.repeat(seat.price));
            price.setAttribute('role', 'img');
            price.setAttribute('aria-label', tr('price_tier').replace('{n}', seat.price));
            const model = el('span', 'thinker-model', seat.model.split('/').pop() + ' ');
            model.appendChild(price);
            card.append(model);
        }
        // Tooltip: the sourced quote, shown on hover and keyboard focus, read as the card's description
        // (not its name: aria-hidden).
        const quote = gr ? thinker.quoteGr : thinker.quote;
        const tip = [quote && quoted(quote)].filter(Boolean);
        if (tip.length) {
            const note = el('span', 'thinker-quote', tip.join(' '));
            note.id = `quote-${thinker.id}`;
            note.setAttribute('aria-hidden', 'true');
            card.append(note);
            card.setAttribute('aria-describedby', note.id);
            card.dataset.quote = quote ? quoted(quote) : '';
        }
        // Escape hides the tooltip until focus moves on
        card.addEventListener('keydown', (e) => { if (e.key === 'Escape') card.classList.add('quote-dismissed'); });
        card.addEventListener('blur', () => card.classList.remove('quote-dismissed'));
        
        card.addEventListener('click', () => toggleThinker(thinker, card));
        groups[SynapseEngine.eraGroup(thinker.era)].appendChild(card);
    });
    
    updateSelectionCounter();
}

function toggleThinker(thinker, cardElement) {
    const index = state.selectedThinkers.findIndex(t => t.id === thinker.id);
    
    if (index > -1) {
        // Deselect
        state.selectedThinkers.splice(index, 1);
        cardElement.classList.remove('selected');
        document.getElementById('seat-quote').textContent = '';
        cardElement.setAttribute('aria-pressed', 'false');
        
    } else {
        // Select (if under limit)
        const { max } = councilSize();
        if (state.selectedThinkers.length < max) {
            state.selectedThinkers.push(thinker);
            cardElement.classList.add('selected');
            document.getElementById('seat-quote').textContent = cardElement.dataset.quote || '';
            cardElement.setAttribute('aria-pressed', 'true');
            
            // A full council convenes by itself (the seats close the arc: .seats.is-full);
            // the button says so, and a deselect inside the delay cancels it.
            if (state.selectedThinkers.length === max) {
                setConvening(true);
                state.autoStartTimeout = setTimeout(() => {
                    state.autoStartTimeout = null;
                    if (state.selectedThinkers.length === councilSize().max && elements.selectionPhase.classList.contains('active')) {
                        RUNS[state.mode]();
                    }
                }, CONFIG.AUTO_START_DELAY);
            }
        }
    }
    
    updateSelectionCounter();
}

// How many thinkers a council takes (Critique has none: changes/44_premium-tier).
function councilSize() {
    return { min: CONFIG.MIN_THINKERS, max: CONFIG.MAX_THINKERS };
}

function updateSelectionCounter() {
    const selectedCount = state.selectedThinkers.length;
    const { min, max } = councilSize();
    if (elements.selectedCount) {
        elements.selectedCount.textContent = tr('selected_count').replace('{n}', selectedCount);
    }
    
    // Enable/disable proceed button (but keep it visible as fallback)
    elements.selectionProceed.disabled = selectedCount < min || selectedCount > max;

    if (selectedCount < max) setConvening(false);
    renderSeats();
}

// The Convene button while a full council waits to start: label "Convening...", .is-convening.
// Off cancels the pending start. The label goes through data-i18n, so a language switch keeps it.
function setConvening(on) {
    const button = elements.selectionProceed;
    if (!on && state.autoStartTimeout) {
        clearTimeout(state.autoStartTimeout);
        state.autoStartTimeout = null;
    }
    button.classList.toggle('is-convening', on);
    button.setAttribute('data-i18n', on ? 'convening' : 'analyze_button');
    button.textContent = tr(on ? 'convening' : 'analyze_button');
}

// The council table: one seat per possible member, filled in selection order. Draws every .seats box
// (selection arc, the jury's strip). The only code that draws seats.
function renderSeats() {
    const members = state.selectedThinkers;
    const { min, max } = councilSize();
    for (const box of document.querySelectorAll('.seats')) {
        box.textContent = '';
        box.classList.toggle('is-full', members.length === max);
        for (let i = 0; i < max; i++) {
            const thinker = members[i];
            const seat = el('span', i < min ? 'seat' : 'seat is-optional');
            const disc = el('span', 'seat-disc');
            seat.appendChild(disc);
            if (thinker) {
                seat.classList.add('is-taken');
                seat.style.setProperty('--thinker-color', thinkerColor(thinker));
                disc.textContent = thinker.name[0];
                seat.appendChild(el('span', 'seat-name', thinker.name));
            }
            box.appendChild(seat);
        }
    }
}

// Undoes the hide from startDebate().
function restoreSelectionView() {
    const selectionContainer = document.querySelector('.selection-container');
    if (selectionContainer) selectionContainer.style.display = 'flex';
}

// Consolidated function to trigger debate start (used by both Magic Start and manual button)
function triggerDebateStart() {
    setConvening(false);
    const debateQuestion = document.getElementById('debate-question');
    if (debateQuestion) debateQuestion.textContent = state.question;

    showPhase('debate');
    setTimeout(() => window.scrollTo({ top: 0, behavior: scrollBehavior() }), 100);

    startDebate();
}

function selectPresetThinkers(thinkerIds) {
    // Clear current selection
    state.selectedThinkers = [];
    
    // Select preset thinkers (Critique takes the first two)
    thinkerIds.slice(0, councilSize().max).forEach(id => {
        const thinker = THINKERS.find(t => t.id === id);
        if (thinker) {
            state.selectedThinkers.push(thinker);
        }
    });
    
    // Re-render grid to show selections
    renderThinkers();
    updateSelectionCounter();
}

function initSelectionPhase() {
    elements.selectionBack.addEventListener('click', () => {
        showPhase('question');
    });
    
    // Preset buttons
    const presetDisruptor = document.getElementById('preset-disruptor');
    const presetWisdom = document.getElementById('preset-wisdom');
    const presetLogic = document.getElementById('preset-logic');
    
    if (presetDisruptor) {
        presetDisruptor.addEventListener('click', () => {
            // Disruptor Mode: Elon Musk, Nassim Taleb, Steve Jobs, plus Marcus Aurelius to dissent
            selectPresetThinkers([9, 8, 12, 1]);
        });
    }
    
    if (presetWisdom) {
        presetWisdom.addEventListener('click', () => {
            // Wisdom Mode: Marcus Aurelius, Carl Jung, Naval Ravikant, plus Nassim Taleb to dissent
            selectPresetThinkers([1, 5, 10, 8]);
        });
    }
    
    if (presetLogic) {
        presetLogic.addEventListener('click', () => {
            // Logic Mode: Richard Feynman, Isaac Newton, David Deutsch, plus Artemisia Gentileschi to dissent
            selectPresetThinkers([6, 4, 19, 3]);
        });
    }
    
    elements.selectionProceed.addEventListener('click', () => {
        const { min, max } = councilSize();
        if (state.selectedThinkers.length >= min && state.selectedThinkers.length <= max) {
            RUNS[state.mode]();
        }
    });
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
    icon.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';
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

// A model's answer as formatted text (SynapseEngine.markdownToHtml escapes it all; change 81).
function markdownBlock(text, className = '') {
    const node = document.createElement('div');
    node.className = ('md-answer critique-answer ' + className).trim();
    node.innerHTML = SynapseEngine.markdownToHtml(text);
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
    box.append(el('div', 'debate-speaker', tr('error_label', lang)), el('div', 'debate-text', errorMessage(error, lang)));
    return box;
}

// A manual popover, so the top layer shows it above an open Settings or About dialog; placed inside
// that dialog, since a modal dialog makes the rest of the page inert (not clickable, not announced).
function showNotice(message) {
    const toast = document.createElement('div');
    toast.className = 'notice-toast';
    toast.setAttribute('role', 'alert');
    toast.popover = 'manual';
    toast.textContent = message;
    (document.querySelector('dialog[open]') || document.body).appendChild(toast);
    toast.showPopover();
    requestAnimationFrame(() => toast.classList.add('show'));
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 4000);
}

// New Inquiry and the logo: cancel any run and restore every phase to its first-load state,
// including what startDebate() and triggerDebateStart() hid.
function resetApp() {
    cancelRun();
    if (state.socratic.controller) state.socratic.controller.abort(); // now, not after the fade
    // ============================================
    // Smooth Fade-Out Transition
    // ============================================
    // The page fades out (.is-leaving, --dur-screen in style.css); the question screen then fades in by itself
    const appContainer = document.querySelector('.app-container');
    appContainer?.classList.add('is-leaving');
    
    setTimeout(() => {
        // ============================================
        // Clear Data
        // ============================================
        
        // 1. Clear userQuery textarea
        if (elements.questionInput) {
            elements.questionInput.value = '';
        }
        
        // 2. Reset selectedThinkers array to empty
        state.selectedThinkers = [];
        
        // 3. Clear finalVerdict container's HTML
        if (elements.verdictContent) {
            elements.verdictContent.innerHTML = '';
        }
        
        // 4. Clear arena content
        if (elements.arena) {
            elements.arena.innerHTML = '';
        }
        
        // 5. Reset all state variables
        state.question = '';
        state.jury = null;
        clearSources();
        state.verdict = '';
        state.verdictData = null;
        state.evidenceText = '';
        state.socratic = newSocratic();
        state.brainstorm = null;
        applyMode(shownModes()[0]); // Decide, unless the key reaches one LLM (change 65)
        document.getElementById('idea-grid').textContent = '';
        document.getElementById('idea-map').textContent = '';
        document.getElementById('brainstorm-status').textContent = '';
        document.getElementById('brainstorm-all-ideas').hidden = true;
        document.getElementById('brainstorm-actions').hidden = true;
        document.querySelectorAll('#brainstorm-phase .is-error').forEach(n => n.remove());
        state.critique = null;
        clearCritiquePhase();
        state.refine = null;
        clearRefinePhase();
        state.delphi = null;
        clearDelphiPhase();

        // 6. Clear auto-start timeout if it exists
        if (state.autoStartTimeout) {
            clearTimeout(state.autoStartTimeout);
            state.autoStartTimeout = null;
        }
        
        // ============================================
        // UI Restoration
        // ============================================
        
        // 6. Hide verdict actions (Export PDF and New Inquiry buttons)
        const verdictActions = document.getElementById('verdict-actions');
        if (verdictActions) {
            verdictActions.style.display = 'none';
        }
        document.getElementById('socratic-log').textContent = '';
        document.getElementById('socratic-input').value = '';
        document.getElementById('socratic-dialogue').hidden = true;
        document.getElementById('socratic-form').hidden = true;
        document.getElementById('socratic-start').hidden = false;
        
        // 7. Hide analytical dimensions
        const analyticalDimensions = document.querySelector('.analytical-dimensions');
        if (analyticalDimensions) {
            analyticalDimensions.style.display = 'none';
        }
        
        restoreSelectionView();

        // 10. Redraw the cards (clears selection) and reset the Analyze button
        renderThinkers();
        updateSelectionCounter();

        // 12. Reset era display
        setEra('');
        
        // 13. Reset the progress bar (fill, status text, percentage)
        updateConsensus(0);
        
        // 14. Destroy chart if it exists
        if (window.insightChartInstance) {
            window.insightChartInstance.destroy();
            window.insightChartInstance = null;
        }
        chartFor = null; // a Chart.js file still on its way draws nothing for the old verdict (change 71)
        
        // 15. Reset current speaker display
        if (elements.currentSpeaker) {
            elements.currentSpeaker.textContent = '';
        }
        
        // 16. Show question phase
        showPhase('question');
        appContainer?.classList.remove('is-leaving');
        window.scrollTo({ top: 0, behavior: scrollBehavior() });
        elements.questionInput?.focus();
    }, 300); // shortcut: a little over --dur-screen (240ms); change both together
}

// An element whose text follows the page language: setLanguage() relabels it via data-i18n.
function i18nEl(tag, className, key) {
    const node = el(tag, className, tr(key));
    node.dataset.i18n = key;
    return node;
}

// The Premium button (changes/44_premium-tier): shown on OpenRouter only, pressed on Premium, with
// its note. The thinker cards show the tier's models when renderThinkers() next draws them.
function applyTier() {
    const premium = getTier() === 'premium';
    const button = document.getElementById('premium-toggle');
    button.hidden = getProvider() !== 'openrouter';
    button.setAttribute('aria-pressed', String(premium));
    document.getElementById('premium-note').hidden = button.hidden || !premium;
}

// The modes the question phase starts directly, with paid requests and no council to pick first.
const PAID_AT_ONCE = ['critique', 'refine', 'delphi'];

// What each mode starts: the selection phase starts Decide and Brainstorm, the question phase Critique, Refine and Pythia.
const RUNS = { debate: triggerDebateStart, brainstorm: triggerBrainstormStart, critique: triggerCritiqueStart, refine: triggerRefineStart, delphi: triggerDelphiStart };

// Modes that need more than one LLM (changes/65_modes-by-llms); the others run on one.
const MODE_MIN_LLMS = { debate: 2, critique: 2, delphi: 2 };

// The modes the active provider's key can run, in RUNS order. Until a key is saved, all of them: the run asks for one.
function shownModes() {
    const provider = getProvider();
    const llms = getApiKey(provider) ? CONFIG.PROVIDERS[provider].llms ?? Infinity : Infinity;
    return Object.keys(RUNS).filter(mode => (MODE_MIN_LLMS[mode] || 1) <= llms);
}

// Hides the modes the key cannot run in the mode menu. A hidden chosen mode gives way to the first shown one, but only
// on the question screen: the council screen or a run keeps the mode the user chose (change 67).
// Called by updateApiKeyStatus() (modals.js: at start, on a provider switch, a saved or cleared key) and by
// showPhase('question').
function applyModes() {
    const shown = shownModes();
    document.querySelectorAll('input[name="mode"]').forEach(r => { r.closest('label').hidden = !shown.includes(r.value); });
    if (!shown.includes(state.mode) && elements.questionPhase.classList.contains('active')) applyMode(shown[0]);
}

// The mode menu on the question phase: the mode button, label and placeholder follow it, and Critique and Refine,
// which have no council, name their own start on the submit button.
function applyMode(mode) {
    state.mode = Object.hasOwn(RUNS, mode) ? mode : 'debate';
    const suffix = state.mode === 'debate' ? '' : '_' + state.mode;
    document.querySelector('label[for="question-input"]').setAttribute('data-i18n', 'questionLabel' + suffix);
    elements.questionInput.setAttribute('data-i18n', 'placeholder' + suffix);
    elements.questionSubmit.setAttribute('data-i18n-aria', PAID_AT_ONCE.includes(state.mode) ? 'questionSubmit_' + state.mode : 'questionSubmit');
    document.querySelector('.composer-hint').setAttribute('data-i18n', PAID_AT_ONCE.includes(state.mode) ? 'composer_hint_button' : 'composer_hint');
    document.querySelectorAll('input[name="mode"]').forEach(r => { r.checked = r.value === state.mode; });
    document.getElementById('sources-box').hidden = state.mode !== 'debate'; // excerpts are kept, not used, in other modes (change 79)
    document.getElementById('mode-button-text').setAttribute('data-i18n', state.mode === 'debate' ? 'mode_decide' : 'mode_' + state.mode);
    setLanguage(currentLang);
}

// ============================================
// Initialization
// ============================================

function init() {
    // Set current year
    elements.currentYear.textContent = new Date().getFullYear();
    document.querySelectorAll('a[data-credit]').forEach(a => { a.href = CONFIG.CREDIT.url; a.textContent = CONFIG.CREDIT.name; });
    
    // Initialize phases
    initQuestionPhase();
    initSelectionPhase();
    initDebatePhase();
    initVerdictPhase();
    
    initThemeToggle();

    // Initialize About modal
    initAboutModal();
    
    // Initialize Settings modal
    initSettingsModal();
    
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
    
    // Logo container click handler for reset (acts as Home button)
    // This makes the entire logo + title group clickable
    if (elements.logoHome) {
        elements.logoHome.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            // A run in flight is paid for, and a dialogue in progress is the user's work: ask
            // before discarding either, as Back does.
            const running = state.run.status === 'debating' || state.run.status === 'judging';
            const ask = running ? leaveRunText() : socraticInProgress() ? 'confirm_leave_dialogue' : null;
            if (ask && !confirm(tr(ask))) return;
            resetApp();
        });
    }
    
    // Initialize language on page load
    setLanguage(currentLang);
    
    // Show initial phase
    showPhase('question');
    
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
        if (isLocal && !localStorage.getItem(slot)) {
            localStorage.setItem(slot, key);
            if (provider === 'openrouter' && !localStorage.getItem(CONFIG.STORAGE.provider)) localStorage.setItem(CONFIG.STORAGE.provider, provider);
            applyModes(); // the modes were filtered before this key existed (change 67)
        }
        urlParams.delete('api_key');
        const rest = urlParams.toString();
        history.replaceState(null, '', location.pathname + (rest ? '?' + rest : '') + location.hash);
    }
}

// Start the application
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}
