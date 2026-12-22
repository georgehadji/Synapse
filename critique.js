/* ============================================
   SYNNOUS - Critique mode
   ============================================ */

// A review-and-improve relay between two models (changes/42_models-answer-plainly).
// Loaded after modals.js and before app.js (index.html): app.js builds RUNS from the start
// function below when it loads. Top-level code here runs before app.js, so it may use only the
// scripts loaded earlier; the functions run after init() and may use anything app.js declares.

// The first model answers; then the second reviews and improves that answer, then the first
// improves the second's, and so on, until SynnousEngine.critiqueStop ends the run or the next
// step would overrun CONFIG.CRITIQUE.timeBudgetMs. Uses state.run like the other modes, so Back,
// the logo and New Inquiry cancel it. `pair`: SynnousEngine.critiquePair's verdict on the two models.
async function startCritique(pair) {
    const run = beginRun();
    const signal = run.controller.signal;
    const { proposer, critic } = critiqueSeats(getProvider());
    const c = state.critique = { steps: [], reason: '', lang: currentLang, proposer, critic, sameLab: pair.sameLab };
    const list = document.getElementById('critique-rounds');
    const status = document.getElementById('critique-status');
    clearCritiquePhase();
    renderCritiquePair(c);
    pendingFinal('critique-result', c.lang);

    const started = Date.now();
    const durations = [];
    try {
        while (true) {
            if (!SynnousEngine.nextRoundFits(durations, Date.now() - started, CONFIG.CRITIQUE.timeBudgetMs)) {
                c.reason = 'time_budget';
                break;
            }
            const stepStart = Date.now();
            const step = await critiqueStep(c, signal, status);
            durations.push(Date.now() - stepStart);
            if (!step) { // a relay step failed twice: the last good answer stands
                c.reason = 'unavailable';
                break;
            }
            c.steps.push(step);
            list.appendChild(renderCritiqueStep(step, c));
            c.reason = SynnousEngine.critiqueStop(c.steps, CONFIG.CRITIQUE);
            if (c.reason) break;
        }
        status.textContent = '';
        renderCritiqueResult(c);
        run.status = 'done';
        announceInquiry('critique');
    } catch (error) {
        if (error.name === 'AbortError' || signal.aborted) return;
        run.status = 'error';
        status.textContent = '';
        endRun('critique-result', 'critique-rounds', c.lang);
        document.getElementById('critique-result').before(errorBox(error, c.lang));
        // An answer already written stands (change 48): the error above, the last answer below.
        if (!c.steps.some(s => s.answer)) document.getElementById('critique-actions').hidden = false;
        else {
            c.reason = 'error';
            renderCritiqueResult(c);
            announceInquiry('critique');
        }
    }
}

// One step: the first answer, or a review and improvement of the last answer by the other model.
// A reply that cannot be read, or a request that fails in passing (SynnousEngine.critiqueSurvives),
// is tried once more (with twice the budget and less thinking when it was cut off). A second failure of the first
// answer ends the run; of a relay step, returns null so the last good answer stands.
async function critiqueStep(c, signal, status) {
    const { steps, proposer, critic, lang } = c;
    const n = steps.length;
    const seat = n % 2 === 0 ? proposer : critic;
    const previous = steps.filter(s => s.answer).at(-1);
    setRunStatus(status, tr(n ? 'status_reviewing' : 'status_answering', lang).replace('{name}', seat.name).replace('{n}', n + 1), lang);
    const messages = n
        ? SynnousEngine.buildCritiqueRelayMessages({ question: state.question, answer: previous.answer, lang })
        : SynnousEngine.buildCritiqueAnswerMessages({ question: state.question, lang });
    let maxTokens = n ? SynnousEngine.planCritiqueRelay(previous.answer, lang) : SynnousEngine.planCritique(lang).maxTokens;
    let effort = n ? 'high' : 'medium'; // a review is a judgement
    let cutOff = null; // a reply that parsed but ended at the token limit: tried once more, kept if the retry fails (change 71)
    for (let attempt = 0; attempt < 2; attempt++) {
        let truncated = false;
        try {
            const text = await openaiText({
                messages, model: seat.model, temperature: 0.7, effort, maxTokens, signal,
                onFinish: (reason) => { truncated = reason === 'length'; },
            });
            const reply = n ? SynnousEngine.parseCritiqueRelay(text) : { done: false, review: '', ...SynnousEngine.parseCritiqueAnswer(text) };
            if (truncated && attempt === 0) { cutOff = { seat, ...reply }; maxTokens *= 2; effort = SynnousEngine.lowerEffort(effort); continue; }
            return { seat, ...reply };
        } catch (error) {
            if (cutOff && error.name !== 'AbortError' && !signal?.aborted) return cutOff; // the retry failed: the cut-off reply stands
            if (!SynnousEngine.critiqueSurvives(error)) throw error;
            if (truncated) { maxTokens *= 2; effort = SynnousEngine.lowerEffort(effort); } // cut off: once more with room to finish
            // openaiStream() has already waited and retried a rate limit or a 5xx once (changes 69, 71)
            if (attempt === 1 || error.code === 'rate_limit' || error.code === 'server') {
                if (n) return null;
                throw error instanceof SynnousEngine.CritiqueFormatError ? new Error(tr('error_critique_no_answer', lang)) : error;
            }
        }
    }
}

