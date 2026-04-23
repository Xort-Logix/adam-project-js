(function () {
    const style = `.goog-te-banner-frame.skiptranslate { display: none !important; } body { top: 0px !important; } .goog-logo-link, .goog-logo-link span, img[src*="translate_24dp"] { display: none !important; } .goog-te-gadget span { display: none !important; } .goog-te-gadget { font-size: 0 !important; } .goog-tooltip, .goog-tooltip div { display: none !important; } .goog-te-banner-frame { box-shadow: none !important; } .skiptranslate { display: none !important; }`;
    function changeLanguage(lang) {
        const select = document.querySelector("select.goog-te-combo");
        if (select) {
            select.value = lang;
            select.dispatchEvent(new Event("change"));
        }
    }
    function googleTranslateElementInit(defaultLang = "it") {
        new google.translate.TranslateElement(
            {
                pageLanguage: "en",
                autoDisplay: false,
            },
            "google_translate_element"
        );
        if (defaultLang !== "en") setTimeout(changeLanguage, 1500, defaultLang);
    }
    function loadScript(src) {
        return new Promise((resolve, reject) => {
            if (!src) {
                throw new Error('Script source is required');
            }
            const script = document.createElement("script");
            script.src = src;
            if (script.readyState) {
                script.onreadystatechange = () => {
                    if (script.readyState === 'loaded' || script.readyState === 'completed') {
                        script.onreadystatechange = null;
                        resolve();
                    }
                }
            } else {
                script.onload = resolve;
            }
            script.onerror = () => {
                reject(new Error(`Failed to load script: ${ src }`));
            };
            document.head.append(script);
        })
    }
    window.googleTranslateElementInit = googleTranslateElementInit;
    loadScript("//translate.google.com/translate_a/element.js?cb=googleTranslateElementInit").then(() => {
        document.body.insertAdjacentHTML('afterbegin', `<style>${ style }</style><div id="google_translate_element"></div>`);
    })
})();