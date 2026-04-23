
(() => {
  const STYLE_ID = 'ws-settings-modal-style';
  const MODAL_ID = 'wsSettingsModal';
  const css = `
    #${MODAL_ID}{display:none;position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.6)}
    #${MODAL_ID} .box{background:#fff;margin:5% auto;height:80%;width:86%;border:1px solid #888;border-radius:8px;position:relative;display:flex;flex-direction:column;overflow:hidden}
    #${MODAL_ID} .box iframe{flex:1 1 auto;width:100%;height:100%;border:0}
    #${MODAL_ID} .close{position:absolute;top:6px;right:16px;width:32px;height:32px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:24px;color:#666;cursor:pointer;transition:.2s}
    #${MODAL_ID} .close:hover{background:#ececec;color:#222;transform:scale(1.05)}
  `;
  if (!document.getElementById(STYLE_ID)) {
    const s = document.createElement('style');
    s.id = STYLE_ID; s.textContent = css;
    document.head.appendChild(s);
  }
  if (!document.getElementById(MODAL_ID)) {
    const html = `
      <div id="${MODAL_ID}" aria-hidden="true">
        <div class="box" role="dialog" aria-modal="true">
          <span class="close" aria-label="Close">&times;</span>
        </div>
      </div>`;
    document.body.insertAdjacentHTML('beforeend', html);
  }
  const modal = document.getElementById(MODAL_ID);
  const box   = modal.querySelector('.box');
  function buildIframeSrc() {
    const parts = location.href.split('/');
    const idx = parts.indexOf('location');
    const location_id = idx > -1 ? parts[idx + 1] : null;

    if (typeof window.getTokenUser !== 'function') throw new Error('getTokenUser not available');
    const { apiKey } = window.getTokenUser() || {};
    if (!location_id || !apiKey) throw new Error('Location ID or API key missing');

    return `https://palegoldenrod-sparrow-380965.hostingersite.com/check/auth?location=${location_id}&token=${apiKey}`;
  }

  function openModal() {

    box.querySelectorAll('iframe').forEach(n => n.remove());

    if (!box.querySelector('.close')) {
      const c = document.createElement('span'); c.className = 'close'; c.innerHTML = '&times;'; box.appendChild(c);
    }
    try {
      const src = buildIframeSrc();
      const iframe = document.createElement('iframe');
      iframe.src = src;
      box.appendChild(iframe);
      modal.style.display = 'block';
      modal.setAttribute('aria-hidden', 'false');
    } catch (err) {
      console.error('Iframe build error:', err);
      box.innerHTML = `<span class="close">&times;</span><p style="margin:auto">Failed to load content.</p>`;
      modal.style.display = 'block';
      modal.setAttribute('aria-hidden', 'false');
    }
  }

  modal.addEventListener('click', (e) => {
    if (e.target === modal || e.target.classList.contains('close')) {
      modal.style.display = 'none';
      modal.setAttribute('aria-hidden', 'true');
    }
  });

  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.dropdown.custom-dropdown-btn .dropdown-content .popup-button-custom');
    if (!btn) return;                
    e.preventDefault();
    e.stopPropagation();            
    openModal();
  }, true); 
})();

