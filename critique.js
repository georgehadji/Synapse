/* ============================================
   SYNAPSE - Critique mode
   ============================================ */

// Rounds of answer, critique and revision between two thinkers on two models.
// Loaded after modals.js and before app.js (index.html): app.js builds RUNS from the start
// function below when it loads. Top-level code here runs before app.js, so it may use only the
// scripts loaded earlier; the functions run after init() and may use anything app.js declares.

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
// cannot be read, or a request that fails in passing (SynapseEngine.critiqueSurvives), degrades the
// round instead of ending the run, except the first answer. A failed fresh answer after a REJECT
// leaves nothing new to judge: the rejected answer is not critiqued again.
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
        if (round.proposerFailed && step === 'regenerate') {
            // The REJECT and its flaws stand; critiqueNextStep() asks for a fresh answer again.
            Object.assign(round, { verdict: 'REJECT', flaws: prev.flaws, rationale: prev.rationale, scores: null, total: null, degraded: true });
            return round;
        }
    }

    say('status_critiquing', critic);
    // A recheck critiques the same answer: jev's scores for it stand (null when it did not run or failed).
    const jev = step === 'recheck' ? prev.jev : await jevScores(state.question, round.answer, signal);
    round.jev = jev;
    if (jev && SynapseEngine.critiqueAccepts(jev.scores, rules)) {
        Object.assign(round, jev, { flaws: [], verdict: 'ACCEPT', rationale: '', judge: 'jev' });
    } else {
        const lastReal = [...rounds].reverse().find(r => !r.criticFailed);
        const messages = SynapseEngine.buildCritiqueReviewMessages({
            question: state.question, critic, proposer, persona: PERSONAS[critic.id], answer: round.answer,
            previousFlaws: lastReal ? lastReal.flaws : [], lang, rules,
        });
        // A thorough critic (several flaws, each with evidence) can outrun the budget: a review cut off
        // mid-JSON is asked once more with twice the room, as the answer is above.
        let maxTokens = plan.reviewMaxTokens;
        for (let attempt = 0; attempt < 2; attempt++) {
            let truncated = false;
            try {
                const text = await openaiText({
                    messages, model: models.critic, temperature: 0.3, maxTokens, signal,
                    schema: { name: 'critique', schema: SynapseEngine.CRITIQUE_REVIEW_SCHEMA },
                    onFinish: (reason) => { truncated = reason === 'length'; },
                });
                Object.assign(round, SynapseEngine.parseCritiqueReview(text, rules));
                break;
            } catch (error) {
                if (!SynapseEngine.critiqueSurvives(error)) throw error;
                const unreadable = error instanceof SynapseEngine.CritiqueFormatError;
                if (unreadable && truncated && attempt === 0) { maxTokens *= 2; continue; } // cut off: once more with room to finish
                Object.assign(round, { criticFailed: true, criticUnreachable: !unreadable,
                    scores: null, total: null, flaws: [], verdict: 'REVISE', rationale: '' });
                break;
            }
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
    if (round.step === 'regenerate' && !round.proposerFailed) turn.appendChild(el('p', 'critique-note', tr('regenerated_note', c.lang)));
    if (round.proposerFailed) {
        const note = round.step === 'regenerate' ? 'regenerate_failed_note' : round.proposerUnreachable ? 'proposer_unreachable_note' : 'proposer_failed_note';
        turn.appendChild(el('p', 'critique-note', tr(note, c.lang)));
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
