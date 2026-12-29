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

        // A question in one language under menus in the other: the requests, the result and the saved row have the question's (change 144)
        const lang = currentLang;
        const inGreek = () => __mock.calls.map(c => /in Greek \(/.test(JSON.stringify(c.body.messages)));
        for (const [asked, menus, question, more] of [['GR', 'EN', 'Να ανοίξω φούρνο;', 'Why is that so?'], ['EN', 'GR', 'Should I open a bakery?', 'Γιατί το λες αυτό;']]) {
            setLanguage(menus);
            for (const [mode, boxes] of [['critique', '#critique-result'], ['refine', '#refine-result'], ['brainstorm', '#idea-map'], ['debate', '#verdict-content, #jury-steps-body']]) {
                const inIts = () => [...document.querySelectorAll(boxes)].every(n => n.lang === langTag(asked) && /\p{Script=Greek}/u.test(n.textContent) === (asked === 'GR'));
                const chatLangs = () => [...document.getElementById('chat-log').children].map(n => n.lastChild.lang).join();
                await start(mode, 'ok', question);
                await until(ended);
                const wrong = inGreek().filter(greek => greek !== (asked === 'GR')).length;
                check(`${mode}: ${asked} question, ${menus} menus`, state.run.status === 'done' && !wrong && inIts() && !/undefined|\[object/.test(shown()), { wrong, status: state.run.status });
                document.getElementById('chat-input').value = more;
                document.getElementById('chat-form').requestSubmit();
                await until(() => state.chat.turns.length === 2);
                const both = `${langTag(menus)},${langTag(menus)}`;
                check(`${mode}: a chat message in the other language`, inGreek().at(-1) === (menus === 'GR') && chatLangs() === both, chatLangs());
                const row = SynnousEngine.packInquiry({ mode, question, chat: state.chat.turns, ...MODES[mode].saved() });
                await home();
                showSaved({ id: 'x', revision: 1 }, SynnousEngine.unpackInquiry({ ...row, id: 'x', revision: 1, created_at: new Date().toISOString() }));
                check(`${mode}: opened again`, row.lang === asked && inIts() && chatLangs() === both, `${row.lang} ${chatLangs()}`);
            }
        }
        await home();
        setLanguage(lang);
    } finally {
        removeEventListener('error', onError);
        removeEventListener('unhandledrejection', onError);
        __mock.mode = 'ok';
    }
    return { passed: results.filter(r => r.pass).length, of: results.length, failed: results.filter(r => !r.pass) };
}
