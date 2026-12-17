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
        el.title = text;
    });
    document.documentElement.lang = lang === 'GR' ? 'el' : 'en';

    updatePauseButton();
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
        document.documentElement.dataset.theme = next;
        try { localStorage.setItem(CONFIG.STORAGE.theme, next); } catch (err) { /* this visit only */ }
        redraw();
    });
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', redraw);
}

// ============================================
// State Management
// ============================================

const state = {
    question: '',
    selectedThinkers: [],
    debateMessages: [],
    verdict: '',
    verdictData: null, // checked verdict object from parseVerdict, or null
    verdictLang: 'EN', // language the verdict was requested in
    era: '', // footer era: '' (hidden), the speaking thinker's name, or FUTURE_ERA
    isPaused: false,
    autoStartTimeout: null, // Track auto-start timeout for cancellation
    // Current debate run. status: idle | debating | judging | done | error
    run: { id: 0, status: 'idle', controller: null },
    socratic: newSocratic(), // dialogue with Socrates after the verdict
    mode: 'debate', // 'debate' (Decide) | 'brainstorm' | 'critique', from the question phase's switch
    brainstorm: null, // { ideas, map, lang } of the last brainstorm (startBrainstorm)
    critique: null, // { rounds, reason, lang, proposer, critic, models, sameLab } of the last critique (startCritique)
};

// turns: [{ role: 'socrates' | 'person', text, close }] (SynapseEngine.socraticTurn); ended: no
// answer may follow; maxTokens: a budget raised after a cut-off reply (0 = the default).
function newSocratic() {
    return { turns: [], ended: false, busy: false, maxTokens: 0, controller: null };
}

// Starts a new run, cancelling any run still in flight.
function beginRun() {
    cancelRun();
    state.run = { id: state.run.id + 1, status: 'debating', controller: new AbortController() };
    return state.run;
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
    pauseDebate: document.getElementById('pause-debate'),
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
    elements.eraDisplay.textContent = !era ? ''
        : era === FUTURE_ERA ? `${tr('era_synapse')}: ${tr('era_convergence')}`
        : `${tr('era_current')}: ${getThinkerEra(era)}`;
}

function updateEraDisplay(thinkerName) {
    if (getThinkerEra(thinkerName)) setEra(thinkerName);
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
    }
    
    // This bar is debate progress, not agreement; the verdict reports agreement separately.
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

// Both helpers reject with an AbortError as soon as `signal` aborts, so a cancelled run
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

async function waitForResume(signal) {
    if (signal) signal.throwIfAborted();
    while (state.isPaused) await sleep(100, signal);
}

// ============================================
// Phase Management
// ============================================

// Shows `<name>-phase` and hides every other <section class="phase">.
function showPhase(phaseName) {
    document.querySelectorAll('.phase').forEach(p => p.classList.toggle('active', p.id === `${phaseName}-phase`));
}

// ============================================
// Question Phase
// ============================================

function initQuestionPhase() {
    // Auto-focus textarea on page load
    if (elements.questionInput) {
        elements.questionInput.focus();
    }
    
    document.querySelectorAll('input[name="mode"]').forEach(radio => {
        radio.addEventListener('change', () => applyMode(radio.value));
    });

    elements.questionSubmit.addEventListener('click', () => {
        const question = elements.questionInput.value.trim();
        if (question) {
            state.question = question; // as typed: every sink escapes it (textContent, escapeHtml, fenceSafe)
            showPhase('selection');
            renderThinkers();
        }
    });
    
    // Allow Enter key (with Shift for new line)
    elements.questionInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            elements.questionSubmit.click();
        }
    });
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
        // Visible, so touch screens and screen readers get it too (the tooltip below does not reach them).
        const living = SynapseEngine.eraFacts(thinker.era).isLiving;
        if (living) card.append(el('span', 'thinker-living', tr('living_badge')));

        // Tooltip: the sourced quote; for the living, a reminder that their turns interpret them.
        const quote = gr ? thinker.quoteGr : thinker.quote;
        // Shown on hover and keyboard focus, read as the card's description (not its name: aria-hidden).
        const tip = [quote && quoted(quote), living && tr('living_note')].filter(Boolean);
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

// How many thinkers the mode takes: Critique exactly two (proposer, critic), the others a council.
function councilSize() {
    return state.mode === 'critique' ? { min: 2, max: 2 } : { min: CONFIG.MIN_THINKERS, max: CONFIG.MAX_THINKERS };
}

