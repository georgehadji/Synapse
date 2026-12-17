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
            storage: { key: 'synapse_api_key', model: 'synapse_model', criticModel: 'synapse_critic_model' },
            model: 'gpt-6.1-terra',
            criticModel: 'gpt-6.2-sol', // Critique mode's second model; the default pair is one lab
            models: ['gpt-6.1-terra', 'gpt-6.2-sol', 'gpt-6-luna'],
        },
        openrouter: {
            name: 'OpenRouter',
            url: 'https://openrouter.ai/api/v1/chat/completions',
            title: 'Synapse', // sent as X-Title: OpenRouter's app attribution
            storage: { key: 'synapse_openrouter_key', model: 'synapse_openrouter_model', criticModel: 'synapse_openrouter_critic_model' },
            model: 'openai/gpt-6.1-terra', // the same model as OpenAI's default
            criticModel: 'mistralai/mistral-medium-3-5', // Reasoner's premium critic, another lab than the default model
        // Chat models Reasoner routes through OpenRouter (changes/06_openrouter/plan.md lists what was
        // left out and why), refreshed against OpenRouter's catalogue in December 2026 (change 34): the newest
        // of each lab added, ids the catalogue no longer has removed. They are suggested first; the
        // catalogue adds the rest (listModels).
        listModels: true, // Settings adds the provider's own /models list to the suggestions (modals.js)
        models: [
            'anthropic/claude-opus-5.5', 'anthropic/claude-sonnet-5.5', 'anthropic/claude-haiku-5.5', // the owner's choice: Claude 5.5 only
            'openai/gpt-6.3-astra', 'openai/gpt-6.2-astra', 'openai/gpt-6.2-astra-pro', 'openai/gpt-6.2-sol', 'openai/gpt-6.2-sol-pro',
            'openai/gpt-6.1-terra', 'openai/gpt-6.1-terra-pro', 'openai/gpt-6.1-sol', 'openai/gpt-6.1-sol-pro', 'openai/gpt-6-astra',
            'openai/gpt-6-astra-pro', 'openai/gpt-6-sol', 'openai/gpt-6-sol-pro', 'openai/gpt-6-luna', 'openai/gpt-6-luna-pro',
            'openai/gpt-5.6-sol', 'openai/gpt-5.6-terra', 'openai/gpt-5.6-luna', 'openai/gpt-5.6-sol-pro', 'openai/gpt-5.6-terra-pro',
            'openai/gpt-5.6-luna-pro', 'openai/gpt-5.5', 'openai/gpt-5.5-pro', 'openai/gpt-5.4', 'openai/gpt-5.4-pro', 'openai/gpt-5.4-mini',
            'openai/gpt-5.4-nano', 'openai/gpt-5', 'openai/gpt-5-mini', 'openai/gpt-5-nano', 'openai/gpt-oss-120b',
            'openai/gpt-oss-20b', 'openai/gpt-4o-mini',
            'google/gemini-4-neon', 'google/gemini-4-hydrogen', 'google/gemini-4-carbon', 'google/gemini-4-argon',
            'google/gemini-3.1-pro-preview', 'google/gemini-3.8-flash', 'google/gemini-3.7-flash', 'google/gemini-3.6-flash',
            'google/gemini-3.5-flash-lite', 'google/gemini-3.1-flash-lite', 'google/gemini-2.5-flash-lite',
            'google/gemma-4-31b-it', 'google/gemma-4-26b-a4b-it', 'google/gemma-3-12b-it',
            'x-ai/grok-4.7', 'x-ai/grok-4.6', 'x-ai/grok-4.5', 'x-ai/grok-4.3',
            'deepseek/deepseek-v4-pro', 'deepseek/deepseek-v4-flash', 'deepseek/deepseek-v4.1-flash',
            'qwen/qwen4-max', 'qwen/qwen4-35b-a3b', 'qwen/qwen3.8-max-0902', 'qwen/qwen3.8-flash', 'qwen/qwen3.8-27b', 'qwen/qwen3.7-max', 'qwen/qwen3.7-plus', 'qwen/qwen3.7-flash',
            'qwen/qwen3.6-plus', 'qwen/qwen3.6-flash', 'qwen/qwen3.6-35b-a3b', 'qwen/qwen3.6-27b', 'qwen/qwen3.5-397b-a17b',
            'qwen/qwen3.5-122b-a10b', 'qwen/qwen3.5-35b-a3b', 'qwen/qwen3.5-27b', 'qwen/qwen3.5-9b', 'qwen/qwen3.5-flash-02-23', 'qwen/qwen3-30b-a3b',
            'mistralai/mistral-large-4-0', 'mistralai/mistral-large-2512', 'mistralai/mistral-medium-3-5', 'mistralai/mistral-small-2603',
            'mistralai/mistral-small-3.2-24b-instruct', 'mistralai/ministral-14b-2512', 'mistralai/ministral-3b-2512',
            'moonshotai/kimi-k3.1-pro', 'moonshotai/kimi-k3', 'moonshotai/kimi-k2.6', 'moonshotai/kimi-k2.5',
            'meta/muse-spark-1.3', 'meta/muse-ember-1.1', 'meta/muse-spark-1.2-contributor', 'meta/muse-spark-1.1', 'meta/muse-ember', 'meta-llama/llama-4-maverick', 'meta-llama/llama-4-scout',
            'meta-llama/llama-3.3-70b-instruct',
            'z-ai/glm-5.4', 'z-ai/glm-5.3', 'z-ai/glm-5.3-flash', 'z-ai/glm-5.2',
            'xiaomi/mimo-v2.6-pro', 'xiaomi/mimo-v2.6-flash',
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
    STORAGE: { provider: 'synapse_provider', debateMode: 'synapse_debate_mode', jev: 'synapse_jev', lang: 'selectedLang', theme: 'synapse_theme' },
    // Linked from the page footer, the About box and the PDF footer.
    CREDIT: { name: 'Polytonik', url: 'https://polytonik.co/el/?utm_source=tourkikanea&utm_medium=footer&utm_campaign=polytonik&utm_content=site-credit' }, // design and development credit: footer, About, PDF, print
    MIN_THINKERS: 3,
    MAX_THINKERS: 5,
    AUTO_START_DELAY: 1500, // ms a full council waits before it convenes; a deselect inside it cancels
    TYPEWRITER_DELAY: 20, // milliseconds per rendered text piece, only while the screen is behind the stream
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
    // Critique mode (changes/21_iterative-critique): Reasoner's iterative critique between two thinkers.
    CRITIQUE: {
        maxRounds: 4, // at most 8 model requests, plus up to 4 jev checks
        acceptScore: 8, // an ACCEPT needs every dimension at or above it
        window: 3, // real rounds the plateau and stalemate rules look at
        plateauDelta: 0.5, // mean scores of those rounds closer than this: the scores stopped moving
        degradedLimit: 2, // unreadable rounds in a row that end the run
        timeBudgetMs: 300000, // no round starts that, as slow as the slowest so far, would end later
        // jev: TypeSafe's scoring model on OpenRouter, the fast accept check (Settings can turn it off)
        jevUrl: 'https://openrouter.ai/api/v1/systemone',
        jevModel: 'typesafe/jev-1.13',
        jevTimeoutMs: 5000,
        jevMaxChars: 8000, // a question and answer longer than this skip jev
    },
};
