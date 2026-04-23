(function () {
    async function checkforformula404(callback = function () {
    }) {
        var formula404 = document.createElement('script');
        formula404.id = 'formulaloadedf404';
        formula404.src = "https://scripts.jdfunnel.com/script.php?id=webworker_init404formula";
        formula404.onload = async function () {
            callback();
        };
        if (typeof init_formula_404 === 'undefined') {
            document.head.append(formula404);
        } else {
            callback();
        }
    }

    window.showQuickMapError = () => {
        Swal.fire('Address Missing!', 'No street address available for this contact.', 'warning');
    }

    function getHtml(contact) {
        let address1 = contact.address1 || contact.address1;
        let city = contact.city;
        let state = contact.state;
        let postalCode = contact.postalCode;
        let addressUrl = address1 + " " + city + " " + state + " " + postalCode + " ";
        const googleLink = `https://www.google.com/maps?q=${encodeURIComponent(addressUrl)}`;
        const googleSLink = `https://www.google.com/search?q=${encodeURIComponent(addressUrl)}`;
        const zillowLink = `https://www.zillow.com/homes/${encodeURIComponent(addressUrl)}_rb/`;

        return `<div id="quick_map_links" class="flex gap-2 ml-2" style="margin-left: auto;"> 
            <a class="showLocationLink" data-address-missing="${address1 ? "no" : "yes"}" ${address1 && `target="_blank"`} href="${address1 ? googleSLink : "javascript:void(0)"}">
                <img src="https://storage.googleapis.com/msgsndr/fGEdlT60cGv0coO8AjhA/media/691cd155b55a597df13f3b4a.png" style="width: 27px; height:27px; border-radius: 35px; cursor: pointer;" />
            </a> 
            <a class="showLocationLink" data-address-missing="${address1 ? "no" : "yes"}" ${address1 && `target="_blank"`} href="${address1 ? googleLink : "javascript:void(0)"}">
                <img src="https://storage.googleapis.com/msgsndr/3JraClePAct4TMyUcHpH/media/67364c2761a71708afb2145d.webp" style="width: 27px; height:27px; border-radius: 35px; cursor: pointer;" />
            </a> 
            <a class="showLocationLink" data-address-missing="${address1 ? "no" : "yes"}" ${address1 && `target="_blank"`} href="${address1 ? zillowLink : "javascript:void(0)"}">
                <img src="https://storage.googleapis.com/msgsndr/3JraClePAct4TMyUcHpH/media/67364c30c43fabb958fb2128.webp" style="width: 27px; height:27px; border-radius: 35px; cursor: pointer;" />
            </a>
        </div>`
    }

    const pattern = new URLPattern({
        pathname: "/v2/location/:locationId/contacts/detail/:contactId"
    });
    let lastPath = "";

    function notesByDefault() {
        try {
            const url = new URL(location);
            if (url.pathname.includes("contacts/detail/")) {
                if (lastPath === url.pathname) return;
                lastPath = url.pathname;
                waitElement('#notes-tab').then(elm => elm.click());
            } else {
                lastPath = "";
            }
        } catch (err) {
        }
    }

    function checkAndRemoveNode(node) {
        try {
            const content = node.querySelector && node.querySelector(".note-content");
            if (!content) return;
            content.childNodes.forEach(child => {
                if (child.textContent.startsWith("http://www.w3.org/1999/xhtml")) content.removeChild(child);
            })
        } catch (err) {
        }
    }

    function notesTextNode() {
        waitElement(".hl_contact-details-right-tabs").then(target => {
            if (target.classList.contains("observerAttached")) return;
            target.classList.add("observerAttached");
            new MutationObserver((mutations) => {
                mutations.forEach(mutation => {
                    mutation.addedNodes.forEach(node => {
                        checkAndRemoveNode(node);
                        const editor = node.classList?.contains("tiptap") && node;
                        if(editor) {
                            editor.editor.view.props.handlePaste = (view, event) => {
                                event.preventDefault();
                                const text = event.clipboardData.getData("text/plain");
                                const { state, dispatch } = view;
                                const { from, to } = state.selection;
                                dispatch(state.tr.insertText(text, from, to));
                                return true;
                            };
                        }
                    })
                })
            }).observe(target, { subtree: true, childList: true});
        })
    }

    async function handleRouteChange(event) {
        notesByDefault();
        let to = event?.detail?.to;
        const page_name = to?.name;
        const contact_id = to?.params?.contact_id || pattern.exec(location.href)?.pathname.groups.contactId || "";

        if (contact_id === "") return;

        if (page_name === "contact_detail-v2" || location.href.includes("/contacts/detail/")) {
            notesTextNode();
            const contact = await rest_api_call(`contacts/${contact_id}`, "GET").then(x => x.contact);
            const quick_actions_html = getHtml(contact);
            
            // 🔧 FIXED - ab yeh kaam karega
            waitElement(".flex.items-center.gap-4.flex-1").then(parent => {
                document.querySelectorAll("#quick_map_links").forEach(x => x.remove());
                
                // Delete button ke pehle insert karein (right side)
                const deleteBtn = document.querySelector("#delete-contact-trigger");
                if (deleteBtn) {
                    deleteBtn.insertAdjacentHTML("beforebegin", quick_actions_html);
                } else {
                    // Agar delete button nahi mila to parent ke baad lagayein
                    parent.insertAdjacentHTML("afterend", quick_actions_html);
                }

                document.querySelectorAll(".showLocationLink").forEach((el) => {
                    el.addEventListener("click", function () {
                        const isAddressMissing = el.getAttribute("data-address-missing");
                        if (isAddressMissing === "yes") showQuickMapError();
                    });
                });
            })
        }
    }

    checkforformula404(async () => {
        loadScript("https://cdn.jsdelivr.net/npm/sweetalert2@11", () => {
        });
        loadScript("https://unpkg.com/leaflet@1.9.4/dist/leaflet.js", () => {
        });
        LoadCSS("https://unpkg.com/leaflet@1.9.4/dist/leaflet.css");
        handleRouteChange();
        window.addEventListener("routeChangeEvent", handleRouteChange);
    });
})();