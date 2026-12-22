/* ============================================
   SYNNOUS - Refine mode
   ============================================ */

// Reasoner's Self-Refine (changes/47_self-refine): one model answers, grades its own answer as a
// strict evaluator, and revises it against its own flaws until the grade reaches the target.
// Loaded after critique.js and before app.js (index.html): app.js builds RUNS from the start
// function below when it loads. Top-level code here runs before app.js, so it may use only the
// scripts loaded earlier; the functions run after init() and may use anything app.js declares.

// The model that does all three jobs: on OpenRouter the tier's, elsewhere the Model from Settings. Shown by its
// CONFIG.CAST name, never by model (changes 91, 93).
function refineSeat(provider = getProvider()) {
    const model = provider === 'openrouter' ? CONFIG.TIERS[getTier(provider)].refine : getModel(provider);
    return { model, name: castName('refine', 0), color: 'var(--critique-first)' };
}

// Round 1 answers and grades; each later round revises the last answer and grades it again, until
// SynnousEngine.refineStop ends the run or the next round would overrun CONFIG.REFINE.timeBudgetMs.
// Uses state.run like the other modes, so Back, the logo and New Inquiry cancel it.
async function startRefine() {
    const run = beginRun();
    const signal = run.controller.signal;
    const r = state.refine = { rounds: [], reason: '', lang: currentLang, seat: refineSeat() };
    const list = document.getElementById('refine-rounds');
    const status = document.getElementById('refine-status');
    clearRefinePhase();
    renderRefineSeat(r);
    pendingFinal('refine-result', r.lang);

    const started = Date.now();
    const durations = [];
    try {
        while (!(r.reason = SynnousEngine.refineStop(r.rounds, CONFIG.REFINE))) {
            if (!SynnousEngine.nextRoundFits(durations, Date.now() - started, CONFIG.REFINE.timeBudgetMs)) {
                r.reason = 'time_budget';
                break;
            }
            const roundStart = Date.now();
            const round = await refineRound(r, signal, status);
            durations.push(Date.now() - roundStart);
            if (!round) { // a revision failed twice: the best answer so far stands
                r.reason = 'unavailable';
                break;
            }
            r.rounds.push(round);
            list.appendChild(renderRefineRound(round, r));
        }
        status.textContent = '';
        renderRefineResult(r);
        run.status = 'done';
        announceInquiry('refine');
    } catch (error) {
        if (error.name === 'AbortError' || signal.aborted) return;
        run.status = 'error';
        status.textContent = '';
        endRun('refine-result', 'refine-rounds', r.lang);
        document.getElementById('refine-result').before(errorBox(error, r.lang));
        // Graded rounds stand (change 48): the error above, the best answer so far below.
        if (!r.rounds.length) document.getElementById('refine-actions').hidden = false;
        else {
            r.reason = 'error';
            renderRefineResult(r);
            announceInquiry('refine');
        }
    }
}

// One round: the first answer or a revision of the last, then its grade. Returns
// { round, answer, score, flaws, degraded }, or null when a revision failed twice. A grade that
// fails twice makes a degraded round (score null); a first answer that fails twice ends the run.
async function refineRound(r, signal, status) {
    const { rounds, seat, lang } = r;
    const n = rounds.length + 1;
    const say = (key) => { setRunStatus(status, tr(key, lang).replace('{name}', seat.name).replace('{n}', n), lang); };
    const last = rounds.at(-1);
    say(last ? 'status_revising' : 'status_answering');
    const messages = last
        ? SynnousEngine.buildRefineReviseMessages({
            question: state.question, answer: last.answer, lang, score: last.score,
            flaws: last.degraded ? [SynnousEngine.REFINE_FALLBACK_FLAW] : last.flaws,
        })
        : SynnousEngine.buildCritiqueAnswerMessages({ question: state.question, lang });
    const draft = await refineCall({ messages, temperature: 0.7, parse: SynnousEngine.parseCritiqueAnswer, rethrow: !last,
        budget: last ? SynnousEngine.planCritiqueRelay(last.answer, lang) : undefined }, r, signal);
    if (!draft) {
        if (last) return null;
        throw new Error(tr('error_refine_no_answer', lang));
    }
    say('status_grading');
    const target = CONFIG.REFINE.targetScore;
    const grade = await refineCall({
        messages: SynnousEngine.buildRefineEvalMessages({ question: state.question, answer: draft.answer, lang, target }),
        temperature: 0.2, schema: { name: 'refine_eval', schema: SynnousEngine.REFINE_SCHEMA }, parse: SynnousEngine.parseRefineEval,
    }, r, signal);
    if (!grade) return { round: n, answer: draft.answer, score: null, flaws: [], degraded: true };
    return { round: n, answer: draft.answer, score: SynnousEngine.effectiveScore(grade.score, grade.flaws, target), flaws: grade.flaws, degraded: false };
}

