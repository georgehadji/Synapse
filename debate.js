/* ============================================
   SYNNOUS - Decision mode
   ============================================ */

// Decide runs Reasoner's Jury (changes/62_jury), then the verdict and the Socratic dialogue that may
// follow it. The mode's internal key is still `debate` (RUNS.debate, state.mode, the debate-phase ids).
// Loaded after modals.js and before app.js (index.html): app.js builds RUNS from the start function
// below when it loads. Top-level code here runs before app.js, so it may use only the scripts loaded
// earlier; the functions run after init() and may use anything the other scripts declare (refineCall
// from refine.js, delphiCard from delphi.js).

// ============================================
// Jury Phase
// ============================================

// Every juror proposes an answer through its own model; every juror whose proposal was read scores
// the others' (by letter, never by name); the judge model labels the key claims and rates each
// critic; the proposals are ranked in code; the judge model writes the verdict from that record.
// state.run.status is 'debating' until the verdict request, then 'judging', as in the other modes.
async function startDebate() {
    const run = beginRun();
    const signal = run.controller.signal;
    const lang = currentLang;
    const plan = SynnousEngine.planJury();
    const jurors = councilSeats().map((thinker, i) => ({
        thinker, letter: SynnousEngine.DELPHI_LETTERS[i], model: thinker.model, standIn: thinker.standIn, color: thinkerColor(thinker), label: thinker.label,
    }));
    const jury = state.jury = { proposals: [], critiques: [], judge: null, ranking: [], sources: state.sources.slice(), lang };
    let total = 2 * jurors.length + 2; // proposals, critiques, the judge, the verdict
    let done = 0;
    const tick = () => { done++; updateConsensus(Math.min(95, (done / total) * 100)); };
    const say = (key, count, of) => {
        elements.currentSpeaker.textContent = tr(key, lang).replace('{done}', count).replace('{total}', of);
    };
    elements.arena.textContent = '';
    elements.arena.lang = elements.currentSpeaker.lang = langTag(lang);
    document.getElementById('debate-note').hidden = false;
    updateConsensus(0);
    setWaiting(true);

    try {
        let answered = 0;
        say('status_jury_proposals', 0, jurors.length);
        const proposed = await juryRound(jurors, member => refineCall({
            messages: SynnousEngine.buildJuryProposalMessages({ question: state.question, jurySize: jurors.length, lang }),
            temperature: 0.7, effort: 'medium', schema: { name: 'jury_proposal', schema: SynnousEngine.JURY_PROPOSAL_SCHEMA }, parse: SynnousEngine.parseJuryProposal,
            rethrow: true, // juryRound keeps the first API error for the note
        }, { seat: member, lang }, signal), () => { tick(); say('status_jury_proposals', ++answered, jurors.length); }, signal);
        jury.proposals = proposed.items;
        jury.missing = { proposals: proposed.missing, critiques: [] }; // kept: a saved run is redrawn from state.jury
        if (jury.proposals.length < plan.minProposals) {
            throw proposed.firstError instanceof ApiError ? proposed.firstError : new Error(tr('error_jury_few', lang));
        }
        elements.arena.appendChild(renderJuryProposals(jury, proposed));

        const critics = jury.proposals.map(p => p.member);
        total = jurors.length + critics.length + 2;
        answered = 0;
        say('status_jury_critiques', 0, critics.length);
        const critiqued = await juryRound(critics, member => {
            const others = jury.proposals.filter(p => p.member !== member); // never its own
            const letters = others.map(p => p.letter);
            return refineCall({
                messages: SynnousEngine.buildJuryCritiqueMessages({ question: state.question, proposals: others, lang }),
                temperature: 0.3, effort: 'high', schema: { name: 'jury_critique', schema: SynnousEngine.JURY_CRITIQUE_SCHEMA },
                parse: text => SynnousEngine.parseJuryCritique(text, letters), rethrow: true,
            }, { seat: member, lang }, signal);
        }, () => { tick(); say('status_jury_critiques', ++answered, critics.length); }, signal);
        jury.critiques = critiqued.items;
        jury.missing.critiques = critiqued.missing;
        if (!jury.critiques.length) {
            throw critiqued.firstError instanceof ApiError ? critiqued.firstError : new Error(tr('error_jury_no_critique', lang));
        }
        elements.arena.appendChild(renderJuryCritiques(jury, critiqued));

        elements.currentSpeaker.textContent = tr('status_jury_judge', lang);
        jury.judge = await juryJudge(jury, signal);
        tick();
        jury.ranking = SynnousEngine.juryRanking(jury.proposals.map(p => p.letter), jury.critiques, jury.judge?.reliability);
        elements.arena.appendChild(renderJuryRanking(jury));

        if (elements.verdictContent) elements.verdictContent.innerHTML = '';
        // The Insight Map stays hidden until renderVerdict() has scores for it
        document.querySelector('.analytical-dimensions').hidden = true;
        elements.currentSpeaker.textContent = tr('status_verdict', lang);
        run.status = 'judging';
        const result = await requestVerdict(signal, lang);
        signal.throwIfAborted();
        updateConsensus(100);
        elements.currentSpeaker.textContent = ''; // the progress row says the jury has finished

        showPhase('verdict');
        renderVerdict(result);
        run.status = 'done';
        announceInquiry('debate');
    } catch (error) {
        // A cancelled run (Back, Change Council, New Inquiry) ends silently.
        if (error.name === 'AbortError' || signal.aborted) return;
        run.status = 'error';
        elements.currentSpeaker.textContent = '';
        document.getElementById('debate-note').hidden = true;
        elements.arena.appendChild(errorBox(error, lang));
    } finally {
        if (state.run === run) setWaiting(false); // a newer run owns the track otherwise
    }
}

