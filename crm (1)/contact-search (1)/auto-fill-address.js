(()=>{
    function setAndDispatch(selector, val = '') {
        let arr = ["data-q", "id", "class", "name"];
        let elm;
        for (let sel of arr) {
            elm = document.querySelector(`input[${sel}="${selector}"],select[${sel}="${selector}"]`);
            if (elm) break;
        }
        if (!elm || !val.trim()) return;
        elm.value = val;
        elm.dispatchEvent(new Event("input"));
    }

    function handleFillFields(autocomplete) {
        const contactDot = "contact.";
        let postcode = '', city, state, country;
        let place = autocomplete.getPlace();
        try {
            for (const component of place.address_components) {
                const componentType = component.types[0];
                switch (componentType) {
                    case "postal_code": {
                        postcode = `${component.long_name}${postcode}`;
                        break;
                    }
                    case "postal_code_suffix": {
                        postcode = `${postcode}-${component.long_name}`;
                        break;
                    }
                    case "locality": {
                        city = component.long_name;
                        break;
                    }
                    case "administrative_area_level_1": {
                        state = component.short_name;
                        break;
                    }
                    case "country": {
                        country = component.short_name;
                        break;
                    }
                }
            }
            try {
                setAndDispatch(contactDot + "postal_code", postcode);
                setAndDispatch(contactDot + "city", city);
                setAndDispatch(contactDot + "state", state);
                setAndDispatch(contactDot + "postal_code", postcode);
            } catch (err1) {
                console.log(err1)
            }
        } catch (err) {
            console.log(err);
        }

    }

    function pacSelectFirst(input) {
        let _addEventListener = (input.addEventListener) ? input.addEventListener : input.attachEvent;

        function addEventListenerWrapper(type, listener) {
            if (type == "keydown") {
                const orig_listener = listener;
                listener = function (event) {
                    const suggestion_selected = $(".pac-item-selected").length > 0;
                    if (event.which == 13 && !suggestion_selected) {
                        let simulated_downarrow = $.Event("keydown", {
                            keyCode: 40,
                            which: 40
                        });
                        orig_listener.apply(input, [simulated_downarrow]);
                    }

                    orig_listener.apply(input, [event]);
                };
            }

            _addEventListener.apply(input, [type, listener]);
        }

        input.addEventListener = addEventListenerWrapper;
        input.attachEvent = addEventListenerWrapper;

        const autocomplete = new google.maps.places.Autocomplete(input);
        autocomplete.addListener('place_changed', function () {
            handleFillFields(autocomplete);
            input.dispatchEvent(new Event('input'));
        });
    }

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

    function handleRouteChange() {
        if (location.href.includes("contacts/detail/")) {
            waitForElement("#contact-details .hl_contact-details-left").then(e => {
                new MutationObserver((_, observer) => {
                    try {
                        _.forEach(x => {
                            x.addedNodes.forEach(o => {
                                if (o.querySelector) {
                                    let input = o.querySelector('[name="contact.address1"]');
                                    if (input) {
                                        pacSelectFirst(input);
                                    }
                                }
                            })
                        })
                    } catch (e) {
                        observer.disconnect()
                        console.log("Error in Observer", e);
                    }
                }).observe(e, {subtree: true, childList: true})
            })
        }
    }


    function loadScript(src) {
        return new Promise((resolve, reject) => {
            let script = document.createElement('script');
            script.type = "text/javascript";
            script.src = src;
            if (script.readyState) {
                script.onreadystatechange = () => {
                    if (script.readyState == 'loaded' || script.readyState == 'complete') {
                        script.onreadystatechange = null;
                        resolve();
                    }
                }
            } else {
                script.onload = resolve;
            }
            document.head.append(script);
        })
    }

    loadScript("https://maps.googleapis.com/maps/api/js?key=API_KEY_HERE&libraries=places").then(()=>{
        handleRouteChange();
        window.addEventListener("routeChangeEvent", handleRouteChange);
    });
})()
