
      const customSelectIds = [
        "shape-architecture-select",
        "color-palette-select",
        "agent-select",
      ];

      function closeCustomSelects(exceptId = "") {
        for (const id of customSelectIds) {
          if (id !== exceptId) {
            document.querySelector(`[data-select-panel="${id}"]`)?.classList.remove("open");
            document.querySelector(`[data-select-target="${id}"]`)?.setAttribute("aria-expanded", "false");
          }
        }
      }

      function renderCustomSelect(select) {
        const button = document.querySelector(`[data-select-target="${select.id}"]`);
        const panel = document.querySelector(`[data-select-panel="${select.id}"]`);

        if (!button || !panel) {
          return;
        }

        const selectedOption = select.selectedOptions[0] || select.options[0];
        button.textContent = selectedOption?.textContent || "暂无可选项";
        button.disabled = select.disabled || !select.options.length;
        button.setAttribute("aria-haspopup", "listbox");
        button.setAttribute("aria-expanded", panel.classList.contains("open") ? "true" : "false");
        panel.innerHTML = "";

        for (const option of select.options) {
          const item = document.createElement("button");
          item.type = "button";
          item.className = `enhanced-select-option${option.value === select.value ? " selected" : ""}`;
          item.textContent = option.textContent;
          item.dataset.value = option.value;
          item.setAttribute("role", "option");
          item.setAttribute("aria-selected", option.value === select.value ? "true" : "false");
          item.disabled = option.disabled;
          item.addEventListener("click", (event) => {
            event.stopPropagation();
            select.value = option.value;
            panel.classList.remove("open");
            button.setAttribute("aria-expanded", "false");
            select.dispatchEvent(new Event("change", { bubbles: true }));
            renderCustomSelect(select);
          });
          panel.appendChild(item);
        }
      }

      function refreshCustomSelects() {
        for (const id of customSelectIds) {
          const select = document.querySelector(`#${id}`);
          if (select) renderCustomSelect(select);
        }
      }

      function initializeCustomSelects() {
        for (const id of customSelectIds) {
          const select = document.querySelector(`#${id}`);
          const button = document.querySelector(`[data-select-target="${id}"]`);
          const panel = document.querySelector(`[data-select-panel="${id}"]`);

          if (!select || !button || !panel) {
            continue;
          }

          button.addEventListener("click", (event) => {
            event.stopPropagation();
            const shouldOpen = !panel.classList.contains("open");
            materialPanel.classList.remove("open");
            closePalettePanel();
            closeCustomSelects(shouldOpen ? id : "");
            panel.classList.toggle("open", shouldOpen);
            button.setAttribute("aria-expanded", shouldOpen ? "true" : "false");
          });
          select.addEventListener("change", () => renderCustomSelect(select));
          new MutationObserver(() => renderCustomSelect(select)).observe(select, {
            childList: true,
            subtree: true,
            attributes: true,
          });
          renderCustomSelect(select);
        }

        document.addEventListener("click", () => closeCustomSelects());
      }
