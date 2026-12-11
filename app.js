/* ============================================
   SYNAPSE - First Principles Thinking Engine
   ============================================ */

// ============================================
// Configuration
// ============================================

const CONFIG = {
    // API Key: Set this manually, or pass via URL parameter (?api_key=YOUR_KEY)
    // For production, consider using a backend proxy to keep keys secure
    API_KEY: '', 
    API_URL: 'https://api.openai.com/v1/chat/completions',
    MODEL: 'gpt-6.1-terra', // default; Settings can override it (localStorage['synapse_model'])
    MIN_THINKERS: 3,
    MAX_THINKERS: 5,
    TYPEWRITER_DELAY: 20, // milliseconds per character
};

// ============================================
// Translations (Greek/English)
// ============================================

const translations = {
    EN: {
        placeholder: "Describe your dilemma or strategic challenge...",
        magic_button: "Magic Start",
        analyze_button: "Analyze",
        about_title: "ABOUT SYNAPSE",
        mission_title: "MISSION",
        mission_text: "To accelerate human decision-making by synthesizing classical wisdom with modern strategic thought.",
        process_title: "THE PROCESS",
        process_text: "1. Input Dilemma. 2. Select Council. 3. Synthesize Verdict.",
        settings_title: "API SETTINGS",
        save_key: "Save Key",
        clear_key: "Clear",
        key_status: "Status",
        new_inquiry: "New Inquiry",
        export_pdf: "Export PDF",
        final_verdict: "Final Verdict",
        questionLabel: "Enter Your Question",
        questionSubmit: "Proceed to Council Selection",
        selectionTitle: "Assemble a council of 3⁠–⁠5 thinkers to begin the simulation",
        notice_wait_verdict: "Please wait for the final verdict before printing.",
        confirm_leave_debate: "Are you sure you want to go back? The current debate will be lost.",
        confirm_clear_key: "Are you sure you want to clear your API key?",
        status_linked: "Linked",
        status_not_linked: "Not Linked",
        cleared: "Cleared!",
        copy_failed: "Couldn't copy. Select the text and copy it by hand.",
        pdf_challenge: "The Challenge:",
        pdf_debate: "The Debate:",
        pdf_verdict: "The Final Verdict:",
        pdf_no_debate: "No debate content available.",
        pdf_no_verdict: "Verdict not available.",
        notice_allow_popups: "Allow pop-ups to print the document.",
        notice_print_failed: "Couldn't create the print document. Please try again.",
        notice_invalid_key: "Please enter a valid API key.",
        notice_save_failed: "Couldn't save the API key. Please try again.",
        notice_clear_failed: "Couldn't clear the API key. Please try again.",
        error_label: "Error",
        error_no_key: "Add your OpenAI API key in Settings to begin.",
        error_invalid_key: "OpenAI rejected the API key. Check it in Settings.",
        error_quota: "Your OpenAI account is out of credit. Check your plan and billing.",
        error_rate_limit: "Too many requests. Wait a moment and try again.",
        error_model_unavailable: "The selected model isn't available for this API key.",
        error_server: "OpenAI had a server problem. Please try again.",
        error_network: "Couldn't reach OpenAI. Check your connection and try again.",
        error_truncated: "The reply was cut off at the length limit.",
        error_format: "The reply wasn't in the expected format. Please try again.",
        error_unknown: "The request failed.",
        status_debating: "Council is debating...",
        status_speaking: "Speaking",
        round_label: "Round",
        progress_label: "DEBATE PROGRESS",
        verdict_safety: "Please note",
        verdict_recommendation: "Recommendation",
        verdict_reasoning: "Why",
        verdict_strongest_for: "Strongest case for",
        verdict_strongest_against: "Strongest case against",
        verdict_disagreement: "Where the council split",
        verdict_next_step: "Next step",
        verdict_would_change: "What would change this",
        verdict_fallback_note: "The verdict came back in an unexpected format, so it is shown as written, without scores.",
        dim_logic: "Logic",
        dim_ethics: "Ethics",
        dim_empathy: "Empathy",
        dim_action: "Action",
        disclaimer_ai: "AI interpretation of each thinker's ideas. These are not their real statements.",
        copy: "Copy",
        copied: "Copied!",
        status_complete: "Debate complete",
        
        preset_disruptor: "Disruptor Mode",
        preset_wisdom: "Wisdom Mode",
        preset_logic: "Logic Mode",
        back_button: "Back",
        arena_title: "The Arena",
        consensusLabel: "Council agreement",
        dimensions_title: "Analytical Dimensions",
        change_council: "Change Council",
        status_initializing: "Initializing debate...",
        status_verdict: "Generating verdict...",
        pause: "Pause",
        resume: "Resume",
        apiKeyLabel: "OpenAI API Key",
        model_label: "Model",
        model_note: "Leave empty to use the default model.",
        notice_invalid_model: "Enter a model id such as gpt-6.1-terra.",
        notice_model_save_failed: "Couldn't save the model. Please try again.",
        notice_setting_save_failed: "Couldn't save the setting. Please try again.",
        deeper_label: "Deeper debate",
        deeper_note: "Each thinker answers the debate so far in a separate request. Slower, and uses about 3 to 5 times the tokens.",
        settingsNote: "Your key is stored locally on your device and never touches our servers.",
        privacyTooltip: "Your key is stored locally in your browser (LocalStorage). It never touches our servers and is used only to communicate directly with OpenAI/Anthropic."
    },
    GR: {
        placeholder: "Περιγράψτε το δίλημμα ή τη στρατηγική σας πρόκληση...",
        magic_button: "ΑΥΤΟΜΑΤΗ ΕΠΙΛΟΓΗ",
        analyze_button: "ΑΝΑΛΥΣΗ",
        about_title: "ΣΧΕΤΙΚΑ ΜΕ ΤΟ SYNAPSE",
        mission_title: "ΑΠΟΣΤΟΛΗ",
        mission_text: "Η ΕΠΙΤΑΧΥΝΣΗ ΤΗΣ ΑΝΘΡΩΠΙΝΗΣ ΛΗΨΗΣ ΑΠΟΦΑΣΕΩΝ ΜΕΣΩ ΤΗΣ ΣΥΝΘΕΣΗΣ ΤΗΣ ΚΛΑΣΙΚΗΣ ΣΟΦΙΑΣ ΜΕ ΤΗ ΣΥΓΧΡΟΝΗ ΣΤΡΑΤΗΓΙΚΗ ΣΚΕΨΗ.",
        process_title: "Η ΔΙΑΔΙΚΑΣΙΑ",
        process_text: "1. ΕΙΣΑΓΩΓΗ ΔΙΛΗΜΜΑΤΟΣ. 2. ΕΠΙΛΟΓΗ ΣΥΜΒΟΥΛΙΟΥ. 3. ΣΥΝΘΕΣΗ ΕΤΥΜΗΓΟΡΙΑΣ.",
        settings_title: "ΡΥΘΜΙΣΕΙΣ API",
        save_key: "ΑΠΟΘΗΚΕΥΣΗ",
        clear_key: "ΔΙΑΓΡΑΦΗ",
        key_status: "ΚΑΤΑΣΤΑΣΗ",
        new_inquiry: "ΝΕΑ ΕΡΩΤΗΣΗ",
        export_pdf: "ΕΞΑΓΩΓΗ PDF",
        final_verdict: "ΤΕΛΙΚΗ ΕΤΥΜΗΓΟΡΙΑ",
        questionLabel: "Εισάγετε την ερώτησή σας",
        questionSubmit: "ΣΥΝΕΧΕΙΑ ΣΤΗΝ ΕΠΙΛΟΓΗ ΣΥΜΒΟΥΛΙΟΥ",
        selectionTitle: "Συγκροτήστε ένα συμβούλιο 3⁠–⁠5 στοχαστών για να ξεκινήσει η προσομοίωση",
        notice_wait_verdict: "Περιμένετε την τελική ετυμηγορία πριν την εκτύπωση.",
        confirm_leave_debate: "Θέλετε σίγουρα να επιστρέψετε; Η τρέχουσα αντιπαράθεση θα χαθεί.",
        confirm_clear_key: "Θέλετε σίγουρα να διαγράψετε το κλειδί API;",
        status_linked: "Συνδεδεμένο",
        status_not_linked: "Μη συνδεδεμένο",
        cleared: "Διαγράφηκε!",
        copy_failed: "Η αντιγραφή απέτυχε. Επιλέξτε το κείμενο και αντιγράψτε το χειροκίνητα.",
        pdf_challenge: "Το ερώτημα:",
        pdf_debate: "Η αντιπαράθεση:",
        pdf_verdict: "Η τελική ετυμηγορία:",
        pdf_no_debate: "Δεν υπάρχει περιεχόμενο αντιπαράθεσης.",
        pdf_no_verdict: "Η ετυμηγορία δεν είναι διαθέσιμη.",
        notice_allow_popups: "Επιτρέψτε τα αναδυόμενα παράθυρα για να εκτυπώσετε το έγγραφο.",
        notice_print_failed: "Δεν ήταν δυνατή η δημιουργία του εγγράφου εκτύπωσης. Δοκιμάστε ξανά.",
        notice_invalid_key: "Εισαγάγετε ένα έγκυρο κλειδί API.",
        notice_save_failed: "Δεν ήταν δυνατή η αποθήκευση του κλειδιού API. Δοκιμάστε ξανά.",
        notice_clear_failed: "Δεν ήταν δυνατή η διαγραφή του κλειδιού API. Δοκιμάστε ξανά.",
        error_label: "Σφάλμα",
        error_no_key: "Προσθέστε το κλειδί API του OpenAI στις Ρυθμίσεις για να ξεκινήσετε.",
        error_invalid_key: "Το OpenAI απέρριψε το κλειδί API. Ελέγξτε το στις Ρυθμίσεις.",
        error_quota: "Ο λογαριασμός σας στο OpenAI δεν έχει υπόλοιπο. Ελέγξτε το πακέτο και τη χρέωση.",
        error_rate_limit: "Πάρα πολλά αιτήματα. Περιμένετε λίγο και δοκιμάστε ξανά.",
        error_model_unavailable: "Το επιλεγμένο μοντέλο δεν είναι διαθέσιμο για αυτό το κλειδί API.",
        error_server: "Το OpenAI αντιμετώπισε πρόβλημα διακομιστή. Δοκιμάστε ξανά.",
        error_network: "Δεν ήταν δυνατή η σύνδεση με το OpenAI. Ελέγξτε τη σύνδεσή σας και δοκιμάστε ξανά.",
        error_truncated: "Η απάντηση κόπηκε στο όριο μήκους.",
        error_format: "Η απάντηση δεν είχε τη μορφή που αναμενόταν. Δοκιμάστε ξανά.",
        error_unknown: "Το αίτημα απέτυχε.",
        status_debating: "Το Συμβούλιο συζητά...",
        status_speaking: "Μιλά",
        round_label: "Γύρος",
        progress_label: "ΠΡΟΟΔΟΣ ΣΥΖΗΤΗΣΗΣ",
        verdict_safety: "Σημαντικό",
        verdict_recommendation: "Σύσταση",
        verdict_reasoning: "Αιτιολόγηση",
        verdict_strongest_for: "Το ισχυρότερο επιχείρημα υπέρ",
        verdict_strongest_against: "Το ισχυρότερο επιχείρημα κατά",
        verdict_disagreement: "Πού διχάστηκε το συμβούλιο",
        verdict_next_step: "Επόμενο βήμα",
        verdict_would_change: "Τι θα άλλαζε την ετυμηγορία",
        verdict_fallback_note: "Η ετυμηγορία επέστρεψε σε μη αναμενόμενη μορφή, οπότε εμφανίζεται όπως γράφτηκε, χωρίς βαθμολογίες.",
        dim_logic: "Λογική",
        dim_ethics: "Ηθική",
        dim_empathy: "Ενσυναίσθηση",
        dim_action: "Δράση",
        disclaimer_ai: "Ερμηνεία των ιδεών κάθε στοχαστή από τεχνητή νοημοσύνη. Δεν είναι πραγματικές δηλώσεις τους.",
        copy: "Αντιγραφή",
        copied: "Αντιγράφηκε!",
        status_complete: "Η συζήτηση ολοκληρώθηκε",
        
        preset_disruptor: "ΑΝΑΤΡΕΠΤΙΚΗ ΣΚΕΨΗ",
        preset_wisdom: "ΣΟΦΙΑ",
        preset_logic: "ΛΟΓΙΚΗ",
        back_button: "ΠΙΣΩ",
        arena_title: "Η Αρένα",
        consensusLabel: "Συμφωνία συμβουλίου",
        dimensions_title: "Αναλυτικές Διαστάσεις",
        change_council: "ΑΛΛΑΓΗ ΣΥΜΒΟΥΛΙΟΥ",
        status_initializing: "Έναρξη αντιπαράθεσης...",
        status_verdict: "Σύνθεση ετυμηγορίας...",
        pause: "Παύση",
        resume: "Συνέχεια",
        apiKeyLabel: "Κλειδί OpenAI API",
        model_label: "Μοντέλο",
        model_note: "Αφήστε το κενό για το προεπιλεγμένο μοντέλο.",
        notice_invalid_model: "Εισαγάγετε ένα αναγνωριστικό μοντέλου, π.χ. gpt-6.1-terra.",
        notice_model_save_failed: "Δεν ήταν δυνατή η αποθήκευση του μοντέλου. Δοκιμάστε ξανά.",
        notice_setting_save_failed: "Δεν ήταν δυνατή η αποθήκευση της ρύθμισης. Δοκιμάστε ξανά.",
        deeper_label: "Βαθύτερη αντιπαράθεση",
        deeper_note: "Κάθε στοχαστής απαντά στη συζήτηση ως εκείνη τη στιγμή με ξεχωριστό αίτημα. Πιο αργό, και χρησιμοποιεί περίπου 3 έως 5 φορές περισσότερα tokens.",
        settingsNote: "Το κλειδί σας αποθηκεύεται τοπικά στη συσκευή σας και δεν αποστέλλεται ποτέ στους servers μας.",
        privacyTooltip: "ΤΟ ΚΛΕΙΔΙ ΣΑΣ ΑΠΟΘΗΚΕΥΕΤΑΙ ΤΟΠΙΚΑ ΣΤΟΝ BROWSER. ΔΕΝ ΑΠΟΘΗΚΕΥΕΤΑΙ ΣΕ ΔΙΚΟΥΣ ΜΑΣ SERVERS ΚΑΙ ΧΡΗΣΙΜΟΠΟΙΕΙΤΑΙ ΑΠΟΚΛΕΙΣΤΙΚΑ ΓΙΑ ΤΗΝ ΕΠΙΚΟΙΝΩΝΙΑ ΜΕ ΤΗΝ OPENAI/ANTHROPIC."
    }
};

