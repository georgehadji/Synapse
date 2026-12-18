/* ============================================
   SYNAPSE - Brainstorm mode
   ============================================ */

// Ideas from every thinker, then the converge request that builds the Idea Map.
// Loaded after modals.js and before app.js (index.html): app.js builds RUNS from the start
// function below when it loads. Top-level code here runs before app.js, so it may use only the
// scripts loaded earlier; the functions run after init() and may use anything app.js declares.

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
// One thinker's ideas. A reply that cannot be read or was cut off at the token limit (a reasoning model spends part of the
// budget thinking, more in Greek) is asked for once more with twice the room; any other error ends this thinker's turn.
async function askIdeas({ signal, plan, lang, thinker }) {
    let maxTokens = plan.generateMaxTokens;
    let last = null;
    for (let attempt = 0; attempt < 2; attempt++) {
        let truncated = false;
        try {
            const text = await openaiText({
                messages: SynapseEngine.buildIdeaMessages({ question: state.question, thinker, lang }),
                model: thinkerModel(thinker),
                // Reasoning models (the default) take no temperature: diversity then rests on the prompt.
                temperature: 0.9,
                maxTokens,
                schema: { name: 'ideas', schema: SynapseEngine.IDEAS_SCHEMA },
                signal,
                onFinish: (reason) => { truncated = reason === 'length'; },
            });
            return SynapseEngine.parseIdeas(text, thinker, plan.ideasPerThinker);
        } catch (error) {
            if (error.name === 'AbortError' || signal.aborted) throw error;
            if (!(error instanceof SynapseEngine.IdeasFormatError)) throw error;
            last = error;
            if (truncated) maxTokens *= 2;
        }
    }
    throw last;
}

async function* generateIdeas({ signal, plan, lang, thinkers }) {
    const pending = new Map(thinkers.map(thinker => {
        // shortcut: all requests start at once (at most CONFIG.MAX_THINKERS); a low rate limit
        // gets one 429 retry each from openaiStream, so start them two at a time if 429s show up.
        const request = askIdeas({ signal, plan, lang, thinker })
            .then(ideas => ({ thinker, ideas }))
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
// if the reply was cut off). Resolves to the map, or null when both attempts failed or the request failed
// on the API (kept in state.brainstorm.mapError, change 71): the UI then lists the ideas as proposed.
async function converge(signal, lang) {
    const ideas = state.brainstorm.ideas;
    const messages = SynapseEngine.buildConvergeMessages({ question: state.question, ideas, lang });
    let maxTokens = SynapseEngine.planBrainstorm(0, lang).convergeMaxTokens;
    for (let attempt = 0; attempt < 2; attempt++) {
        let truncated = false;
        let text;
        try {
            text = await openaiText({
                model: brainstormModel('converge'),
                messages,
                temperature: 0.3,
                maxTokens,
                schema: { name: 'idea_map', schema: SynapseEngine.CONVERGE_SCHEMA },
                signal,
                onFinish: (reason) => { truncated = reason === 'length'; },
            });
        } catch (error) {
            if (!(error instanceof ApiError)) throw error; // a cancel ends the run
            state.brainstorm.mapError = error;
            return null;
        }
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
            model: brainstormModel('develop'),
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
        const why = state.brainstorm.mapError ? ' ' + errorMessage(state.brainstorm.mapError, lang) : '';
        box.appendChild(el('p', 'verdict-fallback-note', tr('map_fallback_note', lang) + why));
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
    box.appendChild(runCostLine(lang));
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
