// One saved row per mode as `version: 1` wrote it (changes/98_saved-inquiries), trimmed from mock runs.
// Keep these as they are: rows like them are in people's accounts and must stay readable. A new shape gets a new
// version and new rows beside these.
const row = (mode, question, result) => ({ mode, lang: 'EN', question, version: 1, result, created_at: '2026-12-21T10:00:00+00:00' });
const dim = (score, reason) => ({ score, reason });
const flaw = (text, severity) => ({ flaw: text, severity, fix: 'Cover the edge case.' });

module.exports = [
    row('debate', 'Should I move abroad?', {
        proposals: [
            { letter: 'A', seat: 1, name: 'Aristotle', approach: 'Approach one.', answer: 'Answer one.', confidence: 0.8, claims: ['Claim 1a.'] },
            { letter: 'B', seat: 2, name: 'Hannah Arendt', approach: '', answer: 'Answer two.', confidence: null, claims: [] },
        ],
        critiques: [
            { letter: 'A', seat: 1, name: 'Aristotle', note: 'A note.',
                scores: [{ letter: 'B', factuality: 8, reasoning: 8, completeness: 7, helpfulness: 8, penalty: 0, steelMan: 'Steel man for B.' }] },
        ],
        judge: {
            claims: [{ letter: 'A', claim: 'A checked claim.', label: 'wrong', note: 'Why.', sources: ['S1'], badSources: false }],
            reliability: { A: { score: 8, bias: '' } },
        },
        ranking: [{ letter: 'B', score: 7.8, critics: 1 }, { letter: 'A', score: null, critics: 0 }],
        missing: { proposals: ['Daniel Kahneman'], critiques: ['Hannah Arendt'] },
        sources: [{ id: 'S1', title: 'Survey', url: 'https://example.com/s' }],
        verdict: {
            recommendation: 'Go.', reasoning: 'Because.', disagreement: 'On timing.', next_step: 'Ask.', would_change: 'A new fact.',
            strongest_for: { thinker: 'Aristotle', point: 'For.' }, strongest_against: { thinker: 'Hannah Arendt', point: 'Against.' },
            dimensions: { logic: dim(80, 'l'), ethics: dim(55, 'e'), empathy: dim(100, 'm'), action: dim(35, 'a') },
            agreement: 62, safety_note: null,
        },
        raw: '',
        turns: [
            { role: 'socrates', text: 'What do you mean?', close: 'no' },
            { role: 'person', text: 'For work.', close: null },
            { role: 'socrates', text: 'You conclude this.', close: 'conclusion' },
        ],
    }),
    row('brainstorm', 'How to meet neighbours?', {
        ideas: [
            { id: '1-1', thinkerId: 1, thinker: 'Leonardo da Vinci', title: 'Bench', description: 'A bench.', probability: 0.6 },
            { id: '2-1', thinkerId: 2, thinker: 'Ada Lovelace', title: 'List', description: 'A list.', probability: 0.05 },
        ],
        map: {
            themes: [{ name: 'Places', ids: ['1-1'] }, { name: null, ids: ['2-1'] }],
            scores: { '1-1': { feasibility: 9, novelty: 3, impact: 8 }, '2-1': { feasibility: 5, novelty: 7, impact: 6 } },
            synthesis: 'One thread.',
            developments: { '1-1': { first_step: 'Ask the council.', risk: 'Refusal.', test: 'A chair.' } },
        },
    }),
    row('critique', 'Is a four-day week worth it?', {
        proposer: 'Charles Darwin', critic: 'Karl Popper', sameLab: true, reason: 'converged',
        steps: [
            { seat: 1, done: false, review: '', answer: 'First answer.' },
            { seat: 2, done: false, review: 'It misses a case.', answer: 'Improved answer.' },
            { seat: 1, done: true, review: '', answer: '' },
        ],
    }),
    row('refine', 'How do I ask for a raise?', {
        name: 'Benjamin Franklin', reason: 'target_reached', target: 9, independent: true,
        rounds: [
            { round: 1, answer: 'First answer.', score: 6, degraded: false, flaws: [flaw('Misses a case.', 'MED')] },
            { round: 2, answer: 'Second answer.', score: null, degraded: true, flaws: [] },
            { round: 3, answer: 'Third answer.', score: 9, degraded: false, flaws: [flaw('A small gap.', 'LOW')] },
        ],
    }),
];
