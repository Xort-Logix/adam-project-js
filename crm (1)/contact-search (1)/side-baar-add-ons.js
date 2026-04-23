// ==UserScript==
// @name         Sidebar Customizer with Lock & Full Color Control
// @version      2.0
// @description  Customize GHL sidebar: rename, icon, text color, background + hover color + lock menus
// @match        *://*/v2/location/*
// @grant        none
// ==/UserScript==

(function () {
    setTimeout(() => {
      const target = document.querySelector(".hl_nav-settings");
      if (!target) return alert("Sidebar not ready.");
      const existingBtn = document.getElementById("openSidebarEditorBtn");
      if (existingBtn) return;
  
      const editBtn = document.createElement("button");
      editBtn.id = "openSidebarEditorBtn";
      editBtn.textContent = "🛠️ Edit Sidebar";
      editBtn.style = `
        margin: 10px;
        padding: 10px 20px;
        background: #6366f1;
        color: white;
        font-weight: bold;
        border: none;
        border-radius: 8px;
        cursor: pointer;
        box-shadow: 0 4px 10px rgba(0,0,0,0.2);
      `;
      target.prepend(editBtn);
  
      editBtn.onclick = () => {
        if (document.getElementById("sidebar-editor")) return;
  
        const items = [...document.querySelectorAll(".hl_nav-header a")].map(link => {
          const title = link.querySelector(".nav-title")?.innerText.trim();
          const icon = link.querySelector("img")?.src || "";
          return {
            title,
            originalTitle: title,
            originalIcon: icon,
            link,
            iconEl: link.querySelector("img"),
            titleEl: link.querySelector(".nav-title")
          };
        }).filter(i => i.title);
  
        // 🔒 Lock Specific Menus with Password
        const lockedMenus = {
          "Marketing": "1234",
          "Sites": "abcd",
          "Automation": "pass123"
        };
  
        Object.entries(lockedMenus).forEach(([lockedTitle, password]) => {
          const targetLink = items.find(i => i.title === lockedTitle)?.link;
          if (targetLink) {
            targetLink.addEventListener("click", (e) => {
              e.preventDefault();
              e.stopPropagation();
              const input = prompt(`🔒 "${lockedTitle}" is protected. Enter password:`);
              if (input === password) {
                window.location.href = targetLink.href;
              } else {
                alert("❌ Incorrect password.");
              }
            });
          }
        });
  
        const overlay = document.createElement("div");
        overlay.id = "sidebar-editor";
        overlay.style = `
          position: fixed; inset: 0;
          background: rgba(17, 24, 39, 0.8);
          backdrop-filter: blur(5px);
          display: flex; justify-content: center; align-items: center;
          z-index: 9999;
        `;
  
        const panel = document.createElement("div");
        panel.style = `
          background: white;
          width: 95%;
          max-width: 1100px;
          max-height: 90vh;
          overflow-y: auto;
          border-radius: 12px;
          padding: 30px;
          box-shadow: 0 10px 30px rgba(0,0,0,0.3);
        `;
  
        const title = document.createElement("h2");
        title.textContent = "🎨 Customize Sidebar Menu";
        title.style = "font-size: 24px; text-align: center; margin-bottom: 20px;";
        panel.appendChild(title);
  
        // 🎨 Sidebar Background Changer
        const bgLabel = document.createElement("label");
        bgLabel.textContent = "Sidebar Background:";
        bgLabel.style = "margin-bottom: 10px; display: block; font-weight: 500;";
  
        const bgInput = document.createElement("input");
        bgInput.type = "color";
        bgInput.value = "#0D0D0D";
        bgInput.style = "margin-bottom: 20px; margin-left: 10px; height: 34px; cursor: pointer;";
        bgInput.oninput = (e) => {
          const sidebarEl = document.querySelector(".hl_nav-header");
          if (sidebarEl) sidebarEl.style.backgroundColor = e.target.value;
        };
        panel.appendChild(bgLabel);
        panel.appendChild(bgInput);
  
        // Headers
        const headerRow = document.createElement("div");
        headerRow.style = "display: flex; font-weight: bold; padding: 10px 0; border-bottom: 1px solid #e5e7eb;";
        ["Old Menu",  "Rename", "Icon URL", "Text Color", "BG Color", "Hover Color", "Preview", "Reset"].forEach(h => {
          const div = document.createElement("div");
          div.textContent = h;
          div.style = "flex: 1; padding: 0 10px;";
          headerRow.appendChild(div);
        });
        panel.appendChild(headerRow);
  
        const container = document.createElement("div");
  
        items.forEach((item, i) => {
          const row = document.createElement("div");
          row.style = "display: flex; align-items: center; padding: 10px 0; border-bottom: 1px solid #f3f4f6; gap: 10px; flex-wrap: wrap;";
  
          const oldName = document.createElement("div");
          oldName.textContent = item.originalTitle;
          oldName.style = "flex: 1; padding: 0 10px; font-weight: 500;";
  
          const renameInput = document.createElement("input");
          renameInput.placeholder = "Rename";
          renameInput.setAttribute("data-type", "name");
          renameInput.setAttribute("data-index", i);
          renameInput.style = "flex: 1; padding: 8px; border: 1px solid #ccc; border-radius: 6px;";
  
          const iconInput = document.createElement("input");
          iconInput.placeholder = "Icon URL";
          iconInput.setAttribute("data-type", "icon");
          iconInput.setAttribute("data-index", i);
          iconInput.style = "flex: 1; padding: 8px; border: 1px solid #ccc; border-radius: 6px;";
  
          const textColorInput = document.createElement("input");
          textColorInput.type = "color";
          textColorInput.setAttribute("data-type", "color");
          textColorInput.setAttribute("data-index", i);
          textColorInput.style = "width: 40px; height: 34px; border: none; background: transparent; cursor: pointer;";
          textColorInput.value = "#000000";
          textColorInput.oninput = (e) => {
            if (item.titleEl) item.titleEl.style.color = e.target.value;
          };
  
          const bgColorInput = document.createElement("input");
          bgColorInput.type = "color";
          bgColorInput.style = "width: 40px; height: 34px; border: none; background: transparent; cursor: pointer;";
          bgColorInput.oninput = (e) => {
            item.link.style.backgroundColor = e.target.value;
          };
  
          const hoverColorInput = document.createElement("input");
          hoverColorInput.type = "color";
          hoverColorInput.style = "width: 40px; height: 34px; border: none; background: transparent; cursor: pointer;";
          hoverColorInput.oninput = (e) => {
            const color = e.target.value;
            item.link.addEventListener("mouseenter", () => item.link.style.backgroundColor = color);
            item.link.addEventListener("mouseleave", () => item.link.style.backgroundColor = bgColorInput.value || "transparent");
          };
  
          const preview = document.createElement("img");
          preview.src = item.originalIcon;
          preview.style = "width: 20px; height: 20px; object-fit: contain; border: 1px solid #ddd; border-radius: 4px;";
          iconInput.oninput = e => preview.src = e.target.value;
  
          const resetBtn = document.createElement("button");
          resetBtn.textContent = "↩";
          resetBtn.title = "Reset";
          resetBtn.style = "padding: 6px 10px; background: #e5e7eb; border: none; border-radius: 5px;";
          resetBtn.onclick = () => {
            item.titleEl.textContent = item.originalTitle;
            item.titleEl.style.color = "#000";
            item.link.style.backgroundColor = "transparent";
            if (item.iconEl.tagName === "IMG") item.iconEl.src = item.originalIcon;
          };
  
          row.append(oldName, renameInput, iconInput, textColorInput, bgColorInput, hoverColorInput, preview, resetBtn);
          container.appendChild(row);
        });
  
        panel.appendChild(container);
  
        const btnRow = document.createElement("div");
        btnRow.style = "margin-top: 30px; display: flex; justify-content: flex-end; gap: 10px;";
  
        const cancel = document.createElement("button");
        cancel.textContent = "Cancel";
        cancel.style = "padding: 10px 20px; background: #f3f4f6; border: none; border-radius: 6px;";
        cancel.onclick = () => overlay.remove();
  
        const apply = document.createElement("button");
        apply.textContent = "✅ Apply";
        apply.style = "padding: 10px 24px; background: #10b981; color: white; font-weight: bold; border: none; border-radius: 6px;";
        apply.onclick = () => {
          const nameInputs = panel.querySelectorAll("input[data-type='name']");
          const iconInputs = panel.querySelectorAll("input[data-type='icon']");
          const colorInputs = panel.querySelectorAll("input[data-type='color']");
  
          nameInputs.forEach(input => {
            const index = input.dataset.index;
            const newVal = input.value.trim();
            if (newVal) items[index].titleEl.textContent = newVal;
          });
  
          iconInputs.forEach(input => {
            const index = input.dataset.index;
            const newIcon = input.value.trim();
            const el = items[index].iconEl;
            if (newIcon && el) el.src = newIcon;
          });
  
          colorInputs.forEach(input => {
            const index = input.dataset.index;
            const newColor = input.value.trim();
            if (newColor && items[index].titleEl) {
              items[index].titleEl.style.color = newColor;
            }
          });
  
          overlay.remove();
        };
  
        btnRow.append(cancel, apply);
        panel.appendChild(btnRow);
        overlay.appendChild(panel);
        document.body.appendChild(overlay);
      };
    }, 3000);
  })();
  