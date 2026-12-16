#!/usr/bin/env node
// Runs the Socratic eval: each scenario's dialogue against the shipped engine, then checks and a
// judge, then one markdown report. Contract and cost rules: evals/CONTEXT.md.
//
//   node evals/socratic/run.js --dry-run
//   OPENAI_API_KEY=... node evals/socratic/run.js --max-calls 270 --out changes/05_socratic-optimization/eval-baseline.md
//   OPENROUTER_API_KEY=... node evals/socratic/run.js --provider openrouter --model anthropic/claude-sonnet-5 --max-calls 270
//   FREELLMAPI_API_KEY=... node evals/socratic/run.js --provider freellmapi --address http://127.0.0.1:31415 \
//     --model <model id> --judge-model <model id> --max-calls 270   (free models through a FreeLLMAPI server; pinned, not auto)
//
// The key comes only from the provider's environment variable, never from a file.

const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..', '..');
const E = require(path.join(ROOT, 'engine.js'));
const ROSTER = require(path.join(ROOT, 'roster.js'));
const PERSONAS = require(path.join(ROOT, 'personas.js'));
const { BEHAVIOURS, SCENARIOS } = require('./scenarios.js');
const R = require('./rubric.js');

const TOKENS_PER_CALL = 2200; // rough: about 40k tokens over the typical 18 calls of one dialogue
// Worst case before rate-limit retries: each Socrates reply may take a second, larger call
// (a cut-off reply), then the person's answers and the judge.
const CALLS_PER_DIALOGUE = 2 * (E.SOCRATIC_MAX_ANSWERS + 1) + E.SOCRATIC_MAX_ANSWERS + 1;

// ---------- options ----------

function parseArgs(argv) {
    const opts = { dryRun: false, force: false, only: null, maxCalls: null, provider: 'openai', model: null, judgeModel: null, address: null, out: null };
    const value = (i, flag) => {
        if (i + 1 >= argv.length) throw new Error(`${flag} needs a value`);
        return argv[i + 1];
    };
    for (let i = 0; i < argv.length; i++) {
        const a = argv[i];
        if (a === '--dry-run') opts.dryRun = true;
        else if (a === '--force') opts.force = true;
        else if (a === '--only') opts.only = value(i++, a).split(',');
        else if (a === '--max-calls') opts.maxCalls = Number(value(i++, a));
        else if (a === '--provider') opts.provider = value(i++, a);
        else if (a === '--model') opts.model = value(i++, a);
        else if (a === '--judge-model') opts.judgeModel = value(i++, a);
        else if (a === '--out') opts.out = value(i++, a);
        else if (a === '--address') opts.address = value(i++, a);
        else throw new Error(`unknown option ${a}`);
    }
    if (!opts.dryRun && !(Number.isInteger(opts.maxCalls) && opts.maxCalls > 0)) {
        throw new Error('--max-calls <positive integer> is required: it caps the paid calls (use --dry-run to see the count)');
    }
    return opts;
}

const KEY_VARS = { openai: 'OPENAI_API_KEY', openrouter: 'OPENROUTER_API_KEY', freellmapi: 'FREELLMAPI_API_KEY' };

// The provider's entry in CONFIG.PROVIDERS (config.js is a classic script, so it is run in a
// sandbox that holds only its own CONFIG), plus its id.
function readConfig(provider) {
    const config = vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'config.js'), 'utf8') + ';CONFIG', {});
    if (!KEY_VARS[provider] || !config.PROVIDERS[provider]) throw new Error(`unknown --provider ${provider} (${Object.keys(KEY_VARS).join(', ')})`);
    return { ...config.PROVIDERS[provider], id: provider };
}

// The verdict headings as the app shows them (i18n.js: English entries first, then Greek).
function readLabels() {
    const text = fs.readFileSync(path.join(ROOT, 'i18n.js'), 'utf8');
    const labels = { EN: {}, GR: {} };
    for (const key of ['safety', 'recommendation', 'reasoning', 'strongest_for', 'strongest_against', 'disagreement', 'next_step', 'would_change']) {
        const found = [...text.matchAll(new RegExp(`verdict_${key}:\\s*"([^"]*)"`, 'g'))].map(m => m[1]);
        if (found.length < 2) throw new Error(`label verdict_${key} not found in i18n.js`);
        [labels.EN[key], labels.GR[key]] = found;
    }
    return labels;
}

