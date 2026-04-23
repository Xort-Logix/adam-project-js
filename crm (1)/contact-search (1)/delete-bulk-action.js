(function () {
    // Wait for GHL navigation bar to be available
    const waitForTopNav = setInterval(() => {
      const emailTab = document.querySelector('#tb_email-builder');
      if (!emailTab) return;
  
      clearInterval(waitForTopNav);
  
      // Create Button
      const btn = document.createElement('button');
      btn.textContent = '🗑️ Bulk Delete';
      btn.style.marginLeft = '10px';
      btn.style.backgroundColor = '#ef4444'; 
      btn.style.color = '#fff';
      btn.style.padding = '6px 12px';
      btn.style.borderRadius = '6px';
      btn.style.cursor = 'pointer';
      btn.style.fontSize = '0.875rem';
      btn.style.border = 'none';
  
      // Add click event
      btn.onclick = function () {
        document.querySelector('#customModalGHL').style.display = 'flex';
      };
  
      // Inject button after Emails tab
      emailTab.parentElement.appendChild(btn);
  
      // Inject Modal HTML
      const modalHTML = `
        <div id="customModalGHL" style="display:none;position:fixed;top:0;left:0;width:100vw;height:100vh;background:rgba(0,0,0,0.5);z-index:9999;align-items:center;justify-content:center;">
          <div style="background:#fff;padding:20px;border-radius:10px;width:90%;max-width:500px;max-height:90vh;overflow:auto;box-shadow:0 0 20px rgba(0,0,0,0.2);">
            <h2 style="font-size:1.25rem;margin-bottom:10px;">🗂️ Bulk Delete Email Templates</h2>
            <p>Select folders or templates you want to delete:</p>
            <h3 style="margin-top:10px;font-size:1.1rem;">📁 Folders</h3>
            <ul style="list-style:none;padding-left:0;">
              <li><input type="checkbox" id="folder1"> <label for="folder1">Promotions</label></li>
              <li><input type="checkbox" id="folder2"> <label for="folder2">Follow-Up</label></li>
              <li><input type="checkbox" id="folder3"> <label for="folder3">Holiday Campaigns</label></li>
            </ul>
            <h3 style="margin-top:15px;font-size:1.1rem;">📄 Templates</h3>
            <ul style="list-style:none;padding-left:0;">
              <li><input type="checkbox" id="template1"> <label for="template1">Welcome Email</label></li>
              <li><input type="checkbox" id="template2"> <label for="template2">Special Offer</label></li>
              <li><input type="checkbox" id="template3"> <label for="template3">Reminder</label></li>
            </ul>
            <div style="text-align:right;margin-top:20px;">
              <button onclick="document.getElementById('customModalGHL').style.display='none'" style="margin-right:10px;padding:6px 12px;background:#ccc;border:none;border-radius:6px;cursor:pointer;">Cancel</button>
              <button onclick="alert('Deleting selected templates...')" style="padding:6px 12px;background:#ef4444;color:#fff;border:none;border-radius:6px;cursor:pointer;">Delete Selected</button>
            </div>
          </div>
        </div>
      `;
  
      const modalContainer = document.createElement('div');
      modalContainer.innerHTML = modalHTML;
      document.body.appendChild(modalContainer);
    }, 1000);
  })();