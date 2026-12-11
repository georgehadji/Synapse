/* ============================================
   SYNAPSE modals: the About and Settings dialogs.
   A classic script: it shares the global scope with the other scripts (see index.html for the order).
   init() in app.js wires them up.
   ============================================ */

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
    function saveModel() {
        if (!modelInput) return;
        const value = modelInput.value.trim();
        if (value === (localStorage.getItem('synapse_model') || '')) return;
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
    }
    if (modelInput) modelInput.addEventListener('change', saveModel);
    
    // Close settings modal
    function closeSettingsModal() {
        saveModel();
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
