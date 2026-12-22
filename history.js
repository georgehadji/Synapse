/* ============================================
   SYNNOUS history: saved inquiries on the page (changes/98_saved-inquiries): saving a finished run, the line
   under a result, the list of saved questions and the saving switch. Where that list is shown is sidebar.js. A classic script: it shares the global scope with
   the other scripts (see index.html for the order). init() in app.js calls initHistory(); app.js calls
   renderHistoryAccess() whenever the account is known or changes. The database itself is inquiries.js.
   A mode file announces a final result with the `synnous:inquiry` event (app.js announceInquiry).
   ============================================ */

// The inquiry of the result on screen: { runId, mode, saver, status }. Null until a signed-in run ends or one is opened.
let openInquiry = null;
const saves = new Map(); // inquiry id -> its last save, settled or not: a delete or a read waits for it
// Whether the account saves: true, false, or null while unknown (the database decides then).
let savingOn = null;
let savingChanges = 0; // counts changes of the switch, so a read that began before one does not undo it
let listTurn = 0; // counts first pages asked for, so a slow answer does not land in a later list
let openTurn = 0; // counts rows pressed: only the last one opens
const deletedRows = new Set(); // ids deleted here, which a list read before the delete may still hold
const historyFind = { mode: null, text: '' }; // what the list is narrowed to
let lastListed = null; // the last row listed: where the next page starts
const HISTORY_PAGE = 20;

const SAVE_LINES = { debate: 'verdict-saved', brainstorm: 'brainstorm-saved', critique: 'critique-saved', refine: 'refine-saved' };
const MODE_NAMES = { debate: 'mode_decide', brainstorm: 'mode_brainstorm', critique: 'mode_critique', refine: 'mode_refine' };

const historyEl = id => document.getElementById(id);
const signedInId = () => (Auth.state.status === 'authenticated' ? Auth.state.user.id : null);

// Fills a status line: what happened, then why. Both follow the page language (data-i18n). No key clears it.
function sayParts(line, key, reason) {
    line.removeAttribute('data-i18n');
    line.textContent = '';
    if (key) line.appendChild(i18nEl('span', '', key));
    if (reason) line.append(' ', i18nEl('span', '', reason));
}

// Whether everything on screen is in the account: leaving it then loses nothing (socraticInProgress() in debate.js).
const inquirySaved = () => openInquiry?.runId === state.run.id && openInquiry.status === 'saved';

// The line under a result. While a retry works, the failure and its button keep their place.
function showSaveStatus(mode, status, reason) {
    const line = historyEl(SAVE_LINES[mode]);
    if (status === 'saving' && line.querySelector('button')) return;
    const key = { saving: 'inquiry_saving', saved: 'inquiry_saved', failed: 'inquiry_not_saved', changed: 'inquiry_changed', gone: 'inquiry_deleted', off: 'inquiry_note_off' }[status];
    sayParts(line, key, reason);
    const entry = openInquiry;
    if (status !== 'failed' || entry?.runId !== state.run.id) return;
    const retry = i18nEl('button', 'link-button', 'inquiry_retry');
    retry.type = 'button';
    retry.addEventListener('click', () => { line.focus(); saves.set(entry.saver.id, entry.saver.retry()); });
    line.append(' ', retry);
}

// The saver of the run on screen. `opened` is the row's { id, revision } when it came from History.
function inquiryEntry(mode, opened = {}) {
    const entry = { runId: state.run.id, mode, listed: Boolean(opened.id) };
    entry.saver = createInquirySaver({
        ...opened, repository: Inquiries, owner: signedInId(),
        onStatus: (status, reason) => {
            entry.status = status;
            if (openInquiry === entry && state.run.id === entry.runId) showSaveStatus(mode, status, reason);
            if (status !== 'saved' || entry.listed) return;
            entry.listed = true;
            if (sidebarShown()) loadHistory(); // it goes on top
        },
    });
    return entry;
}

