(()=>{
    function waitForElement(selector) {
        return new Promise((resolve, _) => {
            let element = document.querySelector(selector);
            if (element) {
                resolve(element);
            } else {
                new MutationObserver((mutations, observer) => {
                    element = document.querySelector(selector);
                    if (element) {
                        observer.disconnect();
                        resolve(element);
                    }
                }).observe(document, {
                    childList: true, subtree: true,
                });
            }
        });
    }

    let lastPath = "";

    function handleRouteChange() {
        const url = new URL(location);
        if (url.pathname.includes("contacts/detail/")) {
            if (lastPath === url.pathname) return;
            lastPath = url.pathname;
            waitForElement('#notes-tab').then(elm => elm.click());
        } else {
            lastPath = "";
        }
    }

    window.addEventListener("routeChangeEvent", handleRouteChange)
}).call();