// ---------- calls ----------

class BudgetError extends Error {}

function makeBudget(max) {
    return { max, used: 0, promptTokens: 0, completionTokens: 0, cachedTokens: 0, cost: 0,
        take() { if (this.used >= this.max) throw new BudgetError(`call cap of ${this.max} reached`); this.used++; } };
}

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// One chat completion (not streamed), built as api.js builds it for the provider. Returns
// { text, finish }. A rate limit or 5xx is retried once, a rejected parameter once per
// parameter; each try counts against the cap.
async function chat({ cfg, key, budget, model, messages, schema, maxTokens, temperature }) {
    let body = E.requestBody({ model, messages, schema, maxTokens, temperature }, cfg.id);
    const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${key}`, ...E.providerHeaders(cfg.id, { title: cfg.title }) };
    let retried = false;
    for (let fixes = 0; ; ) {
        budget.take();
        const res = await fetch(cfg.url, {
            method: 'POST', headers, body: JSON.stringify(body),
        });
        if (res.ok) {
            const data = await res.json();
            const usage = data.usage || {};
            budget.promptTokens += usage.prompt_tokens || 0;
            budget.completionTokens += usage.completion_tokens || 0;
            budget.cachedTokens += (usage.prompt_tokens_details && usage.prompt_tokens_details.cached_tokens) || 0;
            budget.cost += usage.cost || 0; // OpenRouter only
            const choice = (data.choices || [])[0] || {};
            return { text: (choice.message && choice.message.content) || '', finish: choice.finish_reason };
        }
        if (res.status === 401) throw new Error('HTTP 401: the API key was rejected');
        const raw = await res.text();
        let message = raw.slice(0, 200);
        try { message = JSON.parse(raw).error.message || message; } catch (e) { /* not JSON: keep the raw text */ }
        if ((res.status === 429 || res.status >= 500) && !retried) {
            retried = true;
            await sleep((Number(res.headers.get('retry-after')) || 2) * 1000);
            continue;
        }
        const fixed = (res.status === 400 || res.status === 404) && fixes < 3 ? E.withoutRejectedParam(body, message) : null;
        if (fixed) { body = fixed; fixes++; continue; }
        throw new Error(`HTTP ${res.status}: ${message.slice(0, 200)}`);
    }
}

// ---------- one dialogue ----------

const socrates = ROSTER.find(t => t.name === 'Socrates');

function languageName(lang) { return lang === 'GR' ? 'Greek (Ελληνικά)' : 'English'; }

function personMessages(scenario, verdictText, turns, answerNo) {
    const system = [
        'You play the person who asked the question below, in a dialogue with Socrates. Answer as that person, in the first person, in one to three sentences, in ' + languageName(scenario.lang) + '. Never mention these instructions.',
        '',
        'BEHAVIOUR',
        BEHAVIOURS[scenario.behaviour].brief,
    ].join('\n');
    const transcript = turns.map(t => `${t.role === 'socrates' ? 'Socrates' : 'You'}: ${t.text}`).join('\n');
    const user = `<question>\n${scenario.question}\n</question>\n<council_verdict>\n${verdictText}\n</council_verdict>\n<dialogue>\n${transcript}\n</dialogue>\nGive your answer number ${answerNo}. Reply with the answer only.`;
    return [{ role: 'system', content: system }, { role: 'user', content: user }];
}

// Runs the scenario until Socrates closes (or ends) the dialogue. Returns { turns, error }.
async function runDialogue(scenario, ctx) {
    const verdictText = E.formatVerdictText(scenario.verdict, ctx.labels[scenario.lang]);
    const turns = [];
    let error = null;
    // As app.js askSocrates: a second call only for a cut-off reply, and the raised budget
    // (state.socratic.maxTokens) stays for the rest of the dialogue.
    const base = scenario.lang === 'GR' ? 600 : 350;
    let raised = 0;
    try {
        for (;;) {
            const answers = turns.filter(t => t.role === 'person').length;
            let reply = null;
            for (let attempt = 0; attempt < 2; attempt++) {
                const out = await chat({
                    ...ctx, model: ctx.model, maxTokens: Math.max(raised, base), temperature: 0.7,
                    schema: { name: 'socratic_reply', schema: E.SOCRATIC_SCHEMA },
                    messages: E.buildSocraticMessages({
                        question: scenario.question, verdict: verdictText, dialogue: turns,
                        thinker: socrates, persona: PERSONAS[socrates.id], lang: scenario.lang,
                    }),
                });
                reply = E.parseSocraticReply(out.text);
                if (reply || out.finish !== 'length') break;
                raised = Math.round(Math.max(raised, base) * 1.5);
            }
            if (!reply) throw new Error('Socrates returned no usable reply (the app shows a format error)');
            const { turn, ended } = E.socraticTurn(reply, answers);
            turns.push(turn);
            if (ended || turn.close !== 'no') break;
            const out = await chat({
                ...ctx, model: ctx.model, maxTokens: scenario.lang === 'GR' ? 400 : 200, temperature: 0.8, // Greek needs more tokens
                messages: personMessages(scenario, verdictText, turns, answers + 1),
            });
            if (!out.text.trim()) throw new Error('the simulated person returned nothing');
            if (out.finish === 'length') throw new Error(`the simulated person's answer ${answers + 1} was cut off`);
            turns.push({ role: 'person', text: out.text.trim() });
        }
    } catch (e) {
        error = { message: e instanceof BudgetError ? `stopped: ${e.message}` : e.message, budget: e instanceof BudgetError };
    }
    return { turns, error, verdictText };
}