function updateSelectionCounter() {
    const selectedCount = state.selectedThinkers.length;
    const { min, max } = councilSize();
    if (elements.selectedCount) {
        elements.selectedCount.textContent = tr(state.mode === 'critique' ? 'selected_count_critique' : 'selected_count').replace('{n}', selectedCount);
    }
    
    // Enable/disable proceed button (but keep it visible as fallback)
    elements.selectionProceed.disabled = selectedCount < min || selectedCount > max;
    document.getElementById('swap-roles').hidden = state.mode !== 'critique' || selectedCount !== 2;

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

// The council table: one seat per possible member, filled in selection order; the seat of
// `speakerId` is lit. Draws every .seats box (selection arc, debate strip). The only code that draws seats.
function renderSeats(speakerId = null) {
    const members = state.selectedThinkers;
    const { min, max } = councilSize();
    for (const box of document.querySelectorAll('.seats')) {
        box.textContent = '';
        box.classList.toggle('is-full', members.length === max);
        box.classList.toggle('is-pair', max === 2); // Critique: two seats face each other, no arc
        for (let i = 0; i < max; i++) {
            const thinker = members[i];
            const seat = el('span', i < min ? 'seat' : 'seat is-optional');
            const disc = el('span', 'seat-disc');
            seat.appendChild(disc);
            if (thinker) {
                seat.classList.add('is-taken');
                seat.classList.toggle('is-speaking', thinker.id === speakerId);
                seat.style.setProperty('--thinker-color', thinkerColor(thinker));
                disc.textContent = thinker.name[0];
                seat.appendChild(el('span', 'seat-name', thinker.name));
            }
            if (state.mode === 'critique') seat.appendChild(i18nEl('span', 'seat-role', i === 0 ? 'role_proposer' : 'role_critic'));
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

    // Critique: the first thinker chosen proposes, the second critiques; Swap trades the roles
    // and holds a pending start, so the swap is seen before the run begins.
    document.getElementById('swap-roles').addEventListener('click', () => {
        setConvening(false);
        state.selectedThinkers.reverse();
        renderSeats();
    });
}

// ============================================
// Debate Phase
// ============================================

function updatePauseButton() {
    const btn = document.getElementById('pause-debate');
    if (!btn) return;
    const label = tr(state.isPaused ? 'resume' : 'pause');
    btn.setAttribute('aria-pressed', String(state.isPaused));
    btn.setAttribute('aria-label', label);
    btn.title = label;
}

async function startDebate() {
    const run = beginRun();
    const signal = run.controller.signal;
    state.isPaused = false;
    updatePauseButton();
    state.debateMessages = [];
    elements.arena.innerHTML = '';
    elements.currentSpeaker.textContent = tr('status_initializing');
    setWaiting(true);
    renderSeats();
    
    const selectionContainer = document.querySelector('.selection-container');
    if (selectionContainer) {
        selectionContainer.style.display = 'none';
    }

    try {
        const lang = currentLang;
        const plan = SynapseEngine.planRounds(state.selectedThinkers.length, lang);
        const strategy = DEBATE_STRATEGIES[getDebateMode()];
        await renderDebate(strategy({ signal, plan, lang }), signal, plan);
        await sleep(500, signal); // Wait for any final animations
        
        // Clear verdict content before generating new verdict
        if (elements.verdictContent) {
            elements.verdictContent.innerHTML = '';
        }
        
        // The Insight Map stays hidden until renderVerdict() has scores for it
        const analyticalDimensions = document.querySelector('.analytical-dimensions');
        if (analyticalDimensions) analyticalDimensions.style.display = 'none';
        
        elements.currentSpeaker.textContent = tr('status_verdict');
        setWaiting(true);
        run.status = 'judging';
        const result = await requestVerdict(signal, lang);
        signal.throwIfAborted();

        // Show verdict phase
        showPhase('verdict');

        // Display verdict and trigger Insight Map reveal
        renderVerdict(result);
        
        // Set data attribute for print footer
        if (elements.mainContent) {
            elements.mainContent.setAttribute('data-year', new Date().getFullYear().toString());
            elements.mainContent.setAttribute('data-credit', CONFIG.CREDIT.name);
        }
        run.status = 'done';

    } catch (error) {
        // A cancelled run (Back, Change Council, New Inquiry) ends silently.
        if (error.name === 'AbortError' || signal.aborted) return;
        run.status = 'error';
        elements.arena.appendChild(errorBox(error));
    } finally {
        if (state.run === run) setWaiting(false); // a newer run owns the track otherwise
    }
}

// Strategy: one streamed request, parsed into turn events as the text arrives.
// Yields { type: 'turn-start', thinker } | { type: 'text', text } | { type: 'turn-end' }.
async function* singleCallDebate({ signal, plan, lang }) {
    const parser = SynapseEngine.createTurnParser(state.selectedThinkers);
    const stream = openaiStream({
        messages: SynapseEngine.buildDebateMessages({
            question: state.question, thinkers: state.selectedThinkers, personas: PERSONAS, lang,
        }),
        temperature: 0.85,
        maxTokens: plan.maxTokens,
        signal,
        onFinish: (reason) => {
            if (reason === 'length') showNotice(tr('error_truncated'));
        },
    });
    for await (const delta of stream) yield* parser.push(delta);
    yield* parser.end();
}

// Strategy: one short streamed request per turn (Settings, "Deeper debate"). Each speaker sees
// the debate so far, so rebuttals answer real turns; costs 3 * n requests. Same events as
// singleCallDebate (turn-start also carries the round), so renderDebate does not know which
// mode is running.
async function* perTurnDebate({ signal, plan, lang }) {
    const thinkers = state.selectedThinkers;
    const transcript = [];
    let truncatedNoticeShown = false;
    for (const { thinker, round } of SynapseEngine.turnOrder(thinkers)) {
        // Pause holds the next paid request, not only the screen.
        await waitForResume(signal);
        yield { type: 'turn-start', thinker, round };
        let text = '';
        // A turn that comes back empty is tried once more (openaiStream already retries 429/5xx).
        for (let attempt = 1; attempt <= 2 && !text.trim(); attempt++) {
            const cleaner = SynapseEngine.createTurnCleaner(thinker);
            const stream = openaiStream({
                messages: SynapseEngine.buildTurnMessages({
                    question: state.question, thinkers, personas: PERSONAS, speaker: thinker, transcript, round, lang,
                }),
                temperature: 0.85,
                maxTokens: plan.turnMaxTokens,
                signal,
                onFinish: (reason) => {
                    if (reason === 'length' && !truncatedNoticeShown) {
                        truncatedNoticeShown = true;
                        showNotice(tr('error_truncated'));
                    }
                },
            });
            for await (const delta of stream) {
                const clean = cleaner.push(delta);
                if (clean) { text += clean; yield { type: 'text', text: clean }; }
            }
            const rest = cleaner.end();
            if (rest) { text += rest; yield { type: 'text', text: rest }; }
        }
        yield { type: 'turn-end' }; // renderDebate drops a turn that stayed empty
        if (text.trim()) transcript.push({ speaker: thinker.name, text: text.trim() });
    }
}

const DEBATE_STRATEGIES = { single: singleCallDebate, turns: perTurnDebate };

// 'turns' when "Deeper debate" is on in Settings, else 'single'.
function getDebateMode() {
    return localStorage.getItem(CONFIG.STORAGE.debateMode) === 'turns' ? 'turns' : 'single';
}

// The only code that writes debate bubbles. A producer drains `events` into a queue as fast
// as the network delivers; this consumer renders from the queue, so Pause stops the screen
// without stalling the connection, and an aborted run stops at its next await.
async function renderDebate(events, signal, plan) {
    const arena = elements.arena;
    const queue = [];
    let finished = false;
    let failure = null;
    let wake = null;
    const notify = () => {
        if (wake) { const resolve = wake; wake = null; resolve(); }
    };
    signal.addEventListener('abort', notify, { once: true });
    (async () => {
        try {
            for await (const event of events) { queue.push(event); notify(); }
        } catch (error) {
            failure = error;
        }
        finished = true;
        notify();
    })();

    // The prompt asks for plan.turns turns; capped at 95% until the stream actually ends.
    const expectedTurns = Math.max(1, plan.turns);
    const roundOf = new Map();
    let shownRound = 0; // the last round heading written
    let turn = null; // { thinker, node, text, bubble }
    state.debateMessages = [];
    updateConsensus(0);

    // A turn that ended with no text (an empty reply, or a request that failed before any text)
    // leaves no bubble and no transcript entry.
    function endTurn() {
        if (!turn) return;
        if (turn.text.trim()) state.debateMessages.push({ speaker: turn.thinker.name, text: turn.text.trim() });
        else {
            // A round heading left with no turn under it goes too; the next turn writes it again.
            const heading = turn.bubble.previousElementSibling;
            turn.bubble.remove();
            if (heading?.classList.contains('debate-round')) {
                heading.remove();
                shownRound = 0;
            }
        }
        turn = null;
        updateConsensus(Math.min(95, (state.debateMessages.length / expectedTurns) * 100));
    }

    while (true) {
        await waitForResume(signal);
        if (!queue.length) {
            if (finished) break;
            await new Promise(resolve => { wake = resolve; });
            signal.throwIfAborted();
            continue;
        }
        const event = queue.shift();
        // Merge a backlog of text (up to 40 characters at a time), so a fast stream never leaves
        // the screen behind (about 2000 chars/s at TYPEWRITER_DELAY 20) and it still looks typed.
        if (event.type === 'text') {
            while (queue.length && queue[0].type === 'text' && event.text.length < 40) event.text += queue.shift().text;
        }
        // Follow the text only while the reader is already at the bottom.
        const follow = arena.scrollTop + arena.clientHeight >= arena.scrollHeight - 100;

        if (event.type === 'turn-start') {
            const thinker = event.thinker;
            // Per-turn mode says which round it is; the single call is counted per speaker.
            const round = event.round || (roundOf.get(thinker.id) || 0) + 1;
            roundOf.set(thinker.id, round);

            if (round !== shownRound) {
                arena.appendChild(el('h3', 'debate-round', `${tr('round_label')} ${round}`));
                shownRound = round;
            }
            const bubble = document.createElement('div');
            bubble.className = 'debate-message';
            bubble.style.setProperty('--thinker-color', thinkerColor(thinker));
            const label = document.createElement('div');
            label.className = 'debate-speaker';
            label.textContent = thinker.name;
            const body = document.createElement('div');
            body.className = 'debate-text';
            const node = document.createTextNode('');
            body.appendChild(node);
            bubble.append(label, body);
            arena.appendChild(bubble);
            turn = { thinker, node, text: '', bubble };

            elements.currentSpeaker.textContent = `${tr('status_speaking')}: ${thinker.name}`;
            setWaiting(false);
            renderSeats(thinker.id);
            updateEraDisplay(thinker.name);
            updateConsensus(Math.min(95, (state.debateMessages.length / expectedTurns) * 100));
        } else if (event.type === 'text' && turn) {
            turn.text += event.text;
            turn.node.data = turn.text.trimEnd(); // pre-wrap would show a trailing blank line
        } else if (event.type === 'turn-end') {
            endTurn();
        }
        if (follow) arena.scrollTop = arena.scrollHeight;

        // Pace the text only while the screen is behind the network; once it has caught up,
        // text appears at network speed.
        if (queue.length) await sleep(event.type === 'text' ? CONFIG.TYPEWRITER_DELAY : event.type === 'turn-end' ? 500 : 0, signal);
    }

    endTurn(); // a stream that failed mid-turn keeps what was already shown
    if (failure) throw failure;
    if (state.debateMessages.length === 0) throw new ApiError('format');
    updateConsensus(100);
    elements.currentSpeaker.textContent = tr('status_complete');
    renderSeats();
}

// Strict-JSON verdict checked by SynapseEngine.parseVerdict, with one retry. Resolves to
// { verdict, text, lang }: verdict is the checked object, or null when both attempts failed, in
// which case text is the raw reply and the UI shows it without scores.
async function requestVerdict(signal, lang) {
    const thinkers = state.selectedThinkers;
    const messages = SynapseEngine.buildVerdictMessages({
        question: state.question, thinkers, transcript: state.debateMessages, lang,
    });
    let maxTokens = lang === 'GR' ? 2500 : 1500;
    let text = '';
    for (let attempt = 0; attempt < 2; attempt++) {
        let truncated = false;
        // A model that rejects json_schema is retried without it by openaiStream; the prompt
        // still spells out the shape.
        text = await openaiText({
            messages,
            temperature: 0.3,
            maxTokens,
            schema: { name: 'verdict', schema: SynapseEngine.VERDICT_SCHEMA },
            signal,
            onFinish: (reason) => { truncated = reason === 'length'; },
        });
        try {
            return { verdict: SynapseEngine.parseVerdict(text, thinkers), text, lang };
        } catch (error) {
            if (!(error instanceof SynapseEngine.VerdictFormatError)) throw error;
            if (truncated) {
                if (attempt === 1) showNotice(tr('error_truncated', lang));
                maxTokens = Math.round(maxTokens * 1.5); // the same budget would cut it off again
            }
        }
    }
    return { verdict: null, text, lang };
}

function initDebatePhase() {
    elements.pauseDebate.addEventListener('click', () => {
        state.isPaused = !state.isPaused;
        updatePauseButton();
    });
    
    // "Change council": a run in flight is paid for, so ask before discarding it.
    elements.debateBack.addEventListener('click', () => {
        const running = state.run.status === 'debating' || state.run.status === 'judging';
        if (running && !confirm(tr(leaveRunText()))) return;
        cancelRun();
        state.isPaused = false;
        showPhase('selection');
        restoreSelectionView();
    });
    // The brainstorm phase's "Change council" does the same.
    document.getElementById('brainstorm-back').addEventListener('click', () => elements.debateBack.click());
    document.getElementById('critique-back').addEventListener('click', () => elements.debateBack.click());

}

// ============================================
// Verdict Phase
// ============================================

// Translated headings for the verdict sections, shared by the page and formatVerdictText().
function verdictLabels() {
    return {
        safety: trVerdict('verdict_safety'),
        recommendation: trVerdict('verdict_recommendation'),
        reasoning: trVerdict('verdict_reasoning'),
        strongest_for: trVerdict('verdict_strongest_for'),
        strongest_against: trVerdict('verdict_strongest_against'),
        disagreement: trVerdict('verdict_disagreement'),
        next_step: trVerdict('verdict_next_step'),
        would_change: trVerdict('verdict_would_change'),
    };
}

// Radar chart of the verdict's own dimension scores (0-100 each, judged independently).
function createInsightChart(dimensions) {
    if (!elements.insightChart || typeof Chart === 'undefined') {
        return null;
    }

    const ctx = elements.insightChart.getContext('2d');
    // shortcut: --now must stay #rrggbb, since the fill appends an alpha byte (0x24 = 14%)
    const accent = cssVar('--now'); // the one hue: the main data element
    const text = cssVar('--text');
    const muted = cssVar('--muted');
    const rule = cssVar('--border');

    // Destroy existing chart if it exists
    if (window.insightChartInstance) {
        window.insightChartInstance.destroy();
    }

    window.insightChartInstance = new Chart(ctx, {
        type: 'radar',
        data: {
            labels: SynapseEngine.DIMENSIONS.map(d => trVerdict('dim_' + d)),
            datasets: [{
                label: trVerdict('dimensions_title'),
                data: SynapseEngine.DIMENSIONS.map(d => dimensions[d].score),
                backgroundColor: accent + '24',
                borderColor: accent,
                borderWidth: 2,
                pointBackgroundColor: accent,
                pointBorderColor: accent,
                pointHoverBackgroundColor: accent,
                pointHoverBorderColor: accent,
                pointRadius: 3,
                pointHoverRadius: 5,
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            aspectRatio: 1.2,
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    backgroundColor: cssVar('--surface'),
                    titleColor: text,
                    bodyColor: text,
                    borderColor: rule,
                    borderWidth: 1,
                    padding: 12,
                    callbacks: {
                        label: function(context) {
                            return context.label + ': ' + context.parsed.r;
                        }
                    }
                }
            },
            scales: {
                r: {
                    beginAtZero: true,
                    max: 100,
                    min: 0,
                    ticks: {
                        stepSize: 20,
                        color: muted,
                        font: {
                            size: 11
                        },
                        backdropColor: 'transparent'
                    },
                    grid: {
                        color: rule,
                        lineWidth: 1
                    },
                    pointLabels: {
                        color: muted,
                        font: {
                            family: cssVar('--font-sans'),
                            size: 12
                        }
                    },
                    angleLines: {
                        color: rule
                    }
                }
            },
            elements: {
                line: {
                    borderWidth: 3,
                    tension: 0.1
                }
            }
        }
    });

    window.insightChartInstance.dimensions = dimensions; // kept for a redraw in the other theme
    return window.insightChartInstance;
}

// One legend row per dimension: its label, score and the verdict's one-line reason.
function renderDimensionLegend(dimensions) {
    const legend = document.querySelector('.dimension-legend');
    if (!legend) return;
    legend.textContent = '';
    for (const d of SynapseEngine.DIMENSIONS) {
        const row = document.createElement('div');
        row.className = 'legend-item';
        const label = document.createElement('span');
        label.className = 'legend-label';
        const name = document.createElement('strong');
        name.textContent = `${trVerdict('dim_' + d)} ${dimensions[d].score}:`;
        label.append(name, ' ' + dimensions[d].reason);
        row.append(label);
        legend.appendChild(row);
    }
}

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
    box.append(el('div', 'debate-speaker', tr('error_label', lang)), el('div', 'debate-text', errorMessage(error)));
    return box;
}

// Writes the verdict phase from requestVerdict()'s result. With a checked verdict: sections,
// safety callout, agreement meter and Insight Map. Without one: the raw reply and a note,
// and no scores at all (nothing is shown that the model did not produce).
function renderVerdict({ verdict, text, lang }) {
    const content = elements.verdictContent;
    if (!content) return;
    state.verdictLang = lang || currentLang;
    const labels = verdictLabels();
    state.verdictData = verdict;
    state.verdict = verdict
        ? SynapseEngine.formatVerdictText(verdict, labels)
        : SynapseEngine.fallbackVerdictText(text, labels);
    content.textContent = '';

    const actionsBar = el('div', 'verdict-header-actions');
    const verdictCopy = copyButton(() => state.verdict, state.verdictLang);
    verdictCopy.id = 'copy-verdict';
    actionsBar.appendChild(verdictCopy);
    content.appendChild(actionsBar);

    const body = el('div', 'verdict-text');
    if (verdict) {
        if (verdict.safety_note) {
            const callout = el('div', 'verdict-safety');
            callout.setAttribute('role', 'note');
            callout.append(el('strong', null, labels.safety), el('p', null, verdict.safety_note));
            body.appendChild(callout);
        }
        const sections = [
            ['recommendation', verdict.recommendation],
            ['reasoning', verdict.reasoning],
            ['strongest_for', `${verdict.strongest_for.thinker}: ${verdict.strongest_for.point}`],
            ['strongest_against', `${verdict.strongest_against.thinker}: ${verdict.strongest_against.point}`],
            ['disagreement', verdict.disagreement],
            ['next_step', verdict.next_step],
            ['would_change', verdict.would_change],
        ];
        const terms = el('dl', 'verdict-terms');
        for (const [key, value] of sections) {
            terms.append(el('dt', 'verdict-term', labels[key]), el('dd', key === 'recommendation' ? 'verdict-lead' : null, value));
        }
        body.appendChild(terms);
        const meter = el('div', 'verdict-agreement');
        const bar = el('div', 'verdict-agreement-bar');
        const fill = el('div', 'verdict-agreement-fill');
        fill.style.width = `${verdict.agreement}%`;
        bar.appendChild(fill);
        meter.append(el('span', 'verdict-agreement-label', trVerdict('consensusLabel')), bar,
            el('span', 'verdict-agreement-value', `${verdict.agreement}%`));
        body.appendChild(meter);
    } else {
        body.append(el('p', 'verdict-fallback-note', trVerdict('verdict_fallback_note')), el('p', 'verdict-raw', state.verdict));
    }
    content.appendChild(body);
    content.appendChild(el('p', 'ai-disclaimer', trVerdict('disclaimer_ai')));

    const verdictQuestion = document.getElementById('verdict-question');
    if (verdictQuestion) verdictQuestion.textContent = state.question;

    // Show verdict actions (Export PDF and New Inquiry buttons)
    const verdictActions = document.getElementById('verdict-actions');
    if (verdictActions) {
        verdictActions.style.display = 'flex';
    }

    // Force reflow to ensure height calculation
    content.style.height = 'auto';
    content.style.maxHeight = 'none';

    // Set future era when verdict is revealed
    setFutureEra();

    const analyticalDimensions = document.querySelector('.analytical-dimensions');
    if (!verdict) {
        // No checked scores: no chart, rather than a chart of invented numbers.
        if (analyticalDimensions) analyticalDimensions.style.display = 'none';
        if (window.insightChartInstance) {
            window.insightChartInstance.destroy();
            window.insightChartInstance = null;
        }
        return;
    }

    if (analyticalDimensions) analyticalDimensions.style.display = '';
    createInsightChart(verdict.dimensions);
    renderDimensionLegend(verdict.dimensions);
    // The recommendation leads the page, so start the reader at the top.
    requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: scrollBehavior() }));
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
        state.debateMessages = [];
        state.verdict = '';
        state.verdictData = null;
        state.isPaused = false;
        state.socratic = newSocratic();
        state.brainstorm = null;
        applyMode('debate');
        document.getElementById('idea-grid').textContent = '';
        document.getElementById('idea-map').textContent = '';
        document.getElementById('brainstorm-status').textContent = '';
        document.getElementById('brainstorm-all-ideas').hidden = true;
        document.getElementById('brainstorm-actions').hidden = true;
        document.querySelectorAll('#brainstorm-phase .is-error').forEach(n => n.remove());
        state.critique = null;
        clearCritiquePhase();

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

