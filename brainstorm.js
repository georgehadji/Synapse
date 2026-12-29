/* ============================================
   SYNNOUS - Brainstorm mode
   ============================================ */

// Ideas from every thinker, then the converge request that builds the Idea Map.
// Loaded after modals.js and before app.js (index.html): app.js builds MODES from the start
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
    const { lang } = run;
    const thinkers = councilSeats(lang);
    const plan = SynnousEngine.planBrainstorm(thinkers.length, lang);
    state.brainstorm = newBrainstorm(lang);
    const grid = document.getElementById('idea-grid');
    const status = document.getElementById('brainstorm-status');
    clearBrainstormPhase(); // from an earlier run

    let answered = 0;
    let firstError = null;
    const progress = () => {
        setRunStatus(status, tr('status_ideas', lang).replace('{n}', answered).replace('{total}', thinkers.length), lang);
    };
    pendingFinal('idea-map', lang, 'final_pending_map');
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
                grid.appendChild(el('p', 'idea-failed', tr('thinker_failed', lang)));
            }
        }
        // Every thinker failed on the API (no key, no credit): say that, not "too few ideas".
        if (!state.brainstorm.ideas.length && firstError instanceof ApiError) throw firstError;
        if (state.brainstorm.ideas.length < 4) throw new Error(tr('error_few_ideas', lang));

        run.status = 'judging';
        setRunStatus(status, tr('status_converging', lang), lang);
        state.brainstorm.map = await converge(signal, lang);
        signal.throwIfAborted();
        if (state.brainstorm.map) {
            setRunStatus(status, tr('status_developing', lang), lang);
            state.brainstorm.map.developments = await developShortlist(signal, lang, plan);
            signal.throwIfAborted();
        }
        status.textContent = '';
        renderIdeaMap(lang);
        run.status = 'done';
        announceInquiry('brainstorm');
    } catch (error) {
        if (error.name === 'AbortError' || signal.aborted) return;
        run.status = 'error';
        status.textContent = '';
        endRun('idea-map', 'idea-grid', lang);
        document.getElementById('brainstorm-actions').hidden = false;
        document.getElementById('idea-map').before(errorBox(error, lang));
    }
}

function clearBrainstormPhase() {
    for (const id of ['idea-grid', 'idea-map', 'brainstorm-status']) document.getElementById(id).textContent = '';
    document.getElementById('brainstorm-actions').hidden = true;
    document.querySelectorAll('#brainstorm-phase .is-error').forEach(n => n.remove());
}

// What is saved of a run, and its result as text for the chat (MODES in app.js).
const savedBrainstormRun = () => ({ brainstorm: state.brainstorm });
const brainstormText = () => SynnousEngine.formatIdeaMapText(state.brainstorm, ideaMapLabels(state.brainstorm.lang));

function newBrainstorm(lang) {
    return { ideas: [], map: null, lang };
}

// Strategy for idea generation: one request per thinker, all in flight at once. Yields
// { thinker, ideas } or { thinker, error } as each request settles, first settled first, so a
// failed thinker costs only its own ideas. A cancel rejects with AbortError.
// One thinker's ideas, by the rule of askTwice(): a reasoning model spends part of the budget thinking (more in Greek), so a
// cut-off reply is asked for again with more room. Throws when both tries fail: the thinker's turn is lost, not the run.
async function askIdeas({ signal, plan, lang, thinker }) {
    const ideas = await askTwice({
        messages: SynnousEngine.buildIdeaMessages({ question: state.question, thinker, lang }),
        // Reasoning models (the default) take no temperature: diversity then rests on the prompt.
        temperature: 0.9, effort: 'medium', budget: plan.generateMaxTokens, rethrow: true,
        schema: { name: 'ideas', schema: SynnousEngine.IDEAS_SCHEMA },
        parse: text => SynnousEngine.parseIdeas(text, thinker, plan.ideasPerThinker),
    }, { seat: thinker, lang }, signal);
    if (!ideas) throw new SynnousEngine.IdeasFormatError('no readable reply');
    return ideas;
}

