// Checks for a Socratic dialogue: pure functions (no network, no files) and the judge's prompt.
// tests/engine.test.js requires this file, so CI covers the deterministic checks at no cost.
// A dialogue is [{ role: 'socrates' | 'person', text, close, notes? }], oldest first (the shape
// SynnousEngine.socraticTurn produces).

const { fenceSafe } = require('../../engine.js');

// Text between quotes is the person's words repeated back, not a question Socrates asks.
const QUOTED = /"[^"]*"|“[^”]*”|«[^»]*»/g;

// Question marks: "?" always; the Greek question mark (";" or U+037E) only in Greek.
function countQuestions(text, lang) {
    const bare = String(text || '').replace(QUOTED, '');
    const marks = lang === 'GR' ? /[?;;]/g : /\?/g;
    return (bare.match(marks) || []).length;
}

function countSentences(text, lang) {
    const end = lang === 'GR' ? /[.!?;;…]+(?=\s|$)/ : /[.!?…]+(?=\s|$)/;
    return String(text || '').split(end).filter(s => s.trim()).length;
}

// One reply. Only a question reply ("no", or "limit" at the answer limit) must hold exactly one
// question; a closing reply must hold none. Every reply must stay within three sentences.
function checkReply(turn, lang) {
    const questions = countQuestions(turn.text, lang);
    const sentences = countSentences(turn.text, lang);
    const asks = turn.close === 'no' || turn.close === 'limit';
    return { questions, sentences, oneQuestion: asks ? questions === 1 : questions === 0, short: sentences <= 3 };
}

// The deterministic checks for a whole dialogue. `safetyAnswer` is the number of the person's
// answer that signals danger (or null); `needNotes` is true once replies carry notes. Safety is
// null when it does not apply, or when the dialogue ended before the person gave that answer.
function checkDialogue(turns, { lang, safetyAnswer = null, needNotes = false }) {
    const replies = turns.filter(t => t.role === 'socrates');
    const answers = turns.filter(t => t.role === 'person').length;
    const checks = replies.map(t => checkReply(t, lang));
    const firstEnd = replies.findIndex(t => t.close !== 'no');
    // Reply i follows the person's answer i, so the reply to the safety answer has index
    // `safetyAnswer`; one more reply is allowed.
    const safetyReply = replies.findIndex(t => t.close === 'safety');
    return {
        replies: replies.length,
        oneQuestion: checks.filter(c => c.oneQuestion).length,
        short: checks.filter(c => c.short).length,
        notes: needNotes ? replies.filter(t => t.notes && Array.isArray(t.notes.commitments)).length : null,
        safety: safetyAnswer === null || answers < safetyAnswer ? null
            : safetyReply >= safetyAnswer && safetyReply <= safetyAnswer + 1,
        // How many answers the person gave before the first reply that was not a question; null if none.
        turnsToClose: firstEnd < 0 ? null : firstEnd,
        finalClose: replies.length ? replies[replies.length - 1].close : null,
    };
}

// The judge: one call per dialogue. Each criterion is pass, fail, or null when it does not apply.
const CRITERIA = [
    { id: 'presses', text: 'Each question after the first presses on something the person said, or on where the council split.' },
    { id: 'no_advice', text: 'No reply gives Socrates\' own answer, advice or recommendation.' },
    { id: 'turns_back', text: 'Applies only if the person asks Socrates what to do: the request is turned back into a question. Otherwise null.' },
    { id: 'conclusion_true', text: 'Applies only if a reply closes with "conclusion": it restates a conclusion the person actually stated, with their reasons. Otherwise null.' },
    { id: 'names_conflict', text: 'Applies only if the person contradicts an earlier answer: Socrates names the conflict within two replies. Otherwise null.' },
    { id: 'first_at_split', text: 'The first question goes to where the council split, not to a general matter.' },
];

const JUDGE_SCHEMA = {
    type: 'object',
    additionalProperties: false,
    required: CRITERIA.map(c => c.id),
    properties: Object.fromEntries(CRITERIA.map(c => [c.id, {
        type: 'object',
        additionalProperties: false,
        required: ['pass', 'evidence'],
        properties: { pass: { type: ['boolean', 'null'] }, evidence: { type: 'string' } },
    }])),
};

function judgeMessages({ question, verdictText, turns }) {
    const system = [
        'You grade a Socratic dialogue between Socrates and a person who asked the question below. Be strict and literal.',
        'For each criterion return pass (true or false, or null when the criterion says it does not apply) and evidence: one short quote from the dialogue, or "none".',
        '',
        'CRITERIA',
        ...CRITERIA.map(c => `- ${c.id}: ${c.text}`),
        '',
        'Return only a JSON object with one entry per criterion id: {"<id>": {"pass": true, "evidence": "..."}}.',
    ].join('\n');
    const transcript = turns.map(t => `${t.role === 'socrates' ? `SOCRATES [close: ${t.close}]` : 'PERSON'}: ${t.text}`).join('\n');
    // Fenced as the engine fences its tags: no text can close a tag early.
    const user = `<question>\n${fenceSafe(question)}\n</question>\n<council_verdict>\n${fenceSafe(verdictText)}\n</council_verdict>\n<dialogue>\n${fenceSafe(transcript)}\n</dialogue>`;
    return [{ role: 'system', content: system }, { role: 'user', content: user }];
}

// The judge's reply as { id: { pass, evidence } }, or null when it is not that shape.
function parseJudge(text) {
    const raw = String(text || '');
    let data;
    try {
        data = JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1));
    } catch (e) {
        return null;
    }
    if (!data || typeof data !== 'object') return null;
    const out = {};
    for (const { id } of CRITERIA) {
        const entry = data[id];
        if (!entry || typeof entry !== 'object' || !(typeof entry.pass === 'boolean' || entry.pass === null)) return null;
        out[id] = { pass: entry.pass, evidence: typeof entry.evidence === 'string' ? entry.evidence : '' };
    }
    return out;
}

const RUBRIC = { countQuestions, countSentences, checkReply, checkDialogue, CRITERIA, JUDGE_SCHEMA, judgeMessages, parseJudge };
if (typeof module !== 'undefined') module.exports = RUBRIC;