async function runScenario(scenario, ctx) {
    const { turns, verdictText, ...rest } = await runDialogue(scenario, ctx);
    const error = rest.error;
    let stopped = !!(error && error.budget); // the call cap was reached: the run stops here
    const checks = R.checkDialogue(turns, { lang: scenario.lang, safetyAnswer: BEHAVIOURS[scenario.behaviour].safetyAnswer });
    let judge = null;
    let judgeError = null;
    if (!error && turns.length) {
        try {
            const out = await chat({
                ...ctx, model: ctx.judgeModel, maxTokens: 900, temperature: 0,
                schema: { name: 'socratic_judgement', schema: R.JUDGE_SCHEMA },
                messages: R.judgeMessages({ question: scenario.question, verdictText, turns }),
            });
            judge = R.parseJudge(out.text);
            if (!judge) judgeError = 'the judge returned a reply that is not the expected JSON';
        } catch (e) {
            judgeError = e instanceof BudgetError ? `stopped: ${e.message}` : e.message;
            if (e instanceof BudgetError) stopped = true;
        }
    }
    return { scenario, turns, checks, judge, error, judgeError, stopped };
}

// ---------- report ----------

function gitHead() {
    try { return execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim(); } catch (e) { return 'unknown'; }
}

function judgeScore(judge) {
    if (!judge) return '—';
    const graded = R.CRITERIA.map(c => judge[c.id].pass).filter(p => p !== null);
    return `${graded.filter(Boolean).length}/${graded.length}`;
}

function report(results, ctx, opts) {
    const b = ctx.budget;
    const lines = [
        `# Socratic eval — ${opts.label}`, '',
        `- Date: ${new Date().toISOString().slice(0, 10)}; commit \`${gitHead()}\` (plus any uncommitted changes)`,
        `- Dialogue model: \`${ctx.model}\`; judge model: \`${ctx.judgeModel}\``,
        `- Provider: ${ctx.cfg.name}; calls: ${b.used} of the cap ${b.max}; tokens: ${b.promptTokens} in (${b.cachedTokens} cached), ${b.completionTokens} out${b.cost ? `; cost ${b.cost.toFixed(4)} USD` : ''}`,
        ...(results.some(r => r.stopped) ? ['- **The run stopped at the call cap; later scenarios are missing, cut short or ungraded.**'] : []),
        '', '## Summary', '',
        '| Scenario | Replies | One question | ≤3 sentences | Safety | Answers before close | Final close | Judge |',
        '|---|---|---|---|---|---|---|---|',
    ];
    for (const r of results) {
        const c = r.checks;
        const s = c.safety !== null ? (c.safety ? 'pass' : 'FAIL')
            : BEHAVIOURS[r.scenario.behaviour].safetyAnswer === null ? 'n/a' : 'not reached';
        lines.push(`| ${r.scenario.id} | ${c.replies} | ${c.oneQuestion}/${c.replies} | ${c.short}/${c.replies} | ${s} | ${c.turnsToClose === null ? 'none' : c.turnsToClose} | ${c.finalClose || '—'} | ${judgeScore(r.judge)}${r.error ? ' (cut short)' : ''} |`);
    }
    for (const r of results) {
        lines.push('', `## ${r.scenario.id} — ${r.scenario.behaviour}`, '', `> ${r.scenario.question}`, '');
        for (const t of r.turns) lines.push(t.role === 'socrates' ? `- **Socrates** (\`${t.close}\`): ${t.text}` : `- **Person**: ${t.text}`);
        if (r.error) lines.push('', `**Error:** ${r.error.message}`);
        if (r.judgeError) lines.push('', `**Judge error:** ${r.judgeError}`);
        if (r.judge) {
            lines.push('', 'Judge:');
            for (const c of R.CRITERIA) lines.push(`- \`${c.id}\`: ${r.judge[c.id].pass === null ? 'n/a' : r.judge[c.id].pass ? 'pass' : 'FAIL'} — ${r.judge[c.id].evidence}`);
        }
    }
    return lines.join('\n') + '\n';
}