// Every juror's request at once (`call(member)` resolves to the parsed reply, or null when it stayed
// unreadable). A juror whose request fails is left out; the first error is kept for the note.
async function juryRound(members, call, onSettled, signal) {
    let firstError = null;
    const settled = await Promise.all(members.map(async member => {
        try {
            const reply = await call(member);
            return reply && { ...reply, member, letter: member.letter, name: member.thinker.name };
        } catch (error) {
            if (error.name === 'AbortError' || signal.aborted) throw error;
            firstError = firstError || error;
            return null;
        } finally {
            if (!signal.aborted) onSettled();
        }
    }));
    signal.throwIfAborted();
    return { items: settled.filter(Boolean), missing: members.filter((m, i) => !settled[i]).map(m => m.thinker.name), firstError };
}

// The claim labels and the critics' reliability, by the judge model; null when that request fails
// (the ranking then weighs every critic the same, and the ranking block says so). A critic from the judge's own lab is not rated.
async function juryJudge(jury, signal) {
    try {
        const model = decideModel('judge');
        let answered = model; // a stand-in may be from another lab
        const judge = await refineCall({
            messages: SynnousEngine.buildJuryJudgeMessages({ question: state.question, proposals: jury.proposals, critiques: jury.critiques, lang: jury.lang, sources: jury.sources }),
            temperature: 0.2, effort: 'high', schema: { name: 'jury_judge', schema: jury.sources.length ? SynnousEngine.JURY_JUDGE_SOURCES_SCHEMA : SynnousEngine.JURY_JUDGE_SCHEMA },
            parse: text => SynnousEngine.parseJuryJudge(text, {
                proposalLetters: jury.proposals.map(p => p.letter), criticLetters: jury.critiques.map(c => c.letter), sourceIds: jury.sources.map(s => s.id),
            }),
            onModel: (id) => { answered = id; },
        }, { seat: { model }, lang: jury.lang }, signal);
        return judge && SynnousEngine.withoutOwnLab(judge, answered, jury.critiques.map(c => ({ letter: c.letter, model: c.member.model })));
    } catch (error) {
        if (error.name === 'AbortError' || signal.aborted) throw error;
        return null;
    }
}

// A score as the page shows it: one decimal at most, with the language's decimal mark.
function juryScoreText(n, lang) {
    return n.toLocaleString(lang === 'GR' ? 'el' : 'en', { maximumFractionDigits: 1 });
}