// ============================================
// Socratic dialogue (after the verdict)
// ============================================

// An element whose text follows the page language: setLanguage() relabels it via data-i18n.
function i18nEl(tag, className, key) {
    const node = el(tag, className, tr(key));
    node.dataset.i18n = key;
    return node;
}

// Closing replies are boxed; only a conclusion is labelled as the user's.
function renderSocraticTurn(turn) {
    const key = turn.role === 'person' ? 'socratic_you' : turn.close === 'conclusion' ? 'socratic_conclusion' : 'socratic_name';
    const closing = ['conclusion', 'open', 'safety'].includes(turn.close);
    const item = el('div', `socratic-turn socratic-${turn.role}${closing ? ' socratic-closing' : ''}`);
    item.append(i18nEl('span', 'socratic-speaker', key), el('p', 'socratic-text', turn.text));
    if (turn.close === 'limit') item.append(i18nEl('p', 'socratic-note', 'socratic_limit'));
    document.getElementById('socratic-log').appendChild(item);
    return item;
}

// Waiting on Socrates, on an answer to his question, or holding a typed answer: leaving would
// lose it, so the logo and New Inquiry ask first.
function socraticInProgress() {
    const s = state.socratic;
    const last = s.turns[s.turns.length - 1];
    return s.busy || (!s.ended && !!last && last.close === 'no')
        || !!document.getElementById('socratic-input').value.trim();
}