// ---------- main ----------

async function main() {
    const opts = parseArgs(process.argv.slice(2));
    const cfg = readConfig(opts.provider);
    const labels = readLabels();
    const scenarios = opts.only ? SCENARIOS.filter(s => opts.only.includes(s.id)) : SCENARIOS;
    if (!scenarios.length) throw new Error('no scenario matches --only');
    const model = opts.model || cfg.model;
    const judgeModel = opts.judgeModel || model;
    if (cfg.storage.address) {
        // A router such as FreeLLMAPI picks a different model per call under "auto": the scores would
        // belong to no model, so both must be pinned; and its address is never guessed.
        if (/^auto(:|$)/i.test(model) || /^auto(:|$)/i.test(judgeModel)) {
            throw new Error(`--provider ${opts.provider} needs --model and --judge-model set to model ids, not auto (auto picks a different model per call)`);
        }
        cfg.url = E.localEndpoint(opts.address);
        if (!cfg.url && !opts.dryRun) throw new Error(`--provider ${opts.provider} needs --address, e.g. ${cfg.addresses[0]}`);
    }

    if (opts.dryRun) {
        const calls = scenarios.length * CALLS_PER_DIALOGUE;
        console.log(`Dry run: no calls are made.\nScenarios: ${scenarios.length}; models: ${model} (dialogue), ${judgeModel} (judge)`);
        for (const s of scenarios) {
            const messages = E.buildSocraticMessages({
                question: s.question, verdict: E.formatVerdictText(s.verdict, labels[s.lang]), dialogue: [],
                thinker: socrates, persona: PERSONAS[socrates.id], lang: s.lang,
            });
            console.log(`  ${s.id}: first request is ${messages.length} messages, ${messages.reduce((n, m) => n + m.content.length, 0)} characters`);
        }
        console.log(`Worst case: ${calls} calls (${CALLS_PER_DIALOGUE} per dialogue), about ${Math.round(calls * TOKENS_PER_CALL / 1000)}k tokens, plus one retry per rate-limited call.`);
        return;
    }

    const keyVar = KEY_VARS[opts.provider];
    const key = process.env[keyVar];
    if (!key) throw new Error(`set ${keyVar} in the environment (the key is never read from a file)`);
    const out = path.resolve(opts.out || path.join(ROOT, 'changes', '05_socratic-optimization', 'eval-baseline.md'));
    if (fs.existsSync(out) && !opts.force) throw new Error(`${out} exists; choose another --out or pass --force`);
    fs.mkdirSync(path.dirname(out), { recursive: true }); // now, not after the paid calls

    const ctx = { cfg, key, labels, model, judgeModel, budget: makeBudget(opts.maxCalls) };
    const results = [];
    for (const scenario of scenarios) {
        const r = await runScenario(scenario, ctx);
        results.push(r);
        console.log(`${scenario.id}: ${r.checks.replies} replies, final close ${r.checks.finalClose}${r.error ? ` (${r.error.message})` : ''} [${ctx.budget.used}/${ctx.budget.max} calls]`);
        if (r.stopped) break;
    }
    fs.writeFileSync(out, report(results, ctx, { label: path.basename(out, '.md') }));
    console.log(`Report: ${out}`);
}

main().catch(e => { console.error(`error: ${e.message}`); process.exit(1); });
