/* ============================================
   SYNNOUS modals: the About and Settings dialogs.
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
    const runInProgress = () => state.run.status === 'debating' || state.run.status === 'judging';

    function refuseProviderChange() {
        if (!runInProgress()) return false;
        if (providerInput) providerInput.value = getProvider();
        showNotice(tr('notice_provider_during_run'));
        return true;
    }
    
    // Update API key status indicator
    function updateApiKeyStatus() {
        applyModes(); // the key decides which modes are shown (change 65)
        renderAccount(); // ... and whether the account offers this browser's settings
        if (!apiKeyStatus) return;
        const storedKey = UserStore.get(storage().key);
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
        const storedKey = UserStore.get(storage().key);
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
    refreshSettingsFields = loadProviderFields;
    function loadProviderFields() {
        const provider = getProvider();
        if (providerInput) providerInput.value = provider;
        updateApiKeyStatus();
        loadApiKeyToInput();
        if (modelInput) {
            modelInput.value = UserStore.get(storage().model) || '';
            modelInput.placeholder = CONFIG.PROVIDERS[provider].model;
        }
        if (criticInput) {
            criticInput.value = UserStore.get(storage().criticModel) || '';
            criticInput.placeholder = CONFIG.PROVIDERS[provider].criticModel;
        }
        // The server address, only for a provider on this computer; empty means none (calls fail with no_address).
        const address = CONFIG.PROVIDERS[provider].storage.address;
        if (addressField) addressField.hidden = !address;
        if (addressError) addressError.textContent = '';
        addressInput?.removeAttribute('aria-invalid');
        if (address && addressInput) {
            addressInput.value = UserStore.get(address) || '';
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

    // Switches the stored provider and reloads its fields. Returns false if it could not be saved.
    function setProvider(id) {
        if (id !== getProvider() && refuseProviderChange()) return false;
        try {
            if (id === 'openai') UserStore.remove(CONFIG.STORAGE.provider);
            else UserStore.set(CONFIG.STORAGE.provider, id);
        } catch (err) {
            showNotice(tr('notice_setting_save_failed'));
            loadProviderFields();
            return false;
        }
        loadProviderFields();
        renderThinkers(); // the cards show each thinker's model on OpenRouter only
        applyTier(); // and Premium is offered there only
        return true;
    }

    // Provider: saved on change; the model typed for the previous provider is saved first, and a key
    // typed but not yet saved stays in the field, to be saved for the new provider.
    if (providerInput) {
        providerInput.addEventListener('change', () => {
            if (refuseProviderChange()) return;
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

    // Model and critic model (Critique mode's second model): saved on change; empty means the default.
    const modelInput = document.getElementById('model-input');
    const criticInput = document.getElementById('critic-model-input');

    // Server address: saved on change as an origin; anything but localhost or 127.0.0.1 is refused
    // (the site's Content-Security-Policy would block it) and the saved one stays. Returns false then.
    const addressField = document.getElementById('address-field');
    const addressInput = document.getElementById('address-input');
    const addressError = document.getElementById('address-error');
    const addressInvalidText = () => tr('provider_address_invalid').replace('{address}', CONFIG.PROVIDERS[getProvider()].addresses[0]);
    function saveAddress() {
        const key = storage().address;
        if (!key || !addressInput) return;
        const value = addressInput.value.trim();
        const endpoint = value ? SynnousEngine.localEndpoint(value) : '';
        if (endpoint === null) {
            // The alert region stays rendered; emptied first and filled a moment later, so the text always
            // changes and a screen reader reads it again, even when it is the same message. Not if a valid
            // address came in between (change 52).
            if (addressError) {
                addressError.textContent = '';
                setTimeout(() => { if (addressInput.hasAttribute('aria-invalid')) addressError.textContent = addressInvalidText(); }, 100);
            }
            addressInput.setAttribute('aria-invalid', 'true');
            return false;
        }
        if (addressError) addressError.textContent = '';
        addressInput.removeAttribute('aria-invalid');
        try {
            if (endpoint) UserStore.set(key, addressInput.value = new URL(endpoint).origin);
            else UserStore.remove(key);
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
        if (value === (UserStore.get(key) || '')) return;
        // OpenRouter ids carry a vendor: "anthropic/claude-sonnet-5".
        if (value && !/^[A-Za-z0-9][A-Za-z0-9._:-]{0,63}(\/[A-Za-z0-9][A-Za-z0-9._:-]{0,63})?$/.test(value)) {
            showNotice(tr('notice_invalid_model'));
            input.value = UserStore.get(key) || '';
            return;
        }
        try {
            if (value) UserStore.set(key, value);
            else UserStore.remove(key);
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
    elements.apiKeyBtn?.addEventListener('click', loadProviderFields); // each opening shows the current provider's fields
    wireDialog(elements.settingsModal, elements.apiKeyBtn, elements.settingsClose);
    // A refused address would vanish with the dialog: say so outside it.
    elements.settingsModal?.addEventListener('close', () => {
        saveModel();
        if (saveAddress() === false) showNotice(addressInvalidText());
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

            // A key that names its provider (SynnousEngine.keyOwner) saved under another: switch first,
            // and say so, so the key is never sent to the wrong service.
            const owner = SynnousEngine.keyOwner(keyValue);
            if (owner && getProvider() !== owner) {
                saveModel();
                saveAddress();
                if (!setProvider(owner)) return;
                showNotice(tr('notice_switched_provider').replaceAll('{provider}', CONFIG.PROVIDERS[owner].name));
            }
            
            try {
                UserStore.set(storage().key, keyValue);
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
                    UserStore.remove(storage().key);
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

// ============================================
// Account section of Settings (changes/94_accounts)
// ============================================

const accountEl = id => document.getElementById(id);

// Fills the Settings fields from storage again. initSettingsModal() sets it; the Account section calls it after
// it changed stored settings (a failed Delete account has already erased them).
let refreshSettingsFields = () => {};

// Says something in the Account section. `key` is a tr() key; the line keeps following the language (data-i18n).
// null clears it. It is an aria-live line, so a screen reader hears it.
function accountSay(key) {
    const line = accountEl('account-message');
    if (!key) { line.removeAttribute('data-i18n'); line.textContent = ''; return; }
    line.dataset.i18n = key;
    line.textContent = tr(key);
}

// Shows the block that fits the account state: nothing while accounts are off, the sign-in form, or the signed-in
// address. Also the dot on the Settings button. Called by app.js when the state is known, and after a key is saved.
function renderAccount(account = Auth.state) {
    const off = account.status === 'off';
    accountEl('account-section').hidden = off;
    const signedIn = account.status === 'authenticated';
    accountEl('signed-in-dot').hidden = !signedIn;
    if (off) return;
    accountEl('account-signed-out').hidden = signedIn;
    accountEl('account-signed-in').hidden = !signedIn;
    if (signedIn) {
        accountEl('account-address').textContent = account.user.email;
        // An account that has no key yet, on a browser that has one: offer it, never copy it unasked (decision 5).
        const providers = Object.values(CONFIG.PROVIDERS);
        const hasKey = providers.some(p => UserStore.get(p.storage.key));
        const browserHasKey = providers.some(p => UserStore.anonymous.get(p.storage.key));
        accountEl('account-import').hidden = hasKey || !browserHasKey;
    } else if (Auth.unavailable && !accountEl('account-message').textContent) {
        accountSay('account_unavailable');
    }
}

function initAccountSection() {
    const email = accountEl('account-email'), code = accountEl('account-code');
    const sendBtn = accountEl('account-send-code'), verifyBtn = accountEl('account-verify');
    if (!email) return;
    // A new account state starts the page over, so a council or a dialogue in progress would be lost: ask first, as Back does.
    const confirmLeave = () => {
        const running = state.run.status === 'debating' || state.run.status === 'judging';
        const ask = running ? leaveRunText() : socraticInProgress() ? 'confirm_leave_dialogue' : null;
        return !ask || confirm(tr(ask));
    };
    const showEmailStep = on => {
        accountEl('account-step-email').hidden = !on;
        accountEl('account-step-code').hidden = on;
        (on ? email : code).focus();
    };
    // One action at a time: the button is off while it runs, and a failure says why, in the shown language.
    async function attempt(button, doing, action) {
        button.disabled = true;
        accountSay(doing);
        try { await action(); return true; }
        catch (err) { accountSay(err.key || 'auth_err_generic'); return false; }
        finally { button.disabled = false; }
    }

    sendBtn.addEventListener('click', async () => {
        const address = email.value.trim();
        if (!address || !email.checkValidity()) {
            email.setAttribute('aria-invalid', 'true');
            accountSay('auth_err_email');
            email.focus();
            return;
        }
        email.removeAttribute('aria-invalid');
        if (await attempt(sendBtn, 'account_sending', () => Auth.requestCode(address))) {
            showEmailStep(false);
            accountSay('account_code_sent');
        }
    });
    verifyBtn.addEventListener('click', async () => {
        const token = code.value.trim();
        if (!token) { accountSay('auth_err_code'); code.focus(); return; }
        if (!confirmLeave()) return;
        // On success the session arrives and the page starts over; nothing more to do here.
        await attempt(verifyBtn, 'account_signing_in', () => Auth.verifyCode(email.value.trim(), token));
    });
    accountEl('account-change-email').addEventListener('click', () => { code.value = ''; accountSay(null); showEmailStep(true); });
    accountEl('account-google').addEventListener('click', () => {
        if (confirmLeave()) attempt(accountEl('account-google'), 'account_signing_in', () => Auth.signInWithGoogle());
    });
    accountEl('account-sign-out').addEventListener('click', () => {
        if (confirmLeave()) attempt(accountEl('account-sign-out'), null, () => Auth.signOut());
    });
    accountEl('account-import-btn').addEventListener('click', () => {
        if (!confirmLeave()) return;
        try {
            for (const key of savedSettingKeys()) {
                const value = UserStore.anonymous.get(key);
                if (value !== null) UserStore.set(key, value);
            }
        } catch (err) {
            accountSay('notice_setting_save_failed');
            return;
        }
        location.reload(); // the fields, the tier and the modes all show the copied settings
    });
    accountEl('account-sign-out-all').addEventListener('click', () => {
        if (confirmLeave()) attempt(accountEl('account-sign-out-all'), null, () => Auth.signOutEverywhere());
    });
    // The file is built here from the registry in userdata.js: nothing is sent anywhere, and it holds no API key.
    accountEl('account-download').addEventListener('click', async () => {
        accountSay(null);
        try {
            const data = await exportUserData(Auth.state.user.id);
            const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
            const link = Object.assign(document.createElement('a'), { href: url, download: 'synnous-my-data.json' });
            document.body.append(link);
            link.click();
            link.remove();
            setTimeout(() => URL.revokeObjectURL(url));
        } catch (err) { accountSay('account_download_failed'); }
    });
    // Delete account: the person types their email first. On success the sign-out arrives and the page starts over.
    const deleteStep = accountEl('account-delete-step'), deleteEmail = accountEl('account-delete-email');
    const deleteConfirm = accountEl('account-delete-confirm');
    const closeDelete = () => { deleteEmail.value = ''; deleteConfirm.disabled = true; deleteStep.hidden = true; };
    accountEl('account-delete').addEventListener('click', () => { accountSay(null); deleteStep.hidden = false; deleteEmail.focus(); });
    accountEl('account-delete-cancel').addEventListener('click', closeDelete);
    deleteEmail.addEventListener('input', () => {
        const mine = Auth.state.user ? Auth.state.user.email.toLowerCase() : '';
        deleteConfirm.disabled = !mine || deleteEmail.value.trim().toLowerCase() !== mine;
    });
    deleteConfirm.addEventListener('click', async () => {
        if (!confirmLeave()) return;
        deleteConfirm.disabled = true;
        accountSay('account_deleting');
        try { await eraseUserData(Auth.state.user.id); }
        catch (err) { refreshSettingsFields(); accountSay('account_delete_failed'); deleteConfirm.disabled = false; }
    });
    // Enter sends the code and signs in; there is no form, so nothing submits.
    email.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); sendBtn.click(); } });
    code.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); verifyBtn.click(); } });
    // A sign-in that came back from Google or an emailed link with an error: say it outside the closed dialog too.
    if (authReturn.failed) {
        accountSay('account_return_failed');
        showNotice(tr('account_return_failed'));
    }
}