// One Socrates reply (SynapseEngine.socraticTurn). Returns false when the request failed or was
// cancelled; the caller then undoes what it showed.
async function askSocrates() {
    const s = state.socratic;
    const controller = s.controller;
    const form = document.getElementById('socratic-form');
    const send = document.getElementById('socratic-send');
    const pending = i18nEl('p', 'socratic-pending', 'socratic_thinking');
    document.getElementById('socratic-log').appendChild(pending);
    s.busy = true;
    send.disabled = true;
    const socrates = THINKERS.find(t => t.name === 'Socrates');
    try {
        const base = currentLang === 'GR' ? 600 : 350;
        let reply = null;
        for (let attempt = 0; attempt < 2; attempt++) {
            let truncated = false;
            const text = await openaiText({
                messages: SynapseEngine.buildSocraticMessages({
                    question: state.question, verdict: state.verdict, dialogue: s.turns,
                    thinker: socrates, persona: PERSONAS[socrates.id], lang: currentLang,
                }),
                temperature: 0.7,
                maxTokens: Math.max(s.maxTokens, base),
                schema: { name: 'socratic_reply', schema: SynapseEngine.SOCRATIC_SCHEMA },
                signal: controller.signal,
                onFinish: (reason) => { truncated = reason === 'length'; },
            });
            reply = SynapseEngine.parseSocraticReply(text);
            if (reply || !truncated) break;
            s.maxTokens = Math.round(Math.max(s.maxTokens, base) * 1.5); // the same budget would cut it off again
        }
        if (!reply) throw new ApiError('format');
        const { turn, ended } = SynapseEngine.socraticTurn(reply, s.turns.filter(t => t.role === 'person').length);
        s.turns.push(turn);
        s.ended = ended;
        renderSocraticTurn(turn);
        return true;
    } catch (error) {
        if (error.name !== 'AbortError') showNotice(errorMessage(error));
        return false;
    } finally {
        pending.remove();
        if (!controller.signal.aborted) { // a reset has already restored the dialogue UI
            s.busy = false;
            send.disabled = false;
            form.hidden = s.ended || !s.turns.length;
            if (!form.hidden) document.getElementById('socratic-input').focus();
        }
    }
}

