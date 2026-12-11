/* ============================================
   SYNAPSE pdf: exportToPDF() builds a standalone, print-ready HTML document of the verdict.
   A classic script: it shares the global scope with the other scripts (see index.html for the order).
   Inline styles only: visual changes to the verdict may need mirroring here.
   ============================================ */

function exportToPDF(event) {
    // Ensure verdict is rendered before printing
    if (!state.verdict && elements.verdictContent && !elements.verdictContent.querySelector('.verdict-text')) {
        showNotice(tr('notice_wait_verdict'));
        return;
    }
    
    try {
        // ============================================
        // CAPTURE CONTENT
        // ============================================
        
        // Get user query
        const userQuery = (state.question || '').replace(/---+/g, '');
        
        // Extract debate messages for structured PDF display
        const debateMessages = [];
        if (elements.arena) {
            const arenaMessages = elements.arena.querySelectorAll('.debate-message');
            
            for (const msg of arenaMessages) {
                let speaker = msg.querySelector('.debate-speaker')?.textContent || 'Unknown';
                const text = msg.querySelector('.debate-text')?.textContent || '';
                if (speaker && text) {
                    // Clean dashes from text
                    const cleanText = text.replace(/---+/g, '');
                    // Remove "(Round X)" from speaker name if present
                    const cleanSpeaker = speaker.replace(/\s*\((?:Round|Γύρος)\s+\d+\)/i, '').trim();
                    // Get era for this thinker
                    const era = getThinkerEra(cleanSpeaker, state.verdictLang);
                    // Format speaker with era for PDF
                    const speakerWithEra = era ? `${cleanSpeaker.toUpperCase()} (${era})` : cleanSpeaker.toUpperCase();
                    debateMessages.push({
                        speaker: speakerWithEra,
                        text: cleanText.trim()
                    });
                }
            }
        }
        
        // Get final verdict - explicit content capture
        let finalVerdict = '';
        if (state.verdict) {
            finalVerdict = state.verdict;
        } else if (elements.verdictContent) {
            const verdictDiv = elements.verdictContent.querySelector('.verdict-text');
            if (verdictDiv) {
                // Use innerText for better text extraction (strips HTML)
                finalVerdict = verdictDiv.innerText || verdictDiv.textContent || '';
            }
        }
        // Clean dashes and ensure we have content
        finalVerdict = (finalVerdict || '').replace(/---+/g, '').trim();
        
        if (!finalVerdict) {
            finalVerdict = trVerdict('pdf_no_verdict');
        }
        
        // ============================================
        // CREATE PRINT WINDOW
        // ============================================
        
        // Get chart image if available - will be converted to grayscale via CSS filter in PDF
        let chartImage = '';
        if (window.insightChartInstance && window.insightChartInstance.canvas) {
            try {
                // Get the canvas element directly
                const canvas = window.insightChartInstance.canvas;
                chartImage = canvas.toDataURL('image/png');
                } catch (e) {
                    // Fallback to Chart.js method
                    try {
                        chartImage = window.insightChartInstance.toBase64Image();
                    } catch (e2) {
                        // Chart export failed - continue without image
                    }
                }
        }
        
        // Embed logo SVG for PDF (base64 encoded)
        const logoSVG = `<svg class="logo-icon" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">
    <g transform="scale(1, -1) translate(0, -48)">
        <defs>
            <linearGradient id="synapseGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" style="stop-color:${cssVar('--accent')};stop-opacity:1" />
                <stop offset="100%" style="stop-color:${cssVar('--accent-secondary')};stop-opacity:1" />
            </linearGradient>
        </defs>
        <circle cx="12" cy="12" r="3" fill="url(#synapseGradient)"/>
        <circle cx="24" cy="8" r="2.5" fill="url(#synapseGradient)"/>
        <circle cx="36" cy="12" r="3" fill="url(#synapseGradient)"/>
        <circle cx="12" cy="24" r="2.5" fill="url(#synapseGradient)"/>
        <circle cx="24" cy="24" r="4" fill="url(#synapseGradient)"/>
        <circle cx="36" cy="24" r="2.5" fill="url(#synapseGradient)"/>
        <circle cx="12" cy="36" r="3" fill="url(#synapseGradient)"/>
        <circle cx="24" cy="40" r="2.5" fill="url(#synapseGradient)"/>
        <circle cx="36" cy="36" r="3" fill="url(#synapseGradient)"/>
        <path d="M 12 12 Q 18 8 24 8 Q 30 8 36 12" stroke="url(#synapseGradient)" stroke-width="2" fill="none" stroke-linecap="round"/>
        <path d="M 36 12 Q 30 18 24 24 Q 18 30 12 36" stroke="url(#synapseGradient)" stroke-width="2" fill="none" stroke-linecap="round"/>
        <path d="M 12 36 Q 18 40 24 40 Q 30 40 36 36" stroke="url(#synapseGradient)" stroke-width="2" fill="none" stroke-linecap="round"/>
    </g>
</svg>`;
        const logoBase64 = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(logoSVG)));
        
        const currentEra = !state.era ? '—'
            : state.era === FUTURE_ERA ? trVerdict('era_convergence') : getThinkerEra(state.era, state.verdictLang);
        
        // Generate session ID
        const sessionId = `SYN-${Date.now().toString(36).toUpperCase()}`;
        const currentDate = new Date().toLocaleDateString(state.verdictLang === 'GR' ? 'el-GR' : 'en-US', { 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
        
        const printWindow = window.open('', '_blank');
        
        if (!printWindow) {
            showNotice(tr('notice_allow_popups'));
            return;
        }
        
        printWindow.document.write(`
<!DOCTYPE html>
<html>
<head>
    <title>SYNAPSE Analysis Report</title>
    <style>
        @page {
            size: auto;
            margin: 20mm;
        }
        html, body {
            height: auto !important;
            overflow: visible !important;
            margin: 0 !important;
            padding: 0 !important;
        }
        * {
            page-break-inside: avoid;
        }
        html {
            display: block;
        }
        body { 
            font-family: 'Arial', sans-serif; 
            padding: 0; 
            margin: 0;
            color: #000; 
            line-height: 1.6;
            background: #ffffff;
            height: auto;
            overflow: visible;
            display: block;
        }
        .header-container,
        .content-wrapper,
        .section,
        .chart-section,
        .verdict-box,
        @media print {
            body { 
                margin: 0 !important; 
                padding: 0 !important; 
                height: auto !important;
                overflow: visible !important;
            }
            /* Hide browser-generated headers/footers via @page margins only */
            .section { 
                page-break-inside: avoid; 
                margin-bottom: 20px; 
            }
            h1, h2, h3 { 
                page-break-after: avoid; 
            }
            .debate-message-pdf {
                page-break-inside: avoid;
                break-inside: avoid;
            }
            .verdict-box {
                page-break-inside: avoid;
            }
        }
        .header-container {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            border-bottom: 2px solid #000;
            padding-bottom: 15px;
            margin-bottom: 30px;
        }
        .header-left {
            flex: 1;
            display: flex;
            align-items: center;
            gap: 15px;
        }
        .pdf-logo {
            max-height: 50px;
            height: auto;
            width: auto;
            margin: 0;
        }
        .header-right {
            text-align: right;
            font-size: 10pt;
            color: #666;
        }
        h1 { 
            color: #000; 
            margin: 0;
            font-size: 24pt;
            font-weight: bold;
        }
        .session-info {
            margin-top: 5px;
            font-size: 9pt;
        }
        .section { 
            margin-top: 25px;
            page-break-inside: avoid;
            break-inside: avoid;
        }
        .label { 
            font-weight: bold; 
            text-transform: uppercase; 
            font-size: 11pt; 
            color: #000;
            display: block;
            margin-bottom: 8px;
        }
        .content { 
            margin-top: 5px; 
            white-space: pre-wrap;
            color: #000;
            font-size: 10pt;
            line-height: 1.7;
        }
        .debate-message-pdf {
            margin-bottom: 20px;
            padding: 12px;
            border-left: 3px solid #000;
            background: #fafafa;
            page-break-inside: avoid;
            break-inside: avoid;
            -webkit-region-break-inside: avoid;
        }
        .debate-speaker-pdf {
            font-weight: bold;
            margin-bottom: 5px;
            font-size: 10pt;
        }
        .verdict-box { 
            background: #f4f4f4; 
            padding: 25px; 
            border: 2px solid #000; 
            margin-top: 30px;
            page-break-inside: avoid;
        }
        .verdict-text-pdf {
            font-family: 'Georgia', 'Times New Roman', serif;
            font-size: 11pt;
            line-height: 1.8;
            color: #000;
            white-space: pre-wrap;
        }
        .chart-section {
            margin: 30px 0;
            page-break-inside: avoid;
            text-align: center;
        }
        .chart-image {
            max-width: 100%;
            height: auto;
            margin: 15px 0;
            filter: grayscale(100%);
            -webkit-filter: grayscale(100%);
        }
        .dimension-legend-pdf {
            margin-top: 15px;
            font-size: 9pt;
            color: #666;
            text-align: left;
        }
        .legend-item-pdf {
            margin: 5px 0;
        }
        footer { 
            position: relative;
            margin-top: 50px; 
            font-size: 9pt; 
            text-align: center; 
            border-top: 1px solid #eee; 
            padding: 20px 0;
            color: #666;
            background: #ffffff;
            page-break-inside: avoid;
        }
        .content-wrapper {
            margin-bottom: 40px;
            padding-bottom: 20px;
        }
    </style>
</head>
<body>
    <div class="header-container">
        <div class="header-left">
            <img src="${logoBase64}" alt="SYNAPSE Logo" class="pdf-logo">
            <h1>SYNAPSE REPORT</h1>
        </div>
        <div class="header-right">
            <div>${currentDate}</div>
            <div class="session-info">Session: ${sessionId}</div>
            <div class="session-info" style="margin-top: 5px; font-family: 'Courier New', monospace;">${escapeHtml(trVerdict('era_label'))}: ${currentEra}</div>
        </div>
    </div>
    
    <div class="content-wrapper">
        <div class='section'>
            <span class='label'>${escapeHtml(trVerdict('pdf_challenge'))}</span>
            <div class='content'>${escapeHtml(userQuery)}</div>
        </div>
        
        ${chartImage ? `
        <div class="chart-section">
            <span class="label">${escapeHtml(trVerdict('dimensions_title'))}</span>
            <img src="${chartImage}" alt="Insight Chart" class="chart-image" style="max-width: 100%; height: auto; display: block; margin: 15px auto;" />
            ${state.verdictData ? `
            <div class="dimension-legend-pdf">
                ${SynapseEngine.DIMENSIONS.map(d => `<div class="legend-item-pdf"><strong>${escapeHtml(trVerdict('dim_' + d))} ${state.verdictData.dimensions[d].score}:</strong> ${escapeHtml(state.verdictData.dimensions[d].reason)}</div>`).join('')}
                <div class="legend-item-pdf"><strong>${escapeHtml(trVerdict('consensusLabel'))}:</strong> ${state.verdictData.agreement}%</div>
            </div>` : ''}
        </div>
        ` : ''}
        
        <div class='section'>
            <span class='label'>${escapeHtml(trVerdict('pdf_debate'))}</span>
            ${debateMessages.length > 0 ? debateMessages.map(msg => `
                <div class="debate-message-pdf">
                    <div class="debate-speaker-pdf">${escapeHtml(msg.speaker)}</div>
                    <div class="content">${escapeHtml(msg.text)}</div>
                </div>
            `).join('') : `<div class="content">${escapeHtml(trVerdict('pdf_no_debate'))}</div>`}
        </div>
        
        <div class='verdict-box'>
            <span class='label'>${escapeHtml(trVerdict('pdf_verdict'))}</span>
            <div class='verdict-text-pdf'>${escapeHtml(finalVerdict)}</div>
        </div>
        <p style="font-size: 9pt; color: #666; text-align: center; margin-top: 20px;">${escapeHtml(trVerdict('disclaimer_ai'))}</p>
    </div>
    
    <footer>
        <div style="margin-bottom: 10px; font-family: 'Courier New', monospace; font-size: 9pt; color: #666;">
            ${escapeHtml(trVerdict('era_label'))}: ${currentEra}
        </div>
        <div>© ${new Date().getFullYear()} <a href="https://www.linkedin.com/in/jorgis-chatzivantsidis-81a053110/" target="_blank" rel="noopener noreferrer" style="color: #666; text-decoration: none;">Georgios Chatzivantsidis</a> | SYNAPSE COUNCIL</div>
    </footer>
</body>
</html>
        `);
        
        printWindow.document.close();
        
        // Wait for document to fully render and logo image to load, then print
        const waitForLogoAndPrint = () => {
            const logoImg = printWindow.document.querySelector('.pdf-logo');
            if (logoImg) {
                if (logoImg.complete) {
                    // Image already loaded (base64 should be instant)
                    setTimeout(() => {
                        printWindow.print();
                    }, 500);
                } else {
                    // Wait for image to load
                    logoImg.onload = () => {
                        setTimeout(() => {
                            printWindow.print();
                        }, 500);
                    };
                    logoImg.onerror = () => {
                        // If image fails, print anyway after delay
                        setTimeout(() => {
                            printWindow.print();
                        }, 500);
                    };
                }
            } else {
                // No logo found, print anyway
                setTimeout(() => {
                    printWindow.print();
                }, 500);
            }
        };
        
        printWindow.document.addEventListener('DOMContentLoaded', waitForLogoAndPrint);
        
        // Fallback: if DOMContentLoaded already fired, check immediately
        if (printWindow.document.readyState === 'complete' || printWindow.document.readyState === 'interactive') {
            waitForLogoAndPrint();
        }
        
    } catch (error) {
        showNotice(tr('notice_print_failed'));
    }
}
