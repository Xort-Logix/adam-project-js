(function() {
    'use strict';
    const CONFIG = {
        SAVE_BUTTON_SELECTORS: [
            'button:has-text("Save")',
            '#hr-button-v-1',
            'button.hr-button--primary:has-text("Save")',
            '.bg-gray-50 .hr-button--primary'
        ],
        INPUT_SELECTORS: 'input, textarea, [contenteditable="true"], select',
        DEBUG: false 
    };
    let isListening = false;
    let activeElement = null;

    function log(...args) {
        if (CONFIG.DEBUG) {
            console.log('[AutoSave]', ...args);
        }
    }
    function findSaveButton() {
        const selectors = [
            'button.hr-button--primary',
            '.bg-gray-50 button.hr-button--primary',
            'button:has(span:has-text("Save"))',
            'button[aria-label*="Save"]',
            '.hr-button--primary'
        ];
        for (const selector of selectors) {
            try {
                const btn = document.querySelector(selector);
                if (btn && btn.textContent && btn.textContent.trim().toLowerCase() === 'save') {
                    return btn;
                }
            } catch(e) {
            }
        }
        const buttons = document.querySelectorAll('button');
        for (const btn of buttons) {
            const text = btn.textContent?.trim().toLowerCase();
            if (text === 'save') {
                return btn;
            }
        }
        
        return null;
    }
    function clickSaveButton() {
        const saveBtn = findSaveButton();
        if (saveBtn && !saveBtn.disabled) {
            log('Clicking Save button');
            saveBtn.click();
            return true;
        }
        log('Save button not found or disabled');
        return false;
    }
    function handleClickOutside(event) {
        const target = event.target;
        
        const isInput = target.matches && target.matches(CONFIG.INPUT_SELECTORS);
        const isInsideInput = target.closest && target.closest(CONFIG.INPUT_SELECTORS);
        
        if (!isInput && !isInsideInput && activeElement) {
            log('Click outside input detected');
            setTimeout(() => {
                clickSaveButton();
                activeElement = null;
            }, 50);
        } else if (isInput || isInsideInput) {
            const inputEl = isInput ? target : target.closest(CONFIG.INPUT_SELECTORS);
            if (inputEl && document.activeElement === inputEl) {
                activeElement = inputEl;
                log('Active input:', inputEl.id || inputEl.name || 'unnamed');
            }
        }
    }
    function handleBlur(event) {
        const target = event.target;
        if (target.matches && target.matches(CONFIG.INPUT_SELECTORS)) {
            log('Input blur event:', target.id || target.name);
            setTimeout(() => {
                const newActive = document.activeElement;
                const isNewActiveInput = newActive && newActive.matches && newActive.matches(CONFIG.INPUT_SELECTORS);
                
                if (!isNewActiveInput) {
                    clickSaveButton();
                }
                activeElement = null;
            }, 100);
        }
    }

    function init() {
        if (isListening) {
            log('Already initialized');
            return;
        }
        const isContactPage = window.location.pathname.includes('/contacts/detail/');
        if (!isContactPage) {
            log('Not on contact details page, skipping');
            return;
        }
        
        log('Initializing AutoSave on contact page');
        
        document.addEventListener('click', handleClickOutside, true);
        document.addEventListener('blur', handleBlur, true);
        
        isListening = true;
        log('AutoSave initialized successfully');
    }

    function cleanup() {
        if (isListening) {
            document.removeEventListener('click', handleClickOutside, true);
            document.removeEventListener('blur', handleBlur, true);
            isListening = false;
            log('AutoSave cleaned up');
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

    window.AutoSaveCleanup = cleanup;
})();





