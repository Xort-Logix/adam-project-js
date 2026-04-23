async function checkforformula404(callback = function () {}) {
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
checkforformula404();
(async function() {
    const locationId = "7rqWPt5kTZujLsUSWBnU";
    async function loadAgGridEnterprise() {
        return new Promise((resolve) => {
            if (window.agGrid && window.agGrid.LicenseManager) {
                resolve(); return;
            }
            const script = document.createElement('script');
            script.src = "https://cdn.jsdelivr.net/npm/ag-grid-enterprise@31.0.3/dist/ag-grid-enterprise.min.js";
            const style1 = document.createElement('link');
            style1.rel = 'stylesheet'; style1.href = 'https://cdn.jsdelivr.net/npm/ag-grid-enterprise@31.0.3/styles/ag-grid.css';
            const style2 = document.createElement('link');
            style2.rel = 'stylesheet'; style2.href = 'https://cdn.jsdelivr.net/npm/ag-grid-enterprise@31.0.3/styles/ag-theme-alpine.css';
            document.head.append(style1, style2, script);
            script.onload = () => resolve();
        });
    }
    function injectButton() {
        const target = document.querySelector('#tb_business');
        if (target && !document.querySelector('#btn-open-hierarchy')) {
            const btn = document.createElement('button');
            btn.id = 'btn-open-hierarchy';
            btn.innerText = 'View Family Hierarchy';
            btn.style = 'margin-left: 10px; padding: 6px 15px; border-radius: 4px; font-weight: bold; cursor: pointer; background: #188BF6; color: white; border: none; align-self: center;';

            target.parentNode.insertBefore(btn, target.nextSibling);

            btn.onclick = async () => {
                btn.innerText = 'Loading...';
                await loadAgGridEnterprise();
                const contactIdMatch = window.location.href.match(/contacts\/detail\/([a-zA-Z0-9]+)/);
                if (contactIdMatch) await startHierarchyProcess(contactIdMatch[1]);
                btn.innerText = 'View Family Hierarchy';
            };
        }
    }


    const observer = new MutationObserver(() => injectButton());
    observer.observe(document.body, { childList: true, subtree: true });
    injectButton(); // Initial check

    async function startHierarchyProcess(currentContactId) {
        const response = await rest_api_call(`contacts/?locationId=${locationId}&limit=100`, "GET");
        const allContacts = response.contacts || [];

        const buildTree = (parentId) => {
            return allContacts
                .filter(c => c.customFields && c.customFields.some(cf => cf.value === parentId))
                .map(child => ({
                    ...child,
                    children: buildTree(child.id) 
                }));
        };

        const hierarchyData = buildTree(currentContactId);
        showAgGridPopup(hierarchyData);
    }

    function showAgGridPopup(rowData) {
        if (document.getElementById('ag-overlay')) document.getElementById('ag-overlay').remove();

        const overlay = document.createElement('div');
        overlay.id = 'ag-overlay';
        overlay.style = 'position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.85); z-index: 999999; display: flex; justify-content: center; align-items: center;';

        const modal = document.createElement('div');
        modal.className = 'ag-theme-alpine';
        modal.style = 'width: 90%; height: 85%; background: white; border-radius: 12px; position: relative; padding: 20px;';

        modal.innerHTML = `
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px;">
                <h2 style="margin: 0; font-family: sans-serif; font-size: 1.2rem;">Contact Hierarchy Tree</h2>
                <button id="close-ag" style="cursor: pointer; background: #ED4141; color: white; border: none; padding: 8px 16px; border-radius: 6px;">Close</button>
            </div>
            <div id="hierarchyGrid" style="height: calc(100% - 60px); width: 100%;"></div>
        `;

        overlay.appendChild(modal);
        document.body.appendChild(overlay);
        document.getElementById('close-ag').onclick = () => overlay.remove();

        const gridOptions = {
            columnDefs: [
                { field: 'contactName', headerName: 'Contact Name', cellRenderer: 'agGroupCellRenderer', flex: 1 },
                { field: 'email', headerName: 'Email', flex: 1 },
                {
                    headerName: 'Action',
                    cellRenderer: params => `<a href="https://app.gohighlevel.com/v2/location/${locationId}/contacts/detail/${params.data.id}" target="_blank" style="color:#188bf6; font-weight:bold; text-decoration:none;">View Profile</a>`
                }
            ],
            rowData: rowData,
            masterDetail: true,
            isRowMaster: (data) => data && data.children && data.children.length > 0,
            detailCellRendererParams: {
                detailGridOptions: {
                    columnDefs: [
                        { field: 'contactName', headerName: 'Child/Grandchild Name', cellRenderer: 'agGroupCellRenderer', flex: 1 },
                        { field: 'email', headerName: 'Email', flex: 1 },
                        { headerName: 'Action', cellRenderer: params => `<a href="https://app.gohighlevel.com/v2/location/${locationId}/contacts/detail/${params.data.id}" target="_blank">Open</a>` }
                    ],
                    masterDetail: true,
                    isRowMaster: (data) => data && data.children && data.children.length > 0,
                    detailCellRendererParams: {
                        getDetailRowData: (params) => params.successCallback(params.data.children)
                    }
                },
                getDetailRowData: (params) => params.successCallback(params.data.children)
            }
        };

        agGrid.createGrid(document.querySelector('#hierarchyGrid'), gridOptions);
    }
})();