// The run's state as packInquiry() reads it.
function runOf(mode) {
    if (mode === 'debate') return { jury: state.jury, verdict: state.verdictResult, turns: state.socratic.turns };
    if (mode === 'brainstorm') return { brainstorm: state.brainstorm };
    if (mode === 'critique') return { critique: state.critique };
    return { refine: state.refine, target: state.refine.target ?? CONFIG.REFINE.targetScore };
}

// Saves the result on screen: after a run ends, and after each of Socrates' replies.
function saveResult(mode) {
    if (!signedInId()) return;
    if (openInquiry?.runId === state.run.id) openInquiry.status = null; // what is on screen is newer than the last save
    if (savingOn === false) { showSaveStatus(mode, 'off'); return; }
    let row;
    try { row = SynnousEngine.packInquiry({ mode, question: state.question, ...runOf(mode) }); }
    catch (error) { showSaveStatus(mode, 'failed', 'inquiry_err_generic'); return; }
    if (openInquiry?.runId !== state.run.id) openInquiry = inquiryEntry(mode);
    saves.set(openInquiry.saver.id, openInquiry.saver.save(row));
}

// After a delete: the saver writes no more, and the line under the result says so.
function forgetOpenInquiry() {
    openInquiry.saver.stop();
    openInquiry.status = 'gone';
    if (openInquiry.runId === state.run.id) showSaveStatus(openInquiry.mode, 'gone');
}

// The line under the question box and the switch in Settings.
function paintSaving() {
    historyEl('inquiry-note').hidden = !signedInId();
    sayParts(historyEl('inquiry-note-text'), savingOn === null ? null : savingOn ? 'inquiry_note_on' : 'inquiry_note_off');
    const box = historyEl('account-saving');
    box.checked = savingOn !== false;
    box.disabled = savingOn === null;
}

async function loadSaving() {
    if (!signedInId()) return;
    const changes = savingChanges;
    let on = null;
    try { on = await Inquiries.saving(); }
    catch (error) { /* unknown: the line says nothing, and the database still enforces the switch */ }
    if (changes !== savingChanges) return; // the switch was changed meanwhile: that answer is the newer one
    savingOn = on ?? savingOn;
    paintSaving();
}

function renderHistoryAccess() {
    paintSaving();
    loadSaving();
    renderSidebar();
    if (!signedInId()) historyMessage(Auth.state.status === 'anonymous' ? 'history_signed_out' : null);
    if (sidebarShown() && !listTurn) loadHistory();
}

function historyMessage(key, reason) {
    const line = historyEl('history-message');
    sayParts(line, key, reason);
    if (key) line.scrollIntoView({ block: 'nearest' });
}

// Marks the row of the inquiry on screen.
function markOpenInquiry() {
    const id = state.run.status !== 'idle' && openInquiry?.runId === state.run.id ? openInquiry.saver.id : null;
    document.querySelectorAll('#history-list .history-item').forEach(item => {
        const open = item.querySelector('.history-open');
        if (item.dataset.id === id) open.setAttribute('aria-current', 'true');
        else open.removeAttribute('aria-current');
    });
}

