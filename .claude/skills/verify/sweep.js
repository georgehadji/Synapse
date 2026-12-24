// Runs in the page of a local server, never in Node (SKILL.md has the call). Every model call is answered by tests/mock-fetch.js.
// Each row: a mode, a mock scenario (listed at the top of mock-fetch.js) and the status the run must end with.
async function verifySweep(extra = []) {
    if (!['localhost', '127.0.0.1'].includes(location.hostname)) throw new Error('local server only');
    if (!window.__mock) (0, eval)(await (await fetch('tests/mock-fetch.js')).text());
    const box = document.getElementById('question-input'), send = document.getElementById('question-submit');
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    const until = async (test, ms = 8000) => { for (const end = Date.now() + ms; !test(); await sleep(50)) if (Date.now() > end) return false; return true; };
    const errors = [];
    const onError = e => errors.push(String(e.reason?.stack || e.message || e.reason));
    addEventListener('error', onError);
    addEventListener('unhandledrejection', onError);
    const home = async () => {
        resetApp(true);
        if (!await until(() => document.getElementById('question-phase').classList.contains('active') && !document.querySelector('.is-leaving'))) throw new Error('the question screen did not come back');
    };
    const start = async (mode, scenario, question) => {
        await home();
        __mock.mode = scenario;
        __mock.calls = []; // scenarios count calls: "the 1st verdict", "the 2nd critique"
        document.querySelector(`#mode-menu input[value="${mode}"]`).click();
        box.value = question;
        box.dispatchEvent(new Event('input', { bubbles: true }));
        const before = state.run.id;
        send.click();
        return before;
    };
    const ended = () => ['done', 'error'].includes(state.run.status);
    const results = [];
    const check = (name, pass, got) => results.push({ name, pass: Boolean(pass) && !errors.length, got, errors: errors.splice(0) });
    const shown = () => document.querySelector('.phase.active').innerText.trim();

    const rows = [
        ['critique', 'ok', 'done'], ['refine', 'ok', 'done'], ['brainstorm', 'ok', 'done'], ['debate', 'ok', 'done'],
        ['debate', 'juryfail', 'done'], ['debate', 'badverdictonce', 'done'], ['refine', 'badgrade', 'done'],
        ['refine', '401', 'error'], ['debate', 'network', 'error'], ...extra,
    ];
    const long = 'Should I move? '.repeat(400) + '<img src=x onerror=alert(1)>';
    try {
        for (const [mode, scenario, want] of rows) {
            await start(mode, scenario, 'Should I open a bakery?');
            const inTime = await until(ended);
            check(`${mode} / ${scenario}`, inTime && state.run.status === want && shown(), state.run.status);
        }
        await start('refine', 'ok', long);
        await until(ended);
        check('long question with markup', state.run.status === 'done' && !document.querySelector('.phase.active img[src="x"]'), state.run.status);

        const before = await start('refine', 'ok', 'Twice?');
        if (send.checkVisibility()) send.click(); // a person cannot press what has left the screen
        await until(ended);
        check('two presses start one run', state.run.id === before + 1, state.run.id - before);

        await start('debate', 'stall', 'Stop halfway?');
        await until(() => __mock.calls.length);
        await home();
        await sleep(500);
        check('leaving halfway stops the run', state.run.status === 'idle', state.run.status);

        const lang = currentLang;
        setLanguage(lang === 'GR' ? 'EN' : 'GR');
        await start('critique', 'ok', 'Να ανοίξω φούρνο;');
        await until(ended);
        check('the other language', state.run.status === 'done' && !/undefined|\[object/.test(shown()), state.run.status);
        await home();
        setLanguage(lang);
    } finally {
        removeEventListener('error', onError);
        removeEventListener('unhandledrejection', onError);
        __mock.mode = 'ok';
    }
    return { passed: results.filter(r => r.pass).length, of: results.length, failed: results.filter(r => !r.pass) };
}
