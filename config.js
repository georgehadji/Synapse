/* ============================================
   SYNAPSE config: settings every other script reads.
   A classic script: it shares the global scope with the other scripts (see index.html for the order).
   Loaded after roster.js, personas.js and engine.js, before the other app scripts.
   ============================================ */

const CONFIG = {
    // API Key: Set this manually, or pass via URL parameter (?api_key=YOUR_KEY)
    // For production, consider using a backend proxy to keep keys secure
    API_KEY: '', 
    // The providers Settings offers. Each keeps its own key and model in localStorage (`storage`);
    // `model` is the default when the Model field is empty, `models` fills its suggestions.
    PROVIDERS: {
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
            title: 'Synapse', // sent as X-Title: OpenRouter's app attribution
            storage: { key: 'synapse_openrouter_key', model: 'synapse_openrouter_model', criticModel: 'synapse_openrouter_critic_model' },
            model: 'openai/gpt-6.1-terra', // the same model as OpenAI's default
            criticModel: 'mistralai/mistral-5-flash', // Reasoner's critic, another lab than the default model
        // Chat models Reasoner routes through OpenRouter (changes/06_openrouter/plan.md lists what was
        // left out and why), refreshed against OpenRouter's catalogue in December 2026 (change 34): the newest
        // of each lab added, ids the catalogue no longer has removed. They are suggested first; the
        // catalogue adds the rest (listModels).
        listModels: true, // Settings adds the provider's own /models list to the suggestions (modals.js)
        models: [
            'anthropic/claude-opus-5.5', 'anthropic/claude-sonnet-5.5', 'anthropic/claude-haiku-5.5', // the owner's choice: Claude 5.5 only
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
    STORAGE: { provider: 'synapse_provider', tier: 'synapse_tier', lang: 'selectedLang', theme: 'synapse_theme' },
    // Linked from the page footer, the About box and the PDF footer.
    CREDIT: { name: 'Polytonik', url: 'https://polytonik.co/el/?utm_source=tourkikanea&utm_medium=footer&utm_campaign=polytonik&utm_content=site-credit' }, // design and development credit: footer, About, PDF, print
    MIN_THINKERS: 3,
    MAX_THINKERS: 5,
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
    // Refine mode (changes/47_self-refine): one model answers, grades its own answer 0-10 and revises it.
    REFINE: {
        targetScore: 9, // the grade that ends the run (Reasoner's SR_TARGET_SCORE)
        maxRounds: 5, // rounds of grading, so at most 10 model requests (plus retries)
        maxDegraded: 2, // grades in a row that could not be read before the run stops
        timeBudgetMs: 300000, // no round starts that, as slow as the slowest so far, would end later
    },
    // Standard and Premium (changes/44_premium-tier), on OpenRouter only: the Critique pair (two labs,
    // answers first, reviews first), the Refine model (changes/47_self-refine), and for Premium the judge model (verdict, Idea Map, idea
    // development, Socratic dialogue) and the model each company's thinkers move to, with its cost tier.
    // Picked from the Artificial Analysis leaderboard on 2026-12-17; `decide` (a model per Decide stage) and
    // Premium's OpenAI thinkers on 2026-12-18, without Fable 5.2 or GPT-6.3 Astra (changes/73_decide-judge/plan.md).
    TIERS: {
        // `pythia` (changes/82_pythia-fixed-panel): the fixed panel (one lab a seat) and the judge, from the
        // Artificial Analysis index of 2026-12-19, without Fable 5.2 and GPT-6.3 Astra: Premium the best, Standard the second best.
        standard: { critique: ['openai/gpt-6.2-sol', 'google/gemini-4-hydrogen'], refine: 'openai/gpt-6.2-sol',
            brainstorm: { converge: 'google/gemini-4-carbon', develop: 'anthropic/claude-sonnet-5.5' }, // changes/83_brainstorm-models
            pythia: { panel: [{ model: 'anthropic/claude-sonnet-5.5', name: 'Claude Sonnet 5.5' }, { model: 'google/gemini-4-carbon', name: 'Gemini 4 Carbon' }, { model: 'openai/gpt-6.2-sol', name: 'GPT-6.2 Sol' }], judge: 'google/gemini-4-carbon' },
            decide: { judge: 'google/gemini-4-hydrogen', verdict: 'anthropic/claude-sonnet-5.5', dialogue: 'anthropic/claude-sonnet-5.5' } },
        premium: {
            critique: ['openai/gpt-6.3-astra', 'google/gemini-4-neon'],
            refine: 'openai/gpt-6.3-astra',
            judge: 'openai/gpt-6.3-astra',
            brainstorm: { converge: 'google/gemini-4-neon', develop: 'anthropic/claude-opus-5.5' },
            pythia: { panel: [{ model: 'anthropic/claude-opus-5.5', name: 'Claude Opus 5.5' }, { model: 'google/gemini-4-neon', name: 'Gemini 4 Neon' }, { model: 'openai/gpt-6.2-sol', name: 'GPT-6.2 Sol' }], judge: 'google/gemini-4-neon' },
            decide: { judge: 'google/gemini-4-neon', verdict: 'anthropic/claude-opus-5.5', dialogue: 'anthropic/claude-opus-5.5' },
            thinkers: {
                anthropic: { model: 'anthropic/claude-opus-5.5', price: 5 },
                openai: { model: 'openai/gpt-6.2-sol', price: 4 },
                google: { model: 'google/gemini-4-neon', price: 4 },
            },
        },
    },
};