// The parts of a row that depend on the page language and are not one string; setLanguage() calls it too.
function labelHistory() {
    document.querySelectorAll('#history-list .history-item').forEach(item => {
        const time = item.querySelector('time'), remove = item.querySelector('.history-delete');
        time.textContent = new Date(time.dateTime).toLocaleDateString(currentLang === 'GR' ? 'el-GR' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
        remove.title = tr('history_delete');
        remove.setAttribute('aria-label', `${tr('history_delete')}: ${item.querySelector('.history-question').textContent.slice(0, 80)}`);
    });
}

function historyRow(row) {
    const item = el('li', 'history-item');
    item.dataset.id = row.id;
    const open = el('button', 'history-open');
    open.type = 'button';
    const meta = el('span', 'history-meta'), time = el('time');
    time.dateTime = row.created_at;
    meta.append(i18nEl('span', '', MODE_NAMES[row.mode] || 'history_title'), ' · ', time);
    open.append(el('span', 'history-question', row.question), meta);
    const remove = el('button', 'history-delete', '×');
    remove.type = 'button';
    open.addEventListener('click', () => openSaved(row.id, open));
    remove.addEventListener('click', () => deleteSaved(row.id, item, remove));
    item.append(open, remove);
    return item;
}

// Adds rows, newest first, under a heading for each date group; a page may go on with the last group. Returns them.
function appendRows(rows) {
    const list = historyEl('history-list'), now = new Date();
    const items = rows.filter(row => !deletedRows.has(row.id)).map(row => {
        const name = SynnousEngine.dateGroup(row.created_at, now);
        let group = list.lastElementChild;
        if (group?.dataset.group !== name) {
            group = el('div', 'history-group');
            group.dataset.group = name;
            group.append(i18nEl('h3', 'history-date', 'history_' + name), el('ul', 'history-list'));
            list.append(group);
        }
        const item = historyRow(row);
        group.lastElementChild.append(item);
        return item;
    });
    labelHistory();
    markOpenInquiry();
    return items;
}

// What to say of a list with no rows. The search stays while it narrows the list, else there is nothing to search.
function paintEmptyList(empty) {
    const narrowed = Boolean(historyFind.mode || historyFind.text);
    historyEl('history-find').hidden = empty && !narrowed;
    if (empty) historyMessage(narrowed ? 'history_no_match' : 'history_empty');
}

// The first page, or with `more` the one after the last row listed. The rows shown stay until the answer is here.
async function loadHistory(more = false) {
    if (!signedInId()) return;
    const turn = more ? listTurn : ++listTurn, list = historyEl('history-list'), button = historyEl('history-more');
    button.disabled = true;
    if (!more) {
        lastListed = null;
        historyMessage(list.children.length ? null : 'history_loading');
    }
    try {
        const rows = await Inquiries.list({ after: lastListed, limit: HISTORY_PAGE, ...historyFind });
        if (turn !== listTurn) return;
        historyMessage(null);
        if (!more) list.textContent = '';
        const items = appendRows(rows);
        lastListed = rows.at(-1) ?? lastListed;
        button.hidden = rows.length < HISTORY_PAGE;
        paintEmptyList(!list.children.length);
        if (more) items[0]?.querySelector('button').focus();
    } catch (error) {
        if (turn !== listTurn) return;
        if (!more) { // the rows shown may not be what was asked for
            list.textContent = '';
            button.hidden = true;
        }
        historyMessage('history_load_failed', error.key);
    } finally {
        if (turn === listTurn) button.disabled = false;
    }
}

// Draws a saved inquiry as the result screen showed it. No model is called.
function showSaved(row, inquiry) {
    // What was typed on the question screen comes back in its mode, also after several saved ones. Opened from a new
    // result there is nothing to bring back: resetApp() empties the box.
    const draftMode = elements.questionPhase.classList.contains('active') ? state.mode : state.run.draftMode;
    clearRun();
    applyMode(inquiry.mode);
    state.question = inquiry.question;
    const run = beginRun();
    run.status = 'done';
    run.draftMode = draftMode; // resetApp()
    run.createdAt = inquiry.createdAt; // the PDF carries the inquiry's date (pdf.js)
    REOPEN[inquiry.mode](inquiry);
    openInquiry = inquiryEntry(inquiry.mode, { id: row.id, revision: row.revision });
    openInquiry.status = 'saved';
    showSaveStatus(inquiry.mode, savingOn === false ? 'off' : 'saved');
    markOpenInquiry();
    window.scrollTo({ top: 0, behavior: scrollBehavior() });
}

async function openSaved(id, button) {
    const turn = ++openTurn, run = state.run;
    // The page beside the list stays usable: another row, a closed list or a new run since then means "not this one".
    const stale = () => turn !== openTurn || !sidebarShown() || run !== state.run;
    button.disabled = true;
    button.setAttribute('aria-busy', 'true');
    try {
        await saves.get(id); // its last reply may still be on its way
        const row = await Inquiries.read(id);
        if (stale()) return;
        if (!row) {
            dropRow(button.closest('li'));
            historyMessage('history_open_failed');
            return;
        }
        const inquiry = SynnousEngine.unpackInquiry(row);
        if (!confirmDiscard()) return; // asked last: a run or a dialogue may have begun meanwhile
        closeDrawer();
        showSaved(row, inquiry);
    } catch (error) {
        if (!stale()) historyMessage(error.name === 'InquiryFormatError' ? 'history_unreadable' : 'history_open_failed', error.key);
    } finally {
        button.disabled = false;
        button.removeAttribute('aria-busy');
    }
}

// Takes a row off the list, with its heading when it was the last one there.
function dropRow(item) {
    const group = item.closest('.history-group');
    item.remove();
    if (!group.querySelector('.history-item')) group.remove();
}

async function deleteSaved(id, item, button) {
    if (!confirm(tr('history_delete_confirm'))) return;
    button.disabled = true;
    historyMessage(null);
    try {
        await Inquiries.remove(id);
    } catch (error) {
        historyMessage('history_delete_failed', error.key);
        button.disabled = false;
        return;
    }
    deletedRows.add(id);
    if (openInquiry?.saver.id === id) forgetOpenInquiry();
    const list = historyEl('history-list');
    if (!list.contains(item)) return; // the list was read again meanwhile
    const items = [...list.querySelectorAll('.history-item')], at = items.indexOf(item);
    dropRow(item);
    ((items[at + 1] || items[at - 1])?.querySelector('button') || historyEl('history-title')).focus();
    if (list.children.length) return;
    if (historyEl('history-more').hidden) paintEmptyList(true);
    else loadHistory(true);
}

// Settings, Manage account: the saving switch and Delete all history.
function initHistorySettings() {
    const box = historyEl('account-saving'), remove = historyEl('account-history-delete');
    const line = historyEl('account-message');
    box.addEventListener('change', async () => {
        const on = box.checked;
        box.disabled = true;
        accountSay(null);
        savingChanges++;
        try {
            await Inquiries.setSaving(signedInId(), on);
            savingOn = on;
        } catch (error) {
            sayParts(line, 'inquiry_saving_failed', error.key);
        }
        savingChanges++; // again: a read begun while this was on its way may have the old answer
        paintSaving();
        box.focus();
    });
    remove.addEventListener('click', async () => {
        if (!confirm(tr('history_delete_all_confirm'))) return;
        remove.disabled = true;
        accountSay('account_deleting');
        try {
            // A save on its way would land after the delete, so it goes first; again if one began meanwhile.
            let known;
            do {
                known = [...saves.values()];
                await Promise.all(known);
                await Inquiries.removeAll(signedInId());
            } while ([...saves.values()].some(save => !known.includes(save)));
            if (openInquiry) forgetOpenInquiry();
            if (sidebarShown()) loadHistory();
            accountSay('history_deleted_all');
        } catch (error) {
            sayParts(line, 'history_delete_failed', error.key);
        }
        remove.disabled = false;
    });
    elements.apiKeyBtn?.addEventListener('click', loadSaving); // another device may have changed it
}

function initHistory() {
    historyEl('history-more').addEventListener('click', () => loadHistory(true));
    let typing = null;
    historyEl('history-search').addEventListener('input', event => {
        clearTimeout(typing);
        typing = setTimeout(() => {
            historyFind.text = event.target.value.trim();
            loadHistory();
        }, 250);
    });
    const modes = [...document.querySelectorAll('.history-mode')];
    for (const button of modes) button.addEventListener('click', () => { // pressed again: every mode
        historyFind.mode = historyFind.mode === button.dataset.mode ? null : button.dataset.mode;
        for (const other of modes) other.setAttribute('aria-pressed', String(other.dataset.mode === historyFind.mode));
        loadHistory();
    });
    window.addEventListener('synnous:inquiry', ({ detail }) => saveResult(detail.mode));
    initHistorySettings();
}