// "No answer for Proposal B, Proposal C." plus the first API error, when there was one.
function juryDropped(round, key, lang) {
    const reason = round.firstError instanceof ApiError ? ' ' + errorMessage(round.firstError, lang) : '';
    return tr(key, lang).replace('{n}', round.missing.join(', ')) + reason;
}

// One per juror, so the spoken name says whose ("Key claims: Proposal A"); it starts with the visible text (WCAG 2.5.3).
function namedSummary(text, name) {
    const summary = el('summary', '', text);
    summary.setAttribute('aria-label', `${text}: ${name}`);
    return summary;
}

function juryBlock(titleKey, lang) {
    const block = el('section', 'jury-block');
    block.appendChild(el('h3', 'debate-round', tr(titleKey, lang)));
    return block;
}

// Each juror's approach, answer, stated confidence and key claims.
function renderJuryProposals(jury, round) {
    const t = (key) => tr(key, jury.lang);
    const block = juryBlock('jury_proposals', jury.lang);
    for (const p of jury.proposals) {
        const card = delphiCard(p.member, '', 'h4');
        if (p.approach) card.appendChild(el('p', 'critique-note', p.approach));
        card.appendChild(el('p', 'critique-answer', p.answer));
        if (p.confidence !== null) card.appendChild(el('p', 'critique-note', t('jury_confidence').replace('{n}', Math.round(p.confidence * 100))));
        if (p.claims.length) {
            const claims = el('details', 'critique-review');
            const list = el('ul', 'refine-flaws');
            p.claims.forEach(c => list.appendChild(el('li', '', c)));
            claims.append(namedSummary(t('jury_claims'), p.name), list);
            card.appendChild(claims);
        }
        block.appendChild(card);
    }
    if (round.missing.length) block.appendChild(el('p', 'critique-note', juryDropped(round, 'jury_no_proposal', jury.lang)));
    return block;
}

// Each critic's score for each proposal it read, with its steel man. A critic is known by the proposal it wrote.
function renderJuryCritiques(jury, round) {
    const block = juryBlock('jury_critiques', jury.lang);
    const nameOf = (letter) => jury.proposals.find(p => p.letter === letter).name;
    for (const c of jury.critiques) {
        const card = delphiCard({ ...c.member, label: tr('jury_scores_from', jury.lang).replace('{name}', c.name) }, '', 'h4');
        const list = el('ul', 'refine-flaws');
        for (const s of c.scores) {
            const item = el('li', '');
            item.append(el('strong', '', `${nameOf(s.letter)}: ${juryScoreText(SynnousEngine.juryTotal(s), jury.lang)}/10`), s.steelMan ? ' ' + s.steelMan : '');
            list.appendChild(item);
        }
        card.appendChild(list);
        if (c.note) card.appendChild(el('p', 'critique-note', c.note));
        block.appendChild(card);
    }
    if (round.missing.length) block.appendChild(el('p', 'critique-note', juryDropped(round, 'jury_no_critique', jury.lang)));
    return block;
}

