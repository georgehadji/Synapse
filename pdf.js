/* ============================================
   SYNAPSE pdf: exportToPDF() builds a standalone, print-ready HTML document of the verdict
   (changes/80_pdf-redesign). A classic script: it shares the global scope with the other scripts
   (see index.html for the order). buildReportHtml() is pure, so the tests can `require` it.
   Inline styles only: visual changes to the verdict may need mirroring here.
   ============================================ */

// The report as one HTML string. `d`: { lang, title, question, date, sessionId, era, logoUrl, year, labels, verdict,
// fallbackText, dimensions: [{ name, score, reason }], agreement, jury: [{ speaker, text }], notes, sources, evidence,
// credit: { text, name, url }, disclaimer } (see exportToPDF). `escape` escapes text for HTML; every value goes through it.
function buildReportHtml(d, escape) {
    const esc = (x) => escape(String(x ?? '')); // scores and the year are numbers
    const L = d.labels;
    const para = (text) => `<p>${esc(text)}</p>`;
    const term = (label, text, cls = '') => `<section class="term ${cls}"><h2>${esc(label)}</h2>${para(text)}</section>`;
    const v = d.verdict;
    const percent = (n) => Math.min(100, Math.max(0, Number(n) || 0));
    const bar = (label, value, text, shown) => `<div class="dim"><div class="dim-row"><span class="dim-name">${esc(label)}</span><span class="dim-score">${esc(shown)}</span>`
        + `<span class="dim-bar"><span class="dim-fill" style="width:${percent(value)}%"></span></span></div>${text ? `<p class="dim-reason">${esc(text)}</p>` : ''}</div>`;

    const answer = v
        ? [v.safety_note ? `<p class="safety"><strong>${esc(L.safety)}.</strong> ${esc(v.safety_note)}</p>` : '',
            `<section class="recommendation"><h2>${esc(L.recommendation)}</h2>${para(v.recommendation)}</section>`,
            d.notes.map(n => `<p class="evidence-alert">${esc(n)}</p>`).join(''),
            term(L.reasoning, v.reasoning),
            term(L.strongest_for, `${v.strongest_for.thinker}: ${v.strongest_for.point}`),
            term(L.strongest_against, `${v.strongest_against.thinker}: ${v.strongest_against.point}`),
            term(L.disagreement, v.disagreement),
            term(L.next_step, v.next_step),
            term(L.would_change, v.would_change)].join('')
        : `<p class="muted">${esc(L.fallback)}</p><p class="raw">${esc(d.fallbackText)}</p>${d.notes.map(n => `<p class="evidence-alert">${esc(n)}</p>`).join('')}`;

    const dimensions = v
        ? `<section class="block"><h2 class="block-title">${esc(L.dimensions)}</h2>`
            + d.dimensions.map(x => bar(x.name, x.score, x.reason, x.score)).join('')
            + bar(L.agreement, v.agreement, '', `${v.agreement}%`) + '</section>'
        : '';

    const jury = `<section class="block"><h2 class="block-title">${esc(L.jury)}</h2>`
        + (d.jury.length ? d.jury.map(m => `<article class="proposal"><h3>${esc(m.speaker)}</h3><p>${esc(m.text)}</p></article>`).join('') : `<p class="muted">${esc(L.noJury)}</p>`)
        + '</section>';

    const evidence = d.evidence
        ? `<section class="block evidence"><h2 class="block-title">${esc(d.evidence.title)}</h2>`
            + d.evidence.lines.map(para).join('')
            + (d.sources.length ? `<ul class="sources">${d.sources.map(s => `<li>${esc(s.id)} ${esc(s.title)}${s.url ? ` <a href="${esc(s.url)}">${esc(s.url)}</a>` : ''}</li>`).join('')}</ul>` : '')
            + '</section>'
        : '';

    return `<!DOCTYPE html>
<html lang="${d.lang === 'GR' ? 'el' : 'en'}">
<head>
<meta charset="utf-8">
<title>${esc(d.title)}</title>
<style>
    @page { size: A4; margin: 25mm 25mm 28mm; }
    * { box-sizing: border-box; }
    html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    body {
        margin: 0;
        font: 10.5pt/1.5 system-ui, 'Segoe UI', 'Helvetica Neue', Arial, sans-serif;
        color: #111;
        hyphens: auto;
        orphans: 3;
        widows: 3;
        text-align: left;
        padding-left: 15pt; /* room for the recommendation's rule to hang in */
    }
    p { margin: 0 0 8pt; white-space: pre-wrap; }
    h1, h2, h3 { margin: 0; font-weight: 600; break-after: avoid; }
    .masthead { display: flex; align-items: center; gap: 10pt; margin-bottom: 22pt; color: #555; font-size: 8.4pt; }
    .masthead img { height: 22pt; width: auto; }
    .masthead strong { color: #111; font-size: 10.5pt; }
    .masthead .meta { margin-left: auto; text-align: right; line-height: 1.4; }
    h1 { font-size: 20.5pt; line-height: 1.25; margin-bottom: 20pt; }
    h2 { font-size: 8.4pt; color: #555; margin: 14pt 0 3pt; }
    .recommendation { margin: 0 0 6pt -15pt; padding-left: 12pt; border-left: 3pt solid #111; break-inside: avoid; }
    .recommendation h2 { margin-top: 0; }
    .recommendation p { font-size: 13pt; line-height: 1.4; font-weight: 600; margin-bottom: 0; }
    .safety { font-weight: 400; margin-bottom: 14pt; }
    .evidence-alert { margin: 8pt 0 0; font-weight: 600; break-inside: avoid; }
    .term { break-inside: avoid; }
    .block { margin-top: 26pt; }
    .evidence { break-inside: avoid; }
    .block-title { font-size: 13pt; color: #111; margin: 0 0 8pt; }
    .dim { margin-bottom: 8pt; break-inside: avoid; }
    .dim-row { display: grid; grid-template-columns: 11.5em 2.6em 1fr; align-items: center; gap: 6pt; }
    .dim-name { font-weight: 600; }
    .dim-score { color: #555; font-variant-numeric: tabular-nums; }
    .dim-bar { display: block; height: 4pt; background: #ddd; }
    .dim-fill { display: block; height: 100%; background: #111; }
    .dim-reason { margin: 2pt 0 0 calc(11.5em + 2.6em + 12pt); color: #555; font-size: 9pt; }
    .proposal { margin-bottom: 12pt; }
    .proposal h3 { font-size: 10.5pt; margin-bottom: 2pt; }
    .sources { margin: 0 0 8pt; padding-left: 14pt; }
    .sources li { margin-bottom: 3pt; overflow-wrap: anywhere; }
    a { color: #111; }
    .muted, .raw { color: #555; }
    .raw { color: #111; }
    .fine { margin-top: 28pt; color: #555; font-size: 8.4pt; }
    .fine p { margin-bottom: 3pt; }
    .fine a { color: #555; text-decoration: none; }
</style>
</head>
<body>
    <header class="masthead">
        <img src="${esc(d.logoUrl)}" alt="">
        <strong>SYNAPSE</strong>
        <div class="meta"><div>${esc(d.date)}</div><div>${esc(d.sessionId)}${d.era ? ` · ${esc(L.era)}: ${esc(d.era)}` : ''}</div></div>
    </header>
    <h1>${esc(d.question)}</h1>
    <main>
        ${answer}
        ${dimensions}
        ${jury}
        ${evidence}
    </main>
    <footer class="fine">
        <p>${esc(d.disclaimer)}</p>
        <p>© ${esc(d.year)} ${esc(d.credit.text)} <a href="${esc(d.credit.url)}">${esc(d.credit.name)}</a></p>
    </footer>
</body>
</html>`;
}

