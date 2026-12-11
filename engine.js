/* ============================================
   SYNAPSE engine: pure logic, no DOM, no fetch, no global state.
   Loaded as a classic script in the browser and with require() in Node tests.
   ============================================ */

// Reasoning-class models (o-series, gpt-5) reject a custom temperature and take
// max_completion_tokens. Re-check against OpenAI's model docs when changing CONFIG.MODEL.
function modelParams(model, { maxTokens, temperature }) {
    if (/^(o\d|gpt-5)/i.test(model)) return { max_completion_tokens: maxTokens };
    return { max_tokens: maxTokens, temperature };
}

// Maps an HTTP failure from the Chat Completions API to an error code that has a
// translated message (`error_<code>` in app.js). `body` is the parsed JSON or null.
function classifyHttpError(status, body) {
    const err = (body && body.error) || {};
    if (status === 401) return 'invalid_key';
    if (status === 429) {
        return err.code === 'insufficient_quota' || err.type === 'insufficient_quota' ? 'quota' : 'rate_limit';
    }
    // Project keys without model access get 403 "does not have access to model `x`".
    const namesModel = err.code === 'model_not_found'
        || /model.*(does not exist|not found)|access to model/i.test(err.message || '');
    if (status === 404 || (status >= 400 && status < 500 && namesModel)) return 'model_unavailable';
    if (status >= 500) return 'server';
    return 'unknown';
}

// Incremental decoder for the Server-Sent Events stream. push() takes decoded text of any
// size (a chunk may end mid-line) and returns events: { delta } | { finish } | { done } | { error }.
function createSseDecoder() {
    let buffer = '';

    function parseLine(line, out) {
        if (!line.startsWith('data:')) return;
        const payload = line.slice(5).trim();
        if (payload === '[DONE]') { out.push({ done: true }); return; }
        let json;
        try { json = JSON.parse(payload); } catch (_) { return; }
        if (json.error) { out.push({ error: json.error.message || 'stream error' }); return; }
        const choice = json.choices && json.choices[0];
        if (!choice) return;
        if (choice.delta && choice.delta.content) out.push({ delta: choice.delta.content });
        if (choice.finish_reason) out.push({ finish: choice.finish_reason });
    }

    return {
        push(text) {
            buffer += text;
            const lines = buffer.split(/\r?\n/);
            buffer = lines.pop();
            const out = [];
            lines.forEach(line => parseLine(line, out));
            return out;
        },
        flush() {
            const out = [];
            parseLine(buffer, out);
            buffer = '';
            return out;
        },
    };
}

// ---------- Speaker resolution and turn parser ----------

// Lower-case, accent-free, without markdown marks, a list marker or "(...)" asides, so
// "- **Μάρκος Αυρήλιος** (Round 2)" and "μαρκος αυρηλιος" compare equal.
function normalizeLabel(raw) {
    return String(raw)
        .normalize('NFD').replace(/[̀-ͯ]/g, '')
        .replace(/\([^)]*\)/g, ' ')
        .replace(/[\[\]*_#>]/g, ' ')
        .replace(/^\s*(?:[-•–—]|\d+[.)])\s+/, '')
        .replace(/\s+/g, ' ')
        .trim()
        .toLowerCase()
        .replace(/ς/g, 'σ');
}

// Names a model may use for one thinker, from its name and its `aliases` (e.g. the Greek
// spelling): the full form, the form without spaces ("SunTzu"), each capitalized word
// (particles like "da" are not names on their own) and a trailing pair ("da Vinci").
function aliasesOf(thinker) {
    const out = new Set();
    for (const name of [thinker.name, ...(thinker.aliases || [])]) {
        const words = name.split(/\s+/);
        const full = normalizeLabel(name);
        out.add(full);
        out.add(full.replace(/ /g, ''));
        words.forEach(w => { if (w[0] !== w[0].toLowerCase()) out.add(normalizeLabel(w)); });
        if (words.length > 2) out.add(normalizeLabel(words.slice(-2).join(' ')));
    }
    return out;
}

// Name words that are also everyday words. A bare "Jobs:" at a line start is more likely
// speech than a speaker, so these count only in a marked label ("[Jobs]:", "**Jobs:**").
// shortcut: hand-picked for the current roster; extend when a thinker with such a name is added.
const COMMON_WORDS = new Set(['jobs', 'sun', 'naval']);

// A role or round tag after a name ("Marcus Aurelius — Round 2", "… – Devil's Advocate").
const ROLE_SUFFIX = / [-–—] (?:round|γυροσ|devil|rebuttal|response|reply|opening|closing|final)\b.*$/;

