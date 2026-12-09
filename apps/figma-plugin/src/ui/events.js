
      function openNativeSelectOnFirstPointer(event) {
        const select = event.target instanceof Element ? event.target.closest("select") : null;

        if (!select || document.activeElement === select || typeof select.showPicker !== "function") {
          return;
        }

        try {
          select.focus({ preventScroll: true });
          select.showPicker();
          event.preventDefault();
        } catch {
          // Keep the browser's native pointer behavior when showPicker is unavailable.
        }
      }

      initializeCustomSelects();

      memberLoginForm.addEventListener("submit", (event) => {
        event.preventDefault();
        submitMemberLogin();
      });
      memberLoginButton.addEventListener("click", (event) => {
        event.preventDefault();
        submitMemberLogin();
      });
      memberInviteCodeInput.addEventListener("input", () => {
        memberLoginStatus.textContent = "";
      });
      diagnosticsButton.addEventListener("click", (event) => {
        downloadDiagnosticBundle(event.altKey || event.shiftKey);
      });
      loginCopyDiagnosticsButton.addEventListener("click", () => {
        const issueId = memberLoginStatus.textContent.match(/问题编号：([^，）]+)/)?.[1] || "";
        copyDiagnosticInfo(issueId);
      });
      loginExportDiagnosticsButton.addEventListener("click", () => downloadDiagnosticBundle(false));

      memberLogoutButton.addEventListener("click", () => {
        if (memberLogoutButton.dataset.confirmLogout !== "true") {
          memberLogoutButton.dataset.confirmLogout = "true";
          memberLogoutButton.textContent = "再次点击确认";
          selectionStatus.textContent = "退出只清除本机登录；再次登录需要管理员生成新邀请码。";
          window.setTimeout(() => {
            delete memberLogoutButton.dataset.confirmLogout;
            memberLogoutButton.textContent = "退出";
          }, 5_000);
          return;
        }
        clearMemberSession();
        showMemberLogin("已清除本机登录信息；后台成员权限仍保持有效。");
      });

      agentSelect.addEventListener("change", updateRunState);
      materialSelectButton.addEventListener("click", async () => {
        await loadConfig();
        closeCustomSelects();
        cancelMaterialPanelAutoClose();
        closePalettePanel();
        materialPanel.classList.toggle("open");
      });
      materialSelectButton.addEventListener("mouseenter", openMaterialPanel);
      materialSelectButton.addEventListener("mouseleave", (event) => {
        rememberPointerPosition(event);
        if (materialPanel.classList.contains("open")) {
          scheduleMaterialPanelAutoClose();
        }
      });
      materialPanel.addEventListener("mouseenter", cancelMaterialPanelAutoClose);
      materialPanel.addEventListener("mouseleave", (event) => {
        rememberPointerPosition(event);
        scheduleMaterialPanelAutoClose();
      });
      colorPaletteSelect.addEventListener("focus", openPalettePanel);
      paletteSelectWrap.addEventListener("mouseenter", () => {
        cancelPalettePanelAutoClose();
        openPalettePanel();
      });
      paletteSelectWrap.addEventListener("mouseleave", (event) => {
        rememberPointerPosition(event);
        if (paletteInlineEditor.classList.contains("open")) {
          schedulePalettePanelAutoClose();
        }
      });
      aspectRatioSelect.addEventListener("change", () => {
        aspectRatio = aspectRatioSelect.value;
      });
      resolutionSelect.addEventListener("change", () => {
        resolution = resolutionSelect.value;
      });
      batchSizeSelect.addEventListener("change", () => {
        resolveBatchSize();
      });
      colorPaletteSelect.addEventListener("change", () => {
        colorPaletteId = colorPaletteSelect.value;
        customPaletteColors = [];
        renderPaletteInlineEditor({ resetColors: true });
        openPalettePanel();
        updateRunState();
      });
      pluginAddPaletteColorButton.addEventListener("click", () => {
        cancelPalettePanelAutoClose();
        addPluginPaletteColorRow();
      });
      paletteInlineEditor.addEventListener("mouseenter", cancelPalettePanelAutoClose);
      paletteInlineEditor.addEventListener("mouseleave", (event) => {
        rememberPointerPosition(event);
        schedulePalettePanelAutoClose();
      });
      document.addEventListener("pointerdown", (event) => {
        rememberPointerPosition(event);
        openNativeSelectOnFirstPointer(event);
      }, { capture: true });
      document.addEventListener("pointermove", (event) => {
        rememberPointerPosition(event);
        if (!palettePanelDeletePointer) {
          return;
        }

        const deltaX = event.clientX - palettePanelDeletePointer.x;
        const deltaY = event.clientY - palettePanelDeletePointer.y;

        if ((deltaX * deltaX) + (deltaY * deltaY) < 16) {
          return;
        }

        palettePanelDeletePointer = null;
        const bounds = paletteInlineEditor.getBoundingClientRect();
        const isPointerInside = event.clientX >= bounds.left
          && event.clientX <= bounds.right
          && event.clientY >= bounds.top
          && event.clientY <= bounds.bottom;

        if (!isPointerInside && paletteInlineEditor.classList.contains("open")) {
          schedulePalettePanelAutoClose();
        }
      });
      shapeArchitectureSelect.addEventListener("change", () => {
        shapeArchitectureId = shapeArchitectureSelect.value;
      });
      document.addEventListener("click", (event) => {
        if (!materialPanel.contains(event.target) && event.target !== materialSelectButton) {
          materialPanel.classList.remove("open");
        }

        if (!paletteInlineEditor.contains(event.target) && event.target !== colorPaletteSelect) {
          closePalettePanel();
        }

        if (!scenarioPanel.contains(event.target) && event.target !== messageInput) {
          hideScenarioPanel();
        }
      });
      addSelectionButton.addEventListener("click", syncCurrentSelection);
      sendButton.addEventListener("click", sendMessage);
      messageInput.addEventListener("input", () => {
        resizeMessageInput();
        updateRunState();
        renderScenarioSuggestions();
      });
      messageInput.addEventListener("keydown", (event) => {
        if ((event.key === "Enter" || event.key === "Tab") && scenarioPanel.classList.contains("open") && activeScenarioSuggestions[0]) {
          event.preventDefault();
          insertActiveScenarioSuggestion(activeScenarioSuggestions[0]);
          return;
        }

        if (event.key === "Escape" && scenarioPanel.classList.contains("open")) {
          event.preventDefault();
          hideScenarioPanel();
          return;
        }

        if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
          sendMessage();
        }
      });
      messageInput.addEventListener("click", renderScenarioSuggestions);
      setupResizeHandle();
      resizeMessageInput();
      window.addEventListener("resize", scrollComposerActionsIntoView);
      window.addEventListener("load", scheduleInitialComposerActionsScroll);
      scheduleInitialComposerActionsScroll();

      window.onmessage = (event) => {
        const message = event.data.pluginMessage;

        if (!message) {
          return;
        }

        if (message.type === "selection-synced") {
          const incomingAssets = message.payload.assets || [];
          selectedAssets = mergeSelectedAssets(message.payload.assets || []);
          updateAspectRatioAutoLabel();
          renderAttachments();
          selectionBar.textContent = selectedAssets.length
            ? `已添加 ${selectedAssets.length} 张参考图，按选择顺序标为图1、图2。可点击缩略图右上角删除。`
            : message.payload.message;
          selectionStatus.textContent = incomingAssets.length
            ? `已添加 ${selectedAssets.length} 张参考图，按选择顺序标为图1、图2。`
            : message.payload.message;
          addSelectionButton.disabled = false;
          updateRunState();
          trackEvent("selection_success", {
            incomingCount: incomingAssets.length,
            totalCount: selectedAssets.length,
          });
        }

        if (message.type === "selection-error") {
          selectionBar.textContent = message.message;
          selectionStatus.textContent = message.message;
          addSelectionButton.disabled = false;
          trackEvent("selection_fail", {
            issueId: message.issueId,
            errorMessage: message.message,
          });
        }

        if (message.type === "insert-result-finished") {
          const pending = pendingInsertButtons.get(message.requestId);

          if (pending) {
            pending.button.textContent = message.ok ? "已插入" : pending.originalText;
            pending.button.disabled = false;
            pendingInsertButtons.delete(message.requestId);

            if (message.ok) {
              trackEvent("result_insert_success", { requestId: message.requestId });
              window.setTimeout(() => {
                pending.button.textContent = pending.originalText;
              }, 1200);
            }
          }

          if (!message.ok) {
            trackEvent("result_insert_fail", {
              requestId: message.requestId,
              issueId: message.issueId,
            });
            const error = new Error(message.message || "插入 Figma 失败。");
            error.issueId = message.issueId;
            addMessage("system", getReadableError(error));
          }
        }

        if (message.type === "controller-diagnostic") {
          trackEvent(message.eventName, message.metadata || {});
          if (!message.ok && message.message) {
            const error = new Error(message.message);
            error.issueId = message.issueId;
            addMessage("system", getReadableError(error));
          }
        }
      };