async function startSocratic() {
    const s = state.socratic;
    if (s.busy || s.turns.length) return;
    s.controller = new AbortController();
    const start = document.getElementById('socratic-start');
    const box = document.getElementById('socratic-dialogue');
    start.hidden = true;
    box.hidden = false;
    box.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
    if (!(await askSocrates()) && !s.controller.signal.aborted) {
        box.hidden = true; // the opening question failed: offer the button again
        start.hidden = false;
    }
}

// An answer after a closing reply goes on with the dialogue, until the answer limit ends it.
async function answerSocrates(event) {
    event.preventDefault();
    const s = state.socratic;
    const input = document.getElementById('socratic-input');
    const answer = input.value.trim();
    if (!answer || s.busy || s.ended) return;
    const turn = { role: 'person', text: answer };
    s.turns.push(turn);
    const node = renderSocraticTurn(turn);
    input.value = '';
    if (!(await askSocrates()) && !s.controller.signal.aborted) {
        s.turns.pop(); // failed: give the answer back so it can be sent again
        node.remove();
        input.value = answer;
    }
}

function initVerdictPhase() {
    document.getElementById('socratic-form').addEventListener('submit', answerSocrates);
    // Use event delegation for dynamically created buttons
    // This ensures the New Inquiry button works even if created after page load
    document.addEventListener('click', (e) => {
        const target = e.target;
        
        // Handle New Inquiry button (can be clicked directly or on child elements)
        const isNewInquiryBtn = target.id === 'new-inquiry-btn' || 
                                target.closest('#new-inquiry-btn, #brainstorm-new-inquiry, #critique-new-inquiry') ||
                                (target.closest('.btn-secondary') && target.closest('.btn-secondary').id === 'new-inquiry-btn');
        
        if (isNewInquiryBtn) {
            e.preventDefault();
            if (socraticInProgress() && !confirm(tr('confirm_leave_dialogue'))) return;
            resetApp();
            return;
        }
        
        // Handle PDF export
        if (target.id === 'verdict-export' || target.closest('#verdict-export')) {
            e.preventDefault();
            exportToPDF();
            return;
        }

        if (target.closest('#socratic-start')) {
            e.preventDefault();
            startSocratic();
        }
    });
}

// ============================================
// Brainstorm Phase
// ============================================

// Brainstorm run: every thinker proposes ideas, then one converge request builds the Idea Map.
// Uses state.run like a debate (status 'debating' while ideas come in, 'judging' while
// converging), so Back, the logo and New Inquiry treat it the same way.
async function startBrainstorm() {
    const run = beginRun();
    const signal = run.controller.signal;
    const lang = currentLang;
    const thinkers = state.selectedThinkers;
    const plan = SynapseEngine.planBrainstorm(thinkers.length, lang);
    state.brainstorm = newBrainstorm(lang);
    const grid = document.getElementById('idea-grid');
    const status = document.getElementById('brainstorm-status');
    grid.textContent = '';
    document.getElementById('idea-map').textContent = '';
    document.getElementById('brainstorm-actions').hidden = true;
    document.getElementById('brainstorm-all-ideas').hidden = true;
    document.querySelectorAll('#brainstorm-phase .is-error').forEach(n => n.remove()); // from an earlier run
    document.querySelector('.selection-container').style.display = 'none';

    let answered = 0;
    let firstError = null;
    const progress = () => {
        status.textContent = tr('status_ideas', lang).replace('{n}', answered).replace('{total}', thinkers.length);
    };
    progress();
    try {
        for await (const event of generateIdeas({ signal, plan, lang, thinkers })) {
            answered++;
            progress();
            if (event.ideas) {
                state.brainstorm.ideas.push(...event.ideas);
                renderIdeas(grid, event.ideas, plan, lang);
            } else {
                firstError = firstError || event.error;
                grid.appendChild(el('p', 'idea-failed', tr('thinker_failed', lang).replace('{name}', event.thinker.name)));
            }
        }
        // Every thinker failed on the API (no key, no credit): say that, not "too few ideas".
        if (!state.brainstorm.ideas.length && firstError instanceof ApiError) throw firstError;
        if (state.brainstorm.ideas.length < 4) throw new Error(tr('error_few_ideas', lang));

        run.status = 'judging';
        status.textContent = tr('status_converging', lang);
        state.brainstorm.map = await converge(signal, lang);
        signal.throwIfAborted();
        if (state.brainstorm.map) {
            status.textContent = tr('status_developing', lang);
            state.brainstorm.map.developments = await developShortlist(signal, lang, plan);
            signal.throwIfAborted();
        }
        status.textContent = '';
        renderIdeaMap(lang);
        run.status = 'done';
    } catch (error) {
        if (error.name === 'AbortError' || signal.aborted) return;
        run.status = 'error';
        status.textContent = '';
        document.getElementById('brainstorm-actions').hidden = false;
        grid.before(errorBox(error, lang));
    }
}

// The confirm text for leaving a run in flight, by mode.
function leaveRunText() {
    return state.mode === 'debate' ? 'confirm_leave_debate' : 'confirm_leave_' + state.mode;
}

function newBrainstorm(lang) {
    return { ideas: [], map: null, lang };
}

// Strategy for idea generation: one request per thinker, all in flight at once. Yields
// { thinker, ideas } or { thinker, error } as each request settles, first settled first, so a
// failed thinker costs only its own ideas. A cancel rejects with AbortError.
async function* generateIdeas({ signal, plan, lang, thinkers }) {
    const pending = new Map(thinkers.map(thinker => {
        // shortcut: all requests start at once (at most CONFIG.MAX_THINKERS); a low rate limit
        // gets one 429 retry each from openaiStream, so start them two at a time if 429s show up.
        const request = openaiText({
            messages: SynapseEngine.buildIdeaMessages({ question: state.question, thinker, persona: PERSONAS[thinker.id], lang }),
            // Reasoning models (the default) take no temperature: diversity then rests on the prompt.
            temperature: 0.9,
            maxTokens: plan.generateMaxTokens,
            schema: { name: 'ideas', schema: SynapseEngine.IDEAS_SCHEMA },
            signal,
        }).then(text => ({ thinker, ideas: SynapseEngine.parseIdeas(text, thinker, plan.ideasPerThinker) }))
            .catch(error => ({ thinker, error })); // an unusable reply fails this thinker only
        return [thinker.id, request.then(event => ({ key: thinker.id, event }))];
    }));
    while (pending.size) {
        const { key, event } = await Promise.race(pending.values());
        pending.delete(key);
        signal.throwIfAborted();
        yield event;
    }
}

