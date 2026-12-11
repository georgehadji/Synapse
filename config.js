/* ============================================
   SYNAPSE config: settings every other script reads.
   A classic script: it shares the global scope with the other scripts (see index.html for the order).
   Loaded after roster.js, personas.js and engine.js, before the other app scripts.
   ============================================ */

const CONFIG = {
    // API Key: Set this manually, or pass via URL parameter (?api_key=YOUR_KEY)
    // For production, consider using a backend proxy to keep keys secure
    API_KEY: '', 
    API_URL: 'https://api.openai.com/v1/chat/completions',
    MODEL: 'gpt-6.1-terra', // default; Settings can override it (localStorage['synapse_model'])
    MIN_THINKERS: 3,
    MAX_THINKERS: 5,
    TYPEWRITER_DELAY: 20, // milliseconds per rendered text piece, only while the screen is behind the stream
    // A request is abandoned when no response or stream chunk arrives for this long.
    // shortcut: one value for all models; raise it if slow reasoning models time out.
    REQUEST_IDLE_TIMEOUT_MS: 90000,
};
