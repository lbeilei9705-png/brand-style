      const materialZoom = document.createElement("div");
      materialZoom.className = "material-zoom";
      materialZoom.setAttribute("aria-hidden", "true");

      function hideMaterialZoom() {
        materialZoom.remove();
      }

      function showMaterialZoom(button, material) {
        materialZoom.replaceChildren(createMaterialPreview(material), material.name);
        document.body.appendChild(materialZoom);
        const bounds = button.getBoundingClientRect();
        const { offsetWidth: width, offsetHeight: height } = materialZoom;
        const left = bounds.left + (bounds.width - width) / 2;
        const above = bounds.top - height - 8;
        materialZoom.style.left = `${Math.max(6, Math.min(left, window.innerWidth - width - 6))}px`;
        materialZoom.style.top = `${above >= 6 ? above : bounds.bottom + 8}px`;
      }

      function createSelectedMaterial(material) {
        const item = document.createElement("div");
        item.className = "selected-material";
        item.dataset.materialId = material.id;
        const view = document.createElement("button");
        view.type = "button";
        view.className = "selected-material-view";
        view.setAttribute("aria-label", `${material.name}，打开材质库`);
        view.setAttribute("aria-controls", "material-panel");
        view.appendChild(createMaterialPreview(material));
        view.addEventListener("mouseenter", () => showMaterialZoom(view, material));
        view.addEventListener("mouseleave", hideMaterialZoom);
        view.addEventListener("focus", () => {
          if (view.matches(":focus-visible")) showMaterialZoom(view, material);
        });
        view.addEventListener("blur", hideMaterialZoom);
        view.addEventListener("click", () => {
          hideMaterialZoom();
          setMaterialPanelOpen(true);
          const checkbox = [...materialPanel.querySelectorAll("input")].find((input) => input.value === material.id);
          checkbox?.closest(".material-option")?.scrollIntoView({ block: "nearest" });
        });

        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "selected-material-remove";
        remove.setAttribute("aria-label", `取消选择${material.name}`);
        remove.textContent = "×";
        remove.addEventListener("click", (event) => {
          const neighbor = item.nextElementSibling || item.previousElementSibling;
          materialPresetIds = materialPresetIds.filter((id) => id !== material.id);
          syncMaterialSelection();
          if (event.detail === 0) {
            (neighbor?.querySelector(".selected-material-remove") || materialSelectButton).focus();
          }
        });
        item.append(view, remove);
        return item;
      }

      function renderSelectedMaterials() {
        hideMaterialZoom();
        const previous = new Map([...selectedMaterials.children].map((item) => [item.dataset.materialId, item]));
        const items = [];
        for (const id of materialPresetIds) {
          const material = materials.find((entry) => entry.id === id);
          if (material) items.push(previous.get(id) || createSelectedMaterial(material));
        }
        const added = items.length > previous.size;
        const scrollTop = selectedMaterials.scrollTop;
        selectedMaterials.hidden = !items.length;
        selectedMaterials.replaceChildren(...items);
        selectedMaterials.scrollTop = added ? selectedMaterials.scrollHeight : scrollTop;
      }

      document.addEventListener("scroll", hideMaterialZoom, true);
      window.addEventListener("resize", hideMaterialZoom);
      window.addEventListener("blur", hideMaterialZoom);
