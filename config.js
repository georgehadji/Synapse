/* ============================================
   SYNNOUS config: settings every other script reads.
   A classic script: it shares the global scope with the other scripts (see index.html for the order).
   Loaded in the page head, before every other script.
   ============================================ */

// The tier models, named once: the ids repeat across stages in CONFIG.TIERS, and `name` is what a council seat shows.
const TIER_MODELS = {
    sonnet: { model: 'anthropic/claude-sonnet-5.6', name: 'Claude Sonnet 5.6' },
    opus: { model: 'anthropic/claude-opus-5.6', name: 'Claude Opus 5.6' },
    hydrogen: { model: 'google/gemini-4-hydrogen', name: 'Gemini 4 Hydrogen' },
    neon: { model: 'google/gemini-4-neon', name: 'Gemini 4 Neon' },
    sol: { model: 'openai/gpt-6.2-sol', name: 'GPT-6.2 Sol' },
    astra: { model: 'openai/gpt-6.3-astra', name: 'GPT-6.3 Astra' },
    // Only as stand-ins, below: the lab's model before the one above
    sonnetBefore: { model: 'anthropic/claude-sonnet-5.5', name: 'Claude Sonnet 5.5' },
    solBefore: { model: 'openai/gpt-6.1-sol', name: 'GPT-6.1 Sol' },
};

