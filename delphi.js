/* ============================================
   SYNAPSE - Delphi mode
   ============================================ */

// Reasoner's Delphi method (changes/60_delphi): the council is the panel. Each member estimates alone,
// then revises after seeing the others' estimates without their names, for up to three rounds; the
// outlier of a panel that did not converge writes a minority report; one request writes the result.
// Loaded after refine.js (it reuses refineCall) and before app.js (index.html): app.js builds RUNS
// from the start function below when it loads. Top-level code here runs before app.js, so it may use
// only the scripts loaded earlier; the functions run after init() and may use anything app.js declares.

// Uses state.run like Brainstorm (status 'debating' while the panel answers, 'judging' while the
// result is written), so Back, the logo and New Inquiry treat it the same way.
async function startDelphi() {
    const run = beginRun();
    const signal = run.controller.signal;
    const lang = currentLang;
    const plan = SynapseEngine.planDelphi();
    const panel = councilSeats().map((seat, i) => ({ ...seat, letter: SynapseEngine.DELPHI_LETTERS[i], color: thinkerColor(seat) }));
    const d = state.delphi = { rounds: [], dissent: null, result: null, converged: false, lang };
    const status = document.getElementById('delphi-status');
    clearDelphiPhase();
    pendingFinal('delphi-result', lang);

    try {
        for (let n = 1; n <= plan.maxRounds; n++) {
            const prev = d.rounds.at(-1);
            const members = prev ? prev.estimates.map(e => e.member) : panel; // a member that failed stays out
            const round = await delphiRound(n, members, prev, d, signal, status);
            if (round.estimates.length < plan.minPanel) {
                if (n === 1) throw round.firstError instanceof ApiError ? round.firstError : new Error(tr('error_delphi_few', lang));
                // Too few left for a panel (change 71): the rounds so far stand, with a note on why this one stopped
                document.getElementById('delphi-rounds').appendChild(el('p', 'critique-note', delphiStopped(round, lang)));
                break;
            }
            await summariseRound(round, d.rounds[0], signal, status, lang);
            d.rounds.push(round);
            document.getElementById('delphi-rounds').appendChild(renderDelphiRound(round, d));
            if (round.converged) break;
        }
        d.converged = d.rounds.at(-1).converged;
        if (!d.converged) d.dissent = await delphiDissent(d, signal, status);
        run.status = 'judging';
        setRunStatus(status, tr('status_delphi_result', lang), lang);
        d.result = await delphiResult(d, signal);
        status.textContent = '';
        renderDelphiResult(d);
        run.status = 'done';
    } catch (error) {
        if (error.name === 'AbortError' || signal.aborted) return;
        run.status = 'error';
        status.textContent = '';
        endRun('delphi-result', 'delphi-rounds', lang);
        document.getElementById('delphi-result').before(errorBox(error, lang));
        document.getElementById('delphi-actions').hidden = false;
    }
}

// One round: every member's estimate (round 1) or revision, all at once. A member whose request fails
// is left out of this round and the next; the round then cannot converge (summariseRound).
async function delphiRound(n, members, prev, d, signal, status) {
    const { lang } = d;
    let answered = 0;
    const say = () => { setRunStatus(status, tr('status_delphi_round', lang).replace('{n}', n).replace('{done}', answered).replace('{total}', members.length), lang); };
    say();
    let firstError = null;
    const settled = await Promise.all(members.map(async member => {
        const own = prev && prev.estimates.find(e => e.member === member);
        const messages = own
            ? SynapseEngine.buildDelphiRevisionMessages({
                question: state.question, own, lang, ...SynapseEngine.delphiCentre(prev),
                others: prev.estimates.filter(e => e !== own),
            })
            : SynapseEngine.buildDelphiEstimateMessages({ question: state.question, panelSize: members.length, lang });
        try {
            const schema = own ? { name: 'delphi_revision', schema: SynapseEngine.DELPHI_REVISION_SCHEMA } : { name: 'delphi_estimate', schema: SynapseEngine.DELPHI_ESTIMATE_SCHEMA };
            const estimate = await refineCall({ messages, temperature: 0.7, schema, parse: SynapseEngine.parseDelphiEstimate, rethrow: true }, { seat: member, lang }, signal);
            return estimate && { ...estimate, member, letter: member.letter };
        } catch (error) {
            if (error.name === 'AbortError' || signal.aborted) throw error;
            firstError = firstError || error;
            return null;
        } finally {
            answered++;
            if (!signal.aborted) say();
        }
    }));
    signal.throwIfAborted();
    const estimates = settled.filter(Boolean);
    const missing = members.filter((m, i) => !settled[i]).map(m => m.name); // named in the round's note, as Decide does
    return { n, estimates, missing, firstError, stats: null, summary: null, converged: false };
}

