
(function() {
    let lastActionSelector = "";
    let customerData = { name: "", phone: "", email: "" };

    // 1. Buttons Hijack
    function setupBridge() {
        if (document.querySelector('.booking-summary-item')) {
            const layers = document.querySelectorAll('.handshake-layer');
            layers.forEach(l => l.remove()); 
            return;
        }

        const selectors = ['.add-to-cart', '.continue-to-checkout'];
        selectors.forEach(selector => {
            const btn = document.querySelector(selector);
            const priceEl = document.querySelector('.final-price');
            const isReady = priceEl && priceEl.innerText.trim() !== "" && priceEl.innerText !== "$0.00";

            if (btn && !btn.querySelector('.handshake-layer') && isReady) {
                const layer = document.createElement('div');
                layer.className = 'handshake-layer';
                Object.assign(layer.style, {
                    position: 'absolute', top: '0', left: '0',
                    width: '100%', height: '100%', zIndex: '99999',
                    cursor: 'pointer', background: 'transparent'
                });

                layer.onclick = (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    lastActionSelector = selector;
                    openGHLPopup();
                };
                btn.style.position = 'relative';
                btn.style.pointerEvents = 'auto'; 
                btn.appendChild(layer);
            }
        });
    }

    function openGHLPopup() {
        if (document.getElementById('ghl-modal-wrap')) return;
        const url = "https://schedule.ssu-rentals.com/widget/form/gzPE7GoguLSNkUit1Rlx?notrack=true";
        const modal = `
            <div id="ghl-modal-wrap" style="position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.85); z-index:1000000; display:flex; align-items:center; justify-content:center;">
                <div style="background:#fff; width:95%; max-width:550px; border-radius:15px; position:relative; overflow:hidden;">
                    <div onclick="closeGHLPopup()" style="position:absolute; top:10px; right:20px; cursor:pointer; font-size:35px; z-index:10; color:#000;">&times;</div>
                    <iframe id="ghl-iframe" src="${url}" style="width:100%; height:600px; border:none;"></iframe>
                </div>
            </div>`;
        document.body.insertAdjacentHTML('beforeend', modal);
        startMonitoringIframe();
    }

    window.closeGHLPopup = function() {
        const m = document.getElementById('ghl-modal-wrap');
        if (m) m.remove();
    };

    function startMonitoringIframe() {
        const monitor = setInterval(() => {
            const iframe = document.getElementById('ghl-iframe');
            if (!iframe) return clearInterval(monitor);
            try {
                const doc = iframe.contentDocument || iframe.contentWindow.document;
                const nameInput = doc.querySelector('input[name="full_name"], #full_name');
                const phoneInput = doc.querySelector('input[name="phone"], #phone');
                const emailInput = doc.querySelector('input[name="email"], #email');

                if (nameInput && nameInput.value) customerData.name = nameInput.value;
                if (phoneInput && phoneInput.value) customerData.phone = phoneInput.value;
                if (emailInput && emailInput.value) customerData.email = emailInput.value;

                if (doc.querySelector('.thank-you-message') || doc.body.innerText.includes('Thank you')) {
                    sessionStorage.setItem('ghl_captured_data', JSON.stringify(customerData));
                    clearInterval(monitor);
                    handleSuccess();
                }
            } catch (e) { }
        }, 800);
    }

    function handleSuccess() {
        setTimeout(() => {
            closeGHLPopup();
            
            // 1. Pehle us button ka original action karo jis par click hua tha (Add to cart ya checkout)
            const targetBtn = document.querySelector(lastActionSelector);
            if (targetBtn) {
                const layer = targetBtn.querySelector('.handshake-layer');
                if (layer) layer.remove();
                targetBtn.style.pointerEvents = 'auto';
                targetBtn.classList.remove('disabled', 'disabled-cart');
                targetBtn.click();
            }

            // 2. FORCE REDIRECT: Chahe koi bhi button daba ho, background mein Checkout ko click kar do
            setTimeout(() => {
                const checkoutBtn = document.querySelector('.continue-to-checkout');
                if (checkoutBtn) {
                    checkoutBtn.style.pointerEvents = 'auto';
                    checkoutBtn.classList.remove('disabled', 'disabled-cart');
                    checkoutBtn.click();
                    checkoutBtn.dispatchEvent(new MouseEvent('click', {bubbles: true}));
                    
                    // Extra safety: span par bhi click kar do
                    const span = checkoutBtn.querySelector('span');
                    if (span) span.click();
                }
            }, 1000); // 1 second ka delay taake Cart update hone ka time milay

        }, 1200);
    }

    function fillNextPageFields() {
        const rawData = sessionStorage.getItem('ghl_captured_data');
        if (!rawData) return;
        const data = JSON.parse(rawData);
        const nameParts = data.name.trim().split(" ");
        const firstName = nameParts[0] || "";
        const lastName = nameParts.slice(1).join(" ") || ".";

        const fields = [
            { el: document.querySelector('#first_name'), val: firstName },
            { el: document.querySelector('#last_name'), val: lastName },
            { el: document.querySelector('#email'), val: data.email },
            { el: document.querySelector('#form-phone input'), val: data.phone }
        ];

        fields.forEach(f => {
            if (f.el && !f.el.value) {
                f.el.value = f.val;
                f.el.dispatchEvent(new Event('input', { bubbles: true }));
                f.el.dispatchEvent(new Event('change', { bubbles: true }));
            }
        });
    }

    setInterval(setupBridge, 1000);
    setInterval(fillNextPageFields, 1000); 

    const hideStyle = document.createElement('style');
    hideStyle.innerHTML = `
        .total-container { display: none !important; }
        .add-to-cart, .continue-to-checkout { pointer-events: auto !important; cursor: pointer !important; }
    `;
    document.head.appendChild(hideStyle);
})();