// The Idea Map request, checked by SynapseEngine.parseIdeaMap with one retry (a larger budget
// if the reply was cut off). Resolves to the map, or null when both attempts failed: the UI
// then lists the ideas as proposed.
async function converge(signal, lang) {
    const ideas = state.brainstorm.ideas;
    const messages = SynapseEngine.buildConvergeMessages({ question: state.question, ideas, lang });
    let maxTokens = SynapseEngine.planBrainstorm(0, lang).convergeMaxTokens;
    for (let attempt = 0; attempt < 2; attempt++) {
        let truncated = false;
        const text = await openaiText({
            messages,
            temperature: 0.3,
            maxTokens,
            schema: { name: 'idea_map', schema: SynapseEngine.CONVERGE_SCHEMA },
            signal,
            onFinish: (reason) => { truncated = reason === 'length'; },
        });
        try {
            return SynapseEngine.parseIdeaMap(text, ideas);
        } catch (error) {
            if (!(error instanceof SynapseEngine.IdeaMapFormatError)) throw error;
            if (truncated) maxTokens = Math.round(maxTokens * 1.5);
        }
    }
    return null;
}

// First step, risk and test for exactly the engine's shortlist. One attempt: without it the
// map still stands, so a failure (other than a cancel) leaves the shortlist undeveloped.
async function developShortlist(signal, lang, plan) {
    const { ideas, map } = state.brainstorm;
    const top = SynapseEngine.topIdeas(SynapseEngine.rankIdeas(ideas, map.scores)).map(r => r.idea);
    try {
        const text = await openaiText({
            messages: SynapseEngine.buildDevelopMessages({ question: state.question, ideas: top, lang }),
            temperature: 0.3,
            maxTokens: plan.developMaxTokens,
            schema: { name: 'developments', schema: SynapseEngine.DEVELOP_SCHEMA },
            signal,
        });
        return SynapseEngine.parseDevelopments(text, top);
    } catch (error) {
        if (error.name === 'AbortError' || signal.aborted) throw error;
        return {};
    }
}

// The only code that writes idea cards.
function renderIdeas(grid, ideas, plan, lang) {
    for (const idea of ideas) {
        const card = el('article', 'idea-card');
        card.style.setProperty('--thinker-color', thinkerColor({ id: idea.thinkerId }));
        card.append(el('div', 'idea-thinker', idea.thinker), el('h3', 'idea-title', idea.title), el('p', 'idea-text', idea.description));
        if (idea.probability < plan.rareBelow) card.prepend(el('span', 'idea-rare', tr('rare_idea', lang)));
        grid.appendChild(card);
    }
}

function ideaMapLabels(lang) {
    const t = (key) => tr(key, lang);
    return { top: t('top_ideas'), themes: t('themes_title'), other: t('theme_other'), first_step: t('first_step'),
        risk: t('risk'), test: t('cheap_test'), synthesis: t('synthesis_title'), ideas: t('all_ideas') };
}

// The Idea Map: shortlist (ranked by the engine), synthesis and themes; without a map, a note
// and Copy for the ideas as proposed.
function renderIdeaMap(lang) {
    const { ideas, map } = state.brainstorm;
    const labels = ideaMapLabels(lang);
    const box = document.getElementById('idea-map');
    box.textContent = '';
    const bar = el('div', 'verdict-header-actions');
    bar.appendChild(copyButton(() => SynapseEngine.formatIdeaMapText(state.brainstorm, labels), lang));
    box.appendChild(bar);

    if (!map) {
        box.appendChild(el('p', 'verdict-fallback-note', tr('map_fallback_note', lang)));
    } else {
        const byId = Object.fromEntries(ideas.map(i => [i.id, i]));
        box.appendChild(el('h3', 'dimensions-title', labels.top));
        const list = el('ol', 'idea-top');
        for (const r of SynapseEngine.topIdeas(SynapseEngine.rankIdeas(ideas, map.scores))) {
            const item = el('li', 'idea-top-item');
            item.style.setProperty('--thinker-color', thinkerColor({ id: r.idea.thinkerId }));
            item.append(el('div', 'idea-thinker', r.idea.thinker), el('h4', 'idea-title', r.idea.title), el('p', 'idea-text', r.idea.description),
                el('p', 'idea-scores', ['feasibility', 'novelty', 'impact'].map(k => `${tr('score_' + k, lang)} ${r[k]}`).join(' · ')));
            const d = map.developments[r.idea.id];
            if (d) {
                const dl = el('dl', 'idea-development');
                for (const [key, value] of [['first_step', d.first_step], ['risk', d.risk], ['test', d.test]]) {
                    dl.append(el('dt', '', labels[key]), el('dd', '', value));
                }
                item.appendChild(dl);
            }
            list.appendChild(item);
        }
        box.appendChild(list);
        if (map.synthesis) box.append(el('h3', 'dimensions-title', labels.synthesis), el('p', 'idea-synthesis', map.synthesis));
        box.appendChild(el('h3', 'dimensions-title', labels.themes));
        for (const theme of map.themes) {
            const group = el('section', 'idea-theme');
            group.appendChild(el('h4', 'idea-theme-name', theme.name || labels.other));
            const items = el('ul', 'idea-theme-list');
            for (const id of theme.ids) items.appendChild(el('li', '', `${byId[id].title} (${byId[id].thinker})`));
            group.appendChild(items);
            box.appendChild(group);
        }
    }
    box.appendChild(el('p', 'ai-disclaimer', tr('disclaimer_ai', lang)));
    document.getElementById('brainstorm-all-ideas').hidden = false;
    document.getElementById('brainstorm-actions').hidden = false;
}

function triggerBrainstormStart() {
    setConvening(false);
    document.getElementById('brainstorm-question').textContent = state.question;
    showPhase('brainstorm');
    setTimeout(() => window.scrollTo({ top: 0, behavior: scrollBehavior() }), 100);
    startBrainstorm();
}

// ============================================
// Critique Phase (changes/21_iterative-critique)
// ============================================