// Current language state
let currentLang = localStorage.getItem('selectedLang') || 'EN';

// Translated string for the active language, falling back to English
function tr(key, lang = currentLang) {
    return (translations[lang] && translations[lang][key]) || translations.EN[key];
}

// Verdict labels follow the language the verdict was written in, not a later UI switch, so
// headings, chart, Copy text and the PDF never mix languages with the model's text.
function trVerdict(key) {
    return tr(key, state.verdictLang);
}

// ============================================
// Language Management
// ============================================

function setLanguage(lang) {
    // Update global variable and save to localStorage
    currentLang = lang;
    localStorage.setItem('selectedLang', lang);
    
    // Update UI elements
    document.querySelectorAll('[data-i18n]').forEach(el => {
        const key = el.getAttribute('data-i18n');
        if (translations[lang] && translations[lang][key]) {
            if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') {
                el.placeholder = translations[lang][key];
            } else {
                el.innerText = translations[lang][key];
            }
        }
    });
    
    // Visual toggle state
    const langEn = document.getElementById('lang-en');
    const langGr = document.getElementById('lang-gr');
    
    if (langEn && langGr) {
        langEn.style.fontWeight = lang === 'EN' ? '800' : '400';
        langEn.style.opacity = lang === 'EN' ? '1' : '0.5';
        langGr.style.fontWeight = lang === 'GR' ? '800' : '400';
        langGr.style.opacity = lang === 'GR' ? '1' : '0.5';
    }
    
    updatePauseButton();

    // Update privacy tooltip text
    const privacyTooltip = document.getElementById('privacy-tooltip');
    if (privacyTooltip) {
        const tooltipSpan = privacyTooltip.querySelector('span[data-i18n="privacyTooltip"]');
        if (tooltipSpan && translations[lang] && translations[lang].privacyTooltip) {
            tooltipSpan.textContent = translations[lang].privacyTooltip;
        }
    }
}

function updateAboutModal(lang) {
    const t = translations[lang];
    if (!t) return;
    
    const aboutTitle = document.querySelector('.about-title');
    if (aboutTitle) aboutTitle.textContent = t.aboutTitle;
    
    const aboutSubheadline = document.querySelector('.about-subheadline');
    if (aboutSubheadline) aboutSubheadline.textContent = t.aboutSubheadline;
    
    const aboutBody = document.querySelector('.about-body p');
    if (aboutBody) aboutBody.textContent = t.aboutMission;
    
    const processTitle = document.querySelector('.about-process-title');
    if (processTitle) processTitle.textContent = t.processTitle;
    
    const stepTitles = document.querySelectorAll('.process-step-title');
    const stepTexts = document.querySelectorAll('.process-step-text');
    if (stepTitles.length >= 3 && stepTexts.length >= 3) {
        stepTitles[0].textContent = t.step1Title;
        stepTexts[0].textContent = t.step1Text;
        stepTitles[1].textContent = t.step2Title;
        stepTexts[1].textContent = t.step2Text;
        stepTitles[2].textContent = t.step3Title;
        stepTexts[2].textContent = t.step3Text;
    }
    
    const finalTagline = document.querySelector('.about-final-tagline');
    if (finalTagline) finalTagline.textContent = t.finalTagline;
    
    const aboutSignature = document.querySelector('.about-signature');
    if (aboutSignature) {
        const link = aboutSignature.querySelector('a');
        if (link) {
            aboutSignature.innerHTML = `${t.aboutSignature} <a href="https://www.linkedin.com/in/jorgis-chatzivantsidis-81a053110/" target="_blank" rel="noopener noreferrer" class="about-signature-link">Georgios Chatzivantsidis</a>`;
        }
    }
}

// ============================================
// Thinkers Database (18 Diverse Thinkers)
// ============================================

const THINKERS = [
    { id: 1, name: 'Marcus Aurelius', aliases: ['Μάρκος Αυρήλιος'], era: '121-180 CE', field: 'Stoic Philosophy', color: 'var(--color-1)', quote: 'You have power over your mind - not outside events. Realize this, and you will find strength.' },
    { id: 2, name: 'Leonardo da Vinci', aliases: ['Λεονάρντο ντα Βίντσι'], era: '1452-1519', field: 'Renaissance Polymath', color: 'var(--color-2)', quote: 'Learning never exhausts the mind.' },
    { id: 3, name: 'Artemisia Gentileschi', aliases: ['Αρτεμισία Τζεντιλέσκι'], era: '1593-1656', field: 'Baroque Art & Feminism', color: 'var(--color-3)', quote: 'As long as I live, I will have control over my being.' },
    { id: 4, name: 'Isaac Newton', aliases: ['Ισαάκ Νεύτων', 'Ισαάκ Νιούτον'], era: '1643-1727', field: 'Physics & Mathematics', color: 'var(--color-4)', quote: 'If I have seen further, it is by standing on the shoulders of giants.' },
    { id: 5, name: 'Carl Jung', aliases: ['Καρλ Γιουνγκ'], era: '1875-1961', field: 'Analytical Psychology', color: 'var(--color-5)', quote: 'Until you make the unconscious conscious, it will direct your life and you will call it fate.' },
    { id: 6, name: 'Richard Feynman', aliases: ['Ρίτσαρντ Φάινμαν'], era: '1918-1988', field: 'Quantum Physics', color: 'var(--color-6)', quote: 'I would rather have questions that cannot be answered than answers that cannot be questioned.' },
    { id: 7, name: 'Charlie Munger', aliases: ['Τσάρλι Μάνγκερ'], era: '1924-2023', field: 'Investing & Mental Models', color: 'var(--color-7)', quote: 'The best thing a human being can do is to help another human being know more.' },
    { id: 8, name: 'Nassim Taleb', aliases: ['Νασίμ Ταλέμπ'], era: '1960-present', field: 'Risk & Antifragility', color: 'var(--color-8)', quote: 'The most intolerant wins: the minority rule.' },
    { id: 9, name: 'Elon Musk', aliases: ['Έλον Μασκ'], era: '1971-present', field: 'First Principles Thinking', color: 'var(--color-9)', quote: 'When something is important enough, you do it even if the odds are not in your favor.' },
    { id: 10, name: 'Naval Ravikant', aliases: ['Νάβαλ Ραβικάντ'], era: '1974-present', field: 'Philosophy & Wealth', color: 'var(--color-10)', quote: 'The best way to get what you want is to deserve what you want.' },
    { id: 11, name: 'Sun Tzu', aliases: ['Σουν Τζου'], era: '544-496 BCE', field: 'Military Strategy', color: 'var(--color-11)', quote: 'The supreme art of war is to subdue the enemy without fighting.' },
    { id: 12, name: 'Steve Jobs', aliases: ['Στιβ Τζομπς'], era: '1955-2011', field: 'Design & Innovation', color: 'var(--color-12)', quote: 'Innovation distinguishes between a leader and a follower.' },
    { id: 13, name: 'Marie Curie', aliases: ['Μαρί Κιουρί', 'Μαρία Κιουρί'], era: '1867-1934', field: 'Physics & Chemistry', color: 'var(--color-13)', quote: 'Nothing in life is to be feared, it is only to be understood.' },
    { id: 14, name: 'Alan Turing', aliases: ['Άλαν Τούρινγκ'], era: '1912-1954', field: 'Computer Science', color: 'var(--color-14)', quote: 'We can only see a short distance ahead, but we can see plenty there that needs to be done.' },
    { id: 16, name: 'Ada Lovelace', aliases: ['Άντα Λάβλεϊς'], era: '1815-1852', field: 'Computer Programming', color: 'var(--color-16)', quote: 'The analytical engine weaves algebraic patterns just as the Jacquard loom weaves flowers and leaves.' },
    { id: 17, name: 'Buckminster Fuller', aliases: ['Μπάκμινστερ Φούλερ'], era: '1895-1983', field: 'Systems Thinking', color: 'var(--color-17)', quote: 'You never change things by fighting the existing reality. To change something, build a new model.' },
    { id: 18, name: 'Hypatia', aliases: ['Υπατία'], era: '350-415 CE', field: 'Mathematics & Philosophy', color: 'var(--color-18)', quote: 'Reserve your right to think, for even to think wrongly is better than not to think at all.' },
    { id: 19, name: 'David Deutsch', aliases: ['Ντέιβιντ Ντόιτς'], era: '1953-present', field: 'Quantum Computing & Knowledge', color: 'var(--color-19)', quote: 'Problems are inevitable. Problems are soluble.' },
];