// Maps a speaker label from the model ("**[Marcus Aurelius] (Round 2)**", "Aurelius",
// "Μάρκος Αυρήλιος") to one of `thinkers`, or null. Whole-label matching only: "Round 2" or
// "Note" never resolve. A word shared by two thinkers (both "Marcus") resolves to null.
function resolveSpeaker(raw, thinkers) {
    const base = normalizeLabel(raw);
    const marked = /[\[*]/.test(raw);
    for (const label of new Set([base, base.replace(ROLE_SUFFIX, '')])) {
        if (!label || (COMMON_WORDS.has(label) && !marked)) continue;
        const full = thinkers.filter(t => normalizeLabel(t.name) === label);
        if (full.length === 1) return full[0];
        const hits = thinkers.filter(t => aliasesOf(t).has(label));
        if (hits.length === 1) return hits[0];
    }
    return null;
}

// Section labels the model adds ("Round 2", "Opening Statements", "Γύρος 2"). Never speech.
const STRUCTURE = 'structure';
const STRUCTURE_HEAD = /^(?:round|γυροσ) ?\d+/;
const STRUCTURE_PHRASE = /^(?:(?:opening|closing|final)(?: (?:statements?|remarks|round))?|rebuttals?|responses?|devil['’]?s advocate|(?:εναρκτηριεσ|τελικεσ|καταληκτικεσ) τοποθετησεισ|τελικοσ γυροσ|αντικρουσεισ)$/;

// What a line start is: a thinker (a turn starts), STRUCTURE (a section label to drop) or
// null (speech). "Round 2 - Marcus Aurelius" is Marcus; "Round 2 was brutal" is speech.
function judgeLabel(raw, thinkers) {
    const thinker = resolveSpeaker(raw, thinkers);
    if (thinker) return thinker;
    const label = normalizeLabel(raw).replace(/[\s:.,]+$/, '');
    if (STRUCTURE_PHRASE.test(label)) return STRUCTURE;
    const head = label.match(STRUCTURE_HEAD);
    if (!head) return null;
    const rest = label.slice(head[0].length).replace(/^[\s:.,–—-]+/, '');
    if (!rest || STRUCTURE_PHRASE.test(rest)) return STRUCTURE;
    return resolveSpeaker(rest, thinkers);
}

// Incremental parser: push() takes streamed text of any size and returns events
//   { type: 'turn-start', thinker } | { type: 'text', text } | { type: 'turn-end' }
// A line start is only judged once its first ':' or its end has arrived (or HOLD_LIMIT
// characters; HOLD_MAX once a "(" or "[" appears, for labels like "Name (Round 3 – Devil's
// Advocate):"), so a name split across chunks still resolves.
// Text before the first speaker is discarded; section labels are dropped.
function createTurnParser(thinkers) {
    const HOLD_LIMIT = 64;
    const HOLD_MAX = 160;
    let held = '';        // start of the current line, not yet classified
    let inLine = false;   // true once the line start has been classified
    let afterLabel = false; // the line so far was a dropped label: trim the space after it
    let dashes = 0;       // run of '-' held back mid-line; 3 or more are dropped
    let open = false;     // a turn is open
    let lead = false;     // still trimming the start of a turn

    function emitText(raw, events) {
        if (!open) return;
        let text = raw.replace(/-{3,}/g, '');
        if (lead) {
            text = text.replace(/^[\s*_\]]+/, '');
            if (text) lead = false;
        }
        if (!text) return;
        const last = events[events.length - 1];
        if (last && last.type === 'text') last.text += text;
        else events.push({ type: 'text', text });
    }

    function flushDashes(events) {
        if (dashes && dashes < 3) emitText('-'.repeat(dashes), events);
        dashes = 0;
    }

    function closeTurn(events) {
        if (open) events.push({ type: 'turn-end' });
        open = false;
    }

    // reason: 'colon' (first ':' of the line), 'newline' or 'limit'.
    function classify(events, reason) {
        const label = reason === 'colon' ? held.slice(0, -1) : held;
        const kind = reason === 'limit' ? null : judgeLabel(label, thinkers);
        if (reason === 'colon' && kind && kind !== STRUCTURE) {
            closeTurn(events);
            events.push({ type: 'turn-start', thinker: kind });
            open = true;
            lead = true;
            inLine = true;
        } else if (kind === STRUCTURE) {
            // Drop the label; after "Round 2:" the rest of the line is judged afresh.
            afterLabel = reason === 'colon';
            inLine = false;
        } else {
            emitText(afterLabel ? held.replace(/^[ \t]+/, '') : held, events);
            afterLabel = false;
            inLine = reason !== 'newline';
        }
        held = '';
    }

    return {
        push(chunk) {
            const events = [];
            for (const ch of chunk) {
                if (inLine) {
                    if (ch === '-') { dashes++; continue; }
                    flushDashes(events);
                    emitText(ch, events);
                    if (ch === '\n') inLine = false;
                    continue;
                }
                held += ch;
                if (ch === ':') classify(events, 'colon');
                else if (ch === '\n') classify(events, 'newline');
                else if (held.length >= HOLD_MAX || (held.length >= HOLD_LIMIT && !/[([]/.test(held))) {
                    classify(events, 'limit');
                }
            }
            return events;
        },
        end() {
            const events = [];
            flushDashes(events);
            if (held) classify(events, 'newline');
            closeTurn(events);
            return events;
        },
    };
}

const SynapseEngine = { modelParams, classifyHttpError, createSseDecoder, resolveSpeaker, createTurnParser };
if (typeof module !== 'undefined') module.exports = SynapseEngine;