// The round's centre and spread: in code when every estimate has a number, else by the judge model (a
// failed summary, an unreadable reply or an API error, leaves the round unsummarised and not converged). Round 1 is independent by design and never
// counts as converged; a round with fewer estimates than round 1 never does either (Reasoner's quorum).
async function summariseRound(round, first, signal, status, lang) {
    round.stats = SynapseEngine.delphiRoundStats(round.estimates);
    if (round.stats) {
        round.outlier = SynapseEngine.delphiOutlier(round.estimates, round.stats.median);
    } else {
        setRunStatus(status, tr('status_delphi_summary', lang), lang);
        try {
            round.summary = await refineCall({
                messages: SynapseEngine.buildDelphiSummaryMessages({ question: state.question, estimates: round.estimates, lang }),
                temperature: 0.2, schema: { name: 'delphi_summary', schema: SynapseEngine.DELPHI_SUMMARY_SCHEMA }, parse: SynapseEngine.parseDelphiSummary,
            }, { seat: { model: pythiaJudge() }, lang }, signal);
        } catch (error) {
            if (error.name === 'AbortError' || signal.aborted) throw error;
            round.summary = null;
        }
        round.outlier = round.summary && round.estimates.find(e => e.letter === round.summary.outlier) || null;
    }
    const quorum = round.estimates.length === (first || round).estimates.length;
    round.converged = round.n > 1 && quorum && (round.stats ? SynapseEngine.delphiConverged(round.stats) : !!round.summary?.converged);
}

// The last round's outlier writes a minority report through its own model. Without an outlier, or when
// the report cannot be read, the result is written without one.
async function delphiDissent(d, signal, status) {
    const last = d.rounds.at(-1);
    if (!last.outlier) return null;
    setRunStatus(status, tr('status_delphi_dissent', d.lang).replace('{name}', last.outlier.member.name), d.lang);
    try {
        const dissent = await refineCall({
            messages: SynapseEngine.buildDelphiDissentMessages({ question: state.question, own: last.outlier, centre: SynapseEngine.delphiCentre(last).centre, lang: d.lang }),
            temperature: 0.5, schema: { name: 'delphi_dissent', schema: SynapseEngine.DELPHI_DISSENT_SCHEMA }, parse: SynapseEngine.parseDelphiDissent,
        }, { seat: last.outlier.member, lang: d.lang }, signal);
        return dissent && { ...dissent, member: last.outlier.member };
    } catch (error) {
        if (error.name === 'AbortError' || signal.aborted) throw error;
        return null;
    }
}

// The result, by the judge model, with one more try on an unreadable reply (refineCall).
async function delphiResult(d, signal) {
    const result = await refineCall({
        messages: SynapseEngine.buildDelphiResultMessages({ question: state.question, rounds: d.rounds, converged: d.converged, dissent: d.dissent, lang: d.lang }),
        temperature: 0.3, schema: { name: 'delphi_result', schema: SynapseEngine.DELPHI_RESULT_SCHEMA }, parse: SynapseEngine.parseDelphiResult,
    }, { seat: { model: pythiaJudge() }, lang: d.lang }, signal);
    if (!result) throw new Error(tr('error_delphi_result', d.lang));
    return result;
}

function clearDelphiPhase() {
    for (const id of ['delphi-status', 'delphi-result', 'delphi-rounds']) document.getElementById(id).textContent = '';
    document.getElementById('delphi-actions').hidden = true;
    document.querySelectorAll('#delphi-phase .is-error').forEach(n => n.remove());
}

// A card headed by the thinker and the model it spoke through.
function delphiCard(member, className = '', tag = 'div') {
    return critiqueTurn({ name: member.label, color: member.color }, className, tag);
}

// "Median 42 · middle half 30 to 55", or the model's centre and spread in words.
function delphiSummaryLine(round, lang) {
    if (round.stats) {
        return tr('delphi_stats', lang).replace('{median}', round.stats.median).replace('{q1}', round.stats.q1).replace('{q3}', round.stats.q3);
    }
    return round.summary ? `${round.summary.centre} ${round.summary.spread}`.trim() : tr('delphi_no_summary', lang);
}