// ============================================
// State Management
// ============================================

const state = {
    question: '',
    selectedThinkers: [],
    debateMessages: [],
    verdict: '',
    verdictData: null, // checked verdict object from parseVerdict, or null
    verdictLang: 'EN', // language the verdict was requested in
    isPaused: false,
    userHasScrolled: false,
    lastScrollTop: 0,
    autoStartTimeout: null, // Track auto-start timeout for cancellation
    // Current debate run. status: idle | debating | judging | done | error
    run: { id: 0, status: 'idle', controller: null },
};

// Starts a new run, cancelling any run still in flight.
function beginRun() {
    cancelRun();
    state.run = { id: state.run.id + 1, status: 'debating', controller: new AbortController() };
    return state.run;
}

// Aborts the in-flight run (fetch, typewriter, sleeps). Safe to call when idle.
function cancelRun() {
    if (state.run.controller) state.run.controller.abort();
    state.run = { id: state.run.id, status: 'idle', controller: null };
}

// ============================================
// DOM Elements
// ============================================

const elements = {
    // Phases
    questionPhase: document.getElementById('question-phase'),
    selectionPhase: document.getElementById('selection-phase'),
    debatePhase: document.getElementById('debate-phase'),
    verdictPhase: document.getElementById('verdict-phase'),
    
    // Question Phase
    questionInput: document.getElementById('question-input'),
    questionSubmit: document.getElementById('question-submit'),
    
    // Selection Phase
    thinkersGrid: document.getElementById('thinkers-grid'),
    selectedCount: document.getElementById('selected-count'),
    selectionBack: document.getElementById('selection-back'),
    selectionProceed: document.getElementById('selection-proceed'),
    
    // Debate Phase
    arena: document.getElementById('arena'),
    pauseDebate: document.getElementById('pause-debate'),
    debateBack: document.getElementById('debate-back'),
    currentSpeaker: document.getElementById('current-speaker'),
    
    // Verdict Phase
    verdictContent: document.getElementById('verdict-content'),
    verdictExport: document.getElementById('verdict-export'),
    logoReset: document.getElementById('logo-reset'),
    logoHome: document.getElementById('logo-home'),
    
    // Footer
    currentYear: document.getElementById('current-year'),
    eraDisplay: document.getElementById('era-display'),
    
    // PDF Container
    pdfContainer: document.getElementById('pdf-container'),
    
    // Main Content (for print footer)
    mainContent: document.querySelector('.main-content'),
    
    // Consensus Bar
    consensusBar: document.getElementById('consensus-bar'),
    statusMessage: document.getElementById('status-message'),
    consensusPercentage: document.getElementById('consensus-percentage'),
    
    // Insight Chart
    insightChart: document.getElementById('insightChart'),
    
    // About Modal
    aboutBtn: document.getElementById('about-btn'),
    aboutModal: document.getElementById('aboutModal'),
    aboutClose: document.getElementById('about-close'),
    
    // Settings Modal
    apiKeyBtn: document.getElementById('api-key-btn'),
    settingsModal: document.getElementById('settingsModal'),
    settingsClose: document.getElementById('settings-close'),
};

// ============================================
// Utility Functions
// ============================================

function escapeHtml(text) {
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    };
    return text.replace(/[&<>"']/g, m => map[m]);
}

// The model id from Settings, else the default.
function getModel() {
    return (localStorage.getItem('synapse_model') || '').trim() || CONFIG.MODEL;
}

function getApiKey() {
    // Priority: localStorage > CONFIG.API_KEY > null
    const storedKey = localStorage.getItem('synapse_api_key');
    if (storedKey && storedKey.trim()) {
        return storedKey.trim();
    }
    // Fallback to CONFIG.API_KEY if set (for development)
    if (CONFIG.API_KEY && CONFIG.API_KEY.trim()) {
        return CONFIG.API_KEY.trim();
    }
    return null;
}

// ============================================
// Era Mapping & Time-Traveler Footer
// ============================================

function getThinkerEra(thinkerName) {
    const thinker = THINKERS.find(t => {
        const normalizedName = t.name.toLowerCase().trim();
        const normalizedInput = thinkerName.toLowerCase().trim();
        return normalizedName === normalizedInput || 
               normalizedInput.includes(normalizedName) || 
               normalizedName.includes(normalizedInput);
    });
    
    if (!thinker) return null;
    
    // Extract year from era string (e.g., "121-180 CE" -> "180 CE", "1971-present" -> "2026 AD")
    const era = thinker.era;
    
    // Handle BCE dates
    if (era.includes('BCE')) {
        const match = era.match(/(\d+)\s*BCE/);
        if (match) {
            return `${match[1]} BC`;
        }
    }
    
    // Handle CE dates
    if (era.includes('CE')) {
        const match = era.match(/(\d+)\s*CE/);
        if (match) {
            return `${match[1]} AD`;
        }
        // Handle range like "121-180 CE"
        const rangeMatch = era.match(/(\d+)-(\d+)\s*CE/);
        if (rangeMatch) {
            return `${rangeMatch[2]} AD`;
        }
    }
    
    // Handle year ranges (e.g., "1452-1519")
    const rangeMatch = era.match(/(\d{4})-(\d{4})/);
    if (rangeMatch) {
        return `${rangeMatch[2]} AD`;
    }
    
    // Handle single year (e.g., "1971-present")
    const singleYearMatch = era.match(/(\d{4})/);
    if (singleYearMatch) {
        if (era.includes('present')) {
            return '2026 AD';
        }
        return `${singleYearMatch[1]} AD`;
    }
    
    return null;
}

function updateEraDisplay(thinkerName) {
    if (!elements.eraDisplay) return;
    
    const era = getThinkerEra(thinkerName);
    if (era) {
        // Add flicker animation class
        elements.eraDisplay.classList.add('era-flicker');
        
        // Update text
        elements.eraDisplay.textContent = `CURRENT ERA: ${era}`;
        
        // Remove flicker class after animation
        setTimeout(() => {
            elements.eraDisplay.classList.remove('era-flicker');
        }, 600);
    }
}

function setFutureEra() {
    if (!elements.eraDisplay) return;
    
    elements.eraDisplay.classList.add('era-flicker');
    elements.eraDisplay.textContent = 'SYNAPSE ERA: CONVERGENCE';
    
    setTimeout(() => {
        elements.eraDisplay.classList.remove('era-flicker');
    }, 600);
}

function updateConsensus(progress) {
    // Clamp progress between 0 and 100
    const clampedProgress = Math.min(100, Math.max(0, progress));
    
    if (elements.consensusBar) {
        // Get or create the fill element
        let fillElement = elements.consensusBar.querySelector('.consensus-bar-fill');
        if (!fillElement) {
            fillElement = document.createElement('div');
            fillElement.className = 'consensus-bar-fill';
            elements.consensusBar.appendChild(fillElement);
        }
        fillElement.style.width = `${clampedProgress}%`;
    }
    
    // This bar is debate progress, not agreement; the verdict reports agreement separately.
    if (elements.statusMessage) {
        elements.statusMessage.textContent = tr(clampedProgress < 100 ? 'status_debating' : 'status_complete');
        elements.statusMessage.classList.toggle('is-done', clampedProgress >= 100);
    }
    
    if (elements.consensusPercentage) {
        elements.consensusPercentage.textContent = `${Math.round(clampedProgress)}%`;
    }
    
    // Trigger success effect when reaching 100%
    if (clampedProgress >= 100) {
        const consensusContainer = document.querySelector('.consensus-container');
        if (consensusContainer && !consensusContainer.classList.contains('complete')) {
            consensusContainer.classList.add('complete');
            // Remove the class after animation completes
            setTimeout(() => {
                consensusContainer.classList.remove('complete');
            }, 600);
        }
    }
}

// Both helpers reject with an AbortError as soon as `signal` aborts, so a cancelled run
// stops at its next await and never writes to the page again.
function sleep(ms, signal) {
    return new Promise((resolve, reject) => {
        if (signal && signal.aborted) return reject(new DOMException('Aborted', 'AbortError'));
        const onAbort = () => {
            clearTimeout(timer);
            reject(new DOMException('Aborted', 'AbortError'));
        };
        const timer = setTimeout(() => {
            if (signal) signal.removeEventListener('abort', onAbort);
            resolve();
        }, ms);
        if (signal) signal.addEventListener('abort', onAbort, { once: true });
    });
}

async function waitForResume(signal) {
    if (signal) signal.throwIfAborted();
    while (state.isPaused) await sleep(100, signal);
}

// ============================================
// Phase Management
// ============================================

function showPhase(phaseName) {
    // Hide all phases
    elements.questionPhase.classList.remove('active');
    elements.selectionPhase.classList.remove('active');
    elements.debatePhase.classList.remove('active');
    elements.verdictPhase.classList.remove('active');
    
    // Show target phase
    const phaseMap = {
        'question': elements.questionPhase,
        'selection': elements.selectionPhase,
        'debate': elements.debatePhase,
        'verdict': elements.verdictPhase,
    };
    
    if (phaseMap[phaseName]) {
        phaseMap[phaseName].classList.add('active');
    }
}

// ============================================
// Question Phase
// ============================================

function initQuestionPhase() {
    // Auto-focus textarea on page load
    if (elements.questionInput) {
        elements.questionInput.focus();
    }
    
    // Initialize era display
    if (elements.eraDisplay) {
        elements.eraDisplay.textContent = 'CURRENT ERA: —';
    }
    
    elements.questionSubmit.addEventListener('click', () => {
        const question = elements.questionInput.value.trim();
        if (question) {
            state.question = question; // as typed: every sink escapes it (textContent, escapeHtml, fenceSafe)
            showPhase('selection');
            renderThinkers();
        }
    });
    
    // Allow Enter key (with Shift for new line)
    elements.questionInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            elements.questionSubmit.click();
        }
    });
}

// ============================================
// Selection Phase
// ============================================

