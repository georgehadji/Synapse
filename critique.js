/* ============================================
   SYNAPSE - Critique mode
   ============================================ */

// A review-and-improve relay between two models (changes/42_models-answer-plainly).
// Loaded after modals.js and before app.js (index.html): app.js builds RUNS from the start
// function below when it loads. Top-level code here runs before app.js, so it may use only the
// scripts loaded earlier; the functions run after init() and may use anything app.js declares.

// The first thinker's model answers; then the second reviews and improves that answer, then the
// first improves the second's, and so on, until SynapseEngine.critiqueStop ends the run or the next
// step would overrun CONFIG.CRITIQUE.timeBudgetMs. Uses state.run like the other modes, so Back,
// the logo and New Inquiry cancel it. `pair`: SynapseEngine.critiquePair's verdict on the two models.
async function startCritique(pair) {
    const run = beginRun();
    const signal = run.controller.signal;
    const provider = getProvider();
    const [proposer, critic] = state.selectedThinkers;
    const c = state.critique = {
        steps: [], reason: '', lang: currentLang, proposer, critic, sameLab: pair.sameLab,
        models: critiqueModels(provider, proposer, critic),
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
            const stepStart = Date.now();
            const step = await critiqueStep(c, signal, status);
            durations.push(Date.now() - stepStart);
            if (!step) { // a relay step failed twice: the last good answer stands
                c.reason = 'unavailable';
                break;
            }
            c.steps.push(step);
            list.appendChild(renderCritiqueStep(step, c));
            c.reason = SynapseEngine.critiqueStop(c.steps, CONFIG.CRITIQUE);
            if (c.reason) break;
        }
        status.textContent = '';
        renderCritiqueResult(c);
        run.status = 'done';
    } catch (error) {
        if (error.name === 'AbortError' || signal.aborted) return;
        run.status = 'error';
        status.textContent = '';
        document.getElementById('critique-actions').hidden = false;
        document.getElementById('critique-result').before(errorBox(error, c.lang));
    }
}

// One step: the first answer, or a review and improvement of the last answer by the other model.
// A reply that cannot be read, or a request that fails in passing (SynapseEngine.critiqueSurvives),
// is tried once more (with twice the budget when it was cut off). A second failure of the first
// answer ends the run; of a relay step, returns null so the last good answer stands.
async function critiqueStep(c, signal, status) {
    const { steps, proposer, critic, models, lang } = c;
    const n = steps.length;
    const thinker = n % 2 === 0 ? proposer : critic;
    const model = n % 2 === 0 ? models.proposer : models.critic;
    const previous = steps.filter(s => s.answer).at(-1);
    status.textContent = tr(n ? 'status_reviewing' : 'status_answering', lang).replace('{name}', thinker.name).replace('{n}', n + 1);
    const messages = n
        ? SynapseEngine.buildCritiqueRelayMessages({ question: state.question, answer: previous.answer, lang })
        : SynapseEngine.buildCritiqueAnswerMessages({ question: state.question, lang });
    let maxTokens = SynapseEngine.planCritique(lang).maxTokens;
    for (let attempt = 0; attempt < 2; attempt++) {
        let truncated = false;
        try {
            const text = await openaiText({
                messages, model, temperature: 0.7, maxTokens, signal,
                onFinish: (reason) => { truncated = reason === 'length'; },
            });
            const reply = n ? SynapseEngine.parseCritiqueRelay(text) : { done: false, review: '', ...SynapseEngine.parseCritiqueAnswer(text) };
            return { thinker, model, ...reply };
        } catch (error) {
            if (!SynapseEngine.critiqueSurvives(error)) throw error;
            if (truncated) maxTokens *= 2; // cut off: once more with room to finish
            if (attempt === 1) {
                if (n) return null;
                throw error instanceof SynapseEngine.CritiqueFormatError ? new Error(tr('error_critique_no_answer', lang)) : error;
            }
        }
    }
}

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

// One step in the list: its review (relay steps), and the answer, or a note that nothing changed.
function renderCritiqueStep(step, c) {
    const item = el('li', 'critique-round');
    item.appendChild(el('h4', 'critique-round-title', `${tr('step_label', c.lang)} ${c.steps.length}`));
    const turn = critiqueTurn(step.thinker, step.model);
    if (step.done) {
        turn.appendChild(el('p', 'critique-note', tr('no_changes_note', c.lang)));
    } else {
        if (step.review) {
            const review = el('details', 'critique-review');
            review.append(el('summary', '', tr('review_label', c.lang)), el('p', 'critique-answer', step.review));
            turn.appendChild(review);
        }
        turn.appendChild(el('p', 'critique-answer', step.answer));
    }
    item.appendChild(turn);
    return item;
}

// Who answers first and who reviews first, with their models.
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
    const last = c.steps.at(-1);
    return {
        final_answer: t('final_answer_title'),
        outcome: t('outcome_' + c.reason).replace('{n}', c.steps.length).replace('{name}', last ? last.thinker.name : ''),
    };
}

// The last answer, who wrote it, and why the relay stopped.
function renderCritiqueResult(c) {
    const labels = critiqueLabels(c);
    const box = document.getElementById('critique-result');
    const bar = el('div', 'verdict-header-actions');
    bar.appendChild(copyButton(() => SynapseEngine.formatCritiqueText(c, labels), c.lang));
    box.append(bar, el('p', 'critique-outcome' + (c.reason === 'converged' ? ' is-accepted' : ''), labels.outcome));
    const last = c.steps.filter(s => s.answer).at(-1);
    const final = critiqueTurn(last.thinker, last.model, 'is-final');
    final.appendChild(el('p', 'critique-answer', last.answer));
    box.append(el('h3', 'dimensions-title', labels.final_answer), final);
    box.appendChild(runCostLine(c.lang));
    box.appendChild(el('p', 'ai-disclaimer', tr('disclaimer_ai', c.lang)));
    document.getElementById('critique-actions').hidden = false;
}

// The two models of a critique: on OpenRouter the thinkers' own (changes/40_thinker-models),
// elsewhere the Model and the Critic model from Settings.
function critiqueModels(provider, proposer, critic) {
    return provider === 'openrouter'
        ? { proposer: thinkerModel(proposer, provider), critic: thinkerModel(critic, provider) }
        : { proposer: getModel(provider), critic: getCriticModel(provider) };
}

// Starts a critique only with two models that may form a pair; otherwise says why, in the
// selection phase, and names the Settings field to change.
function triggerCritiqueStart() {
    setConvening(false);
    const provider = getProvider();
    const [proposer, critic] = state.selectedThinkers;
    const models = critiqueModels(provider, proposer, critic);
    const pair = SynapseEngine.critiquePair(provider, models.proposer, models.critic);
    if (!pair.ok) {
        // On OpenRouter the models are the thinkers' own, so the fix is another thinker, not Settings.
        const key = 'critique_pair_' + pair.reason + (provider === 'openrouter' && pair.reason === 'same_vendor' ? '_thinkers' : '');
        showNotice(tr(key).replace('{vendor}', pair.vendor || ''));
        return;
    }
    document.getElementById('critique-question').textContent = state.question;
    showPhase('critique');
    setTimeout(() => window.scrollTo({ top: 0, behavior: scrollBehavior() }), 100);
    startCritique(pair);
}