async function* generateIdeas({ signal, plan, lang, thinkers }) {
    const pending = new Map(thinkers.map(thinker => {
        // shortcut: all requests start at once (three seats); a low rate limit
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

// The Idea Map request, checked by SynnousEngine.parseIdeaMap; the last call of the run (askTwice's `last`).
// Resolves to the map, or null when both attempts failed or the request failed on the API (kept in
// state.brainstorm.mapError, change 71): the UI then lists the ideas as proposed.
async function converge(signal, lang) {
    const ideas = state.brainstorm.ideas;
    const scored = (map) => Object.keys(map.scores).length;
    let best = null; // the map with the most ideas scored: one that leaves some out is asked for once more (change 147)
    try {
        return await askTwice({
            messages: SynnousEngine.buildConvergeMessages({ question: state.question, ideas, lang }),
            temperature: 0.3, effort: 'high', budget: SynnousEngine.planBrainstorm(0, lang).convergeMaxTokens, // it scores the ideas
            schema: { name: 'idea_map', schema: SynnousEngine.CONVERGE_SCHEMA },
            parse: text => {
                const map = SynnousEngine.parseIdeaMap(text, ideas);
                if (!best || scored(map) > scored(best)) best = map;
                if (scored(best) < ideas.length) throw new SynnousEngine.IdeaMapFormatError('ideas without a score');
                return best;
            },
            rethrow: true, last: true,
        }, { seat: { model: brainstormModel('converge') }, lang }, signal) || best;
    } catch (error) {
        if (!(error instanceof ApiError)) throw error; // a cancel ends the run
        if (best) return best;
        state.brainstorm.mapError = error;
        return null;
    }
}

// First step, risk and test for exactly the engine's shortlist, asked once more when an idea is missing from the reply;
// what each reply holds is joined. Without it the map still stands, so a failure (other than a cancel) is kept quiet.
async function developShortlist(signal, lang, plan) {
    const { ideas, map } = state.brainstorm;
    const top = SynnousEngine.ideaShortlist(ideas, map).map(r => r.idea);
    let developments = {};
    try {
        await askTwice({
            messages: SynnousEngine.buildDevelopMessages({ question: state.question, ideas: top, lang }),
            temperature: 0.3, effort: 'medium', budget: plan.developMaxTokens,
            schema: { name: 'developments', schema: SynnousEngine.DEVELOP_SCHEMA },
            parse: text => {
                developments = { ...developments, ...SynnousEngine.parseDevelopments(text, top) };
                if (!top.every(i => developments[i.id])) throw new SynnousEngine.IdeasFormatError('ideas missing');
                return developments;
            },
        }, { seat: { model: brainstormModel('develop') }, lang }, signal);
    } catch (error) {
        if (error.name === 'AbortError' || signal.aborted) throw error;
    }
    return developments;
}

// The only code that writes idea cards.
function renderIdeas(grid, ideas, plan, lang) {
    for (const idea of ideas) {
        const card = el('article', 'idea-card');
        card.style.setProperty('--thinker-color', thinkerColor({ id: idea.thinkerId }));
        card.append(el('h3', 'idea-title', idea.title), el('p', 'idea-text', idea.description));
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
    endRun('idea-map', 'idea-grid', lang);
    const { ideas, map } = state.brainstorm;
    const labels = ideaMapLabels(lang);
    const box = document.getElementById('idea-map');
    box.textContent = '';
    const bar = el('div', 'verdict-header-actions');
    bar.appendChild(copyButton(() => SynnousEngine.formatIdeaMapText(state.brainstorm, labels), lang));
    box.appendChild(bar);

    if (!map) {
        runSteps('idea-map').open = true; // without a map the ideas are the answer
        const why = state.brainstorm.mapError ? ' ' + errorMessage(state.brainstorm.mapError, lang) : '';
        box.appendChild(el('p', 'verdict-fallback-note', tr('map_fallback_note', lang) + why));
    } else {
        const byId = Object.fromEntries(ideas.map(i => [i.id, i]));
        box.appendChild(el('h3', 'dimensions-title', labels.top));
        const list = el('ol', 'idea-top');
        for (const r of SynnousEngine.ideaShortlist(ideas, map)) {
            const item = el('li', 'idea-top-item');
            item.style.setProperty('--thinker-color', thinkerColor({ id: r.idea.thinkerId }));
            item.append(el('h4', 'idea-title', r.idea.title), el('p', 'idea-text', r.idea.description),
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
            for (const id of theme.ids) items.appendChild(el('li', '', byId[id].title));
            group.appendChild(items);
            box.appendChild(group);
        }
    }
    box.appendChild(runCostLine(lang));
    document.getElementById('brainstorm-actions').hidden = false;
}

// Draws a saved brainstorm (history.js): the Idea Map and the ideas under it.
function reopenBrainstorm({ brainstorm }) {
    state.brainstorm = brainstorm;
    const { ideas, lang } = brainstorm;
    document.getElementById('brainstorm-question').textContent = state.question;
    showPhase('brainstorm');
    const plan = SynnousEngine.planBrainstorm(councilSeats().length, lang);
    renderIdeas(document.getElementById('idea-grid'), ideas, plan, lang);
    renderIdeaMap(lang);
}

function triggerBrainstormStart() {
    document.getElementById('brainstorm-question').textContent = state.question;
    showPhase('brainstorm');
    setTimeout(() => window.scrollTo({ top: 0, behavior: scrollBehavior() }), 100);
    startBrainstorm();
}
