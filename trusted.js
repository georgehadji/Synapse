// The only door for markup and for scripts loaded later. This page holds the person's API key, so the policy in vercel.json
// (require-trusted-types-for) makes the browser refuse a plain string wherever a string could run a script; a browser
// without Trusted Types runs the same rules, unenforced.
const trustedPolicies = globalThis.trustedTypes ?? { createPolicy: (name, rules) => rules };

const trusted = trustedPolicies.createPolicy('synnous', {
    // Takes a model's text, never markup: the renderer escapes all of it and writes the tags itself (change 81)
    createHTML: (text) => SynnousEngine.markdownToHtml(text),
    createScriptURL: (url) => {
        if (url !== CONFIG.CHART.src && url !== 'vendor/supabase.js') throw new TypeError('not one of our scripts: ' + url);
        return url;
    },
});

// The PDF window's page: takes the report's data, never markup; buildReportHtml() in pdf.js escapes every value.
const trustedReport = trustedPolicies.createPolicy('synnous-pdf', { createHTML: (_, report) => buildReportHtml(report, escapeHtml) });
