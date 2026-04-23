(function () {
  // ---- Load SweetAlert2 once ----
  function ensureSwal(cb) {
    if (window.Swal) return cb();
    const s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/sweetalert2@11';
    s.onload = cb;
    document.head.appendChild(s);
  }

  // ---- Inject Button next to tabs ----
  function addCustomButton() {
    const bar = document.querySelector('.d-flex.bar .d-flex.lists');
    if (!bar || bar.querySelector('#myCustomBtn')) return;

    const btn = document.createElement('div');
    btn.className = 'd-flex view cursor-pointer';
    btn.id = 'myCustomBtn';
    btn.style.pointerEvents = 'auto';
    btn.style.cursor = 'pointer'; 
    btn.innerHTML = `
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M21 12L9 12M21 6L9 6M21 18L9 18
          M5 12C5 12.5523 4.5523 13 4 13
          C3.4477 13 3 12.5523 3 12
          C3 11.4477 3.4477 11 4 11
          C4.5523 11 5 11.4477 5 12Z"
          stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path>
      </svg>
      <span class="view-label" style="max-width:130px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">Export (PDF)</span>
    `;

    btn.addEventListener('click', () => ensureSwal(runFlow));
    bar.appendChild(btn);
  }

  // ---- Full flow with SweetAlert + PDF ----
  async function runFlow() {
    const { count, rowsGetter } = countSelected();
    if (count === 0) {
      await Swal.fire({
        title: 'Koi row select nahi 🔎',
        text: 'Please pehle kuch tasks select karo.',
        icon: 'warning',
        confirmButtonText: 'OK'
      });
      return;
    }

    const ask = await Swal.fire({
      title: 'PDF Export?',
      html: `Selected tasks: <b>${count}</b><br>Save as PDF par print dialog khulega.`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Export Now',
      cancelButtonText: 'Cancel'
    });
    if (!ask.isConfirmed) return;

    // progress while building html
    Swal.showLoading();
    await new Promise(r => setTimeout(r, 50)); // small tick for spinner

    try {
      generatePdfFromSelection(rowsGetter()); // uses function below
      await Swal.fire({
        title: 'Done ✅',
        text: 'PDF window/print dialog open ho gaya.',
        icon: 'success',
        confirmButtonText: 'OK'
      });
    } catch (e) {
      console.error(e);
      await Swal.fire({
        title: 'Error',
        text: 'PDF banate hue masla aaya. Console check karein.',
        icon: 'error',
        confirmButtonText: 'OK'
      });
    }
  }

  // ---- Helpers for selection count (fast) ----
  function countSelected() {
    const rows = Array.from(document.querySelectorAll('.tabulator-row'));
    const selected = rows.filter(r => {
      const chk = r.querySelector('input[type="checkbox"][aria-label="Select Row"]');
      return chk && chk.checked;
    });
    return { count: selected.length, rowsGetter: () => selected };
  }

  // ---- Your PDF builder (integrated, SweetAlert-friendly) ----
  function generatePdfFromSelection(rows) {
    // --- helpers to read row data ---
    function q(sel, root = document) { return root.querySelector(sel); }
    function qa(sel, root = document) { return Array.from(root.querySelectorAll(sel)); }

    function cellText(row, field) {
      const cell = q(`.tabulator-cell[tabulator-field="${field}"]`, row);
      if (!cell) return "";
      const el = cell.querySelector(".truncated-html-content, span, div") || cell;
      return (el.innerText || "").trim();
    }

    function getContactInfo(row) {
      const cell = q('.tabulator-cell[tabulator-field="relations.TASK_CONTACT_ASSOCIATION"]', row);
      if (!cell) return { name: "", id: "" };
      const a = cell.querySelector("a[href*='/contacts/detail/']");
      const name = a ? (a.textContent || "").trim() : "";
      let id = "";
      if (a) {
        const m = a.getAttribute("href").match(/contacts\/detail\/([^/?#]+)/);
        if (m) id = m[1];
      }
      return { name, id };
    }

    function getOwners(row) {
      const cell = q('.tabulator-cell[tabulator-field="owners"]', row);
      if (!cell) return "";
      const tips = qa("[tooltip]", cell).map(x => x.getAttribute("tooltip")).filter(Boolean);
      return tips.length ? tips.join(", ") : (cell.innerText || "").trim();
    }

    function isCompleted(row) {
      const compCell = q('.tabulator-cell[tabulator-field="properties.completed"]', row);
      return !!(compCell && (compCell.querySelector('rect[fill="#039855"]') || compCell.querySelector('circle[fill="#039855"]')));
    }

    const tasks = rows.map(r => {
      const { name: contactName, id: contactId } = getContactInfo(r);
      return {
        title: cellText(r, "properties.title") || "(No title)",
        description: cellText(r, "properties.description"),
        due: cellText(r, "properties.dueDate"),
        contactName, contactId,
        owners: getOwners(r),
        completed: isCompleted(r) ? "Yes" : "No"
      };
    });

    const css = `
      @page { size: A4; margin: 18mm; }
      body { font: 12px/1.45 system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif; color:#111827; }
      h1 { font-size: 18px; margin: 0 0 10px; }
      .kv { width: 100%; border-collapse: collapse; margin: 2px 0; }
      .kv td { padding: 6px 8px; border: 1px solid #e5e7eb; vertical-align: top; }
      .k  { width: 130px; font-weight: 600; color:#374151; background:#fafafa; }
      .desc-label { margin: 12px 0 4px; font-weight: 600; }
      .page { page-break-after: always; }
      .muted { color:#6b7280; font-size: 11px; }
      .header { display:flex; justify-content:space-between; margin-bottom:14px; }
    `;

    const now = new Date().toLocaleString();
    let html = `<!doctype html><html><head><meta charset="utf-8"><title>Tasks Export</title>
      <style>${css}</style></head><body>`;

    tasks.forEach((t) => {
      html += `
        <div class="page">
          <div class="header"><div><strong>Tasks Export</strong></div><div class="muted">${escapeHtml(now)}</div></div>
          <h1>${escapeHtml(t.title)}</h1>
          <table class="kv">
            <tr><td class="k">Completed</td><td>${escapeHtml(t.completed)}</td></tr>
            <tr><td class="k">Due</td><td>${escapeHtml(t.due || "-")}</td></tr>
            <tr><td class="k">Contact Name</td><td>${escapeHtml(t.contactName || "-")}</td></tr>
            <tr><td class="k">Contact ID</td><td>${escapeHtml(t.contactId || "-")}</td></tr>
            <tr><td class="k">Owners/Assignees</td><td>${escapeHtml(t.owners || "-")}</td></tr>
          </table>
          <div class="desc-label">Description</div>
          <div>${escapeHtml(t.description || "-").replace(/\n/g,"<br>")}</div>
        </div>`;
    });

    html += `</body></html>`;

    // open print window (user selects "Save as PDF")
    const w = window.open("", "_blank");
    w.document.open();
    w.document.write(html);
    w.document.close();
    w.focus();
    w.print();

    function escapeHtml(s) {
      return String(s).replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
    }
  }

  // ---- Keep button alive on tab changes ----
  const observer = new MutationObserver(() => addCustomButton());
  observer.observe(document.body, { childList: true, subtree: true });

  // initial try
  addCustomButton();
})();