// Rounds of answer, critique and revision between the two thinkers, each on its own model, until
// SynapseEngine.critiqueConvergence stops the run or the next round would overrun
// CONFIG.CRITIQUE.timeBudgetMs. Uses state.run like the other modes, so Back, the logo and New
// Inquiry cancel it. `pair`: SynapseEngine.critiquePair's verdict on the two models.
async function startCritique(pair) {
    const run = beginRun();
    const signal = run.controller.signal;
    const provider = getProvider();
    const [proposer, critic] = state.selectedThinkers;
    const c = state.critique = {
        rounds: [], reason: '', lang: currentLang, proposer, critic, sameLab: pair.sameLab,
        models: { proposer: getModel(provider), critic: getCriticModel(provider) },
    };
    const list = document.getElementById('critique-rounds');
    const status = document.getElementById('critique-status');
    clearCritiquePhase();
    document.querySelector('.selection-container').style.display = 'none';
    renderCritiquePair(c);

    const started = Date.now();
    const durations = [];
    try {
        while (true) {
            if (!SynapseEngine.nextRoundFits(durations, Date.now() - started, CONFIG.CRITIQUE.timeBudgetMs)) {
                c.reason = 'time_budget';
                break;
            }
            const roundStart = Date.now();
            const item = el('li', 'critique-round');
            item.appendChild(el('h4', 'critique-round-title', `${tr('round_label', c.lang)} ${c.rounds.length + 1}`));
            list.appendChild(item);
            c.rounds.push(await critiqueRound(c, signal, item, status));
            durations.push(Date.now() - roundStart);
            const { stop, reason } = SynapseEngine.critiqueConvergence(c.rounds, CONFIG.CRITIQUE);
            if (stop) {
                c.reason = reason;
                break;
            }
        }
        status.textContent = '';
        renderCritiqueResult(c);
        run.status = 'done';
    } catch (error) {
        if (error.name === 'AbortError' || signal.aborted) return;
        run.status = 'error';
        status.textContent = '';
        list.querySelector('.critique-round:last-child:not(:has(.is-critic))')?.remove(); // the round cut short
        document.getElementById('critique-actions').hidden = false;
        document.getElementById('critique-result').before(errorBox(error, c.lang));
    }
}

// One round: the proposer answers, revises, answers afresh after a REJECT, or (step 'recheck')
// stays silent; then jev, where it runs, and the critic model judge the answer. A reply that
// cannot be read degrades the round instead of ending the run, except the first answer.
async function critiqueRound(c, signal, item, status) {
    const { rounds, proposer, critic, models, lang } = c;
    const rules = CONFIG.CRITIQUE;
    const plan = SynapseEngine.planCritique(lang);
    const prev = rounds[rounds.length - 1];
    const step = SynapseEngine.critiqueNextStep(rounds);
    const round = { step, answer: prev ? prev.answer : '', claims: [], responses: [], changes: '', proposerFailed: false, criticFailed: false, judge: 'model' };
    const say = (key, who) => { status.textContent = tr(key, lang).replace('{name}', who.name).replace('{n}', rounds.length + 1); };

    if (step !== 'recheck') {
        const revising = step === 'revise';
        say(revising ? 'status_revising' : 'status_answering', proposer);
        const persona = PERSONAS[proposer.id];
        const messages = revising
            ? SynapseEngine.buildCritiqueRevisionMessages({ question: state.question, proposer, critic, persona, lang, previous: prev.answer, flaws: prev.flaws })
            : SynapseEngine.buildCritiqueAnswerMessages({ question: state.question, proposer, persona, lang, rejected: step === 'regenerate' ? prev : null });
        let maxTokens = plan.answerMaxTokens;
        for (let attempt = 0; attempt < 2; attempt++) {
            let truncated = false;
            try {
                const text = await openaiText({
                    messages, model: models.proposer, temperature: 0.7, maxTokens, signal,
                    schema: revising ? { name: 'revision', schema: SynapseEngine.CRITIQUE_REVISION_SCHEMA } : { name: 'answer', schema: SynapseEngine.CRITIQUE_ANSWER_SCHEMA },
                    onFinish: (reason) => { truncated = reason === 'length'; },
                });
                Object.assign(round, SynapseEngine.parseCritiqueAnswer(text));
                break;
            } catch (error) {
                if (!SynapseEngine.critiqueSurvives(error)) throw error;
                const unreadable = error instanceof SynapseEngine.CritiqueFormatError;
                if (unreadable && truncated && attempt === 0) { maxTokens *= 2; continue; } // cut off: once more with room to finish
                if (!prev) throw unreadable ? new Error(tr('error_critique_no_answer', lang)) : error; // nothing to critique
                round.proposerFailed = true; // the previous answer stands
                round.proposerUnreachable = !unreadable;
                break;
            }
        }
        item.appendChild(renderProposerTurn(round, c));
    }

    say('status_critiquing', critic);
    // A recheck critiques the same answer: jev's scores for it stand (null when it did not run or failed).
    const jev = step === 'recheck' ? prev.jev : await jevScores(state.question, round.answer, signal);
    round.jev = jev;
    if (jev && SynapseEngine.critiqueAccepts(jev.scores, rules)) {
        Object.assign(round, jev, { flaws: [], verdict: 'ACCEPT', rationale: '', judge: 'jev' });
    } else {
        const lastReal = [...rounds].reverse().find(r => !r.criticFailed);
        try {
            const text = await openaiText({
                messages: SynapseEngine.buildCritiqueReviewMessages({
                    question: state.question, critic, proposer, persona: PERSONAS[critic.id], answer: round.answer,
                    previousFlaws: lastReal ? lastReal.flaws : [], lang, rules,
                }),
                model: models.critic, temperature: 0.3, maxTokens: plan.reviewMaxTokens, signal,
                schema: { name: 'critique', schema: SynapseEngine.CRITIQUE_REVIEW_SCHEMA },
            });
            Object.assign(round, SynapseEngine.parseCritiqueReview(text, rules));
        } catch (error) {
            if (!SynapseEngine.critiqueSurvives(error)) throw error;
            Object.assign(round, { criticFailed: true, criticUnreachable: !(error instanceof SynapseEngine.CritiqueFormatError),
                scores: null, total: null, flaws: [], verdict: 'REVISE', rationale: '' });
        }
    }
    round.degraded = round.proposerFailed || round.criticFailed;
    item.appendChild(renderCriticTurn(round, c));
    return round;
}

// Empties the critique phase (a new run, New Inquiry).
function clearCritiquePhase() {
    for (const id of ['critique-pair', 'critique-status', 'critique-result', 'critique-rounds']) document.getElementById(id).textContent = '';
    document.getElementById('critique-actions').hidden = true;
    document.querySelectorAll('#critique-phase .is-error').forEach(n => n.remove());
}

// A turn card: the thinker's name and the model that wrote it.
function critiqueTurn(thinker, model, className = '') {
    const turn = el('article', ('critique-turn ' + className).trim());
    turn.style.setProperty('--thinker-color', thinkerColor(thinker));
    const head = el('div', 'debate-speaker', thinker.name);
    head.appendChild(el('span', 'critique-model', model));
    turn.appendChild(head);
    return turn;
}

function formatScore(value, lang) {
    return new Intl.NumberFormat(lang === 'GR' ? 'el' : 'en', { maximumFractionDigits: 1 }).format(value);
}

// The four scores, each a bar (--now) and its number.
function critiqueScores(scores, lang) {
    const dl = el('dl', 'critique-scores');
    for (const d of SynapseEngine.CRITIQUE_DIMENSIONS) {
        const value = el('dd', '');
        const bar = el('span', 'score-bar');
        bar.setAttribute('aria-hidden', 'true');
        bar.style.setProperty('--score', `${scores[d] * 10}%`);
        value.append(bar, el('span', 'score-value', formatScore(scores[d], lang)));
        dl.append(el('dt', '', tr('dim_' + d, lang)), value);
    }
    return dl;
}