// The proposals in ranked order with their weighted score and the judge's claim labels, then each
// critic's reliability (or a note that the judge request failed).
function renderJuryRanking(jury) {
    const t = (key) => tr(key, jury.lang);
    const block = juryBlock('jury_ranking', jury.lang);
    const list = el('ol', 'jury-ranking');
    for (const r of jury.ranking) {
        const p = jury.proposals.find(x => x.letter === r.letter);
        const item = el('li', '');
        item.append(el('strong', '', p.name), ' ', r.score === null ? t('jury_not_scored')
            : t('jury_score').replace('{score}', juryScoreText(r.score, jury.lang)).replace('{n}', r.critics));
        const checks = jury.judge ? jury.judge.claims.filter(k => k.letter === r.letter) : [];
        if (checks.length) {
            const details = el('details', 'critique-review');
            const claims = el('ul', 'refine-flaws');
            for (const k of checks) {
                const line = el('li', '');
                line.append(el('strong', '', t('jury_label_' + k.label) + ': '), k.claim + (k.note ? ` (${k.note})` : ''));
                const status = SynnousEngine.claimStatus(k, jury.sources.length > 0); // what the excerpts say (change 79)
                if (status) line.append(' ', el('span', 'claim-source', '· ' + t('jury_src_' + status).replace('{ids}', k.sources.join(', '))));
                claims.appendChild(line);
            }
            details.append(namedSummary(t('jury_checks'), p.name), claims);
            item.appendChild(details);
        }
        list.appendChild(item);
    }
    block.appendChild(list);
    const rated = jury.judge ? jury.critiques.filter(c => jury.judge.reliability[c.letter]) : [];
    if (!jury.judge) block.appendChild(el('p', 'critique-note', t('jury_no_judge')));
    else if (rated.length) {
        const names = rated.map(c => `${c.name} ${juryScoreText(jury.judge.reliability[c.letter].score, jury.lang)}/10`).join(' · ');
        block.appendChild(el('p', 'critique-note', t('jury_reliability').replace('{list}', names)));
        const unrated = jury.critiques.filter(c => !rated.includes(c)).map(c => c.name);
        if (unrated.length) block.appendChild(el('p', 'critique-note', t('jury_unrated').replace('{list}', unrated.join(', '))));
    }
    return block;
}

// How the jury reached the verdict, folded above it (change 110): drawn from state.jury, so a run and a saved inquiry
// show the same. Closed each time a verdict opens.
function renderJurySteps(jury) {
    const box = document.getElementById('jury-steps'), missing = jury?.missing || {};
    box.open = false;
    box.hidden = !jury?.proposals.length;
    document.getElementById('jury-steps-body').replaceChildren(...(box.hidden ? [] : [
        renderJuryProposals(jury, { missing: missing.proposals || [] }),
        renderJuryCritiques(jury, { missing: missing.critiques || [] }),
        renderJuryRanking(jury),
    ]));
}

// The verdict's evidence (change 79): `head` is a note for each key claim of the winning proposal that the excerpts
// contradict, shown before the recommendation; `foot` is the rest (no sources, claims not confirmed, the sources
// as links, the limit of the check), shown after the terms.
function renderEvidence(jury, lang) {
    const t = (key) => tr(key, lang);
    const a = SynnousEngine.answerability(jury);
    const head = el('div', 'verdict-evidence-head');
    const foot = el('div', 'verdict-evidence');
    if (!a.hasSources) {
        foot.appendChild(el('p', 'critique-note', t('jury_src_none')));
        return { head, foot };
    }
    for (const k of a.contradicted) {
        const note = el('div', 'verdict-evidence-alert');
        note.setAttribute('role', 'note');
        note.appendChild(el('p', '', t('jury_src_headline').replace('{claim}', () => k.claim))); // a function: $& in model text stays literal
        head.appendChild(note);
    }
    if (!a.judged) foot.appendChild(el('p', 'critique-note', t('jury_src_unjudged')));
    if (a.gaps.length) foot.appendChild(el('p', 'critique-note', t('jury_src_gaps').replace('{list}', () => a.gaps.map(k => k.claim).join('; '))));
    const list = el('ul', 'verdict-sources');
    for (const s of jury.sources) {
        const item = el('li', '', `${s.id} ${s.title}`);
        if (s.url) { // validated https by normalizeSources; the title and the model's text are never markup
            const link = el('a', '', s.url);
            link.href = s.url;
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
            item.append(' ', link);
        }
        list.appendChild(item);
    }
    foot.append(el('h3', 'verdict-sources-title', t('jury_src_list')), list, el('p', 'critique-note', t('jury_src_note')));
    return { head, foot };
}