const CONFIG = {
    // API Key: Set this manually, or pass via URL parameter (?api_key=YOUR_KEY)
    // For production, consider using a backend proxy to keep keys secure
    API_KEY: '', 
    // The providers Settings offers. Each keeps its own key and model in localStorage (`storage`);
    // `model` is the default when the Model field is empty, `models` fills its suggestions.
    PROVIDERS: {
        // Credits bought on this site (changes/109_credit-packs): the call goes to our server, paid from the signed-in
        // person's balance, so there is no key and no model to choose. Settings lists it only for whom it is open.
        credits: {
            name: 'Synnous',
            url: '/api/chat',
            storage: {},
            model: TIER_MODELS.sonnet.model, // never asked for: every mode takes its models from TIERS
            criticModel: '',
            models: [TIER_MODELS.sonnet.model],
            perDollar: 1000, // credits in a dollar of model cost; a test holds it to the server's MICRO_PER_CREDIT
        },
        openai: {
            name: 'OpenAI',
            url: 'https://api.openai.com/v1/chat/completions',
            llms: 1, // every thinker speaks through the Settings model: modes needing more are hidden (change 65)
            storage: { key: 'synapse_api_key', model: 'synapse_model', criticModel: 'synapse_critic_model' },
            model: 'gpt-6.1-terra',
            criticModel: 'gpt-6.2-sol', // Critique mode's second model; the default pair is one lab
            models: ['gpt-6.1-terra', 'gpt-6.2-sol'], // the owner's choice: GPT above version 6 only
        },
        openrouter: {
            name: 'OpenRouter',
            url: 'https://openrouter.ai/api/v1/chat/completions',
            title: 'Synnous', // sent as X-Title: OpenRouter's app attribution
            storage: { key: 'synapse_openrouter_key', model: 'synapse_openrouter_model', criticModel: 'synapse_openrouter_critic_model' },
            model: 'openai/gpt-6.1-terra', // the same model as OpenAI's default
            criticModel: 'mistralai/mistral-5-flash', // Reasoner's critic, another lab than the default model
        // Chat models Reasoner routes through OpenRouter (changes/06_openrouter/plan.md lists what was
        // left out and why), refreshed against OpenRouter's catalogue in December 2026 (change 34): the newest
        // of each lab added, ids the catalogue no longer has removed. They are suggested first; the
        // catalogue adds the rest (listModels).
        listModels: true, // Settings adds the provider's own /models list to the suggestions (modals.js)
        models: [
            'anthropic/claude-opus-5.6', 'anthropic/claude-sonnet-5.6', 'anthropic/claude-haiku-5.5', // the owner's choice: the newest Claude of each line
            'openai/gpt-6.3-astra', 'openai/gpt-6.2-astra', 'openai/gpt-6.2-astra-pro', 'openai/gpt-6.2-sol', 'openai/gpt-6.2-sol-pro',
            'openai/gpt-6.1-terra', 'openai/gpt-6.1-terra-pro', 'openai/gpt-6.1-sol', 'openai/gpt-6.1-sol-pro', // GPT above 6 only
            'google/gemini-4-neon', 'google/gemini-4-hydrogen', 'google/gemini-4-carbon', 'google/gemini-4-argon', // Gemini 4 and on only
            'google/gemma-4-31b-it', 'google/gemma-4-26b-a4b-it', 'google/gemma-3-12b-it',
            'x-ai/grok-4.7', 'x-ai/grok-4.6', // the owner's choice: Grok above 4.5 only
            'deepseek/deepseek-v4-pro', 'deepseek/deepseek-v4-flash', 'deepseek/deepseek-v4.1-flash',
            'qwen/qwen4-max', 'qwen/qwen4-35b-a3b', 'qwen/qwen3.8-max-0902', 'qwen/qwen3.8-flash', 'qwen/qwen3.8-27b', // Qwen 3.8 and 4 only
            'mistralai/mistral-5-flash', 'mistralai/mistral-5-nano', // the owner's choice: Mistral 5 Flash and Nano only (change 59)
            'moonshotai/kimi-k3.1-pro', // the owner's choice: Kimi 3.1 only
            'meta/muse-spark-1.3', 'meta/muse-ember-1.1', 'meta/muse-spark-1.2-contributor', 'meta/muse-spark-1.1', 'meta/muse-ember', 'meta-llama/llama-4-maverick', 'meta-llama/llama-4-scout',
            'meta-llama/llama-3.3-70b-instruct',
            'z-ai/glm-5.4', 'z-ai/glm-5.3', 'z-ai/glm-5.3-flash', // GLM above 5.2 only
            'xiaomi/mimo-v2.6-pro', 'xiaomi/mimo-v2.6-flash', // MiMo 2.6 only
            'minimax/minimax-m4', 'minimax/minimax-m3', 'minimax/minimax-m2.7', 'minimax/minimax-m2.5',
            'thinkingmachines/inkling', 'thinkingmachines/inkling-small', 'tencent/hy4-flash', 'tencent/hy4', 'bytedance-seed/seed-2.0-lite',
            'bytedance-seed/seed-2.0-mini', 'inclusionai/ling-3.1-flash', 'inclusionai/ling-3.0-flash', 'nvidia/nemotron-3-ultra-550b-a55b',
            'nvidia/nemotron-3-nano-30b-a3b', 'stepfun/step-5', 'stepfun/step-3.7-flash', 'nousresearch/hermes-4-405b', 'sakana/fugu-ultra', 'cohere/command-a-plus', 'cohere/command-a',
            'cohere/command-r-plus-08-2024', 'upstage/solar-pro4', 'upstage/solar-mini-4-5', 'perplexity/sonar-pro', 'perplexity/sonar',
        ],
        },
        // A FreeLLMAPI server on this computer: it routes each call to a free model (changes/18_freellmapi/plan.md).
        // `storage.address` marks a provider with no fixed URL: its server address must be set in Settings
        // (no default, so the key never goes to another program on a guessed port); `addresses` are suggestions.
        freellmapi: {
            name: 'FreeLLMAPI',
            llms: 1, // one server whose router picks the model (change 65)
            storage: { key: 'synapse_freellmapi_key', model: 'synapse_freellmapi_model', criticModel: 'synapse_freellmapi_critic_model', address: 'synapse_freellmapi_address' },
            model: 'auto',
            criticModel: '', // none: Critique needs two named models, and auto may route both to one
            models: ['auto', 'auto:smart', 'auto:fast', 'auto:reliable', 'auto:balanced'],
            addresses: ['http://localhost:3001', 'http://127.0.0.1:31415'], // Docker or source run, desktop app
            idleTimeoutMs: 180000, // its router may try several slow free providers before the first byte
            listModels: true, // its auto router hides the names Critique needs: Settings lists them (modals.js)
        },
    },
    // localStorage keys of the other settings (the provider keys are in PROVIDERS[...].storage).
    STORAGE: { provider: 'synapse_provider', tier: 'synapse_tier', lang: 'selectedLang', theme: 'synapse_theme', sidebar: 'synapse_sidebar', auth: 'synapse_auth' },
    // Accounts (changes/94_accounts). Empty url or key: nobody can sign in and the app works as without accounts. A
    // Supabase project's address and its publishable key (sb_publishable_..., public by design; never a secret key) go
    // here. `sdkIntegrity` is the hash of vendor/supabase.js (supabase-js 2.120.1, jsDelivr dist/umd/supabase.js): the
    // browser refuses the file if it differs, and a test checks it against the file.
    AUTH: {
        url: 'https://odlqbpxqtqfwggpvcids.supabase.co',
        publishableKey: 'sb_publishable_t-VBriw5ouNFsncE9E5bLg_9JkR9NTZ',
        sdkIntegrity: 'sha256-zWssIBVNVpoGsY8+c0k9sOLVmyrkTdgxegRqhhPKUkY=',
    },
    // Linked from the page footer, the About box and the PDF footer.
    CREDIT: { name: 'Polytonik', url: 'https://polytonik.co/el/?utm_source=tourkikanea&utm_medium=footer&utm_campaign=polytonik&utm_content=site-credit' }, // design and development credit: footer, About, PDF, print
    // Source excerpts a user may paste with a Decide question (changes/79_evidence-grounded-answers). Over a limit, the composer refuses.
    SOURCES: { max: 5, excerptChars: 4000, totalChars: 12000, titleChars: 120 },
    AUTO_START_DELAY: 1500, // ms a full council waits before it convenes; a deselect inside it cancels
    // A request is abandoned when no response or stream chunk arrives for this long.
    // shortcut: one value for all models; raise it if slow reasoning models time out.
    REQUEST_IDLE_TIMEOUT_MS: 90000,
    // Chart.js for the verdict's Insight Map, loaded the first time a verdict is drawn (loadChart() in
    // debate.js). Pinned by hash: this page holds the user's API key, so a changed CDN file must not
    // run. The same URL is the only script-src outside 'self' in vercel.json.
    CHART: {
        src: 'https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.js',
        integrity: 'sha256-Mh46P6mNpKqpV9EL5Xy7UU3gmJ7tj51ya10FkCzQGQQ=',
    },
    // Critique mode (changes/42_models-answer-plainly): two models review and improve each other's answer in turn.
    CRITIQUE: {
        maxRounds: 4, // relay steps after the first answer, so at most 5 model requests (plus retries)
        timeBudgetMs: 300000, // no step starts that, as slow as the slowest so far, would end later
    },
    // Refine mode (changes/47_self-refine): one model answers and revises, a grade 0-10 after each round. On
    // OpenRouter a second model from another lab grades (changes/105_model-settings), elsewhere the model grades itself.
    REFINE: {
        targetScore: 9, // the grade that ends the run (Reasoner's SR_TARGET_SCORE)
        maxRounds: 5, // rounds of grading, so at most 10 model requests (plus retries)
        maxDegraded: 2, // grades in a row that could not be read before the run stops
        timeBudgetMs: 300000, // no round starts that, as slow as the slowest so far, would end later
    },
    // Standard and Premium (changes/44_premium-tier), on OpenRouter only: the Critique pair (two labs,
    // answers first, reviews first), the Refine model (changes/47_self-refine) and its grader, and for Premium the judge model (verdict, Idea Map, idea
    // development, Socratic dialogue) and the model each company's thinkers move to, with its cost tier.
    // Picked from the Artificial Analysis leaderboard on 2026-12-17; `decide` (a model per Decide stage) and
    // Premium's OpenAI thinkers on 2026-12-18, without Fable 5.2 or GPT-6.3 Astra (changes/73_decide-judge/plan.md).
    // The thinker each seat is named after, per mode and in seat order (change 93): a name only, never a persona in
    // the prompt; chosen for a method that fits the seat's job (changes/93_thinker-names/plan.md). `died` keeps
    // living people out (a test checks it): an AI's words are never put in a living person's mouth.
    CAST: {
        debate: [{ EN: 'Aristotle', GR: 'Αριστοτέλης', died: -322 }, { EN: 'Hannah Arendt', GR: 'Χάνα Άρεντ', died: 1975 }, { EN: 'Daniel Kahneman', GR: 'Ντάνιελ Κάνεμαν', died: 2024 }],
        brainstorm: [{ EN: 'Leonardo da Vinci', GR: 'Λεονάρντο ντα Βίντσι', died: 1519 }, { EN: 'Ada Lovelace', GR: 'Έιντα Λάβλεϊς', died: 1852 }, { EN: 'Richard Feynman', GR: 'Ρίτσαρντ Φάινμαν', died: 1988 }],
        critique: [{ EN: 'Charles Darwin', GR: 'Κάρολος Δαρβίνος', died: 1882 }, { EN: 'Karl Popper', GR: 'Καρλ Πόπερ', died: 1994 }],
        refine: [{ EN: 'Benjamin Franklin', GR: 'Βενιαμίν Φραγκλίνος', died: 1790 }],
        delphi: [{ EN: 'Enrico Fermi', GR: 'Ενρίκο Φέρμι', died: 1954 }, { EN: 'Thomas Bayes', GR: 'Τόμας Μπέιζ', died: 1761 }, { EN: 'Florence Nightingale', GR: 'Φλόρενς Νάιτινγκεϊλ', died: 1910 }],
    },

    // `standIns` (changes/111_stand-in-models): the model OpenRouter asks when a stage's own cannot answer. A council seat has
    // its own `standIn`, from its own lab, so the council keeps three labs. Tests hold the rules.
    TIERS: {
        standard: { critique: [TIER_MODELS.sol.model, TIER_MODELS.hydrogen.model], refine: TIER_MODELS.sol.model, grader: TIER_MODELS.hydrogen.model,
            brainstorm: { converge: TIER_MODELS.neon.model, develop: TIER_MODELS.sonnet.model }, // changes/83_brainstorm-models
            council: [
                { ...TIER_MODELS.sonnet, standIn: TIER_MODELS.sonnetBefore.model },
                { ...TIER_MODELS.neon, standIn: TIER_MODELS.hydrogen.model },
                { ...TIER_MODELS.sol, standIn: TIER_MODELS.solBefore.model },
            ],
            standIns: {
                [TIER_MODELS.sol.model]: TIER_MODELS.solBefore.model,
                [TIER_MODELS.hydrogen.model]: TIER_MODELS.sonnet.model,
                [TIER_MODELS.sonnet.model]: TIER_MODELS.neon.model,
                [TIER_MODELS.neon.model]: TIER_MODELS.sonnet.model,
            },
            pythia: { judge: TIER_MODELS.neon.model },
            decide: { judge: TIER_MODELS.hydrogen.model, verdict: TIER_MODELS.sonnet.model, dialogue: TIER_MODELS.sonnet.model } },
        premium: {
            critique: [TIER_MODELS.astra.model, TIER_MODELS.neon.model],
            refine: TIER_MODELS.astra.model,
            grader: TIER_MODELS.neon.model,
            judge: TIER_MODELS.astra.model,
            brainstorm: { converge: TIER_MODELS.neon.model, develop: TIER_MODELS.opus.model },
            council: [
                { ...TIER_MODELS.opus, standIn: TIER_MODELS.sonnet.model },
                { ...TIER_MODELS.neon, standIn: TIER_MODELS.hydrogen.model },
                { ...TIER_MODELS.sol, standIn: TIER_MODELS.solBefore.model },
            ],
            standIns: {
                [TIER_MODELS.astra.model]: TIER_MODELS.sol.model,
                [TIER_MODELS.neon.model]: TIER_MODELS.opus.model,
                [TIER_MODELS.opus.model]: TIER_MODELS.sonnet.model,
            },
            pythia: { judge: TIER_MODELS.neon.model },
            decide: { judge: TIER_MODELS.neon.model, verdict: TIER_MODELS.opus.model, dialogue: TIER_MODELS.opus.model },
        },
    },
};
