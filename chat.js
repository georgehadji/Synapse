/* ============================================
   SYNNOUS - Chat after the answer (changes/123_chat-after-answer)
   One model answers questions about the result on screen, in every mode that is saved. The council runs again only when
   the user asks for it (runAgain). One block (#chat, index.html) moves to the result it belongs to.
   ============================================ */

const chatEl = id => document.getElementById(id);

// state.chat. turns: [{ role: 'person' | 'model', text }], a question always with its reply.
function newChat() {
    return { mode: null, turns: [], busy: false, controller: new AbortController() };
}

// Leaving the chat would lose something: a reply on its way, turns that are not in the account, or typed text.
function chatInProgress() {
    const c = state.chat;
    return c.busy || (c.turns.length > 0 && !inquirySaved()) || !!chatEl('chat-input').value.trim();
}

// Stops a reply on its way and empties the block: a new run, New Inquiry, Back, another saved question.
function resetChat() {
    state.chat.controller.abort();
    state.chat = newChat();
    chatEl('chat').hidden = true;
    for (const id of ['chat-log', 'chat-ready']) chatEl(id).textContent = '';
    chatEl('chat-input').value = '';
}

// Shows the block under a finished result, with the turns of a saved one (history.js).
function openChat(mode, turns = [], lang = currentLang) {
    Object.assign(state.chat, { mode, turns });
    chatEl(SAVE_LINES[mode]).before(chatEl('chat'));
    turns.forEach(turn => renderChatTurn(turn, lang));
    chatEl('chat').hidden = false;
    paintChatForm();
}

// The box while a question may follow, the line that says why not at the limit, and "Run again" once something was added.
function paintChatForm() {
    const { turns, busy } = state.chat, full = turns.length >= 2 * SynnousEngine.CHAT_MAX_QUESTIONS;
    chatEl('chat-form').hidden = chatEl('chat-send').hidden = full;
    chatEl('chat-limit').hidden = !full;
    chatEl('chat-send').disabled = chatEl('chat-rerun').disabled = busy; // the question on its way is not in turns yet
    chatEl('chat-rerun').hidden = chatEl('chat-rerun-note').hidden = !turns.length;
}

function renderChatTurn({ role, text }, lang) {
    const item = el('div', `socratic-turn chat-${role}`);
    const body = role === 'person' ? el('p', 'socratic-text', text) : markdownBlock(text);
    body.lang = langTag(lang);
    item.append(i18nEl('span', 'socratic-speaker', role === 'person' ? 'socratic_you' : 'chat_answer'), body);
    chatEl('chat-log').appendChild(item);
    return item;
}

// The result the chat is about, as Copy gives it; in Decide also what came before and after the verdict.
function chatResult(mode) {
    const { brainstorm, critique, refine, jury } = state;
    if (mode === 'brainstorm') return SynnousEngine.formatIdeaMapText(brainstorm, ideaMapLabels(brainstorm.lang));
    if (mode === 'critique') return SynnousEngine.formatCritiqueText(critique, critiqueLabels(critique));
    if (mode === 'refine') {
        const best = SynnousEngine.bestRound(refine.rounds);
        return SynnousEngine.formatRefineText({ best }, refineLabels(refine, best));
    }
    const dialogue = state.socratic.turns.map(t => `${t.role === 'person' ? 'Person' : 'Question'}: ${t.text}`);
    return [state.verdict, state.evidenceText, ...jury.proposals.map(p => `${p.name}:\n${p.answer}`),
        dialogue.length && `The person was then asked questions about the verdict:\n${dialogue.join('\n')}`].filter(Boolean).join('\n\n');
}

async function askChat(event) {
    event.preventDefault();
    const c = state.chat, { signal } = c.controller, lang = currentLang;
    const input = chatEl('chat-input'), question = { role: 'person', text: input.value.trim() };
    if (!question.text || c.busy) return;
    const asked = renderChatTurn(question, lang), answer = renderChatTurn({ role: 'model', text: '' }, lang), body = answer.lastChild;
    const pending = i18nEl('p', 'socratic-pending', 'chat_thinking');
    answer.append(pending);
    input.value = '';
    chatEl('chat-ready').textContent = '';
    c.busy = true;
    paintChatForm();
    if (!matchMedia('(pointer: coarse)').matches) input.focus(); // Send is off now; on a phone the keyboard would cover the reply
    asked.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
    let frame = 0;
    const show = text => { pending.remove(); body.innerHTML = SynnousEngine.markdownToHtml(text); };
    try {
        let cut = false;
        const text = (await openaiText({
            model: decideModel('dialogue'),
            messages: SynnousEngine.buildFollowUpMessages({ question: state.question, result: chatResult(c.mode), turns: [...c.turns, question], lang }),
            temperature: 0.5,
            effort: 'low', // a chat: speed first
            maxTokens: lang === 'GR' ? 4000 : 2500,
            signal,
            onText: sofar => { cancelAnimationFrame(frame); frame = requestAnimationFrame(() => show(sofar)); },
            onFinish: reason => { cut = reason === 'length'; },
        })).trim();
        if (!text) throw new ApiError('format');
        const reply = { role: 'model', text: cut ? text + ' …' : text };
        cancelAnimationFrame(frame);
        show(reply.text);
        c.turns.push(question, reply);
        chatEl('chat-ready').textContent = tr('chat_ready');
        announceInquiry(c.mode);
    } catch (error) {
        cancelAnimationFrame(frame);
        if (signal.aborted) return; // resetChat() has emptied the block
        asked.remove(); // failed: give the question back so it can be sent again
        answer.remove();
        input.value = [question.text, input.value].filter(text => text.trim()).join('\n'); // and keep what was typed meanwhile
        showNotice(errorMessage(error));
    } finally {
        if (!signal.aborted) {
            const typing = document.activeElement === input;
            c.busy = false;
            paintChatForm();
            if (typing && chatEl('chat-form').hidden) chatEl('chat-limit').focus();
        }
    }
}

// Back to the question box with the question and what the person added, as one text to edit and send: a model does better
// with a changed question asked whole than in pieces. The old one stays in History.
function runAgain() {
    const { mode, turns } = state.chat;
    if ((!inquirySaved() || socraticInProgress()) && !confirm(tr('confirm_leave_dialogue'))) return;
    // Opened from History over a question that was being written: that one waits in the box (history.js showSaved)
    if (state.run.draftMode && (elements.questionInput.value.trim() || sourceRows().length) && !confirm(tr('confirm_replace_draft'))) return;
    const added = [...turns, { role: 'person', text: chatEl('chat-input').value.trim() }].filter(t => t.role === 'person' && t.text).map(t => t.text);
    resetApp({ mode, question: SynnousEngine.questionAgain(state.question, added, tr('chat_rerun_label')) });
}

function initChat() {
    chatEl('chat-form').addEventListener('submit', askChat);
    chatEl('chat-input').addEventListener('keydown', e => {
        if (e.key !== 'Enter' || e.shiftKey || e.isComposing) return; // as on the question screen
        e.preventDefault();
        chatEl('chat-form').requestSubmit();
    });
    chatEl('chat-rerun').addEventListener('click', runAgain);
    window.addEventListener('synnous:inquiry', ({ detail }) => { if (chatEl('chat').hidden) openChat(detail.mode); }); // a run's result, not a later turn
}