function clearCritiquePhase() {
    for (const id of ['critique-pair', 'critique-status', 'critique-result', 'critique-rounds']) document.getElementById(id).textContent = '';
    document.getElementById('critique-actions').hidden = true;
    document.querySelectorAll('#critique-phase .is-error').forEach(n => n.remove());
}

// A turn card headed by the model that wrote it.
function critiqueTurn(seat, className = '', tag = 'div') {
    const turn = el('article', ('critique-turn ' + className).trim());
    turn.style.setProperty('--thinker-color', seat.color);
    turn.appendChild(el(tag, 'debate-speaker', seat.name)); // 'h4' where the card sits under an h3 (the Jury)
    return turn;
}

// One step in the list: its review (relay steps), and the answer, or a note that nothing changed.
function renderCritiqueStep(step, c) {
    const item = el('li', 'critique-round');
    item.appendChild(el('h4', 'critique-round-title', `${tr('step_label', c.lang)} ${c.steps.length}`));
    if (!step.done) item.lastChild.append(' ', draftTag(c.lang)); // "nothing to improve" is no version
    const turn = critiqueTurn(step.seat);
    if (step.done) {
        turn.appendChild(el('p', 'critique-note', tr('no_changes_note', c.lang)));
    } else {
        if (step.review) {
            const review = el('details', 'critique-review');
            review.append(el('summary', '', tr('review_label', c.lang)), markdownBlock(step.review));
            turn.appendChild(review);
        }
        turn.appendChild(markdownBlock(step.answer));
    }
    item.appendChild(turn);
    return item;
}

// Which model answers first and which reviews first.
function renderCritiquePair(c) {
    const box = document.getElementById('critique-pair');
    for (const [role, seat] of [['role_proposer', c.proposer], ['role_critic', c.critic]]) {
        const item = el('span', 'critique-role');
        item.style.setProperty('--thinker-color', seat.color);
        item.append(el('span', 'critique-role-label', tr(role, c.lang)), el('strong', '', seat.name));
        box.appendChild(item);
    }
    if (c.sameLab) box.appendChild(el('p', 'critique-note', tr('same_lab_note', c.lang)));
}

function critiqueLabels(c) {
    const t = (key) => tr(key, c.lang);
    const last = c.steps.at(-1);
    return {
        final_answer: t('final_answer_title'),
        outcome: t('outcome_' + c.reason).replace('{n}', c.steps.length).replace('{name}', last ? last.seat.name : ''),
    };
}

// The last answer, who wrote it, and why the relay stopped.
function renderCritiqueResult(c) {
    const last = c.steps.filter(s => s.answer).at(-1);
    endRun('critique-result', 'critique-rounds', c.lang, c.steps.indexOf(last));
    const labels = critiqueLabels(c);
    const box = document.getElementById('critique-result');
    const bar = el('div', 'verdict-header-actions');
    bar.appendChild(copyButton(() => SynnousEngine.formatCritiqueText(c, labels), c.lang));
    const failed = stoppedByFailure(c.reason);
    const outcome = el('p', 'critique-outcome' + (failed ? ' is-failed' : ''), labels.outcome);
    const final = critiqueTurn(last.seat, 'is-final');
    final.appendChild(markdownBlock(last.answer));
    const answer = [el('h3', 'dimensions-title', labels.final_answer), final];
    box.append(bar, ...(failed ? [outcome, ...answer] : [...answer, outcome]));
    box.appendChild(runCostLine(c.lang));
    document.getElementById('critique-actions').hidden = false;
}

// The two models of a critique (changes/44_premium-tier): on OpenRouter the tier's pair, elsewhere
// the Model and the Critic model from Settings. Each seat is shown by its CONFIG.CAST name, never by model (changes 91, 93).
function critiqueSeats(provider) {
    const [first, second] = SynnousEngine.speaksOpenRouter(provider)
        ? CONFIG.TIERS[getTier(provider)].critique
        : [getModel(provider), getCriticModel(provider)];
    const seat = (model, color, i) => ({ model, name: castName('critique', i), color });
    return { proposer: seat(first, 'var(--critique-first)', 0), critic: seat(second, 'var(--critique-second)', 1) };
}

// Draws a saved critique (history.js): the final answer, then every step.
function reopenCritique({ critique: c }) {
    c.proposer.color = 'var(--critique-first)';
    c.critic.color = 'var(--critique-second)';
    state.critique = c;
    document.getElementById('critique-question').textContent = state.question;
    showPhase('critique');
    renderCritiquePair(c);
    const list = document.getElementById('critique-rounds');
    // renderCritiqueStep() numbers a step by how many there are so far
    c.steps.forEach((step, i) => list.appendChild(renderCritiqueStep(step, { ...c, steps: c.steps.slice(0, i + 1) })));
    renderCritiqueResult(c);
}

// Starts a critique from the question phase (no council) only with two models that may form a
// pair; otherwise says why and names the Settings field to change.
function triggerCritiqueStart() {
    const provider = getProvider();
    const { proposer, critic } = critiqueSeats(provider);
    const pair = SynnousEngine.critiquePair(provider, proposer.model, critic.model);
    if (!pair.ok) {
        showStartError(tr('critique_pair_' + pair.reason).replace('{vendor}', pair.vendor || ''));
        return;
    }
    document.getElementById('critique-question').textContent = state.question;
    showPhase('critique');
    setTimeout(() => window.scrollTo({ top: 0, behavior: scrollBehavior() }), 100);
    startCritique(pair);
}
