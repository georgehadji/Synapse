/* ============================================
   SYNAPSE modals: the About and Settings dialogs.
   A classic script: it shares the global scope with the other scripts (see index.html for the order).
   init() in app.js wires them up.
   ============================================ */

// A <dialog> opened with showModal(): the browser moves focus in, makes the page inert, closes on
// Escape and gives focus back to the opening button. A click on the frame around the sheet closes it too.
function wireDialog(dialog, openBtn, closeBtn) {
    if (!dialog) return;
    openBtn?.addEventListener('click', () => dialog.showModal());
    closeBtn?.addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
}

function initAboutModal() {
    wireDialog(elements.aboutModal, elements.aboutBtn, elements.aboutClose);
}

// ============================================
// Settings Modal (API Key Management)
// ============================================

function initSettingsModal() {
    const apiKeyInput = document.getElementById('api-key-input');
    const saveApiKeyBtn = document.getElementById('save-api-key');
    const clearApiKeyBtn = document.getElementById('clear-api-key');
    const apiKeyStatus = document.getElementById('api-key-status');
    const providerInput = document.getElementById('provider-input');
    // Key and model are kept per provider (CONFIG.PROVIDERS[id].storage).
    const storage = () => CONFIG.PROVIDERS[getProvider()].storage;
    
    // Update API key status indicator
    function updateApiKeyStatus() {
        if (!apiKeyStatus) return;
        const storedKey = localStorage.getItem(storage().key);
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
        const storedKey = localStorage.getItem(storage().key);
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
    
    // The key, status and model fields of the current provider.
    function loadProviderFields() {
        const provider = getProvider();
        if (providerInput) providerInput.value = provider;
        updateApiKeyStatus();
        loadApiKeyToInput();
        if (modelInput) {
            modelInput.value = localStorage.getItem(storage().model) || '';
            modelInput.placeholder = CONFIG.PROVIDERS[provider].model;
        }
        if (criticInput) {
            criticInput.value = localStorage.getItem(storage().criticModel) || '';
            criticInput.placeholder = CONFIG.PROVIDERS[provider].criticModel;
        }
        if (jevField) jevField.hidden = provider !== 'openrouter';
        if (jevInput) jevInput.checked = localStorage.getItem(CONFIG.STORAGE.jev) === 'on';
        // The server address, only for a provider on this computer; empty means none (calls fail with no_address).
        const address = CONFIG.PROVIDERS[provider].storage.address;
        if (addressField) addressField.hidden = !address;
        if (addressError) addressError.hidden = true;
        if (address && addressInput) {
            addressInput.value = localStorage.getItem(address) || '';
            addressInput.placeholder = CONFIG.PROVIDERS[provider].addresses[0];
            document.getElementById('address-options')?.replaceChildren(...CONFIG.PROVIDERS[provider].addresses.map(value => {
                const option = document.createElement('option');
                option.value = value;
                return option;
            }));
        }
        const options = document.getElementById('model-options');
        if (options) {
            options.replaceChildren(...CONFIG.PROVIDERS[provider].models.map(id => {
                const option = document.createElement('option');
                option.value = id;
                return option;
            }));
        }
        loadServerModels();
    }

    // A provider with listModels (OpenRouter, FreeLLMAPI) knows its own model names: they join the
    // suggestions after the config's, read from its /models with the saved key, so Critique's two named
    // models can be picked, not guessed. Read once per page (OpenRouter's catalogue is several hundred KB),
    // again after a key is saved or the address changes. On any failure the suggestions stay the config's,
    // and a name can still be typed.
    const listedModels = new Map(); // models URL -> ids
    async function loadServerModels(fresh = false) {
        const provider = getProvider();
        const url = getUrl(provider);
        const key = getApiKey(provider);
        const options = document.getElementById('model-options');
        if (!CONFIG.PROVIDERS[provider].listModels || !url || !key || !options) return;
        const modelsUrl = url.replace(/chat\/completions$/, 'models');
        try {
            let ids = fresh ? undefined : listedModels.get(modelsUrl);
            if (!ids) {
                const response = await fetch(modelsUrl, {
                    headers: { Authorization: `Bearer ${key}` },
                    signal: AbortSignal.timeout(10000),
                });
                if (!response.ok) return;
                ids = ((await response.json()).data || []).map(m => m && m.id).filter(id => typeof id === 'string');
                listedModels.set(modelsUrl, ids);
            }
            if (getProvider() !== provider) return; // the provider changed while the list was on its way
            const known = new Set([...options.options].map(o => o.value));
            options.append(...ids.filter(id => !known.has(id) && known.add(id)).map(id => {
                const option = document.createElement('option');
                option.value = id;
                return option;
            }));
        } catch (err) {
            // No server, no list: the suggestions stay as they are.
        }
    }

    // Each opening shows the current provider's fields
    function loadSettingsFields() {
        loadProviderFields();
        if (deeperInput) deeperInput.checked = getDebateMode() === 'turns';
    }

    // Switches the stored provider and reloads its fields. Returns false if it could not be saved.
    function setProvider(id) {
        try {
            if (id === 'openai') localStorage.removeItem(CONFIG.STORAGE.provider);
            else localStorage.setItem(CONFIG.STORAGE.provider, id);
        } catch (err) {
            showNotice(tr('notice_setting_save_failed'));
            loadProviderFields();
            return false;
        }
        loadProviderFields();
        renderThinkers(); // the cards show each thinker's model on OpenRouter only
        return true;
    }

    // Provider: saved on change; the model typed for the previous provider is saved first, and a key
    // typed but not yet saved stays in the field, to be saved for the new provider.
    if (providerInput) {
        providerInput.addEventListener('change', () => {
            saveModel();
            saveAddress();
            const typed = apiKeyInput && apiKeyInput.getAttribute('data-has-key') !== 'true' ? apiKeyInput.value : '';
            setProvider(providerInput.value);
            if (typed) {
                apiKeyInput.value = typed;
                apiKeyInput.removeAttribute('data-has-key');
            }
        });
    }

    // "Deeper debate": per-turn mode, saved on change.
    const deeperInput = document.getElementById('deeper-debate-input');
    if (deeperInput) {
        deeperInput.addEventListener('change', () => {
            try {
                if (deeperInput.checked) localStorage.setItem(CONFIG.STORAGE.debateMode, 'turns');
                else localStorage.removeItem(CONFIG.STORAGE.debateMode);
            } catch (err) {
                deeperInput.checked = getDebateMode() === 'turns';
                showNotice(tr('notice_setting_save_failed'));
            }
        });
    }

    // jev, Critique's fast accept check: off unless turned on here (its price is unverified), saved on change.
    const jevField = document.getElementById('jev-field');
    const jevInput = document.getElementById('jev-input');
    if (jevInput) {
        jevInput.addEventListener('change', () => {
            try {
                if (jevInput.checked) localStorage.setItem(CONFIG.STORAGE.jev, 'on');
                else localStorage.removeItem(CONFIG.STORAGE.jev);
            } catch (err) {
                jevInput.checked = !jevInput.checked;
                showNotice(tr('notice_setting_save_failed'));
            }
        });
    }

    // Model and critic model (Critique mode's second model): saved on change; empty means the default.
    const modelInput = document.getElementById('model-input');
    const criticInput = document.getElementById('critic-model-input');

    // Server address: saved on change as an origin; anything but localhost or 127.0.0.1 is refused
    // (the site's Content-Security-Policy would block it) and the saved one stays. Returns false then.
    const addressField = document.getElementById('address-field');
    const addressInput = document.getElementById('address-input');
    const addressError = document.getElementById('address-error');
    function saveAddress() {
        const key = storage().address;
        if (!key || !addressInput) return;
        const value = addressInput.value.trim();
        const endpoint = value ? SynapseEngine.localEndpoint(value) : '';
        if (endpoint === null) {
            if (addressError) {
                addressError.textContent = tr('provider_address_invalid').replace('{address}', CONFIG.PROVIDERS[getProvider()].addresses[0]);
                addressError.hidden = false;
            }
            return false;
        }
        if (addressError) addressError.hidden = true;
        try {
            if (endpoint) localStorage.setItem(key, addressInput.value = new URL(endpoint).origin);
            else localStorage.removeItem(key);
        } catch (err) {
            showNotice(tr('notice_setting_save_failed'));
        }
    }
    if (addressInput) addressInput.addEventListener('change', () => { if (saveAddress() !== false) loadServerModels(true); });
    // A datalist suggests only the names that contain the field's text, so a field holding a model
    // offered just that model. On focus the name moves to the placeholder and the field empties, so the
    // whole list shows; left untouched, the name comes back. Emptied on purpose, it means the default.
    function showWholeList(input) {
        if (!input) return;
        input.addEventListener('focus', () => {
            if (!input.value) return;
            input.dataset.kept = input.value;
            input.dataset.placeholder = input.placeholder;
            input.placeholder = input.value;
            input.value = '';
        });
        input.addEventListener('input', () => { input.dataset.edited = 'true'; });
        input.addEventListener('blur', () => {
            if (input.dataset.kept !== undefined) {
                if (!input.value && !input.dataset.edited) input.value = input.dataset.kept;
                input.placeholder = input.dataset.placeholder;
            }
            delete input.dataset.kept;
            delete input.dataset.edited;
        });
    }
    showWholeList(modelInput);
    showWholeList(criticInput);

    function saveModelInput(input, key) {
        if (!input) return;
        // Still in the field, untouched: the name it held (showWholeList)
        const value = (input.value || (input.dataset.edited ? '' : input.dataset.kept || '')).trim();
        if (value === (localStorage.getItem(key) || '')) return;
        // OpenRouter ids carry a vendor: "anthropic/claude-sonnet-5".
        if (value && !/^[A-Za-z0-9][A-Za-z0-9._:-]{0,63}(\/[A-Za-z0-9][A-Za-z0-9._:-]{0,63})?$/.test(value)) {
            showNotice(tr('notice_invalid_model'));
            input.value = localStorage.getItem(key) || '';
            return;
        }
        try {
            if (value) localStorage.setItem(key, value);
            else localStorage.removeItem(key);
        } catch (err) {
            showNotice(tr('notice_model_save_failed'));
        }
    }
    function saveModel() {
        saveModelInput(modelInput, storage().model);
        saveModelInput(criticInput, storage().criticModel);
    }
    if (modelInput) modelInput.addEventListener('change', saveModel);
    if (criticInput) criticInput.addEventListener('change', saveModel);
    
    // Every way out (button, frame, Escape) ends in the dialog's close event, so the model is always kept
    elements.apiKeyBtn?.addEventListener('click', loadSettingsFields);
    wireDialog(elements.settingsModal, elements.apiKeyBtn, elements.settingsClose);
    // A refused address would vanish with the dialog: say so outside it.
    elements.settingsModal?.addEventListener('close', () => {
        saveModel();
        if (saveAddress() === false && addressError) showNotice(addressError.textContent);
    });

    // The privacy note: a disclosure. Click or Enter toggles it, hover shows it; Escape closes it
    // before it closes the dialog, and so does focus leaving the button.
    const privacyBtn = document.getElementById('privacy-info-icon');
    const setPrivacy = (open) => privacyBtn?.setAttribute('aria-expanded', String(open));
    privacyBtn?.addEventListener('click', () => setPrivacy(privacyBtn.getAttribute('aria-expanded') !== 'true'));
    privacyBtn?.addEventListener('blur', () => setPrivacy(false));
    elements.settingsModal?.addEventListener('cancel', (e) => {
        if (privacyBtn?.getAttribute('aria-expanded') === 'true') {
            e.preventDefault();
            setPrivacy(false);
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

            // A key that names its provider (SynapseEngine.keyOwner) saved under another: switch first,
            // and say so, so the key is never sent to the wrong service.
            const owner = SynapseEngine.keyOwner(keyValue);
            if (owner && getProvider() !== owner) {
                saveModel();
                saveAddress();
                if (!setProvider(owner)) return;
                showNotice(tr('notice_switched_provider').replaceAll('{provider}', CONFIG.PROVIDERS[owner].name));
            }
            
            try {
                localStorage.setItem(storage().key, keyValue);
                updateApiKeyStatus();
                loadApiKeyToInput();
                loadServerModels(true);
                
                // Visual feedback - Success state with green color
                saveApiKeyBtn.textContent = tr('saved');
                saveApiKeyBtn.classList.add('btn-success');
                
                setTimeout(() => {
                    saveApiKeyBtn.textContent = tr('save_key');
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
                    localStorage.removeItem(storage().key);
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