// Strict-JSON verdict from the jury's record, checked by SynnousEngine.parseVerdict, with one retry, also when the
// request fails in passing (SynnousEngine.critiqueSurvives): without it the whole run would be lost (change 116).
// Resolves to { verdict, text, lang }: verdict is the checked object, or null when both attempts
// failed, in which case text is the raw reply and the UI shows it without scores.
async function requestVerdict(signal, lang) {
    const jury = state.jury;
    const thinkers = jury.proposals.map(p => p.member.thinker); // the jurors the record speaks of
    const messages = SynnousEngine.buildJuryVerdictMessages({
        question: state.question, thinkers, record: SynnousEngine.juryRecord(jury), lang,
    });
    let maxTokens = lang === 'GR' ? 2500 : 1500;
    let effort = 'medium';
    let text = '';
    for (let attempt = 0; attempt < 2; attempt++) {
        let truncated = false;
        // A model that rejects json_schema is retried without it by openaiStream; the prompt
        // still spells out the shape.
        try {
            text = await openaiText({
                model: decideModel('verdict'),
                messages,
                temperature: 0.3,
                effort,
                maxTokens,
                schema: { name: 'verdict', schema: SynnousEngine.VERDICT_SCHEMA },
                signal,
                onFinish: (reason) => { truncated = reason === 'length'; },
            });
        } catch (error) {
            if (!(error instanceof ApiError)) throw error; // a cancel ends the run
            if (text) break; // the retry failed: the first reply stands, unread
            if (attempt === 1 || !SynnousEngine.critiqueSurvives(error)) throw error;
            continue;
        }
        try {
            return { verdict: SynnousEngine.parseVerdict(text, thinkers), text, lang };
        } catch (error) {
            if (!(error instanceof SynnousEngine.VerdictFormatError)) throw error;
            if (truncated) {
                if (attempt === 1) showNotice(tr('error_truncated', lang), true);
                maxTokens = Math.round(maxTokens * 1.5); // the same budget would cut it off again
                effort = SynnousEngine.lowerEffort(effort);
            }
        }
    }
    return { verdict: null, text, lang };
}

