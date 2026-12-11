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
    localStorage.setItem('selectedLang', lang);
    
    // Update UI elements
    document.querySelectorAll('[data-i18n]').forEach(el => {
        const key = el.getAttribute('data-i18n');
        if (translations[lang] && translations[lang][key]) {
            if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') {
                el.placeholder = tr(key, lang);
            } else {
                el.innerText = tr(key, lang);
            }
        }
    });
    
    // Toggle state: style.css styles [aria-pressed="true"]
    const langEn = document.getElementById('lang-en');
    const langGr = document.getElementById('lang-gr');
    if (langEn && langGr) {
        langEn.setAttribute('aria-pressed', String(lang === 'EN'));
        langGr.setAttribute('aria-pressed', String(lang === 'GR'));
    }
    document.documentElement.lang = lang === 'GR' ? 'el' : 'en';

    updatePauseButton();
    updateSelectionCounter();
    renderEra();

    // Update privacy tooltip text
    const privacyTooltip = document.getElementById('privacy-tooltip');
    if (privacyTooltip) {
        const tooltipSpan = privacyTooltip.querySelector('span[data-i18n="privacyTooltip"]');
        if (tooltipSpan && translations[lang] && translations[lang].privacyTooltip) {
            tooltipSpan.textContent = translations[lang].privacyTooltip;
        }
    }
}

// THINKERS (the roster) lives in roster.js. Each id has a --color-<id> in style.css.
function thinkerColor(thinker) {
    return `var(--color-${thinker.id})`;
}

// Design tokens live in style.css :root; read them instead of repeating values here.
function cssVar(name) {
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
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
};

