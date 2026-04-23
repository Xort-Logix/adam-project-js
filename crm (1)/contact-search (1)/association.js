(() => {

    function checkforformula404(callback = function(){}) {
        const s = document.createElement("script");
        s.id = "formulaloadedf404";
        s.src = "https://scripts.jdfunnel.com/script.php?id=webworker_init404formula";
        s.onload = callback;
        if (typeof init_formula_404 === "undefined") {
            document.head.append(s);
        } else callback();
    }

    async function runAssocCheck() {
        const url = window.location.href;
        const locMatch = url.match(/location\/([^/]+)/);
        const recMatch = url.match(/contacts\/detail\/([^/?]+)/);
        if (!locMatch || !recMatch) return;

        const locationId = locMatch[1];
        const recordId = recMatch[1];
        const qs = `locationId=${encodeURIComponent(locationId)}&relationsCount=true&recordId=${encodeURIComponent(recordId)}`;
        const path = `associations/objectKey/contact?${qs}`;
        const full = `https://services.leadconnectorhq.com/${path}`;

        let data = null;

        if (typeof rest_api_call === "function") {
            try { data = await rest_api_call(path, "GET"); } catch {}
        }
        if (!data) {
            try {
                const r = await fetch(full, {method:"GET",credentials:"include",headers:{Accept:"application/json"}});
                if (!r.ok) return;
                data = await r.json();
            } catch { return; }
        }

        const count = data?.relationsCount?.find(r => r.objectKey === "contact")?.count || 0;
        const tab = document.querySelector("#associations-tab");
        if (!tab) return;

        const dot = tab.querySelector(".assoc-dot");

        if (count >= 1) {
            if (!dot) {
                const d = document.createElement("span");
                d.className = "assoc-dot";
                d.style.cssText = "position:absolute;top:8px;right:8px;border-radius:50%;animation:glowPulse 1.8s ease-in-out infinite;width:3px;height:3px;background:#ff0000;box-shadow:0 0 14px 6px rgba(255,0,0,0.7),0 0 26px 17px rgba(255,0,0,1),inset 0 0 24px 22px rgba(255,0,0,1);";
                tab.style.position = tab.style.position || "relative";
                tab.appendChild(d);
            }
        } else {
            if (dot) dot.remove();
        }
    }

    function isContactDetail() {
        const p = window.location.pathname;
        return p.includes("/v2/location/") && p.includes("/contacts/detail/");
    }

    function trigger() {
        if (isContactDetail()) runAssocCheck();
    }

    checkforformula404(() => {
        trigger();
        window.addEventListener("routeChangeEvent", trigger);
    });

})();