// One round in the list: each member's estimate, then the round's centre and whether it converged.
function renderDelphiRound(round, d) {
    const t = (key) => tr(key, d.lang);
    const item = el('li', 'critique-round');
    const outcome = round.n === 1 ? '' : ` · ${t(round.converged ? 'delphi_converged' : 'delphi_not_converged')}`;
    item.appendChild(el('h4', 'critique-round-title', `${t('round_label')} ${round.n}${outcome}`));
    item.lastChild.append(' ', draftTag(d.lang));
    for (const e of round.estimates) {
        const card = delphiCard(e.member);
        card.appendChild(el('p', 'critique-answer delphi-estimate', e.label));
        const meta = [e.confidence && t('delphi_confidence_' + e.confidence), e.position && t('delphi_' + e.position)].filter(Boolean).join(' · ');
        if (meta) card.appendChild(el('p', 'critique-note', meta));
        if (e.reasoning) {
            const why = el('details', 'critique-review');
            why.append(el('summary', '', t('delphi_reasoning')), el('p', '', e.reasoning));
            if (e.assumptions.length) {
                const list = el('ul', 'refine-flaws');
                e.assumptions.forEach(a => list.appendChild(el('li', '', a)));
                why.append(el('p', 'critique-note', t('delphi_assumptions')), list);
            }
            if (e.uncertainty) why.appendChild(el('p', 'critique-note', `${t('delphi_would_change')}: ${e.uncertainty}`));
            card.appendChild(why);
        }
        item.appendChild(card);
    }
    item.appendChild(el('p', 'critique-note delphi-summary', delphiSummaryLine(round, d.lang)
        + (round.missing.length ? ' ' + delphiDropped(round, d.lang) : '')));
    return item;
}

// "(No estimate from Sun Tzu.)", with the first API error's text when a request failed ("…: OpenRouter rejected the API key.").
// "Round 2 stopped: fewer than two thinkers gave an estimate.", with the first API error's text when a request failed.
function delphiStopped(round, lang) {
    const reason = round.firstError instanceof ApiError ? errorMessage(round.firstError, lang) : '';
    return tr(reason ? 'delphi_stopped_reason' : 'delphi_stopped', lang).replace('{n}', round.n).replace('{reason}', reason);
}

function delphiDropped(round, lang) {
    const reason = round.firstError instanceof ApiError ? errorMessage(round.firstError, lang) : '';
    return tr(reason ? 'delphi_dropped_reason' : 'delphi_dropped', lang).replace('{n}', round.missing.join(', ')).replace('{reason}', reason);
}

function delphiLabels(d) {
    const t = (key) => tr(key, d.lang);
    return {
        title: t('delphi_result_title'),
        confidence_value: d.result.confidence ? t('delphi_confidence_' + d.result.confidence) : '',
        reasoning: t('delphi_reasoning'),
        agreement: t('delphi_agreement'),
        would_change: t('delphi_would_change'),
        minority: t('delphi_minority'),
        safety: t('delphi_safety'),
        outcome: t(d.converged ? 'delphi_outcome_converged' : 'delphi_outcome_open').replace('{n}', d.rounds.at(-1).n),
    };
}

// The panel's answer, why the run stopped, and the minority report when there is one.
function renderDelphiResult(d) {
    endRun('delphi-result', 'delphi-rounds', d.lang);
    const { result, dissent } = d;
    const labels = delphiLabels(d);
    const box = document.getElementById('delphi-result');
    const bar = el('div', 'verdict-header-actions');
    bar.appendChild(copyButton(() => SynapseEngine.formatDelphiText({ result, dissent }, labels), d.lang));
    box.append(bar, el('p', 'critique-outcome' + (d.converged ? ' is-accepted' : ''), labels.outcome));
    const final = critiqueTurn({ name: tr('delphi_panel', d.lang), color: 'var(--critique-first)' }, 'is-final');
    if (result.safetyNote) final.appendChild(el('p', 'critique-note', `${labels.safety}: ${result.safetyNote}`));
    final.appendChild(el('p', 'critique-answer delphi-estimate', result.estimate));
    if (labels.confidence_value) final.appendChild(el('p', 'critique-note', labels.confidence_value));
    for (const [key, text] of [['reasoning', result.reasoning], ['agreement', result.agreement], ['would_change', result.wouldChange]]) {
        if (text) final.append(el('h4', 'critique-round-title', labels[key]), el('p', 'critique-answer', text));
    }
    box.append(el('h3', 'dimensions-title', labels.title), final);
    if (dissent) {
        const card = delphiCard(dissent.member);
        card.appendChild(el('p', 'critique-answer', dissent.report));
        if (dissent.misses.length) {
            const list = el('ul', 'refine-flaws');
            dissent.misses.forEach(m => list.appendChild(el('li', '', m)));
            card.append(el('p', 'critique-note', tr('delphi_misses', d.lang)), list);
        }
        if (dissent.wouldChange) card.appendChild(el('p', 'critique-note', `${labels.would_change}: ${dissent.wouldChange}`));
        box.append(el('h3', 'dimensions-title', labels.minority), card);
    }
    box.appendChild(runCostLine(d.lang));
    box.appendChild(el('p', 'ai-disclaimer', tr('disclaimer_ai', d.lang)));
    document.getElementById('delphi-actions').hidden = false;
}

// Starts a run from the selection phase, like Brainstorm.
function triggerDelphiStart() {
    document.getElementById('delphi-question').textContent = state.question;
    showPhase('delphi');
    setTimeout(() => window.scrollTo({ top: 0, behavior: scrollBehavior() }), 100);
    startDelphi();
}