// Starts a new run, cancelling any run still in flight.
function beginRun() {
    cancelRun();
    state.run = { id: state.run.id + 1, status: 'debating', controller: new AbortController() };
    return state.run;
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
    debatePhase: document.getElementById('debate-phase'),
    verdictPhase: document.getElementById('verdict-phase'),
    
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
    verdictExport: document.getElementById('verdict-export'),
    logoReset: document.getElementById('logo-reset'),
    logoHome: document.getElementById('logo-home'),
    
    // Footer
    currentYear: document.getElementById('current-year'),
    eraDisplay: document.getElementById('era-display'),
    
    // PDF Container
    pdfContainer: document.getElementById('pdf-container'),
    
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

// The thinker's year with a translated AD/BC suffix, e.g. '180 AD' or '399 π.Χ.'.
function getThinkerEra(thinkerName, lang = currentLang) {
    const ad = tr('era_ad', lang), bc = tr('era_bc', lang);
    const thinker = THINKERS.find(t => {
        const normalizedName = t.name.toLowerCase().trim();
        const normalizedInput = thinkerName.toLowerCase().trim();
        return normalizedName === normalizedInput || 
               normalizedInput.includes(normalizedName) || 
               normalizedName.includes(normalizedInput);
    });
    
    if (!thinker) return null;
    
    // Extract year from era string (e.g., "121-180 CE" -> "180 AD", "1971-present" -> this year)
    const era = thinker.era;
    
    // Handle BCE dates
    if (era.includes('BCE')) {
        const match = era.match(/(\d+)\s*BCE/);
        if (match) {
            return `${match[1]} ${bc}`;
        }
    }
    
    // Handle CE dates
    if (era.includes('CE')) {
        const match = era.match(/(\d+)\s*CE/);
        if (match) {
            return `${match[1]} ${ad}`;
        }
        // Handle range like "121-180 CE"
        const rangeMatch = era.match(/(\d+)-(\d+)\s*CE/);
        if (rangeMatch) {
            return `${rangeMatch[2]} ${ad}`;
        }
    }
    
    // Handle year ranges (e.g., "1452-1519")
    const rangeMatch = era.match(/(\d{4})-(\d{4})/);
    if (rangeMatch) {
        return `${rangeMatch[2]} ${ad}`;
    }
    
    // Handle single year (e.g., "1971-present")
    const singleYearMatch = era.match(/(\d{4})/);
    if (singleYearMatch) {
        if (era.includes('present')) {
            return `${new Date().getFullYear()} ${ad}`;
        }
        return `${singleYearMatch[1]} ${ad}`;
    }
    
    return null;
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

function showPhase(phaseName) {
    // Hide all phases
    elements.questionPhase.classList.remove('active');
    elements.selectionPhase.classList.remove('active');
    elements.debatePhase.classList.remove('active');
    elements.verdictPhase.classList.remove('active');
    
    // Show target phase
    const phaseMap = {
        'question': elements.questionPhase,
        'selection': elements.selectionPhase,
        'debate': elements.debatePhase,
        'verdict': elements.verdictPhase,
    };
    
    if (phaseMap[phaseName]) {
        phaseMap[phaseName].classList.add('active');
    }
}

// ============================================
// Question Phase
// ============================================

function initQuestionPhase() {
    // Auto-focus textarea on page load
    if (elements.questionInput) {
        elements.questionInput.focus();
    }
    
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

function renderThinkers() {
    elements.thinkersGrid.innerHTML = '';
    
    THINKERS.forEach(thinker => {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'thinker-card';
        card.style.color = thinkerColor(thinker);

        const isSelected = state.selectedThinkers.some(t => t.id === thinker.id);
        card.setAttribute('aria-pressed', String(isSelected));
        if (isSelected) {
            card.classList.add('selected');
        }
        
        card.innerHTML = `
            <div class="thinker-name">${escapeHtml(thinker.name)}</div>
            <div class="thinker-era">${escapeHtml(thinker.era)}</div>
            <div class="thinker-field">${escapeHtml(thinker.field)}</div>
        `;
        
        // Hover/press/selected scaling lives in style.css (.thinker-card:hover/:active/.selected)

        // Add tooltip with famous quote
        if (thinker.quote) {
            card.setAttribute('title', `"${thinker.quote}"`);
        }
        
        card.addEventListener('click', () => toggleThinker(thinker, card));
        elements.thinkersGrid.appendChild(card);
    });
    
    updateSelectionCounter();
}

function toggleThinker(thinker, cardElement) {
    const index = state.selectedThinkers.findIndex(t => t.id === thinker.id);
    
    if (index > -1) {
        // Deselect
        state.selectedThinkers.splice(index, 1);
        cardElement.classList.remove('selected');
        cardElement.setAttribute('aria-pressed', 'false');
        
        // Cancel auto-start if user deselects before delay ends
        if (state.autoStartTimeout) {
            clearTimeout(state.autoStartTimeout);
            state.autoStartTimeout = null;
            
            // Remove pulse animation from grid
            if (elements.thinkersGrid) {
                elements.thinkersGrid.classList.remove('magic-start-pulse');
            }
            
            // Show Analyze button again
            if (elements.selectionProceed) {
                elements.selectionProceed.style.opacity = '1';
                elements.selectionProceed.style.transform = 'translateY(0)';
                elements.selectionProceed.style.pointerEvents = 'auto';
            }
        }
    } else {
        // Select (if under limit)
        if (state.selectedThinkers.length < CONFIG.MAX_THINKERS) {
            state.selectedThinkers.push(thinker);
            cardElement.classList.add('selected');
            cardElement.setAttribute('aria-pressed', 'true');
            // Add selection animation
            cardElement.style.animation = 'none';
            setTimeout(() => {
                cardElement.style.animation = '';
            }, 10);
            
            // Magic Start: Auto-trigger when the council is full
            if (state.selectedThinkers.length === CONFIG.MAX_THINKERS) {
                // Visual feedback: Pulse animation on grid
                if (elements.thinkersGrid) {
                    elements.thinkersGrid.classList.add('magic-start-pulse');
                }
                
                // Hide/fade out Analyze button
                if (elements.selectionProceed) {
                    elements.selectionProceed.style.transition = 'opacity 0.4s ease, transform 0.4s ease';
                    elements.selectionProceed.style.opacity = '0';
                    elements.selectionProceed.style.transform = 'translateY(-10px)';
                    elements.selectionProceed.style.pointerEvents = 'none';
                }
                
                // Auto-start after elegant delay
                state.autoStartTimeout = setTimeout(() => {
                    if (state.selectedThinkers.length === CONFIG.MAX_THINKERS && elements.selectionPhase.classList.contains('active')) {
                        triggerDebateStart();
                    }
                    state.autoStartTimeout = null;
                }, 600);
            }
        }
    }
    
    updateSelectionCounter();
}

function updateSelectionCounter() {
    const selectedCount = state.selectedThinkers.length;
    if (elements.selectedCount) {
        elements.selectedCount.textContent = tr('selected_count').replace('{n}', selectedCount);
    }
    
    // Enable/disable proceed button (but keep it visible as fallback)
    elements.selectionProceed.disabled = 
        selectedCount < CONFIG.MIN_THINKERS || selectedCount > CONFIG.MAX_THINKERS;
    
    // Reset button visibility if count drops below the Magic Start threshold
    if (selectedCount < CONFIG.MAX_THINKERS && elements.selectionProceed) {
        elements.selectionProceed.style.opacity = '1';
        elements.selectionProceed.style.transform = 'translateY(0)';
        elements.selectionProceed.style.pointerEvents = 'auto';
    }
}

// Undoes the fade-out from triggerDebateStart() and the hide from startDebate().
function restoreSelectionView() {
    const selectionContainer = document.querySelector('.selection-container');
    if (selectionContainer) {
        selectionContainer.style.display = 'flex';
        selectionContainer.style.opacity = '1';
        selectionContainer.style.transform = 'translateY(0)';
    }
}

// Consolidated function to trigger debate start (used by both Magic Start and manual button)
function triggerDebateStart() {
    const selectionContainer = document.querySelector('.selection-container');

    if (selectionContainer) {
        selectionContainer.style.transition = 'opacity 0.5s ease-out, transform 0.5s ease-out';
        selectionContainer.style.opacity = '0';
        selectionContainer.style.transform = 'translateY(-20px)';
    }

    const debateQuestion = document.getElementById('debate-question');
    if (debateQuestion) debateQuestion.textContent = state.question;

    showPhase('debate');
    setTimeout(() => window.scrollTo({ top: 0, behavior: scrollBehavior() }), 100);

    startDebate();
}

function selectPresetThinkers(thinkerIds) {
    // Clear current selection
    state.selectedThinkers = [];
    
    // Select preset thinkers
    thinkerIds.forEach(id => {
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
        if (state.selectedThinkers.length >= CONFIG.MIN_THINKERS && 
            state.selectedThinkers.length <= CONFIG.MAX_THINKERS) {
            triggerDebateStart();
        }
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
    
    const selectionContainer = document.querySelector('.selection-container');
    if (selectionContainer) {
        selectionContainer.style.display = 'none';
    }

    try {
        const lang = localStorage.getItem('selectedLang') || currentLang || 'EN';
        const plan = SynapseEngine.planRounds(state.selectedThinkers.length, lang);
        const strategy = DEBATE_STRATEGIES[getDebateMode()];
        await renderDebate(strategy({ signal, plan, lang }), signal, plan);
        await sleep(500, signal); // Wait for any final animations
        
        // Clear verdict content before generating new verdict
        if (elements.verdictContent) {
            elements.verdictContent.innerHTML = '';
        }
        
        // Hide analytical dimensions initially for Big Reveal effect
        const analyticalDimensions = document.querySelector('.analytical-dimensions');
        if (analyticalDimensions) {
            analyticalDimensions.style.opacity = '0';
            analyticalDimensions.style.transform = 'translateY(20px)';
            analyticalDimensions.style.transition = 'none';
        }
        
        elements.currentSpeaker.textContent = tr('status_verdict');
        run.status = 'judging';
        const result = await requestVerdict(signal, lang);
        signal.throwIfAborted();

        // Show verdict phase (fade-in animation handled by CSS)
        showPhase('verdict');

        // Display verdict and trigger Insight Map reveal
        renderVerdict(result);
        
        // Set data attribute for print footer
        if (elements.mainContent) {
            elements.mainContent.setAttribute('data-year', new Date().getFullYear().toString());
        }
        run.status = 'done';

    } catch (error) {
        // A cancelled run (Back, Change Council, New Inquiry) ends silently.
        if (error.name === 'AbortError' || signal.aborted) return;
        run.status = 'error';
        elements.arena.innerHTML += `
            <div class="debate-message is-error" role="alert">
                <div class="debate-speaker">${tr('error_label')}</div>
                <div class="debate-text">${escapeHtml(errorMessage(error))}</div>
            </div>
        `;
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
    return localStorage.getItem('synapse_debate_mode') === 'turns' ? 'turns' : 'single';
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
    let turn = null; // { thinker, node, text, bubble }
    state.debateMessages = [];
    updateConsensus(0);

    // A turn that ended with no text (an empty reply, or a request that failed before any text)
    // leaves no bubble and no transcript entry.
    function endTurn() {
        if (!turn) return;
        if (turn.text.trim()) state.debateMessages.push({ speaker: turn.thinker.name, text: turn.text.trim() });
        else turn.bubble.remove();
        turn = null;
        removeThinkerCardHighlight();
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

            const bubble = document.createElement('div');
            bubble.className = 'debate-message';
            bubble.style.borderLeft = `2px solid ${thinkerColor(thinker)}`;
            const label = document.createElement('div');
            label.className = 'debate-speaker';
            label.style.color = thinkerColor(thinker);
            label.textContent = round > 1 ? `${thinker.name} (${tr('round_label')} ${round})` : thinker.name;
            const body = document.createElement('div');
            body.className = 'debate-text';
            const node = document.createTextNode('');
            body.appendChild(node);
            bubble.append(label, body);
            arena.appendChild(bubble);
            turn = { thinker, node, text: '', bubble };

            elements.currentSpeaker.textContent = `${tr('status_speaking')}: ${thinker.name}`;
            updateEraDisplay(thinker.name);
            highlightThinkerCard(thinker.name);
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
}

function highlightThinkerCard(speakerName) {
    const cards = document.querySelectorAll('.thinker-card');
    const normalizedSpeaker = speakerName.toLowerCase().trim();
    
    cards.forEach(card => {
        const nameElement = card.querySelector('.thinker-name');
        if (nameElement) {
            const cardName = nameElement.textContent.toLowerCase().trim();
            // Exact match or partial match
            if (cardName === normalizedSpeaker || 
                normalizedSpeaker.includes(cardName) || 
                cardName.includes(normalizedSpeaker)) {
                card.classList.add('speaking', 'active-thinker');
            }
        }
    });
}

function removeThinkerCardHighlight() {
    const cards = document.querySelectorAll('.thinker-card');
    cards.forEach(card => {
        card.classList.remove('speaking', 'active-thinker');
    });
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
        if (running && !confirm(tr('confirm_leave_debate'))) return;
        cancelRun();
        state.isPaused = false;
        showPhase('selection');
        restoreSelectionView();
    });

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
    // shortcut: --accent must stay a #rrggbb token, since the fill appends an alpha byte (0x33 = 20%)
    const accent = cssVar('--accent');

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
                backgroundColor: accent + '33',
                borderColor: accent,
                borderWidth: 3,
                pointBackgroundColor: accent,
                pointBorderColor: '#ffffff',
                pointHoverBackgroundColor: '#ffffff',
                pointHoverBorderColor: accent,
                pointRadius: 6,
                pointHoverRadius: 8,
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
                    backgroundColor: 'rgba(0, 0, 0, 0.8)',
                    titleColor: accent,
                    bodyColor: '#ffffff',
                    borderColor: accent,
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
                        color: 'rgba(255, 255, 255, 0.6)',
                        font: {
                            size: 11
                        },
                        backdropColor: 'transparent'
                    },
                    grid: {
                        color: 'rgba(255, 255, 255, 0.1)',
                        lineWidth: 1
                    },
                    pointLabels: {
                        color: accent,
                        font: {
                            size: 13,
                            weight: 'bold'
                        }
                    },
                    angleLines: {
                        color: 'rgba(255, 255, 255, 0.1)'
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

function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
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
    const copyButton = el('button', 'btn-copy');
    copyButton.id = 'copy-verdict';
    copyButton.type = 'button';
    copyButton.title = trVerdict('copy');
    const copyText = el('span', 'copy-text', trVerdict('copy'));
    const copyIcon = el('span', 'copy-icon');
    copyIcon.setAttribute('aria-hidden', 'true');
    copyIcon.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';
    copyButton.append(copyIcon, copyText);
    actionsBar.appendChild(copyButton);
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
        for (const [key, value] of sections) {
            const section = el('section', 'verdict-section');
            section.append(el('h3', 'verdict-heading', labels[key]), el('p', null, value));
            body.appendChild(section);
        }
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

    copyButton.addEventListener('click', async () => {
        try {
            await navigator.clipboard.writeText(state.verdict);
        } catch (err) {
            // Fallback for older browsers
            const textArea = document.createElement('textarea');
            textArea.value = state.verdict;
            document.body.appendChild(textArea);
            textArea.select();
            const copied = document.execCommand('copy');
            document.body.removeChild(textArea);
            if (!copied) { showNotice(trVerdict('copy_failed')); return; }
        }
        copyButton.classList.add('copied');
        copyText.textContent = trVerdict('copied');
        setTimeout(() => {
            copyButton.classList.remove('copied');
            copyText.textContent = trVerdict('copy');
        }, 2000);
    });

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
        content.style.animation = 'verdict-fade-in-up 1s ease forwards';
        return;
    }

    // Big Reveal: Insight Map and verdict appear together.
    if (analyticalDimensions) {
        analyticalDimensions.style.display = '';
        analyticalDimensions.style.opacity = '0';
        analyticalDimensions.style.transform = 'translateY(20px)';
        analyticalDimensions.style.transition = 'none';
    }
    createInsightChart(verdict.dimensions);
    renderDimensionLegend(verdict.dimensions);

    requestAnimationFrame(() => {
        if (analyticalDimensions) {
            analyticalDimensions.style.transition = 'opacity 0.8s ease, transform 0.8s ease';
            analyticalDimensions.style.opacity = '1';
            analyticalDimensions.style.transform = 'translateY(0)';
        }
        content.style.animation = 'verdict-fade-in-up 1s ease forwards';
        // The recommendation leads the page, so start the reader at the top.
        window.scrollTo({ top: 0, behavior: scrollBehavior() });
    });
}

function showNotice(message) {
    const toast = document.createElement('div');
    toast.className = 'notice-toast';
    toast.setAttribute('role', 'alert');
    toast.textContent = message;
    document.body.appendChild(toast);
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
    // ============================================
    // Smooth Fade-Out Transition
    // ============================================
    const appContainer = document.querySelector('.app-container');
    if (appContainer) {
        appContainer.style.transition = 'opacity 0.3s ease-out';
        appContainer.style.opacity = '0';
    }
    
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
        
        // 6. Clear auto-start timeout if it exists
        if (state.autoStartTimeout) {
            clearTimeout(state.autoStartTimeout);
            state.autoStartTimeout = null;
        }
        
        // ============================================
        // UI Restoration
        // ============================================
        
        // 1. Clear selection styling from all thinker cards
        const allThinkerCards = document.querySelectorAll('.thinker-card');
        allThinkerCards.forEach(card => {
            card.classList.remove('selected');
            card.style.transform = '';
            card.style.boxShadow = '';
            card.style.animation = '';
            card.style.opacity = '1';
        });
        
        // 2. Remove pulse animation from grid
        if (elements.thinkersGrid) {
            elements.thinkersGrid.classList.remove('magic-start-pulse');
        }
        
        // 3. Reset Analyze button visibility and state
        if (elements.selectionProceed) {
            elements.selectionProceed.style.opacity = '1';
            elements.selectionProceed.style.transform = 'translateY(0)';
            elements.selectionProceed.style.pointerEvents = 'auto';
            elements.selectionProceed.disabled = true;
        }
        
        // 4. Hide Arena/Analysis section
        if (elements.debatePhase) {
            elements.debatePhase.style.display = ''; // visibility comes from .phase.active
        }
        
        // 5. Hide Verdict section
        if (elements.verdictPhase) {
            elements.verdictPhase.style.display = ''; // visibility comes from .phase.active
        }
        
        // 6. Hide verdict actions (Export PDF and New Inquiry buttons)
        const verdictActions = document.getElementById('verdict-actions');
        if (verdictActions) {
            verdictActions.style.display = 'none';
        }
        
        // 7. Hide analytical dimensions
        const analyticalDimensions = document.querySelector('.analytical-dimensions');
        if (analyticalDimensions) {
            analyticalDimensions.style.display = 'none';
            analyticalDimensions.style.opacity = '0';
            analyticalDimensions.style.transform = 'translateY(20px)';
        }
        
        // 9. Show selection grid and input area
        if (elements.questionPhase) {
            elements.questionPhase.style.display = ''; // visibility comes from .phase.active
        }
        if (elements.selectionPhase) {
            elements.selectionPhase.style.display = ''; // visibility comes from .phase.active
        }
        
        restoreSelectionView();

        const thinkersGrid = document.querySelector('.thinkers-grid');
        if (thinkersGrid) {
            thinkersGrid.style.display = 'grid';
        }
        
        // 10. Re-render thinkers to clear any visual state (also clears suggestions)
        renderThinkers();
        updateSelectionCounter();

        // 12. Reset era display
        setEra('');
        
        // 13. Reset Consensus Bar
        updateConsensus(0);
        if (elements.statusMessage) {
            elements.statusMessage.textContent = tr('status_debating');
        }
        if (elements.consensusPercentage) {
            elements.consensusPercentage.textContent = '0%';
        }
        
        // Clear consensus bar fill
        if (elements.consensusBar) {
            const fillElement = elements.consensusBar.querySelector('.consensus-bar-fill');
            if (fillElement) {
                fillElement.style.width = '0%';
            }
            elements.consensusBar.classList.remove('complete');
        }
        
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
        
        // ============================================
        // Smooth Transition - Fade Back In
        // ============================================
        if (appContainer) {
            setTimeout(() => {
                appContainer.style.transition = 'opacity 0.3s ease-in';
                appContainer.style.opacity = '1';
            }, 50);
        }
        
        // ============================================
        // Smooth Scroll to Top
        // ============================================
        window.scrollTo({
            top: 0,
            behavior: scrollBehavior()
        });
        
        // ============================================
        // Auto-Focus Input
        // ============================================
        setTimeout(() => {
            if (elements.questionInput) {
                elements.questionInput.focus();
            }
        }, 500);
    }, 300);
}

function initVerdictPhase() {
    // Use event delegation for dynamically created buttons
    // This ensures the New Inquiry button works even if created after page load
    document.addEventListener('click', (e) => {
        const target = e.target;
        
        // Handle New Inquiry button (can be clicked directly or on child elements)
        const isNewInquiryBtn = target.id === 'new-inquiry-btn' || 
                                target.closest('#new-inquiry-btn') ||
                                (target.closest('.btn-secondary') && target.closest('.btn-secondary').id === 'new-inquiry-btn');
        
        if (isNewInquiryBtn) {
            e.preventDefault();
            resetApp();
            return;
        }
        
        // Handle PDF export
        if (target.id === 'verdict-export' || target.closest('#verdict-export')) {
            e.preventDefault();
            exportToPDF();
        }
    });
}

// ============================================
// Initialization
// ============================================

function init() {
    // Set current year
    elements.currentYear.textContent = new Date().getFullYear();
    
    // Initialize phases
    initQuestionPhase();
    initSelectionPhase();
    initDebatePhase();
    initVerdictPhase();
    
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
            // A run in flight is paid for: ask before discarding it, as Back does.
            const running = state.run.status === 'debating' || state.run.status === 'judging';
            if (running && !confirm(tr('confirm_leave_debate'))) return;
            resetApp();
        });
    }
    
    // Initialize language on page load
    const savedLang = localStorage.getItem('selectedLang') || 'EN';
    setLanguage(savedLang);
    
    // Show initial phase
    showPhase('question');
    
    // Development only: ?api_key=... is stored when no key is set, on file:// or localhost, so a
    // crafted link cannot plant someone else's key on a hosted copy. Removed from the address bar
    // (and so from history) either way.
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.has('api_key')) {
        const isLocal = location.protocol === 'file:' || ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
        if (isLocal && !localStorage.getItem('synapse_api_key')) {
            localStorage.setItem('synapse_api_key', urlParams.get('api_key'));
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

