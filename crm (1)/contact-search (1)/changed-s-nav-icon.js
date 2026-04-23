(function () {

    const ICONS = {
        dashboard: "https://cdn.msgsndr.com/sidebar-v2/icon_dashboard.svg",
        tasks: "https://storage.googleapis.com/msgsndr/DfxGoORmPoL5Z1OcfYJM/media/67b1fd4670fcfee78e2496cb.png",
        chat: "https://cdn.msgsndr.com/sidebar-v2/icon_conversations.svg",
        calendar: "https://cdn.msgsndr.com/sidebar-v2/icon_calendar.svg",
        contacts: "https://cdn.msgsndr.com/sidebar-v2/icon_contacts.svg",
        pipeline: "https://cdn.msgsndr.com/sidebar-v2/icon_opportunities.svg",
        payments: "https://cdn.msgsndr.com/sidebar-v2/icon_payments.svg"
    };

    function fix(meta, name, icon) {
        const item = document.querySelector(`a[meta="${meta}"]`);
        if (!item) return;

        const title = item.querySelector(".nav-title");
        if (title) title.textContent = name;

        const img = item.querySelector("img");
        if (img) img.src = icon;

        return item;
    }

    fix("dashboard", "Dashboard HQ", ICONS.dashboard);
    fix("opportunities", "Task Prioritarie", ICONS.tasks);
    fix("conversations", "Conversazioni", ICONS.chat);
    fix("calendars", "Calendari", ICONS.calendar);
    fix("contacts", "Contatti", ICONS.contacts);
    fix("payments", "Pagamenti", ICONS.payments);

    // Pipeline create will NOT clear menu
    const existing = document.querySelector(`a[meta="pipeline"]`);
    if (!existing) {
        const nav = document.querySelector(".hl_nav-header nav");
        if (nav) {
            const a = document.createElement("a");
            a.href = "/v2/location/MxO6QgxQN5IdqpFne8cW/opportunities/list";
            a.className = "w-full px-3 flex items-center py-2 text-sm opacity-70 hover:opacity-100";
            a.setAttribute("meta", "pipeline");

            const img = document.createElement("img");
            img.src = ICONS.pipeline;
            img.className = "h-5 w-5 mr-2";

            const span = document.createElement("span");
            span.className = "nav-title";
            span.textContent = "Pipeline";

            a.appendChild(img);
            a.appendChild(span);
            nav.appendChild(a);
        }
    }

})();