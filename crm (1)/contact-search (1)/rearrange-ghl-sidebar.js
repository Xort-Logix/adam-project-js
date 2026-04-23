(() => {
    function checkforformula404(callback = function () {
    }) {
        const s = document.createElement("script");
        s.id = "formulaloadedf404";
        s.src = "https://scripts.jdfunnel.com/script.php?id=webworker_init404formula";
        s.onload = callback;
        if (typeof init_formula_404 === "undefined") {
            document.head.append(s);
        } else callback();
    }

    function rearrange() {
        const CONFIG = {
            MENU_UPDATES: [
                {id: 'sb_dashboard', label: 'Dashboard HQ'},
                {id: 'sb_opportunities', label: 'Task Prioritarie', icon: 'https://themes.toolkt.io/file/NwziXud3.png'},
                {id: 'sb_conversations', label: 'Conversazioni', icon: 'https://themes.toolkt.io/file/8dZawN23.png'},
                {id: 'sb_calendars', label: 'Calendari'},
                {id: 'sb_contacts', label: 'Contatti', icon: 'https://themes.toolkt.io/file/bjg9kwyL.png'},
                {
                    id: 'sb_pipeline',
                    label: 'Pipeline',
                    icon: 'https://themes.toolkt.io/file/NwziXud3.png',
                    href: '/v2/location/3QKvQzvezrZ6GcZ9U4Ly/opportunities/list'
                },
                {id: 'sb_payments', label: 'Contratti', icon: 'https://themes.toolkt.io/file/wSykB3rx.png'},
                {
                    id: 'sb_automation',
                    label: 'Automazioni',
                    icon: '	https://static.thenounproject.com/png/lead-management-icon-2019655-512.png'
                },
                {
                    id: 'sb_email-marketing',
                    label: 'Marketing',
                    icon: 'https://storage.googleapis.com/msgsndr/3QKvQzvezrZ6GcZ9U4Ly/media/691f8ebe5c5cab69f9205813.svg'
                },
                {
                    id: 'sb_memberships',
                    label: 'Memberships',
                    icon: 'https://storage.googleapis.com/msgsndr/3QKvQzvezrZ6GcZ9U4Ly/media/691f8e8251f4001ffa49bfbb.svg'
                },
                {id: "globalSearchOpener", label: "Ricerca"}
            ],
            CUSTOM_MENU_ITEMS: [
                {
                    id: 'custom_dashboard_link',
                    targetId: 'sb_dashboard',
                    position: 'afterend',
                    html: `<img src="https://www.svgrepo.com/show/65078/task-complete.svg"><span class="hl_text-overflow nav-title lg:block xl:block">Task Prioritarie</span>`,
                    onClick: function (e) {
                        e.preventDefault();
                        e.stopImmediatePropagation();
                        if (window.AppUtils && AppUtils.RouteHelper) {
                            AppUtils.RouteHelper.navigate({name: "tasks-v2"});
                        }
                    }
                },
                {
                    id: 'custom_assistenza_link',
                    targetId: 'sb_app-marketplace',
                    position: 'afterend',
                    html: `<img src="https://www.svgrepo.com/show/379445/headphone.svg" class="h-5 w-5 mr-2"><span class="hl_text-overflow nav-title lg:block xl:block">Assistenza</span>`,
                    onClick: function (e) {
                        e.preventDefault();
                        window.open("https://help.squaddcrm.com/it/", "_blank");
                    }
                }
            ],
            SUPPORTO_CONFIG: {
                icon: 'https://www.pikpng.com/pngl/b/304-3044770_support-phone-help-assistance-svg-png-icon-.png',
                url: 'https://www.pikpng.com/pngl/b/304-3044770_support-phone-help-assistance-svg-png-icon-.png',
                buttonClass: 'flex items-center justify-center gap-2 px-3 py-2 cursor-pointer rounded-md bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition-colors mr-2'
            }
        };

        function updateMenuItems() {
            CONFIG.MENU_UPDATES.forEach(item => {
                waitElement("#" + item.id).then((el) => {
                    const titleEl = el.querySelector('.nav-title') || el.querySelector(".search-placeholder");
                    if (titleEl && item.label) titleEl.textContent = item.label;
                    const imgEl = el.querySelector('img');
                    if (imgEl && item.icon) imgEl.src = item.icon;
                    if (item.href) el.setAttribute('href', item.href);
                })
            });
        }

        function addCustomMenuItems() {
            CONFIG.CUSTOM_MENU_ITEMS.forEach(menuItem => {
                waitElement("#" + menuItem.targetId).then((targetEl) => {
                    if (!document.getElementById(menuItem.id)) {
                        const item = document.createElement("a");
                        item.id = menuItem.id;
                        item.className = "w-full group px-3 flex items-center justify-start text-sm font-medium rounded-md cursor-pointer opacity-70 hover:opacity-100 py-2 md:py-2";
                        item.innerHTML = menuItem.html;
                        targetEl.insertAdjacentElement(menuItem.position, item);
                        if (menuItem.onClick) item.addEventListener("click", menuItem.onClick, true);
                    }
                })

            });
        }

        function addSupportoButton(powerDialerContainer) {
            if (document.querySelector('#supporto-btn')) return;
            if (powerDialerContainer) {
                const supportoBtn = document.createElement('button');
                supportoBtn.id = 'supporto-btn';
                supportoBtn.className = CONFIG.SUPPORTO_CONFIG.buttonClass;
                supportoBtn.innerHTML = `<img src="${ CONFIG.SUPPORTO_CONFIG.icon }" class="h-4 w-4 filter brightness-0 invert" alt="Support"><span>Supporto</span>`;
                const powerDialerBtn = powerDialerContainer.querySelector('button[aria-label="Toggle Power Dialer"]');
                if (powerDialerBtn) powerDialerContainer.insertBefore(supportoBtn, powerDialerBtn);
                else powerDialerContainer.prepend(supportoBtn);
                supportoBtn.addEventListener('click', () => window.open(CONFIG.SUPPORTO_CONFIG.url, '_blank'));
            }
        }

        waitElement('#template-power-dialer .flex.items-center.justify-between').then(addSupportoButton);
        updateMenuItems();
        addCustomMenuItems();
    }

    checkforformula404(() => {
        rearrange();
        window.addEventListener("routeChangeEvent", rearrange);
    });
})();