function initDebatePhase() {
    // The back button of every run: a run in flight is paid for, so ask before discarding it (change 84).
    elements.debateBack.addEventListener('click', () => {
        const running = state.run.status === 'debating' || state.run.status === 'judging';
        if (running && !confirm(tr(leaveRunText()))) return;
        cancelRun();
        state.jury = null;
        showPhase('question');
    });
    for (const id of ['brainstorm-back']) document.getElementById(id).addEventListener('click', () => elements.debateBack.click());
    // Critique and Refine have no council (changes/44_premium-tier, 47_self-refine): their back button
    // returns to the question.
    for (const id of ['critique-back', 'refine-back', 'delphi-back']) document.getElementById(id).addEventListener('click', () => {
        const running = state.run.status === 'debating' || state.run.status === 'judging'; // Pythia writes its result as 'judging'
        if (running && !confirm(tr(leaveRunText()))) return;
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

// Chart.js, fetched once, when the dimensions are first opened (CONFIG.CHART), so a visit that never
// opens them downloads nothing from the CDN. Resolves false if it cannot load.
let chartLoad = null;
let chartFor = null; // the dimensions whose chart waits for the file; null once their fold is closed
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

function dropInsightChart() {
    chartFor = null; // a file still on its way draws nothing for a closed fold or an old verdict (change 71)
    window.insightChartInstance?.destroy();
    window.insightChartInstance = null;
}

// Radar chart of the verdict's own dimension scores (0-100 each, judged independently). Only while its fold is open:
// a closed one has no size to draw in.
function createInsightChart(dimensions) {
    if (!elements.insightChart) return null;
    const box = elements.insightChart.closest('.chart-container');
    box.hidden = false;
    if (typeof Chart === 'undefined') {
        // Drawn when the file arrives, unless the fold closed, another verdict or New Inquiry came first; without the
        // file the kept space goes.
        chartFor = dimensions;
        loadChart().then(ok => {
            if (chartFor !== dimensions) return;
            if (ok) createInsightChart(dimensions);
            else box.hidden = true;
        });
        return null;
    }

    elements.insightChart.dataset.theme = currentTheme(); // for print, which is always light (style.css)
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
            labels: SynnousEngine.DIMENSIONS.map(d => trVerdict('dim_' + d)),
            datasets: [{
                label: trVerdict('dimensions_title'),
                data: SynnousEngine.DIMENSIONS.map(d => dimensions[d].score),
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
    for (const d of SynnousEngine.DIMENSIONS) {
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
function renderVerdict(result) {
    const { verdict, text, lang } = result;
    const content = elements.verdictContent;
    if (!content) return;
    state.verdictResult = result; // what a saved inquiry keeps (history.js)
    state.verdictLang = lang || currentLang;
    for (const node of [content, document.getElementById('jury-steps-body'), document.querySelector('.dimension-legend')]) node.lang = langTag(state.verdictLang);
    const labels = verdictLabels();
    state.verdictData = verdict;
    state.verdict = verdict
        ? SynnousEngine.formatVerdictText(verdict, labels)
        : SynnousEngine.fallbackVerdictText(text, labels);
    // The evidence (change 79) is kept apart from state.verdict, which the dialogue sends to the model: Copy and the PDF add it.
    const evidence = state.jury ? renderEvidence(state.jury, state.verdictLang) : null;
    state.evidenceText = state.jury ? SynnousEngine.evidenceLines(state.jury, key => tr(key, state.verdictLang)).join('\n') : '';
    content.textContent = '';

    const actionsBar = el('div', 'verdict-header-actions');
    const verdictCopy = copyButton(() => state.verdict + (state.evidenceText ? '\n\n' + state.evidenceText : ''), state.verdictLang);
    verdictCopy.id = 'copy-verdict';
    const pdf = el('button', 'btn-copy', tr('export_pdf', state.verdictLang));
    pdf.type = 'button';
    pdf.id = 'verdict-export';
    actionsBar.append(verdictCopy, pdf);
    content.appendChild(actionsBar);

    const body = el('div', 'verdict-text');
    if (verdict) {
        if (verdict.safety_note) {
            const callout = el('div', 'verdict-safety');
            callout.setAttribute('role', 'note');
            callout.append(el('strong', null, labels.safety), el('p', null, verdict.safety_note));
            body.appendChild(callout);
        }
        if (evidence) body.appendChild(evidence.head);
        const sections = [
            ['recommendation', verdict.recommendation],
            ['disagreement', verdict.disagreement], // next to the answer: a split is what a reader must not miss (change 122)
            ['reasoning', verdict.reasoning],
            ['strongest_for', SynnousEngine.argumentText(verdict.strongest_for)],
            ['strongest_against', SynnousEngine.argumentText(verdict.strongest_against)],
            ['next_step', verdict.next_step],
            ['would_change', verdict.would_change],
        ];
        const terms = el('dl', 'verdict-terms');
        for (const [key, value] of sections) {
            terms.append(el('dt', 'verdict-term', labels[key]), el('dd', key === 'recommendation' ? 'verdict-lead' : null, value));
        }
        body.appendChild(terms);
        if (evidence) body.appendChild(evidence.foot);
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
        if (evidence) body.append(evidence.head, evidence.foot);
    }
    content.appendChild(body);
    content.appendChild(runCostLine(lang));

    const verdictQuestion = document.getElementById('verdict-question');
    if (verdictQuestion) verdictQuestion.textContent = state.question;

    renderJurySteps(state.jury);

    // Show verdict actions (the dialogue and New Inquiry buttons)
    const verdictActions = document.getElementById('verdict-actions');
    if (verdictActions) {
        verdictActions.hidden = false;
    }

    // Force reflow to ensure height calculation
    content.style.height = 'auto';
    content.style.maxHeight = 'none';

    const dimensions = document.querySelector('.analytical-dimensions');
    dropInsightChart();
    dimensions.open = false;
    dimensions.hidden = !verdict; // no checked scores: no chart, rather than a chart of invented numbers
    if (!verdict) return;
    renderDimensionLegend(verdict.dimensions);
    // The recommendation leads the page, so start the reader at the top.
    requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: scrollBehavior() }));
}

// ============================================
// Socratic dialogue (after the verdict)
// ============================================

// Closing replies are boxed; only a conclusion is labelled as the user's. `lang`: what the turn is written in; its label
// follows the page.
function renderSocraticTurn(turn, lang = currentLang) {
    const key = turn.role === 'person' ? 'socratic_you' : turn.close === 'conclusion' ? 'socratic_conclusion' : ['open', 'safety'].includes(turn.close) ? 'socratic_closing' : 'socratic_question';
    const closing = ['conclusion', 'open', 'safety'].includes(turn.close);
    const item = el('div', `socratic-turn socratic-${turn.role}${closing ? ' socratic-closing' : ''}`);
    const text = el('p', 'socratic-text', turn.text);
    text.lang = langTag(lang);
    item.append(i18nEl('span', 'socratic-speaker', key), text);
    if (turn.close === 'limit') item.append(i18nEl('p', 'socratic-note', 'socratic_limit'));
    document.getElementById('socratic-log').appendChild(item);
    return item;
}

// Waiting on Socrates, on an answer to his question (unless the dialogue so far is saved, history.js), or holding a
// typed answer: leaving would lose it, so the logo and New Inquiry ask first.
function socraticInProgress() {
    const s = state.socratic;
    const last = s.turns[s.turns.length - 1];
    return s.busy || (!s.ended && !!last && last.close === 'no' && !inquirySaved())
        || !!document.getElementById('socratic-input').value.trim();
}

// One Socrates reply (SynnousEngine.socraticTurn). Returns false when the request failed or was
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
    try {
        const base = currentLang === 'GR' ? 600 : 350;
        let reply = null;
        for (let attempt = 0; attempt < 2; attempt++) {
            let truncated = false;
            const text = await openaiText({
                model: decideModel('dialogue'),
                messages: SynnousEngine.buildSocraticMessages({
                    question: state.question, verdict: state.verdict, dialogue: s.turns,
                    thinker: SOCRATES, persona: SOCRATES.persona, lang: currentLang,
                }),
                temperature: 0.7,
                effort: 'low', // a chat: speed first
                maxTokens: Math.max(s.maxTokens, base),
                schema: { name: 'socratic_reply', schema: SynnousEngine.SOCRATIC_SCHEMA },
                signal: controller.signal,
                onFinish: (reason) => { truncated = reason === 'length'; },
            });
            reply = SynnousEngine.parseSocraticReply(text);
            if (reply || !truncated) break;
            s.maxTokens = Math.round(Math.max(s.maxTokens, base) * 1.5); // the same budget would cut it off again
        }
        if (!reply) throw new ApiError('format');
        const { turn, ended } = SynnousEngine.socraticTurn(reply, s.turns.filter(t => t.role === 'person').length);
        s.turns.push(turn);
        s.ended = ended;
        renderSocraticTurn(turn);
        announceInquiry('debate');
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
    const title = document.getElementById('socratic-title');
    title.focus({ preventScroll: true }); // the pressed button is gone (change 121)
    box.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
    if (!(await askSocrates()) && !s.controller.signal.aborted) {
        const focused = document.activeElement === title;
        box.hidden = true; // the opening question failed: offer the button again
        start.hidden = false;
        if (focused) start.focus();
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
        input.value = [answer, input.value].filter(text => text.trim()).join('\n'); // and keep what was typed meanwhile
    }
}

// Draws a saved Decide inquiry (history.js): the verdict screen and the dialogue that followed it.
function reopenDebate({ jury, verdict, turns, ended }) {
    for (const { member } of [...jury.proposals, ...jury.critiques]) member.color = thinkerColor(member.thinker);
    state.jury = jury;
    showPhase('verdict');
    renderVerdict(verdict);
    Object.assign(state.socratic, { turns, ended, controller: new AbortController() });
    if (!turns.length) return;
    turns.forEach(turn => renderSocraticTurn(turn, state.verdictLang));
    document.getElementById('socratic-start').hidden = true;
    document.getElementById('socratic-dialogue').hidden = false;
    document.getElementById('socratic-form').hidden = ended;
}

function initVerdictPhase() {
    document.getElementById('socratic-form').addEventListener('submit', answerSocrates);
    document.querySelector('.analytical-dimensions').addEventListener('toggle', event => {
        if (event.target.open && state.verdictData) createInsightChart(state.verdictData.dimensions);
        else dropInsightChart();
    });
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