function flawList(flaws, lang) {
    const list = el('ul', 'critique-flaws');
    for (const f of flaws) {
        const item = el('li', '');
        item.append(el('span', 'severity-tag is-' + f.severity.toLowerCase(), tr('severity_' + f.severity.toLowerCase(), lang)), el('span', 'critique-flaw', f.flaw));
        if (f.evidence) item.appendChild(el('span', 'critique-evidence', f.evidence));
        list.appendChild(item);
    }
    return list;
}

function renderProposerTurn(round, c) {
    const turn = critiqueTurn(c.proposer, c.models.proposer);
    if (round.step === 'regenerate') turn.appendChild(el('p', 'critique-note', tr('regenerated_note', c.lang)));
    if (round.proposerFailed) {
        turn.appendChild(el('p', 'critique-note', tr(round.proposerUnreachable ? 'proposer_unreachable_note' : 'proposer_failed_note', c.lang)));
        return turn;
    }
    if (round.responses.length) {
        const list = el('ul', 'critique-stances');
        for (const r of round.responses) {
            const stance = r.stance.toLowerCase();
            const item = el('li', '');
            item.append(el('span', 'stance-tag is-' + stance, tr('stance_' + stance, c.lang)), el('span', 'critique-flaw', r.flaw));
            if (r.response) item.appendChild(el('span', 'critique-evidence', r.response));
            list.appendChild(item);
        }
        turn.appendChild(list);
    }
    turn.appendChild(el('p', 'critique-answer', round.answer));
    return turn;
}

function renderCriticTurn(round, c) {
    const jev = round.judge === 'jev';
    const turn = critiqueTurn(c.critic, jev ? CONFIG.CRITIQUE.jevModel : c.models.critic, 'is-critic');
    if (round.criticFailed) {
        turn.appendChild(el('p', 'critique-note', tr(round.criticUnreachable ? 'critic_unreachable_note' : 'critic_failed_note', c.lang)));
        return turn;
    }
    const top = el('p', 'critique-verdict-row');
    top.append(el('span', 'verdict-tag is-' + round.verdict.toLowerCase(), tr('verdict_' + round.verdict.toLowerCase(), c.lang)),
        el('span', 'critique-total', tr('score_mean', c.lang).replace('{score}', formatScore(round.total, c.lang))));
    turn.append(top, critiqueScores(round.scores, c.lang));
    if (jev) turn.appendChild(el('p', 'critique-note', tr('jev_accept_note', c.lang).replace('{score}', CONFIG.CRITIQUE.acceptScore)));
    if (round.flaws.length) turn.appendChild(flawList(round.flaws, c.lang));
    if (round.rationale) turn.appendChild(el('p', 'critique-rationale', round.rationale));
    return turn;
}

// Who proposes and who critiques, with their models.
function renderCritiquePair(c) {
    const box = document.getElementById('critique-pair');
    for (const [role, thinker, model] of [['role_proposer', c.proposer, c.models.proposer], ['role_critic', c.critic, c.models.critic]]) {
        const item = el('span', 'critique-role');
        item.style.setProperty('--thinker-color', thinkerColor(thinker));
        item.append(el('span', 'critique-role-label', tr(role, c.lang)), el('strong', '', thinker.name), el('span', 'critique-model', model));
        box.appendChild(item);
    }
    if (c.sameLab) box.appendChild(el('p', 'critique-note', tr('same_lab_note', c.lang)));
}

function critiqueLabels(c) {
    const t = (key) => tr(key, c.lang);
    return {
        final_answer: t('final_answer_title'), scores: t('critique_scores_title'), disputed: t('disputed_title'), jev: CONFIG.CRITIQUE.jevModel,
        outcome: t('outcome_' + c.reason).replace('{n}', c.rounds.length),
        dimensions: Object.fromEntries(SynapseEngine.CRITIQUE_DIMENSIONS.map(d => [d, t('dim_' + d)])),
    };
}

// The end of a run: how it ended, the final answer, its last scores and what is still disputed.
function renderCritiqueResult(c) {
    const labels = critiqueLabels(c);
    const box = document.getElementById('critique-result');
    const bar = el('div', 'verdict-header-actions');
    bar.appendChild(copyButton(() => SynapseEngine.formatCritiqueText(c, labels), c.lang));
    box.append(bar, el('p', 'critique-outcome' + (c.reason === 'critic_accepted' ? ' is-accepted' : ''), labels.outcome));
    const final = critiqueTurn(c.proposer, c.models.proposer, 'is-final');
    final.appendChild(el('p', 'critique-answer', c.rounds.filter(r => r.answer).at(-1).answer));
    box.append(el('h3', 'dimensions-title', labels.final_answer), final);
    const judged = c.rounds.filter(r => r.scores);
    if (judged.length) {
        const last = judged.at(-1);
        box.append(el('h3', 'dimensions-title', `${labels.scores} (${last.judge === 'jev' ? labels.jev : c.critic.name})`), critiqueScores(last.scores, c.lang));
    }
    const open = SynapseEngine.unresolvedFlaws(c.rounds, c.reason);
    if (open.length) box.append(el('h3', 'dimensions-title', labels.disputed), flawList(open, c.lang));
    box.appendChild(el('p', 'ai-disclaimer', tr('disclaimer_ai', c.lang)));
    document.getElementById('critique-actions').hidden = false;
}

// Starts a critique only with two models that may form a pair; otherwise says why, in the
// selection phase, and names the Settings field to change.
function triggerCritiqueStart() {
    setConvening(false);
    const provider = getProvider();
    const pair = SynapseEngine.critiquePair(provider, getModel(provider), getCriticModel(provider));
    if (!pair.ok) {
        showNotice(tr('critique_pair_' + pair.reason).replace('{vendor}', pair.vendor || ''));
        return;
    }
    document.getElementById('critique-question').textContent = state.question;
    showPhase('critique');
    setTimeout(() => window.scrollTo({ top: 0, behavior: scrollBehavior() }), 100);
    startCritique(pair);
}

// What the selection phase starts, by the mode chosen on the question phase.
const RUNS = { debate: triggerDebateStart, brainstorm: triggerBrainstormStart, critique: triggerCritiqueStart };

// The mode switch on the question phase: label, placeholder, selection title and council size
// follow it. A selection larger than the new mode takes keeps its first members.
function applyMode(mode) {
    state.mode = Object.hasOwn(RUNS, mode) ? mode : 'debate';
    const suffix = state.mode === 'debate' ? '' : '_' + state.mode;
    document.querySelector('label[for="question-input"]').setAttribute('data-i18n', 'questionLabel' + suffix);
    elements.questionInput.setAttribute('data-i18n', 'placeholder' + suffix);
    document.querySelector('#selection-phase .phase-title').setAttribute('data-i18n', state.mode === 'critique' ? 'selectionTitle_critique' : 'selectionTitle');
    document.querySelectorAll('input[name="mode"]').forEach(r => { r.checked = r.value === state.mode; });
    if (state.selectedThinkers.length > councilSize().max) {
        state.selectedThinkers.length = councilSize().max;
        renderThinkers();
    }
    updateSelectionCounter();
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