function renderThinkers() {
    elements.thinkersGrid.innerHTML = '';
    
    THINKERS.forEach(thinker => {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'thinker-card';
        card.style.color = thinker.color;
        card.style.borderColor = thinker.color;

        const isSelected = state.selectedThinkers.some(t => t.id === thinker.id);
        card.setAttribute('aria-pressed', String(isSelected));
        if (isSelected) {
            card.classList.add('selected');
        }
        
        card.innerHTML = `
            <div class="thinker-name">${escapeHtml(thinker.name)}</div>
            <div class="thinker-era">${escapeHtml(thinker.era)}</div>
            <div class="thinker-field">${escapeHtml(thinker.field)}</div>
        `;
        
        // Hover/press/selected scaling lives in style.css (.thinker-card:hover/:active/.selected)

        // Add tooltip with famous quote
        if (thinker.quote) {
            card.setAttribute('title', `"${thinker.quote}"`);
        }
        
        card.addEventListener('click', () => toggleThinker(thinker, card));
        elements.thinkersGrid.appendChild(card);
    });
    
    updateSelectionCounter();
}

function toggleThinker(thinker, cardElement) {
    const index = state.selectedThinkers.findIndex(t => t.id === thinker.id);
    
    if (index > -1) {
        // Deselect
        state.selectedThinkers.splice(index, 1);
        cardElement.classList.remove('selected');
        cardElement.setAttribute('aria-pressed', 'false');
        
        // Cancel auto-start if user deselects before delay ends
        if (state.autoStartTimeout) {
            clearTimeout(state.autoStartTimeout);
            state.autoStartTimeout = null;
            
            // Remove pulse animation from grid
            if (elements.thinkersGrid) {
                elements.thinkersGrid.classList.remove('magic-start-pulse');
            }
            
            // Show Analyze button again
            if (elements.selectionProceed) {
                elements.selectionProceed.style.opacity = '1';
                elements.selectionProceed.style.transform = 'translateY(0)';
                elements.selectionProceed.style.pointerEvents = 'auto';
            }
        }
    } else {
        // Select (if under limit)
        if (state.selectedThinkers.length < CONFIG.MAX_THINKERS) {
            state.selectedThinkers.push(thinker);
            cardElement.classList.add('selected');
            cardElement.setAttribute('aria-pressed', 'true');
            // Add selection animation
            cardElement.style.animation = 'none';
            setTimeout(() => {
                cardElement.style.animation = '';
            }, 10);
            
            // Magic Start: Auto-trigger when 5 thinkers are selected
            if (state.selectedThinkers.length === 5) {
                // Visual feedback: Pulse animation on grid
                if (elements.thinkersGrid) {
                    elements.thinkersGrid.classList.add('magic-start-pulse');
                }
                
                // Hide/fade out Analyze button
                if (elements.selectionProceed) {
                    elements.selectionProceed.style.transition = 'opacity 0.4s ease, transform 0.4s ease';
                    elements.selectionProceed.style.opacity = '0';
                    elements.selectionProceed.style.transform = 'translateY(-10px)';
                    elements.selectionProceed.style.pointerEvents = 'none';
                }
                
                // Auto-start after elegant delay
                state.autoStartTimeout = setTimeout(() => {
                    if (state.selectedThinkers.length === 5 && elements.selectionPhase.classList.contains('active')) {
                        triggerDebateStart();
                    }
                    state.autoStartTimeout = null;
                }, 600);
            }
        }
    }
    
    updateSelectionCounter();
}

function updateSelectionCounter() {
    const selectedCount = state.selectedThinkers.length;
    // Counter is now handled by setLanguage via data-i18n attributes
    if (elements.selectedCount) {
        elements.selectedCount.textContent = selectedCount;
    }
    
    // Enable/disable proceed button (but keep it visible as fallback)
    elements.selectionProceed.disabled = 
        selectedCount < CONFIG.MIN_THINKERS || selectedCount > CONFIG.MAX_THINKERS;
    
    // Reset button visibility if count drops below 5 (Magic Start threshold)
    if (selectedCount < 5 && elements.selectionProceed) {
        elements.selectionProceed.style.opacity = '1';
        elements.selectionProceed.style.transform = 'translateY(0)';
        elements.selectionProceed.style.pointerEvents = 'auto';
    }
}

// Undoes the fade-out from triggerDebateStart() and the hide from startDebate().
function restoreSelectionView() {
    const selectionContainer = document.querySelector('.selection-container');
    if (selectionContainer) {
        selectionContainer.style.display = 'flex';
        selectionContainer.style.opacity = '1';
        selectionContainer.style.transform = 'translateY(0)';
    }
    const header = document.querySelector('.header');
    if (header) {
        header.style.display = 'block';
        header.style.opacity = '1';
    }
}

