/* ============================================
   SYNAPSE - Decision mode
   ============================================ */

// The debate, the verdict and the Socratic dialogue that may follow it.
// Loaded after modals.js and before app.js (index.html): app.js builds RUNS from the start
// function below when it loads. Top-level code here runs before app.js, so it may use only the
// scripts loaded earlier; the functions run after init() and may use anything app.js declares.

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
        // On OpenRouter each thinker speaks through its own model, so the debate goes turn by turn.
        const strategy = DEBATE_STRATEGIES[getProvider() === 'openrouter' ? 'turns' : getDebateMode()];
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
            question: state.question, thinkers: state.selectedThinkers, lang,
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
                    question: state.question, thinkers, speaker: thinker, transcript, round, lang,
                }),
                model: thinkerModel(thinker),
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

    // Follow the text only while the reader is at the bottom. Read when the reader scrolls (the
    // property is replaced by the next run), not before every write, which would force a layout per
    // text event; the scroll to the bottom happens at most once per frame.
    let follow = true;
    let scrollQueued = false;
    arena.onscroll = () => { follow = arena.scrollTop + arena.clientHeight >= arena.scrollHeight - 100; };
    const followText = () => {
        if (!follow || scrollQueued) return;
        scrollQueued = true;
        requestAnimationFrame(() => {
            scrollQueued = false;
            if (follow) arena.scrollTop = arena.scrollHeight;
        });
    };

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
        followText();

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
            model: judgeModel(),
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
    // The brainstorm and Delphi phases' "Change council" do the same.
    for (const id of ['brainstorm-back', 'delphi-back']) document.getElementById(id).addEventListener('click', () => elements.debateBack.click());
    // Critique and Refine have no council (changes/44_premium-tier, 47_self-refine): their back button
    // returns to the question.
    for (const id of ['critique-back', 'refine-back']) document.getElementById(id).addEventListener('click', () => {
        if (state.run.status === 'debating' && !confirm(tr(leaveRunText()))) return;
        cancelRun();
        showPhase('question');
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

// Chart.js, fetched once, when the first verdict is drawn (CONFIG.CHART), so a visit that never
// reaches a verdict downloads nothing from the CDN. Resolves false if it cannot load.
let chartLoad = null;
let chartFor = null; // the dimensions the last verdict asked to draw
function loadChart() {
    chartLoad ??= new Promise(resolve => {
        const script = document.createElement('script');
        script.src = CONFIG.CHART.src;
        script.integrity = CONFIG.CHART.integrity;
        script.crossOrigin = 'anonymous';
        script.onload = () => resolve(true);
        script.onerror = () => { chartLoad = null; resolve(false); }; // the next verdict tries again
        document.head.appendChild(script);
    });
    return chartLoad;
}

// Radar chart of the verdict's own dimension scores (0-100 each, judged independently).
function createInsightChart(dimensions) {
    if (!elements.insightChart) return null;
    const box = elements.insightChart.closest('.chart-container');
    box.hidden = false;
    if (typeof Chart === 'undefined') {
        // Drawn when the file arrives, unless another verdict or New Inquiry came first; without the
        // file the kept space goes.
        chartFor = dimensions;
        loadChart().then(ok => {
            if (chartFor !== dimensions || !document.getElementById('verdict-phase').classList.contains('active')) return;
            if (ok) createInsightChart(dimensions);
            else box.hidden = true;
        });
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
            aspectRatio: 1.2, // .chart-container in style.css keeps this shape
            // A canvas is out of reach of the stylesheet's reduced-motion rule: no grow-in here either.
            ...(window.matchMedia('(prefers-reduced-motion: reduce)').matches ? { animation: false } : {}),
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
    content.appendChild(runCostLine(lang));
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

// ============================================
// Socratic dialogue (after the verdict)
// ============================================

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
                model: judgeModel(),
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
                                target.closest('#new-inquiry-btn, #brainstorm-new-inquiry, #critique-new-inquiry, #refine-new-inquiry, #delphi-new-inquiry') ||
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
