/* ============================================
   SYNAPSE engine: pure logic, no DOM, no fetch, no global state.
   Loaded as a classic script in the browser and with require() in Node tests.
   ============================================ */

// Reasoning-class models (o-series, gpt-5) reject a custom temperature and take
// max_completion_tokens. Re-check against OpenAI's model docs when changing CONFIG.MODEL.
function modelParams(model, { maxTokens, temperature }) {
    if (/^(o\d|gpt-5)/i.test(model)) return { max_completion_tokens: maxTokens };
    return { max_tokens: maxTokens, temperature };
}

// Maps an HTTP failure from the Chat Completions API to an error code that has a
// translated message (`error_<code>` in app.js). `body` is the parsed JSON or null.
function classifyHttpError(status, body) {
    const err = (body && body.error) || {};
    if (status === 401) return 'invalid_key';
    if (status === 429) {
        return err.code === 'insufficient_quota' || err.type === 'insufficient_quota' ? 'quota' : 'rate_limit';
    }
    // Project keys without model access get 403 "does not have access to model `x`".
    const namesModel = err.code === 'model_not_found'
        || /model.*(does not exist|not found)|access to model/i.test(err.message || '');
    if (status === 404 || (status >= 400 && status < 500 && namesModel)) return 'model_unavailable';
    if (status >= 500) return 'server';
    return 'unknown';
}

// Incremental decoder for the Server-Sent Events stream. push() takes decoded text of any
// size (a chunk may end mid-line) and returns events: { delta } | { finish } | { done } | { error }.
function createSseDecoder() {
    let buffer = '';

    function parseLine(line, out) {
        if (!line.startsWith('data:')) return;
        const payload = line.slice(5).trim();
        if (payload === '[DONE]') { out.push({ done: true }); return; }
        let json;
        try { json = JSON.parse(payload); } catch (_) { return; }
        if (json.error) { out.push({ error: json.error.message || 'stream error' }); return; }
        const choice = json.choices && json.choices[0];
        if (!choice) return;
        if (choice.delta && choice.delta.content) out.push({ delta: choice.delta.content });
        if (choice.finish_reason) out.push({ finish: choice.finish_reason });
    }

    return {
        push(text) {
            buffer += text;
            const lines = buffer.split(/\r?\n/);
            buffer = lines.pop();
            const out = [];
            lines.forEach(line => parseLine(line, out));
            return out;
        },
        flush() {
            const out = [];
            parseLine(buffer, out);
            buffer = '';
            return out;
        },
    };
}

const SynapseEngine = { modelParams, classifyHttpError, createSseDecoder };
if (typeof module !== 'undefined') module.exports = SynapseEngine;