// Consolidated function to trigger debate start (used by both Magic Start and manual button)
function triggerDebateStart() {
    const selectionContainer = document.querySelector('.selection-container');
    const header = document.querySelector('.header');
    
    // Immersive Arena: Fade out selection grid and header
    if (selectionContainer) {
        selectionContainer.style.transition = 'opacity 0.5s ease-out, transform 0.5s ease-out';
        selectionContainer.style.opacity = '0';
        selectionContainer.style.transform = 'translateY(-20px)';
    }
    
    if (header) {
        header.style.transition = 'opacity 0.5s ease-out';
        header.style.opacity = '0.3';
    }
    
    showPhase('debate');
    
    // Auto-scroll to top of debate phase
    setTimeout(() => {
        const debatePhase = document.getElementById('debate-phase');
        if (debatePhase) {
            debatePhase.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }, 100);
    
    startDebate();
}

function selectPresetThinkers(thinkerIds) {
    // Clear current selection
    state.selectedThinkers = [];
    
    // Select preset thinkers
    thinkerIds.forEach(id => {
        const thinker = THINKERS.find(t => t.id === id);
        if (thinker) {
            state.selectedThinkers.push(thinker);
        }
    });
    
    // Re-render grid to show selections
    renderThinkers();
    updateSelectionCounter();
}

function initSelectionPhase() {
    elements.selectionBack.addEventListener('click', () => {
        showPhase('question');
    });
    
    // Preset buttons
    const presetDisruptor = document.getElementById('preset-disruptor');
    const presetWisdom = document.getElementById('preset-wisdom');
    const presetLogic = document.getElementById('preset-logic');
    
    if (presetDisruptor) {
        presetDisruptor.addEventListener('click', () => {
            // Disruptor Mode: Elon Musk, Nassim Taleb, Steve Jobs, plus Marcus Aurelius to dissent
            selectPresetThinkers([9, 8, 12, 1]);
        });
    }
    
    if (presetWisdom) {
        presetWisdom.addEventListener('click', () => {
            // Wisdom Mode: Marcus Aurelius, Carl Jung, Naval Ravikant, plus Nassim Taleb to dissent
            selectPresetThinkers([1, 5, 10, 8]);
        });
    }
    
    if (presetLogic) {
        presetLogic.addEventListener('click', () => {
            // Logic Mode: Richard Feynman, Isaac Newton, David Deutsch, plus Artemisia Gentileschi to dissent
            selectPresetThinkers([6, 4, 19, 3]);
        });
    }
    
    elements.selectionProceed.addEventListener('click', () => {
        if (state.selectedThinkers.length >= CONFIG.MIN_THINKERS && 
            state.selectedThinkers.length <= CONFIG.MAX_THINKERS) {
            triggerDebateStart();
        }
    });
}

// ============================================
// Debate Phase
// ============================================

function updatePauseButton() {
    const btn = document.getElementById('pause-debate');
    if (!btn) return;
    const label = tr(state.isPaused ? 'resume' : 'pause');
    btn.setAttribute('aria-pressed', String(state.isPaused));
    btn.setAttribute('aria-label', label);
    btn.title = label;
}

// ---------- OpenAI gateway ----------
// One place for headers, SSE decoding and error mapping. Callers show tr('error_' + code).

class ApiError extends Error {
    constructor(code, detail) {
        super(detail || code);
        this.name = 'ApiError';
        this.code = code;
        this.detail = detail || '';
    }
}

// Yields text deltas. `onFinish(reason)` is called with the stream's finish_reason
// ('stop', 'length', ...), so a truncated reply is reported, not thrown.
// `schema` ({ name, schema }) asks for strict JSON output where the model supports it.
async function* openaiStream({ messages, maxTokens, temperature, schema, signal, onFinish }) {
    const apiKey = getApiKey();
    if (!apiKey) throw new ApiError('no_key');
    const model = getModel();

    let request = {
        model,
        messages,
        stream: true,
        ...SynapseEngine.modelParams(model, { maxTokens, temperature }),
        ...(schema && SynapseEngine.supportsJsonSchema(model)
            ? { response_format: { type: 'json_schema', json_schema: { name: schema.name, strict: true, schema: schema.schema } } }
            : {}),
    };

    let response;
    // A 400 naming one parameter the model rejects is retried without it, at most 3 times.
    for (let attempt = 0; ; attempt++) {
        try {
            response = await fetch(CONFIG.API_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${apiKey}`,
                },
                body: JSON.stringify(request),
                signal,
            });
        } catch (error) {
            if (error.name === 'AbortError') throw error;
            throw new ApiError('network');
        }
        if (response.ok) break;
        const body = await response.json().catch(() => null);
        const detail = (body && body.error && body.error.message) || `HTTP ${response.status}`;
        const retry = response.status === 400 && attempt < 3 && SynapseEngine.withoutRejectedParam(request, detail);
        if (!retry) throw new ApiError(SynapseEngine.classifyHttpError(response.status, body), detail);
        request = retry;
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder('utf-8');
    const sse = SynapseEngine.createSseDecoder();
    let finished = false; // a reply without finish_reason or [DONE] was cut off in transit
    try {
        while (true) {
            let chunk;
            try {
                chunk = await reader.read();
            } catch (error) {
                if (error.name === 'AbortError') throw error;
                throw new ApiError('network');
            }
            const events = chunk.done
                ? [...sse.push(decoder.decode()), ...sse.flush()]
                : sse.push(decoder.decode(chunk.value, { stream: true }));
            for (const event of events) {
                if (event.error) throw new ApiError('unknown', event.error);
                if (event.delta) yield event.delta;
                if (event.finish) {
                    finished = true;
                    if (onFinish) onFinish(event.finish);
                }
                if (event.done) return;
            }
            if (chunk.done) {
                if (!finished) throw new ApiError('network');
                return;
            }
        }
    } finally {
        reader.cancel().catch(() => {});
    }
}

async function openaiText(request) {
    let text = '';
    for await (const delta of openaiStream(request)) text += delta;
    return text;
}

function errorMessage(error) {
    if (error instanceof ApiError) {
        const base = tr('error_' + error.code);
        return error.code === 'unknown' && error.detail ? `${base} ${error.detail}` : base;
    }
    return error.message || tr('error_unknown');
}

async function startDebate() {
    const run = beginRun();
    const signal = run.controller.signal;
    state.isPaused = false;
    updatePauseButton();
    state.debateMessages = [];
    state.userHasScrolled = false;
    elements.arena.innerHTML = '';
    elements.currentSpeaker.textContent = tr('status_initializing');
    
    // Hide selection grid and show Change Council button
    const selectionContainer = document.querySelector('.selection-container');
    if (selectionContainer) {
        selectionContainer.style.display = 'none';
    }
    
    // Create or show Change Council button
    let changeCouncilBtn = document.getElementById('change-council-btn');
    if (!changeCouncilBtn) {
        changeCouncilBtn = document.createElement('button');
        changeCouncilBtn.id = 'change-council-btn';
        changeCouncilBtn.className = 'btn-secondary';
        changeCouncilBtn.setAttribute('data-i18n', 'change_council');
        changeCouncilBtn.textContent = tr('change_council');
        changeCouncilBtn.style.marginBottom = '1rem';
        changeCouncilBtn.addEventListener('click', () => {
            cancelRun();
            showPhase('selection');
            restoreSelectionView();
            changeCouncilBtn.style.display = 'none';
        });
        const debateContainer = document.querySelector('.debate-container');
        if (debateContainer) {
            debateContainer.insertBefore(changeCouncilBtn, debateContainer.firstChild);
        }
    }
    changeCouncilBtn.style.display = 'block';
    
    try {
        const lang = localStorage.getItem('selectedLang') || currentLang || 'EN';
        const plan = SynapseEngine.planRounds(state.selectedThinkers.length, lang);
        const strategy = DEBATE_STRATEGIES[getDebateMode()];
        await renderDebate(strategy({ signal, plan, lang }), signal, plan);
        await sleep(500, signal); // Wait for any final animations
        
        // Clear verdict content before generating new verdict
        if (elements.verdictContent) {
            elements.verdictContent.innerHTML = '';
        }
        
        // Hide analytical dimensions initially for Big Reveal effect
        const analyticalDimensions = document.querySelector('.analytical-dimensions');
        if (analyticalDimensions) {
            analyticalDimensions.style.opacity = '0';
            analyticalDimensions.style.transform = 'translateY(20px)';
            analyticalDimensions.style.transition = 'none';
        }
        
        elements.currentSpeaker.textContent = tr('status_verdict');
        run.status = 'judging';
        const result = await requestVerdict(signal, lang);
        signal.throwIfAborted();

        // Show verdict phase (fade-in animation handled by CSS)
        showPhase('verdict');

        // Display verdict and trigger Insight Map reveal
        renderVerdict(result);
        
        // Set data attribute for print footer
        if (elements.mainContent) {
            elements.mainContent.setAttribute('data-year', new Date().getFullYear().toString());
        }
        run.status = 'done';

    } catch (error) {
        // A cancelled run (Back, Change Council, New Inquiry) ends silently.
        if (error.name === 'AbortError' || signal.aborted) return;
        run.status = 'error';
        elements.arena.innerHTML += `
            <div class="debate-message is-error" role="alert">
                <div class="debate-speaker">${tr('error_label')}</div>
                <div class="debate-text">${escapeHtml(errorMessage(error))}</div>
            </div>
        `;
    }
}

// Strategy: one streamed request, parsed into turn events as the text arrives.
// Yields { type: 'turn-start', thinker } | { type: 'text', text } | { type: 'turn-end' }.
async function* singleCallDebate({ signal, plan, lang }) {
    const parser = SynapseEngine.createTurnParser(state.selectedThinkers);
    const stream = openaiStream({
        messages: SynapseEngine.buildDebateMessages({
            question: state.question, thinkers: state.selectedThinkers, personas: PERSONAS, lang,
        }),
        temperature: 0.85,
        maxTokens: plan.maxTokens,
        signal,
        onFinish: (reason) => {
            if (reason === 'length') showNotice(tr('error_truncated'));
        },
    });
    for await (const delta of stream) yield* parser.push(delta);
    yield* parser.end();
}

// Strategy: one short streamed request per turn (Settings, "Deeper debate"). Each speaker sees
// the debate so far, so rebuttals answer real turns; costs 3 * n requests. Same events as
// singleCallDebate (turn-start also carries the round), so renderDebate does not know which
// mode is running.
async function* perTurnDebate({ signal, plan, lang }) {
    const thinkers = state.selectedThinkers;
    const transcript = [];
    let truncatedNoticeShown = false;
    for (const { thinker, round } of SynapseEngine.turnOrder(thinkers)) {
        // Pause holds the next paid request, not only the screen.
        await waitForResume(signal);
        yield { type: 'turn-start', thinker, round };
        let text = '';
        // A turn that comes back empty, or fails with 429/5xx before any text, is tried once more.
        for (let attempt = 1; attempt <= 2 && !text.trim(); attempt++) {
            const cleaner = SynapseEngine.createTurnCleaner(thinker);
            try {
                const stream = openaiStream({
                    messages: SynapseEngine.buildTurnMessages({
                        question: state.question, thinkers, personas: PERSONAS, speaker: thinker, transcript, round, lang,
                    }),
                    temperature: 0.85,
                    maxTokens: plan.turnMaxTokens,
                    signal,
                    onFinish: (reason) => {
                        if (reason === 'length' && !truncatedNoticeShown) {
                            truncatedNoticeShown = true;
                            showNotice(tr('error_truncated'));
                        }
                    },
                });
                for await (const delta of stream) {
                    const clean = cleaner.push(delta);
                    if (clean) { text += clean; yield { type: 'text', text: clean }; }
                }
                const rest = cleaner.end();
                if (rest) { text += rest; yield { type: 'text', text: rest }; }
            } catch (error) {
                const transient = error instanceof ApiError && (error.code === 'rate_limit' || error.code === 'server');
                if (attempt === 2 || text.trim() || !transient) throw error;
                // shortcut: fixed wait, Retry-After is not read; read it if 429s keep recurring.
                await sleep(3000, signal);
            }
        }
        yield { type: 'turn-end' }; // renderDebate drops a turn that stayed empty
        if (text.trim()) transcript.push({ speaker: thinker.name, text: text.trim() });
    }
}

const DEBATE_STRATEGIES = { single: singleCallDebate, turns: perTurnDebate };

// 'turns' when "Deeper debate" is on in Settings, else 'single'.
function getDebateMode() {
    return localStorage.getItem('synapse_debate_mode') === 'turns' ? 'turns' : 'single';
}

// The only code that writes debate bubbles. A producer drains `events` into a queue as fast
// as the network delivers; this consumer renders from the queue, so Pause stops the screen
// without stalling the connection, and an aborted run stops at its next await.
async function renderDebate(events, signal, plan) {
    const arena = elements.arena;
    const queue = [];
    let finished = false;
    let failure = null;
    let wake = null;
    const notify = () => {
        if (wake) { const resolve = wake; wake = null; resolve(); }
    };
    signal.addEventListener('abort', notify, { once: true });
    (async () => {
        try {
            for await (const event of events) { queue.push(event); notify(); }
        } catch (error) {
            failure = error;
        }
        finished = true;
        notify();
    })();

    // The prompt asks for plan.turns turns; capped at 95% until the stream actually ends.
    const expectedTurns = Math.max(1, plan.turns);
    const roundOf = new Map();
    let turn = null; // { thinker, node, text, bubble }
    state.debateMessages = [];
    updateConsensus(0);

    // A turn that ended with no text (an empty reply, or a request that failed before any text)
    // leaves no bubble and no transcript entry.
    function endTurn() {
        if (!turn) return;
        if (turn.text.trim()) state.debateMessages.push({ speaker: turn.thinker.name, text: turn.text.trim() });
        else turn.bubble.remove();
        turn = null;
        removeThinkerCardHighlight();
        updateConsensus(Math.min(95, (state.debateMessages.length / expectedTurns) * 100));
    }

    while (true) {
        await waitForResume(signal);
        if (!queue.length) {
            if (finished) break;
            await new Promise(resolve => { wake = resolve; });
            signal.throwIfAborted();
            continue;
        }
        const event = queue.shift();
        // Follow the text only while the reader is already at the bottom.
        const follow = arena.scrollTop + arena.clientHeight >= arena.scrollHeight - 100;

        if (event.type === 'turn-start') {
            const thinker = event.thinker;
            // Per-turn mode says which round it is; the single call is counted per speaker.
            const round = event.round || (roundOf.get(thinker.id) || 0) + 1;
            roundOf.set(thinker.id, round);

            const bubble = document.createElement('div');
            bubble.className = 'debate-message';
            bubble.style.borderLeft = `2px solid ${thinker.color}`;
            const label = document.createElement('div');
            label.className = 'debate-speaker';
            label.style.color = thinker.color;
            label.textContent = round > 1 ? `${thinker.name} (${tr('round_label')} ${round})` : thinker.name;
            const body = document.createElement('div');
            body.className = 'debate-text';
            const node = document.createTextNode('');
            body.appendChild(node);
            bubble.append(label, body);
            arena.appendChild(bubble);
            turn = { thinker, node, text: '', bubble };

            elements.currentSpeaker.textContent = `${tr('status_speaking')}: ${thinker.name}`;
            updateEraDisplay(thinker.name);
            highlightThinkerCard(thinker.name);
            updateConsensus(Math.min(95, (state.debateMessages.length / expectedTurns) * 100));
        } else if (event.type === 'text' && turn) {
            turn.text += event.text;
            turn.node.data = turn.text.trimEnd(); // pre-wrap would show a trailing blank line
        } else if (event.type === 'turn-end') {
            endTurn();
        }
        if (follow) arena.scrollTop = arena.scrollHeight;

        // Pace the text only while the screen is behind the network; once it has caught up,
        // text appears at network speed.
        if (queue.length) await sleep(event.type === 'text' ? CONFIG.TYPEWRITER_DELAY : event.type === 'turn-end' ? 500 : 0, signal);
    }

    endTurn(); // a stream that failed mid-turn keeps what was already shown
    if (failure) throw failure;
    if (state.debateMessages.length === 0) throw new ApiError('format');
    updateConsensus(100);
    elements.currentSpeaker.textContent = tr('status_complete');
}

function highlightThinkerCard(speakerName) {
    const cards = document.querySelectorAll('.thinker-card');
    const normalizedSpeaker = speakerName.toLowerCase().trim();
    
    cards.forEach(card => {
        const nameElement = card.querySelector('.thinker-name');
        if (nameElement) {
            const cardName = nameElement.textContent.toLowerCase().trim();
            // Exact match or partial match
            if (cardName === normalizedSpeaker || 
                normalizedSpeaker.includes(cardName) || 
                cardName.includes(normalizedSpeaker)) {
                card.classList.add('speaking', 'active-thinker');
            }
        }
    });
}

function removeThinkerCardHighlight() {
    const cards = document.querySelectorAll('.thinker-card');
    cards.forEach(card => {
        card.classList.remove('speaking', 'active-thinker');
    });
}

// Strict-JSON verdict checked by SynapseEngine.parseVerdict, with one retry. Resolves to
// { verdict, text, lang }: verdict is the checked object, or null when both attempts failed, in
// which case text is the raw reply and the UI shows it without scores.
async function requestVerdict(signal, lang) {
    const thinkers = state.selectedThinkers;
    const messages = SynapseEngine.buildVerdictMessages({
        question: state.question, thinkers, transcript: state.debateMessages, lang,
    });
    let maxTokens = lang === 'GR' ? 2500 : 1500;
    let text = '';
    for (let attempt = 0; attempt < 2; attempt++) {
        let truncated = false;
        // A model that rejects json_schema is retried without it by openaiStream; the prompt
        // still spells out the shape.
        text = await openaiText({
            messages,
            temperature: 0.3,
            maxTokens,
            schema: { name: 'verdict', schema: SynapseEngine.VERDICT_SCHEMA },
            signal,
            onFinish: (reason) => { truncated = reason === 'length'; },
        });
        try {
            return { verdict: SynapseEngine.parseVerdict(text, thinkers), text, lang };
        } catch (error) {
            if (!(error instanceof SynapseEngine.VerdictFormatError)) throw error;
            if (truncated) {
                if (attempt === 1) showNotice(tr('error_truncated', lang));
                maxTokens = Math.round(maxTokens * 1.5); // the same budget would cut it off again
            }
        }
    }
    return { verdict: null, text, lang };
}

function initDebatePhase() {
    elements.pauseDebate.addEventListener('click', () => {
        state.isPaused = !state.isPaused;
        updatePauseButton();
    });
    
    elements.debateBack.addEventListener('click', () => {
        if (confirm(tr('confirm_leave_debate'))) {
            cancelRun();
            state.isPaused = false;
            showPhase('selection');
            restoreSelectionView();
        }
    });

    // Track user scroll to disable auto-scroll if they scroll up (registered once)
    elements.arena.addEventListener('scroll', () => {
        const currentScrollTop = elements.arena.scrollTop;
        if (currentScrollTop < state.lastScrollTop - 10) {
            // User scrolled up
            state.userHasScrolled = true;
        } else if ((elements.arena.scrollTop + elements.arena.clientHeight) >= (elements.arena.scrollHeight - 50)) {
            // User scrolled back to bottom
            state.userHasScrolled = false;
        }
        state.lastScrollTop = currentScrollTop;
    });

}

// ============================================
// Verdict Phase
// ============================================

const DIMENSION_COLORS = { logic: '#00f2ff', ethics: '#ffd700', empathy: '#ff00ff', action: '#ff4444' };

// Translated headings for the verdict sections, shared by the page and formatVerdictText().
function verdictLabels() {
    return {
        safety: trVerdict('verdict_safety'),
        recommendation: trVerdict('verdict_recommendation'),
        reasoning: trVerdict('verdict_reasoning'),
        strongest_for: trVerdict('verdict_strongest_for'),
        strongest_against: trVerdict('verdict_strongest_against'),
        disagreement: trVerdict('verdict_disagreement'),
        next_step: trVerdict('verdict_next_step'),
        would_change: trVerdict('verdict_would_change'),
    };
}

// Radar chart of the verdict's own dimension scores (0-100 each, judged independently).
function createInsightChart(dimensions) {
    if (!elements.insightChart || typeof Chart === 'undefined') {
        return null;
    }

    const ctx = elements.insightChart.getContext('2d');

    // Destroy existing chart if it exists
    if (window.insightChartInstance) {
        window.insightChartInstance.destroy();
    }

    window.insightChartInstance = new Chart(ctx, {
        type: 'radar',
        data: {
            labels: SynapseEngine.DIMENSIONS.map(d => trVerdict('dim_' + d)),
            datasets: [{
                label: trVerdict('dimensions_title'),
                data: SynapseEngine.DIMENSIONS.map(d => dimensions[d].score),
                backgroundColor: 'rgba(16, 185, 129, 0.2)',
                borderColor: '#10b981',
                borderWidth: 3,
                pointBackgroundColor: '#10b981',
                pointBorderColor: '#ffffff',
                pointHoverBackgroundColor: '#ffffff',
                pointHoverBorderColor: '#10b981',
                pointRadius: 6,
                pointHoverRadius: 8,
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            aspectRatio: 1.2,
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    backgroundColor: 'rgba(0, 0, 0, 0.8)',
                    titleColor: '#10b981',
                    bodyColor: '#ffffff',
                    borderColor: '#10b981',
                    borderWidth: 1,
                    padding: 12,
                    callbacks: {
                        label: function(context) {
                            return context.label + ': ' + context.parsed.r;
                        }
                    }
                }
            },
            scales: {
                r: {
                    beginAtZero: true,
                    max: 100,
                    min: 0,
                    ticks: {
                        stepSize: 20,
                        color: 'rgba(255, 255, 255, 0.6)',
                        font: {
                            size: 11
                        },
                        backdropColor: 'transparent'
                    },
                    grid: {
                        color: 'rgba(255, 255, 255, 0.1)',
                        lineWidth: 1
                    },
                    pointLabels: {
                        color: '#10b981',
                        font: {
                            size: 13,
                            weight: 'bold'
                        }
                    },
                    angleLines: {
                        color: 'rgba(255, 255, 255, 0.1)'
                    }
                }
            },
            elements: {
                line: {
                    borderWidth: 3,
                    tension: 0.1
                }
            }
        }
    });

    return window.insightChartInstance;
}

// One legend row per dimension: its colour, label, score and the verdict's one-line reason.
function renderDimensionLegend(dimensions) {
    const legend = document.querySelector('.dimension-legend');
    if (!legend) return;
    legend.textContent = '';
    for (const d of SynapseEngine.DIMENSIONS) {
        const row = document.createElement('div');
        row.className = 'legend-item';
        const swatch = document.createElement('span');
        swatch.className = 'legend-color';
        swatch.style.background = DIMENSION_COLORS[d];
        const label = document.createElement('span');
        label.className = 'legend-label';
        const name = document.createElement('strong');
        name.textContent = `${trVerdict('dim_' + d)} ${dimensions[d].score}:`;
        label.append(name, ' ' + dimensions[d].reason);
        row.append(swatch, label);
        legend.appendChild(row);
    }
}

function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
}

// Writes the verdict phase from requestVerdict()'s result. With a checked verdict: sections,
// safety callout, agreement meter and Insight Map. Without one: the raw reply and a note,
// and no scores at all (nothing is shown that the model did not produce).
function renderVerdict({ verdict, text, lang }) {
    const content = elements.verdictContent;
    if (!content) return;
    state.verdictLang = lang || currentLang;
    const labels = verdictLabels();
    state.verdictData = verdict;
    state.verdict = verdict
        ? SynapseEngine.formatVerdictText(verdict, labels)
        : SynapseEngine.fallbackVerdictText(text, labels);
    content.textContent = '';

    const actionsBar = el('div', 'verdict-header-actions');
    const copyButton = el('button', 'btn-copy');
    copyButton.id = 'copy-verdict';
    copyButton.type = 'button';
    copyButton.title = trVerdict('copy');
    const copyText = el('span', 'copy-text', trVerdict('copy'));
    copyButton.append(el('span', 'copy-icon', '📋'), copyText);
    actionsBar.appendChild(copyButton);
    content.appendChild(actionsBar);

    const body = el('div', 'verdict-text');
    if (verdict) {
        if (verdict.safety_note) {
            const callout = el('div', 'verdict-safety');
            callout.setAttribute('role', 'note');
            callout.append(el('strong', null, labels.safety), el('p', null, verdict.safety_note));
            body.appendChild(callout);
        }
        const sections = [
            ['recommendation', verdict.recommendation],
            ['reasoning', verdict.reasoning],
            ['strongest_for', `${verdict.strongest_for.thinker}: ${verdict.strongest_for.point}`],
            ['strongest_against', `${verdict.strongest_against.thinker}: ${verdict.strongest_against.point}`],
            ['disagreement', verdict.disagreement],
            ['next_step', verdict.next_step],
            ['would_change', verdict.would_change],
        ];
        for (const [key, value] of sections) {
            const section = el('section', 'verdict-section');
            section.append(el('h3', 'verdict-heading', labels[key]), el('p', null, value));
            body.appendChild(section);
        }
        const meter = el('div', 'verdict-agreement');
        const bar = el('div', 'verdict-agreement-bar');
        const fill = el('div', 'verdict-agreement-fill');
        fill.style.width = `${verdict.agreement}%`;
        bar.appendChild(fill);
        meter.append(el('span', 'verdict-agreement-label', trVerdict('consensusLabel')), bar,
            el('span', 'verdict-agreement-value', `${verdict.agreement}%`));
        body.appendChild(meter);
    } else {
        body.append(el('p', 'verdict-fallback-note', trVerdict('verdict_fallback_note')), el('p', 'verdict-raw', state.verdict));
    }
    content.appendChild(body);
    content.appendChild(el('p', 'ai-disclaimer', trVerdict('disclaimer_ai')));

    const seal = el('div', 'verdict-seal');
    seal.append(el('div', null, 'SYNAPSE COUNCIL'), el('div', 'verdict-signature', 'CERTIFIED ANALYSIS'));
    content.appendChild(seal);

    // Show verdict actions (Export PDF and New Inquiry buttons)
    const verdictActions = document.getElementById('verdict-actions');
    if (verdictActions) {
        verdictActions.style.display = 'flex';
    }

    copyButton.addEventListener('click', async () => {
        try {
            await navigator.clipboard.writeText(state.verdict);
        } catch (err) {
            // Fallback for older browsers
            const textArea = document.createElement('textarea');
            textArea.value = state.verdict;
            document.body.appendChild(textArea);
            textArea.select();
            const copied = document.execCommand('copy');
            document.body.removeChild(textArea);
            if (!copied) { showNotice(trVerdict('copy_failed')); return; }
        }
        copyButton.classList.add('copied');
        copyText.textContent = trVerdict('copied');
        setTimeout(() => {
            copyButton.classList.remove('copied');
            copyText.textContent = trVerdict('copy');
        }, 2000);
    });

    // Force reflow to ensure height calculation
    content.style.height = 'auto';
    content.style.maxHeight = 'none';

    // Set future era when verdict is revealed
    setFutureEra();

    const analyticalDimensions = document.querySelector('.analytical-dimensions');
    if (!verdict) {
        // No checked scores: no chart, rather than a chart of invented numbers.
        if (analyticalDimensions) analyticalDimensions.style.display = 'none';
        if (window.insightChartInstance) {
            window.insightChartInstance.destroy();
            window.insightChartInstance = null;
        }
        content.style.animation = 'verdict-fade-in-up 1s ease forwards';
        return;
    }

    // Big Reveal: Insight Map and verdict appear together.
    if (analyticalDimensions) {
        analyticalDimensions.style.display = '';
        analyticalDimensions.style.opacity = '0';
        analyticalDimensions.style.transform = 'translateY(20px)';
        analyticalDimensions.style.transition = 'none';
    }
    createInsightChart(verdict.dimensions);
    renderDimensionLegend(verdict.dimensions);

    requestAnimationFrame(() => {
        if (analyticalDimensions) {
            analyticalDimensions.style.transition = 'opacity 0.8s ease, transform 0.8s ease';
            analyticalDimensions.style.opacity = '1';
            analyticalDimensions.style.transform = 'translateY(0)';
        }
        content.style.animation = 'verdict-fade-in-up 1s ease forwards, verdict-shimmer 3s ease-in-out 1s infinite';

        // Scroll to the Insight Map once the reveal has played.
        setTimeout(() => {
            const target = document.querySelector('.analytical-dimensions');
            if (!target) return;
            const scrollOffset = window.innerWidth <= 768 ? 50 : 100;
            window.scrollTo({ top: target.offsetTop - scrollOffset, behavior: 'smooth' });
        }, 1500);
    });
}

function showNotice(message) {
    const toast = document.createElement('div');
    toast.className = 'notice-toast';
    toast.setAttribute('role', 'alert');
    toast.textContent = message;
    document.body.appendChild(toast);
    requestAnimationFrame(() => toast.classList.add('show'));
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 4000);
}

function resetApp(showConfirmation = false) {
    cancelRun();
    // Clear data
    state.selectedThinkers = [];
    
    // Clear textarea - using the correct ID
    const questionInput = document.getElementById('question-input');
    if (questionInput) {
        questionInput.value = '';
    }
    
    // Reset UI - Remove selected class from all thinker cards
    document.querySelectorAll('.thinker-card').forEach(card => {
        card.classList.remove('selected', 'suggested', 'speaking', 'active-thinker');
        card.style.transform = '';
        card.style.boxShadow = '';
        card.style.animation = '';
        card.style.opacity = '1';
    });
    
    // Hide analysis section and show input section
    const debatePhase = document.getElementById('debate-phase');
    const verdictPhase = document.getElementById('verdict-phase');
    const questionPhase = document.getElementById('question-phase');
    const selectionPhase = document.getElementById('selection-phase');
    
    if (debatePhase) debatePhase.style.display = ''; // visibility comes from .phase.active
    if (verdictPhase) verdictPhase.style.display = ''; // visibility comes from .phase.active
    if (questionPhase) questionPhase.style.display = ''; // visibility comes from .phase.active
    if (selectionPhase) selectionPhase.style.display = ''; // visibility comes from .phase.active
    
    // Hide verdict actions
    const verdictActions = document.getElementById('verdict-actions');
    if (verdictActions) {
        verdictActions.style.display = 'none';
    }
    
    // Clear arena and verdict content
    if (elements.arena) elements.arena.innerHTML = '';
    if (elements.verdictContent) elements.verdictContent.innerHTML = '';
    
    // Reset state
    state.question = '';
    state.debateMessages = [];
    state.verdict = '';
    state.verdictData = null;
    state.isPaused = false;

    // Clear auto-start timeout
    if (state.autoStartTimeout) {
        clearTimeout(state.autoStartTimeout);
        state.autoStartTimeout = null;
    }
    
    // Re-render thinkers
    renderThinkers();
    updateSelectionCounter();
    
    // Reset consensus bar
    updateConsensus(0);
    
    // Show question phase
    showPhase('question');
    
    // Force scroll to top - ensure content aligns perfectly under header
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function performReset() {
    cancelRun();
    // ============================================
    // Smooth Fade-Out Transition
    // ============================================
    const appContainer = document.querySelector('.app-container');
    if (appContainer) {
        appContainer.style.transition = 'opacity 0.3s ease-out';
        appContainer.style.opacity = '0';
    }
    
    setTimeout(() => {
        // ============================================
        // Clear Data
        // ============================================
        
        // 1. Clear userQuery textarea
        if (elements.questionInput) {
            elements.questionInput.value = '';
        }
        
        // 2. Reset selectedThinkers array to empty
        state.selectedThinkers = [];
        
        // 3. Clear finalVerdict container's HTML
        if (elements.verdictContent) {
            elements.verdictContent.innerHTML = '';
        }
        
        // 4. Clear arena content
        if (elements.arena) {
            elements.arena.innerHTML = '';
        }
        
        // 5. Reset all state variables
        state.question = '';
        state.debateMessages = [];
        state.verdict = '';
        state.verdictData = null;
        state.isPaused = false;
        state.userHasScrolled = false;
        state.lastScrollTop = 0;
        
        // 6. Clear auto-start timeout if it exists
        if (state.autoStartTimeout) {
            clearTimeout(state.autoStartTimeout);
            state.autoStartTimeout = null;
        }
        
        // ============================================
        // UI Restoration
        // ============================================
        
        // 1. Remove 'selected', 'active', 'suggested', 'speaking' CSS classes from all thinker cards
        const allThinkerCards = document.querySelectorAll('.thinker-card');
        allThinkerCards.forEach(card => {
            card.classList.remove('selected', 'suggested', 'speaking', 'active-thinker');
            card.style.transform = '';
            card.style.boxShadow = '';
            card.style.animation = '';
            card.style.opacity = '1';
        });
        
        // 2. Remove pulse animation from grid
        if (elements.thinkersGrid) {
            elements.thinkersGrid.classList.remove('magic-start-pulse');
        }
        
        // 3. Reset Analyze button visibility and state
        if (elements.selectionProceed) {
            elements.selectionProceed.style.opacity = '1';
            elements.selectionProceed.style.transform = 'translateY(0)';
            elements.selectionProceed.style.pointerEvents = 'auto';
            elements.selectionProceed.disabled = true;
        }
        
        // 4. Hide Arena/Analysis section
        if (elements.debatePhase) {
            elements.debatePhase.style.display = ''; // visibility comes from .phase.active
        }
        
        // 5. Hide Verdict section
        if (elements.verdictPhase) {
            elements.verdictPhase.style.display = ''; // visibility comes from .phase.active
        }
        
        // 6. Hide verdict actions (Export PDF and New Inquiry buttons)
        const verdictActions = document.getElementById('verdict-actions');
        if (verdictActions) {
            verdictActions.style.display = 'none';
        }
        
        // 7. Hide analytical dimensions
        const analyticalDimensions = document.querySelector('.analytical-dimensions');
        if (analyticalDimensions) {
            analyticalDimensions.style.display = 'none';
            analyticalDimensions.style.opacity = '0';
            analyticalDimensions.style.transform = 'translateY(20px)';
        }
        
        // 8. Hide Change Council button if it exists
        const changeCouncilBtn = document.getElementById('change-council-btn');
        if (changeCouncilBtn) {
            changeCouncilBtn.style.display = 'none';
        }
        
        // 9. Show selection grid and input area
        if (elements.questionPhase) {
            elements.questionPhase.style.display = ''; // visibility comes from .phase.active
        }
        if (elements.selectionPhase) {
            elements.selectionPhase.style.display = ''; // visibility comes from .phase.active
        }
        
        restoreSelectionView();

        const thinkersGrid = document.querySelector('.thinkers-grid');
        if (thinkersGrid) {
            thinkersGrid.style.display = 'grid';
        }
        
        // 10. Re-render thinkers to clear any visual state (also clears suggestions)
        renderThinkers();
        updateSelectionCounter();

        // 12. Reset era display
        if (elements.eraDisplay) {
            elements.eraDisplay.textContent = 'CURRENT ERA: —';
        }
        
        // 13. Reset Consensus Bar
        updateConsensus(0);
        if (elements.statusMessage) {
            elements.statusMessage.textContent = tr('status_debating');
        }
        if (elements.consensusPercentage) {
            elements.consensusPercentage.textContent = '0%';
        }
        
        // Clear consensus bar fill
        if (elements.consensusBar) {
            const fillElement = elements.consensusBar.querySelector('.consensus-bar-fill');
            if (fillElement) {
                fillElement.style.width = '0%';
            }
            elements.consensusBar.classList.remove('complete');
        }
        
        // 14. Destroy chart if it exists
        if (window.insightChartInstance) {
            window.insightChartInstance.destroy();
            window.insightChartInstance = null;
        }
        
        // 15. Reset current speaker display
        if (elements.currentSpeaker) {
            elements.currentSpeaker.textContent = '';
        }
        
        // 16. Show question phase
        showPhase('question');
        
        // ============================================
        // Smooth Transition - Fade Back In
        // ============================================
        if (appContainer) {
            setTimeout(() => {
                appContainer.style.transition = 'opacity 0.3s ease-in';
                appContainer.style.opacity = '1';
            }, 50);
        }
        
        // ============================================
        // Smooth Scroll to Top
        // ============================================
        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        });
        
        // ============================================
        // Auto-Focus Input
        // ============================================
        setTimeout(() => {
            if (elements.questionInput) {
                elements.questionInput.focus();
            }
        }, 500);
    }, 300);
}

function initVerdictPhase() {
    // Use event delegation for dynamically created buttons
    // This ensures the New Inquiry button works even if created after page load
    document.addEventListener('click', (e) => {
        const target = e.target;
        
        // Handle New Inquiry button (can be clicked directly or on child elements)
        const isNewInquiryBtn = target.id === 'new-inquiry-btn' || 
                                target.closest('#new-inquiry-btn') ||
                                (target.closest('.btn-secondary') && target.closest('.btn-secondary').id === 'new-inquiry-btn');
        
        if (isNewInquiryBtn) {
            e.preventDefault();
            e.stopPropagation();
            // Call resetApp directly - no confirmation needed
            resetApp();
            return;
        }
        
        // Handle PDF export
        if (target.id === 'verdict-export' || target.closest('#verdict-export')) {
            e.preventDefault();
            exportToPDF();
        }
    });
    
    // Also add direct event listener as backup
    const newInquiryBtn = document.getElementById('new-inquiry-btn');
    if (newInquiryBtn) {
        newInquiryBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            resetApp();
        });
    }
}

// ============================================
// PDF Export (Virtual Window Approach)
// ============================================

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
                    const era = getThinkerEra(cleanSpeaker);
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
                <stop offset="0%" style="stop-color:#10b981;stop-opacity:1" />
                <stop offset="100%" style="stop-color:#059669;stop-opacity:1" />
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
        
        // Get current era from footer
        let currentEra = '—';
        if (elements.eraDisplay) {
            const eraText = elements.eraDisplay.textContent || '';
            // Extract era from "CURRENT ERA: 180 AD" or "SYNAPSE ERA: CONVERGENCE"
            const eraMatch = eraText.match(/CURRENT ERA:\s*(.+)|SYNAPSE ERA:\s*(.+)/i);
            if (eraMatch) {
                currentEra = (eraMatch[1] || eraMatch[2] || '—').trim();
            }
        }
        
        // Generate session ID
        const sessionId = `SYN-${Date.now().toString(36).toUpperCase()}`;
        const currentDate = new Date().toLocaleDateString('en-US', { 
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
        .certified-seal {
            display: block;
        }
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
            .certified-seal {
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
        .certified-seal {
            margin-top: 50px;
            margin-bottom: 30px;
            padding-top: 30px;
            border-top: 2px solid #000;
            text-align: center;
            page-break-inside: avoid;
        }
        .certified-seal-icon {
            font-size: 24pt;
            margin-bottom: 10px;
            color: #000;
        }
        .certified-seal-text {
            font-size: 10pt;
            letter-spacing: 3px;
            text-transform: uppercase;
            font-weight: bold;
            color: #000;
            margin: 5px 0;
        }
        .certified-seal-subtext {
            font-size: 9pt;
            letter-spacing: 2px;
            text-transform: uppercase;
            color: #666;
            margin-top: 5px;
            font-family: 'Courier New', monospace;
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
            <div class="session-info" style="margin-top: 5px; font-family: 'Courier New', monospace;">Era: ${currentEra}</div>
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
    
    <div class="certified-seal">
        <div class="certified-seal-icon">✓</div>
        <div class="certified-seal-text">SYNAPSE COUNCIL</div>
        <div class="certified-seal-subtext">CERTIFIED ANALYSIS</div>
    </div>
    
    <footer>
        <div style="margin-bottom: 10px; font-family: 'Courier New', monospace; font-size: 9pt; color: #666;">
            Era: ${currentEra}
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

// ============================================
// Initialization
// ============================================

function initAboutModal() {
    // Reset animations function
    function resetAnimations() {
        if (elements.aboutModal) {
            const processSteps = elements.aboutModal.querySelectorAll('.process-step');
            const finalTagline = elements.aboutModal.querySelector('.about-final-tagline');
            
            // Reset step animations
            processSteps.forEach(step => {
                step.style.animation = 'none';
                step.style.opacity = '0';
                step.style.transform = 'translateY(20px)';
                void step.offsetWidth; // Force reflow
                step.style.animation = '';
            });
            
            // Reset tagline animation
            if (finalTagline) {
                finalTagline.style.animation = 'none';
                finalTagline.style.opacity = '0';
                finalTagline.style.transform = 'translateY(20px)';
                void finalTagline.offsetWidth; // Force reflow
                finalTagline.style.animation = '';
            }
        }
    }
    
    // Open modal function
    function openAboutModal() {
        if (elements.aboutModal) {
            // Reset animations first (while modal is hidden)
            resetAnimations();
            
            // Show modal
            elements.aboutModal.classList.add('active');
            // Prevent body scroll when modal is open
            document.body.style.overflow = 'hidden';
            
            // Trigger animations after modal is visible
            setTimeout(() => {
                resetAnimations(); // This will restart animations
            }, 50);
        }
    }
    
    // Close modal function
    function closeAboutModal() {
        if (elements.aboutModal) {
            elements.aboutModal.classList.remove('active');
            // Restore body scroll
            document.body.style.overflow = '';
            // Reset animations for next open (after close animation completes)
            setTimeout(() => {
                resetAnimations();
            }, 350); // Wait for close animation to complete
        }
    }
    
    // Consolidated event listeners for About modal
    [elements.aboutBtn].forEach(btn => {
        if (btn) {
            btn.addEventListener('click', openAboutModal);
        }
    });
    
    if (elements.aboutClose) {
        elements.aboutClose.addEventListener('click', closeAboutModal);
    }
    
    // Close on backdrop click
    if (elements.aboutModal) {
        const backdrop = elements.aboutModal.querySelector('.about-modal-backdrop');
        if (backdrop) {
            backdrop.addEventListener('click', (e) => {
                if (e.target === backdrop) {
                    closeAboutModal();
                }
            });
        }
    }
    
    // Close on Escape key
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && elements.aboutModal?.classList.contains('active')) {
            closeAboutModal();
        }
    });
}

// ============================================
// Settings Modal (API Key Management)
// ============================================

function initSettingsModal() {
    const apiKeyInput = document.getElementById('api-key-input');
    const saveApiKeyBtn = document.getElementById('save-api-key');
    const clearApiKeyBtn = document.getElementById('clear-api-key');
    const apiKeyStatus = document.getElementById('api-key-status');
    
    // Update API key status indicator
    function updateApiKeyStatus() {
        if (!apiKeyStatus) return;
        const storedKey = localStorage.getItem('synapse_api_key');
        if (storedKey && storedKey.trim()) {
            apiKeyStatus.textContent = tr('status_linked');
            apiKeyStatus.classList.remove('status-not-linked');
            apiKeyStatus.classList.add('status-linked');
        } else {
            apiKeyStatus.textContent = tr('status_not_linked');
            apiKeyStatus.classList.remove('status-linked');
            apiKeyStatus.classList.add('status-not-linked');
        }
    }
    
    // Load existing key into input (masked)
    function loadApiKeyToInput() {
        if (!apiKeyInput) return;
        const storedKey = localStorage.getItem('synapse_api_key');
        if (storedKey && storedKey.trim()) {
            // Show masked version (first 7 chars + ...)
            const maskedKey = storedKey.substring(0, 7) + '...' + storedKey.substring(storedKey.length - 4);
            apiKeyInput.value = maskedKey;
            apiKeyInput.setAttribute('data-has-key', 'true');
        } else {
            apiKeyInput.value = '';
            apiKeyInput.removeAttribute('data-has-key');
        }
    }
    
    // Open settings modal
    function openSettingsModal() {
        if (elements.settingsModal) {
            elements.settingsModal.classList.add('active');
            document.body.style.overflow = 'hidden';
            updateApiKeyStatus();
            loadApiKeyToInput();
            if (modelInput) {
                modelInput.value = localStorage.getItem('synapse_model') || '';
                modelInput.placeholder = CONFIG.MODEL;
            }
            if (deeperInput) deeperInput.checked = getDebateMode() === 'turns';
        }
    }

    // "Deeper debate": per-turn mode, saved on change.
    const deeperInput = document.getElementById('deeper-debate-input');
    if (deeperInput) {
        deeperInput.addEventListener('change', () => {
            try {
                if (deeperInput.checked) localStorage.setItem('synapse_debate_mode', 'turns');
                else localStorage.removeItem('synapse_debate_mode');
            } catch (err) {
                deeperInput.checked = getDebateMode() === 'turns';
                showNotice(tr('notice_setting_save_failed'));
            }
        });
    }

    // Model: saved on change; empty means the default.
    const modelInput = document.getElementById('model-input');
    if (modelInput) {
        modelInput.addEventListener('change', () => {
            const value = modelInput.value.trim();
            if (value && !/^[A-Za-z0-9][A-Za-z0-9._:-]{0,63}$/.test(value)) {
                showNotice(tr('notice_invalid_model'));
                modelInput.value = localStorage.getItem('synapse_model') || '';
                return;
            }
            try {
                if (value) localStorage.setItem('synapse_model', value);
                else localStorage.removeItem('synapse_model');
            } catch (err) {
                showNotice(tr('notice_model_save_failed'));
            }
        });
    }
    
    // Close settings modal
    function closeSettingsModal() {
        if (elements.settingsModal) {
            elements.settingsModal.classList.remove('active');
            document.body.style.overflow = '';
        }
    }
    
    // Event listeners for opening modal
    [elements.apiKeyBtn].forEach(btn => {
        if (btn) {
            btn.addEventListener('click', openSettingsModal);
        }
    });
    
    // Close button
    if (elements.settingsClose) {
        elements.settingsClose.addEventListener('click', closeSettingsModal);
    }
    
    // Close on backdrop click
    if (elements.settingsModal) {
        const backdrop = elements.settingsModal.querySelector('.settings-modal-backdrop');
        if (backdrop) {
            backdrop.addEventListener('click', (e) => {
                if (e.target === backdrop) {
                    closeSettingsModal();
                }
            });
        }
    }
    
    // Close on Escape key
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && elements.settingsModal?.classList.contains('active')) {
            closeSettingsModal();
        }
    });
    
    // Save API key
    if (saveApiKeyBtn && apiKeyInput) {
        saveApiKeyBtn.addEventListener('click', () => {
            const keyValue = apiKeyInput.value.trim();
            
            // If input shows masked key, don't overwrite
            if (apiKeyInput.getAttribute('data-has-key') === 'true' && keyValue.includes('...')) {
                updateApiKeyStatus();
                return;
            }
            
            if (!keyValue || keyValue.length < 10) {
                showNotice(tr('notice_invalid_key'));
                return;
            }
            
            try {
                localStorage.setItem('synapse_api_key', keyValue);
                updateApiKeyStatus();
                loadApiKeyToInput();
                
                // Visual feedback - Success state with green color
                const originalText = saveApiKeyBtn.textContent;
                saveApiKeyBtn.textContent = currentLang === 'GR' ? 'ΑΠΟΘΗΚΕΥΘΗΚΕ!' : 'Saved!';
                saveApiKeyBtn.classList.add('btn-success');
                
                setTimeout(() => {
                    // Restore original text from translations
                    const t = translations[currentLang];
                    saveApiKeyBtn.textContent = t ? t.save_key : originalText;
                    saveApiKeyBtn.classList.remove('btn-success');
                }, 2000);
            } catch (err) {
                showNotice(tr('notice_save_failed'));
            }
        });
    }
    
    // Clear API key
    if (clearApiKeyBtn && apiKeyInput) {
        clearApiKeyBtn.addEventListener('click', () => {
            if (confirm(tr('confirm_clear_key'))) {
                try {
                    localStorage.removeItem('synapse_api_key');
                    apiKeyInput.value = '';
                    apiKeyInput.removeAttribute('data-has-key');
                    updateApiKeyStatus();
                    
                    // Visual feedback
                    clearApiKeyBtn.textContent = tr('cleared');
                    setTimeout(() => {
                        clearApiKeyBtn.textContent = tr('clear_key');
                    }, 2000);
                } catch (err) {
                    showNotice(tr('notice_clear_failed'));
                }
            }
        });
    }
    
    // Initialize status on page load
    updateApiKeyStatus();
}

function init() {
    // Set current year
    elements.currentYear.textContent = new Date().getFullYear();
    
    // Initialize phases
    initQuestionPhase();
    initSelectionPhase();
    initDebatePhase();
    initVerdictPhase();
    
    // Initialize About modal
    initAboutModal();
    
    // Initialize Settings modal
    initSettingsModal();
    
    // ============================================
    // Language Switcher - Direct Event Listeners
    // ============================================
    const langEn = document.getElementById('lang-en');
    const langGr = document.getElementById('lang-gr');
    
    if (langEn) {
        langEn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            setLanguage('EN');
        });
    }
    
    if (langGr) {
        langGr.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            setLanguage('GR');
        });
    }
    
    // ============================================
    // New Inquiry Button - Direct onclick handler
    // ============================================
    const newInquiryBtn = document.getElementById('new-inquiry-btn');
    if (newInquiryBtn) {
        newInquiryBtn.onclick = resetApp;
    }
    
    // Logo container click handler for reset (acts as Home button)
    // This makes the entire logo + title group clickable
    if (elements.logoHome) {
        elements.logoHome.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            // Show confirmation if analysis is in progress, otherwise reset immediately
            resetApp(true);
        });
    }
    
    // Initialize language on page load
    const savedLang = localStorage.getItem('selectedLang') || 'EN';
    setLanguage(savedLang);
    
    // Show initial phase
    showPhase('question');
    
    // Development only: ?api_key=... is stored when no key is set, on file:// or localhost, so a
    // crafted link cannot plant someone else's key on a hosted copy. Removed from the address bar
    // (and so from history) either way.
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.has('api_key')) {
        const isLocal = location.protocol === 'file:' || ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
        if (isLocal && !localStorage.getItem('synapse_api_key')) {
            localStorage.setItem('synapse_api_key', urlParams.get('api_key'));
        }
        urlParams.delete('api_key');
        const rest = urlParams.toString();
        history.replaceState(null, '', location.pathname + (rest ? '?' + rest : '') + location.hash);
    }
}

// Start the application
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}