// One request by the run's model (`r`: state.refine of this run), tried once more when the reply cannot be read, was
// cut off, or the request fails in passing (SynnousEngine.critiqueSurvives); twice the budget after a cut-off.
// Returns the parsed reply (a second cut-off reply is kept), or null after a second such failure; with `rethrow`,
// a last failure that is an API error is thrown instead, so the caller can say why (change 71). Any other error is thrown.
async function refineCall({ messages, temperature, schema, parse, rethrow = false, budget }, { seat, lang }, signal) {
    let maxTokens = budget || SynnousEngine.planCritique(lang).maxTokens; // `budget`: a step that rewrites a long answer
    let cutOff = null; // a reply that parsed but ended at the token limit
    let lastError = null;
    for (let attempt = 0; attempt < 2; attempt++) {
        let truncated = false;
        try {
            const text = await openaiText({
                messages, model: seat.model, temperature, maxTokens, schema, signal,
                onFinish: (reason) => { truncated = reason === 'length'; },
            });
            const reply = parse(text);
            if (truncated && attempt === 0) { cutOff = reply; maxTokens *= 2; continue; }
            return reply;
        } catch (error) {
            if (cutOff && error.name !== 'AbortError' && !signal?.aborted) return cutOff; // the retry failed: the cut-off reply stands
            if (!SynnousEngine.critiqueSurvives(error)) throw error;
            lastError = error;
            // openaiStream() has already waited and retried these once; a third and fourth try at once
            // only meets the rate limit again (change 69)
            if (error.code === 'rate_limit' || error.code === 'server') break;
            if (truncated) maxTokens *= 2; // cut off: once more with room to finish
        }
    }
    if (cutOff) return cutOff;
    if (rethrow && lastError instanceof ApiError) throw lastError;
    return null;
}

function clearRefinePhase() {
    for (const id of ['refine-seat', 'refine-status', 'refine-result', 'refine-rounds']) document.getElementById(id).textContent = '';
    document.getElementById('refine-actions').hidden = true;
    document.querySelectorAll('#refine-phase .is-error').forEach(n => n.remove());
}

// "self-graded 8.5/10", or a note that the grade could not be read.
function refineGrade(round, lang) {
    return round.degraded ? tr('grade_unavailable', lang) : tr('self_grade', lang).replace('{score}', round.score);
}

// The flaws a grade listed, most serious first as the model gave them.
function refineFlawList(flaws, lang) {
    const list = el('ul', 'refine-flaws');
    for (const f of flaws) {
        const item = el('li', '');
        item.append(el('strong', '', tr('severity_' + f.severity, lang) + ': '), f.flaw);
        if (f.fix) item.append(' ', el('span', 'refine-fix', tr('fix_label', lang) + ': ' + f.fix));
        list.appendChild(item);
    }
    return list;
}

// One round in the list: its grade in the title, the answer, and the flaws it found.
function renderRefineRound(round, r) {
    const item = el('li', 'critique-round');
    item.appendChild(el('h4', 'critique-round-title', `${tr('round_label', r.lang)} ${round.round} · ${refineGrade(round, r.lang)}`));
    item.lastChild.append(' ', draftTag(r.lang));
    const turn = critiqueTurn(r.seat);
    turn.appendChild(markdownBlock(round.answer));
    if (round.flaws.length) {
        const flaws = el('details', 'critique-review');
        flaws.append(el('summary', '', `${tr('flaws_label', r.lang)} (${round.flaws.length})`), refineFlawList(round.flaws, r.lang));
        turn.appendChild(flaws);
    }
    item.appendChild(turn);
    return item;
}

// Which model answers and grades, and that the grade is its own.
function renderRefineSeat(r) {
    const box = document.getElementById('refine-seat');
    const item = el('span', 'critique-role');
    item.style.setProperty('--thinker-color', r.seat.color);
    item.append(el('span', 'critique-role-label', tr('role_refiner', r.lang)), el('strong', '', r.seat.name));
    box.append(item, el('p', 'critique-note', tr('refine_self_note', r.lang)));
}

function refineLabels(r, best) {
    const t = (key) => tr(key, r.lang);
    return {
        best_answer: t('best_answer_title'),
        grade: `${refineGrade(best, r.lang)}, ${t('round_label').toLowerCase()} ${best.round}`,
        outcome: t('refine_outcome_' + r.reason).replace('{n}', r.rounds.length).replace('{target}', r.target ?? CONFIG.REFINE.targetScore), // a saved run names its own day's target
    };
}

// The best round's answer and grade, why the run stopped, and, short of the target, its open flaws.
function renderRefineResult(r) {
    endRun('refine-result', 'refine-rounds', r.lang);
    const best = SynnousEngine.bestRound(r.rounds);
    const labels = refineLabels(r, best);
    const box = document.getElementById('refine-result');
    const bar = el('div', 'verdict-header-actions');
    bar.appendChild(copyButton(() => SynnousEngine.formatRefineText({ best }, labels), r.lang));
    box.append(bar, el('p', 'critique-outcome' + (r.reason === 'target_reached' ? ' is-accepted' : ''), labels.outcome));
    const final = critiqueTurn(r.seat, 'is-final');
    final.append(el('p', 'critique-note', labels.grade), markdownBlock(best.answer));
    if (r.reason !== 'target_reached' && best.flaws.length) {
        final.append(el('h4', 'critique-round-title', tr('open_flaws_title', r.lang)), refineFlawList(best.flaws, r.lang));
    }
    box.append(el('h3', 'dimensions-title', labels.best_answer), final);
    box.appendChild(runCostLine(r.lang));
    document.getElementById('refine-actions').hidden = false;
}

// Draws a saved Refine run (history.js): the best answer, then every round.
function reopenRefine({ refine: r, target }) {
    r.seat.color = 'var(--critique-first)';
    r.target = target;
    state.refine = r;
    document.getElementById('refine-question').textContent = state.question;
    showPhase('refine');
    renderRefineSeat(r);
    const list = document.getElementById('refine-rounds');
    r.rounds.forEach(round => list.appendChild(renderRefineRound(round, r)));
    renderRefineResult(r);
}

// Starts a run from the question phase (no council).
function triggerRefineStart() {
    document.getElementById('refine-question').textContent = state.question;
    showPhase('refine');
    setTimeout(() => window.scrollTo({ top: 0, behavior: scrollBehavior() }), 100);
    startRefine();
}