function exportToPDF(event) {
    // Ensure verdict is rendered before printing
    if (!state.verdict) {
        showNotice(tr('notice_wait_verdict'));
        return;
    }

    try {
        const lang = state.verdictLang;
        const t = (key) => trVerdict(key);
        const jury = state.jury;

        // The jury's proposals in ranked order, each juror with its year and weighted score (changes/62_jury)
        const juryRows = (jury ? jury.ranking : []).map(({ letter, score }) => {
            const p = jury.proposals.find(x => x.letter === letter);
            const era = getThinkerEra(p.name, lang);
            const name = era ? `${p.name} (${era})` : p.name;
            return { speaker: score === null ? name : `${name}: ${juryScoreText(score, lang)}/10`, text: p.answer.trim() };
        });

        // What the excerpts say (change 79), from the jury as the verdict screen reads it (renderEvidence)
        const a = jury ? SynapseEngine.answerability(jury) : { hasSources: false, judged: false, contradicted: [], gaps: [] };
        const notes = a.contradicted.map(k => t('jury_src_headline').replace('{claim}', () => k.claim));
        const lines = [];
        if (!a.hasSources) lines.push(t('jury_src_none'));
        else {
            if (!a.judged) lines.push(t('jury_src_unjudged'));
            if (a.gaps.length) lines.push(t('jury_src_gaps').replace('{list}', () => a.gaps.map(k => k.claim).join('; ')));
            lines.push(t('jury_src_note'));
        }

        const verdict = state.verdictData;
        const html = buildReportHtml({
            lang,
            title: `${(state.question || 'Synapse').slice(0, 70)} – Synapse`,
            question: state.question || '',
            date: new Date().toLocaleDateString(lang === 'GR' ? 'el-GR' : 'en-US', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' }),
            sessionId: `SYN-${Date.now().toString(36).toUpperCase()}`,
            era: state.era === FUTURE_ERA ? t('era_convergence') : '',
            logoUrl: new URL('logo.svg', location.href).href, // logo.svg is the only copy of the logo; the print step waits for it
            year: new Date().getFullYear(),
            labels: { ...verdictLabels(), era: t('era_label'), dimensions: t('dimensions_title'), agreement: t('consensusLabel'), jury: t('pdf_jury').replace(/:$/, ''), noJury: t('pdf_no_jury'),
                fallback: t('verdict_fallback_note') },
            verdict,
            fallbackText: state.verdict.trim() || t('pdf_no_verdict'),
            dimensions: verdict ? SynapseEngine.DIMENSIONS.map(k => ({ name: t('dim_' + k), score: verdict.dimensions[k].score, reason: verdict.dimensions[k].reason })) : [],
            jury: juryRows,
            notes,
            sources: a.hasSources ? jury.sources : [],
            evidence: { title: t('jury_src_list'), lines },
            credit: { text: tr('footer_credit'), name: CONFIG.CREDIT.name, url: CONFIG.CREDIT.url },
            disclaimer: t('disclaimer_ai'),
        }, escapeHtml);

        const printWindow = window.open('', '_blank');
        if (!printWindow) {
            showNotice(tr('notice_allow_popups'));
            return;
        }
        printWindow.document.write(html);
        printWindow.document.close();

        // Print once the document has rendered and the logo has loaded (or failed to).
        const print = () => setTimeout(() => printWindow.print(), 500);
        const waitForLogoAndPrint = () => {
            const logoImg = printWindow.document.querySelector('.masthead img');
            if (!logoImg || logoImg.complete) print();
            else logoImg.onload = logoImg.onerror = print;
        };

        // Exactly one of the two, or the dialog can open twice.
        if (printWindow.document.readyState === 'loading') {
            printWindow.document.addEventListener('DOMContentLoaded', waitForLogoAndPrint, { once: true });
        } else {
            waitForLogoAndPrint();
        }
    } catch (error) {
        showNotice(tr('notice_print_failed'));
    }
}

if (typeof module !== 'undefined') module.exports = { buildReportHtml };
