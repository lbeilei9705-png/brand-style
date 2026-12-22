      const LOCKED_STYLE_RENDER_PROMPT = "渲染方式：3D品牌视觉渲染，柔和均匀主光，商业产品光效，反射受控，不过曝高光，阴影柔和，AO极轻。";

      async function loadConfigFromApi() {
        trackEvent("config_load_start");
        const selectedModelId = modelSelect.value;
        const selectedAgentId = agentSelect.value;
        const selectedMaterialIds = [...materialPresetIds];
        const selectedColorPaletteId = colorPaletteSelect.value;
        const selectedShapeArchitectureId = shapeArchitectureSelect.value;

        try {
          let cfg = {};
          const runtimeResponse = await apiFetch("/api/brand-style/plugin-runtime").catch(() => null);
          if (runtimeResponse && runtimeResponse.ok) {
            const runtimePayload = await runtimeResponse.json();
            cfg = runtimePayload.config || {};
            runtimeSecrets = runtimePayload.runtimeSecrets || null;
          } else {
            cfg = typeof embeddedBrandStyleSeedConfig === "object" && embeddedBrandStyleSeedConfig
              ? embeddedBrandStyleSeedConfig
              : {};
            const envResp = await apiFetch("/api/desktop/bootstrap-env", { method: "POST" }).catch(() => null);
            if (envResp && envResp.ok) {
              const envPayload = await envResp.json().catch(() => ({}));
              const env = envPayload.env || {};
              const rawGoogleKey = String(env.GOOGLE_API_KEY || env.GOOGLE_GENAI_API_KEY || env.GEMINI_API_KEY || "").trim();
              runtimeSecrets = {
                googleApiKey: rawGoogleKey && !rawGoogleKey.startsWith("gk_") ? rawGoogleKey : String(env.GOOGLE_API_TOKEN || "").trim(),
                googleProject: String(env.GOOGLE_CLOUD_PROJECT || env.GOOGLE_CLOUD_PROJECT_NUMBER || "118062754220").trim(),
                googleLocation: String(env.GOOGLE_CLOUD_LOCATION || "global").trim(),
                fintopiaApiUrl: String(env.FINTOPIA_AI_BASE_URL || env.FINTOPIA_API_URL || "https://all-in-one-ai.fintopia.tech").trim(),
                fintopiaApiKey: String(env.FINTOPIA_AI_KEY || env.FINTOPIA_API_KEY || env.LAOZHANG_IMAGE2_API_KEY || "").trim(),
              };
            }
          }
          renderMemberSession();

          const builtinPluginModels = [
            { id: "nano-banana-2-1", name: "Nano2.1", provider: "fintopia", model: "gemini-nano-banana-2.1", purpose: "image", enabled: true },
            { id: "nano-banana-pro", name: "Nano3", provider: "fintopia", model: "gemini-3-pro-image", purpose: "image", enabled: true },
            { id: "gpt-image-2-6-flare", name: "GPT Image2.6Flare", provider: "fintopia", model: "gpt-image-2.6-flare", purpose: "image", enabled: true },
            { id: "gpt-image-2-6-sunburst", name: "Image2.6 Sunburst", provider: "fintopia", model: "gpt-image-2.6-sunburst", purpose: "image", enabled: true },
          ];
          const mergedModels = [...builtinPluginModels];
          for (const item of Array.isArray(cfg.models) ? cfg.models : []) {
            if (!item || !item.id || item.id === "fintopia-gpt-image-2" || item.id === "mock-preview") continue;
            if (!mergedModels.some((m) => m.id === item.id)) mergedModels.push(item);
          }
          modelsCatalog = mergedModels;
          agentsCatalog = cfg.agents || cfg.styleSkills || [];
          shapeArchitecturesCatalog = (cfg.shapeArchitectures || []).filter((item) => item.enabled);
          scenarioAgentCasesCatalog = (cfg.scenarioAgentCases || []).filter((item) => item.enabled !== false);

          modelSelect.innerHTML = "";
          agentSelect.innerHTML = "";
          colorPaletteSelect.innerHTML = "";
          shapeArchitectureSelect.innerHTML = "";

          for (const model of modelsCatalog.filter((item) => item.enabled && (item.purpose || "image") === "image")) {
            const option = document.createElement("option");
            option.value = model.id;
            option.textContent = model.name;
            modelSelect.appendChild(option);
          }

          const emptyAgentOption = document.createElement("option");
          emptyAgentOption.value = "";
          emptyAgentOption.textContent = "未选择品牌预设";
          agentSelect.appendChild(emptyAgentOption);
          for (const agent of agentsCatalog.filter((item) => item.enabled)) {
            const option = document.createElement("option");
            option.value = agent.id;
            option.textContent = agent.name;
            agentSelect.appendChild(option);
          }

          materials = (cfg.materials || []).filter((item) => item.enabled);
          colorPalettes = (cfg.colorPalettes || []).filter((item) => item.enabled);
          operationScenarios = (cfg.operationScenarios || []).filter((item) => item.enabled);
          scenarioAgents = (cfg.scenarioAgents || defaultScenarioAgents).filter((item) => item.enabled !== false);

          const emptyPaletteOption = document.createElement("option");
          emptyPaletteOption.value = "";
          emptyPaletteOption.textContent = "未选择配色";
          colorPaletteSelect.appendChild(emptyPaletteOption);
          for (const palette of colorPalettes) {
            const option = document.createElement("option");
            option.value = palette.id;
            option.textContent = palette.name;
            colorPaletteSelect.appendChild(option);
          }

          const emptyShapeOption = document.createElement("option");
          emptyShapeOption.value = "";
          emptyShapeOption.textContent = "未选择形状";
          shapeArchitectureSelect.appendChild(emptyShapeOption);
          for (const architecture of shapeArchitecturesCatalog) {
            const option = document.createElement("option");
            option.value = architecture.id;
            option.textContent = architecture.name;
            shapeArchitectureSelect.appendChild(option);
          }

          const modelOptions = [...modelSelect.options];
          if (selectedModelId && modelOptions.some((o) => o.value === selectedModelId)) {
            modelSelect.value = selectedModelId;
          } else if (modelOptions.some((o) => o.value === defaultModelId)) {
            modelSelect.value = defaultModelId;
          }
          if (selectedAgentId && [...agentSelect.options].some((o) => o.value === selectedAgentId)) {
            agentSelect.value = selectedAgentId;
          }
          materialPresetIds = selectedMaterialIds.filter((id) => materials.some((m) => m.id === id));
          if (selectedColorPaletteId && [...colorPaletteSelect.options].some((o) => o.value === selectedColorPaletteId)) {
            colorPaletteSelect.value = selectedColorPaletteId;
          }
          if (selectedShapeArchitectureId && [...shapeArchitectureSelect.options].some((o) => o.value === selectedShapeArchitectureId)) {
            shapeArchitectureSelect.value = selectedShapeArchitectureId;
          }

          colorPaletteId = colorPaletteSelect.value;
          shapeArchitectureId = shapeArchitectureSelect.value;
          refreshCustomSelects();
          renderPaletteInlineEditor();
          if (typeof selectedMaterials !== "undefined" && selectedMaterials) {
            selectedMaterials.replaceChildren();
          }
          renderMaterialPanel();
          trackEvent("config_load_success", {
            modelCount: modelSelect.options.length,
            styleCount: agentSelect.options.length,
            materialCount: materials.length,
            directGoogleReady: Boolean(runtimeSecrets?.googleApiKey),
          });
        } catch (error) {
          trackEvent("config_load_fail", { issueId: ensureIssueId(error), requestId: error?.requestId });
          throw error;
        }
      }

      function resolveGoogleVertexUrl(modelId) {
        const project = (runtimeSecrets && runtimeSecrets.googleProject) || "118062754220";
        const raw = String(modelId || "").trim() || "gemini-3.1-pro-preview";
        const location = raw.includes("nano-banana-2.1") ? "global" : ((runtimeSecrets && runtimeSecrets.googleLocation) || "global");
        return `https://aiplatform.googleapis.com/v1/projects/${project}/locations/${location}/publishers/google/models/${encodeURIComponent(raw)}:generateContent`;
      }

      async function callDirectVertexGenerateContent(modelId, payload, signal) {
        if (!runtimeSecrets?.googleApiKey) {
          throw new Error("当前会话未注入 Google 直连密钥，请重新登录插件。");
        }
        const body = { ...payload };
        delete body.model;
        const response = await fetch(resolveGoogleVertexUrl(modelId), {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": runtimeSecrets.googleApiKey,
          },
          body: JSON.stringify(body),
          signal,
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
          const msg = data?.error?.message || data?.error || `Vertex AI HTTP ${response.status}`;
          throw new Error(`Google 直连请求失败：${msg}`);
        }
        return data;
      }

      function extractVertexText(data) {
        return (data?.candidates?.[0]?.content?.parts || [])
          .filter((p) => p && !p.thought && typeof p.text === "string")
          .map((p) => p.text)
          .join("\n")
          .trim();
      }

      function extractVertexJsonObject(text) {
        const clean = String(text || "").trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "");
        try {
          return JSON.parse(clean);
        } catch {
          const m = clean.match(/\{[\s\S]*\}/);
          if (!m) return null;
          try { return JSON.parse(m[0]); } catch { return null; }
        }
      }

      function parseInlineDataUrl(dataUrl) {
        const m = String(dataUrl || "").trim().match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/=\s]+)$/);
        return m ? { mimeType: m[1], data: m[2].replace(/\s+/g, "") } : null;
      }

      function computeDirectOutputSize(ratio, res) {
        const [rw = 1, rh = 1] = String(ratio || "1:1").split(":").map((n) => Number(n) || 1);
        const base = res === "4k" ? 4096 : res === "2k" ? 2048 : 1024;
        const w = rw >= rh ? base : Math.round((base * rw) / rh);
        const h = rh >= rw ? base : Math.round((base * rh) / rw);
        return { width: Math.max(16, Math.floor(w / 16) * 16), height: Math.max(16, Math.floor(h / 16) * 16) };
      }

      async function completeScenarioAgentPrompt(content, messageAttachments, signal) {
        if (!runtimeSecrets?.googleApiKey) {
          const response = await apiFetch("/api/scenario-agent/complete", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ content, selectionAssets: messageAttachments }),
            signal,
          });
          const data = await response.json();
          if (!response.ok) throw createApiError(response, data, "场景智能体生成 Prompt 失败");
          return data;
        }
        const trimmed = String(content || "").trim();
        const agent = scenarioAgents.find((item) => item.enabled !== false && (trimmed === item.trigger || trimmed.startsWith(`${item.trigger} `)));
        if (!agent) throw new Error("没有识别到场景智能体，请先输入可用的 /Skill 触发词。");
        const userTheme = trimmed.slice(agent.trigger.length).trim();
        const cases = (scenarioAgentCasesCatalog || []).filter((c) => c.enabled !== false && c.rating === "excellent" && c.scenarioAgentId === agent.id).slice(0, 3);
        const memoryContext = cases.length
          ? cases.map((c, i) => `记忆${i + 1}：${c.title}\n历史需求：${String(c.userInput || "").slice(0, 120)}\n成功结构摘要：${String(c.positivePrompt || "").slice(0, 260)}`).join("\n\n")
          : "未命中可参考案例记忆。";
        const refText = messageAttachments.length
          ? messageAttachments.map((a, i) => `${a.referenceLabel || `图${i + 1}`}：${a.filename || "image.png"}`).join("\n")
          : "未提供参考图。";
        const sysPrompt = [
          "你正在执行一个结构化视觉生成 Skill。只输出中文最终可用 Prompt，不要输出思考过程。",
          `【Skill 名称】${agent.name}`,
          agent.systemPrompt || "",
          agent.outputContract || '只返回 JSON：{"finalPrompt":"..."}，不要解释。',
        ].filter(Boolean).join("\n\n");
        const vData = await callDirectVertexGenerateContent(
          "gemini-3.1-pro-preview",
          {
            systemInstruction: { parts: [{ text: sysPrompt }] },
            contents: [{ role: "user", parts: [{ text: `用户主题：${userTheme || "未填写"}\n\n参考图：\n${refText}\n\n记忆：\n${memoryContext}` }] }],
            generationConfig: { temperature: 0.2 },
          },
          signal,
        );
        const rawOutput = extractVertexText(vData);
        const parsedObj = extractVertexJsonObject(rawOutput);
        const promptMain = String(parsedObj?.finalPrompt || parsedObj?.prompt_main || rawOutput).trim();
        return {
          requestId: createTelemetryId("direct_skill_"),
          scenarioAgent: {
            isScenarioAgentApplied: true,
            trigger: agent.trigger,
            agentId: agent.id,
            agentName: agent.name,
            userTheme,
          },
          prompt: promptMain,
          promptFixedPositive: agent.fixedPositivePrompt || undefined,
          promptNegative: agent.fixedNegativePrompt || parsedObj?.prompt_negative || undefined,
        };
      }

      async function submitConversationMessage(snapshot, _hasRetried = false, signal) {
        const modelObj = modelsCatalog.find((m) => m.id === snapshot.modelId) || { id: "nano-banana-pro", name: "Nano3", model: "gemini-3-pro-image" };
        const rawModel = String(modelObj.model || "gemini-3-pro-image").replace(/-preview$/, "");
        const isFintopiaImage26 = rawModel.startsWith("gpt-image") || snapshot.modelId.startsWith("gpt-image");
        const googleImageModel = rawModel.includes("nano-banana-2.1") || snapshot.modelId === "nano-banana-2-1" ? "gemini-nano-banana-2.1" : "gemini-3-pro-image";
        const fintopiaImageModel = rawModel.includes("sunburst") || snapshot.modelId.includes("sunburst") ? "gpt-image-2.6-sunburst" : "gpt-image-2.6-flare";
        const agentObj = agentsCatalog.find((a) => a.id === snapshot.agentId) || { id: "", name: "未选择品牌预设", systemPrompt: "", defaultNegativeRules: [] };
        const selMaterials = materials.filter((m) => (snapshot.materialPresetIds || []).includes(m.id));
        const selPalette = snapshot.customColorPalette?.colors?.length ? snapshot.customColorPalette : colorPalettes.find((p) => p.id === snapshot.colorPaletteId);
        const selShape = shapeArchitecturesCatalog.find((s) => s.id === snapshot.shapeArchitectureId);
        const selScenario = operationScenarios.find((s) => s.id === snapshot.operationScenarioId);
        const userMsg = [snapshot.semanticFixedPositivePrompt, snapshot.content].filter(Boolean).join("\n\n");
        const refs = snapshot.selectionAssets || [];

        let positive = snapshot.directPrompt?.positive || "";
        let negative = snapshot.directPrompt?.negative || "";
        if (!snapshot.directPrompt) {
          if (selScenario) {
            positive = [selScenario.fixedPrompt, userMsg || selScenario.variablePrompt].filter(Boolean).join("\n\n");
            negative = [...(agentObj.defaultNegativeRules || []), "不要模糊", "不要糊边", "不要低分辨率"].join("；");
          } else {
            const matText = selMaterials.map((m) => m.prompt).filter(Boolean).join("；");
            positive = [
              agentObj.systemPrompt ? `风格渲染方向：${agentObj.systemPrompt}` : LOCKED_STYLE_RENDER_PROMPT,
              userMsg ? `用户本轮要求：${userMsg}` : "",
              selShape?.prompt ? `结构要求：${selShape.prompt}` : (refs.length ? "结构要求：保持原图主体轮廓、主体结构、核心识别特征和图形语义。" : ""),
              matText ? `材质要求：${matText}` : "",
              selPalette?.prompt ? `配色要求：${selPalette.prompt}` : "",
              `输出 ${snapshot.aspectRatio}、${snapshot.resolution}，清晰锐利，材质和小元素可辨。`,
            ].filter(Boolean).join(" ");
            negative = [...(agentObj.defaultNegativeRules || []), snapshot.semanticNegativePrompt || "", "不要模糊", "不要糊边", "不要低分辨率"].filter(Boolean).join("；");
          }
        }

        if (snapshot.usePromptOrchestrator && !snapshot.directPrompt && !selScenario && runtimeSecrets?.googleApiKey) {
          const orchData = await callDirectVertexGenerateContent(
            "gemini-3.1-pro-preview",
            {
              systemInstruction: { parts: [{ text: '你是 3D 视觉生图 Prompt 编排器。结合用户输入、品牌预设、材质、形状和配色，只输出 JSON：{"positive":"...","negative":"..."}，不要输出 Markdown。' }] },
              contents: [{ role: "user", parts: [{ text: `用户输入：${userMsg}\n当前正向：${positive}\n当前负向：${negative}` }] }],
              generationConfig: { temperature: 0.2 },
            },
            signal,
          );
          const parsedOrch = extractVertexJsonObject(extractVertexText(orchData));
          if (parsedOrch?.positive) {
            positive = String(parsedOrch.positive).trim();
            if (parsedOrch.negative) negative = `${negative}；${parsedOrch.negative}`;
          }
        }

        const refSummary = refs.map((a, i) => `${a.referenceLabel || `图${i + 1}`}：${a.filename || "image.png"}`).join("；");
        const fullPrompt = [positive, negative ? `负向约束：${negative}` : "", refs.length ? `参考图编号：${refSummary}。严格对应同编号参考图，不要混淆。` : ""].filter(Boolean).join("\n\n");
        const count = Math.min(4, Math.max(1, Number(snapshot.batchSize) || 1));
        const { width, height } = computeDirectOutputSize(snapshot.aspectRatio, snapshot.resolution);
        const taskId = createTelemetryId("task_");

        let results;
        if (isFintopiaImage26) {
          const hubResp = await apiFetch("/api/brand-style/fintopia-image", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              modelId: snapshot.modelId,
              model: fintopiaImageModel,
              positivePrompt: positive,
              negativePrompt: negative,
              aspectRatio: snapshot.aspectRatio || "auto",
              resolution: snapshot.resolution || "1k",
              batchSize: count,
              selectionAssets: refs,
            }),
            signal,
          });
          const hubData = await hubResp.json().catch(() => ({}));
          if (!hubResp.ok) throw createApiError(hubResp, hubData, "Fintopia Image 2.6 生成失败。");
          results = (hubData.results || []).map((item, idx) => ({
            id: item.id || `result_${idx + 1}`,
            taskId,
            imageUrl: item.imageUrl,
            width: item.width || width,
            height: item.height || height,
            rank: idx + 1,
            selected: idx === 0,
            meta: { provider: "fintopia", seed: item.seed || 1000 + idx + 1 },
          }));
        } else {
          const parts = [{ text: fullPrompt }];
          for (const [idx, asset] of refs.entries()) {
            const inline = parseInlineDataUrl(asset.assetDataUrl || asset.dataUrl);
            if (inline) {
              parts.push({ text: `${asset.referenceLabel || `图${idx + 1}`}：` });
              parts.push({ inlineData: inline });
            }
          }
          const imageConfig = { imageSize: String(snapshot.resolution || "1k").toUpperCase() };
          if (snapshot.aspectRatio && snapshot.aspectRatio !== "auto") {
            imageConfig.aspectRatio = snapshot.aspectRatio;
          }
          const generateOne = async (rank) => {
            const imgResp = await callDirectVertexGenerateContent(
              googleImageModel,
              {
                contents: [{ role: "user", parts }],
                generationConfig: { responseModalities: ["TEXT", "IMAGE"], imageConfig },
              },
              signal,
            );
            const imgPart = (imgResp?.candidates?.[0]?.content?.parts || []).find((p) => p?.inlineData?.data);
            if (!imgPart) throw new Error("Google Vertex 响应中未包含生成图片数据。");
            const mime = imgPart.inlineData.mimeType || "image/png";
            return {
              id: `result_${rank}`,
              taskId,
              imageUrl: `data:${mime};base64,${imgPart.inlineData.data}`,
              width,
              height,
              rank,
              selected: rank === 1,
              meta: { provider: "google-direct", seed: 1000 + rank },
            };
          };
          results = await Promise.all(Array.from({ length: count }, (_, i) => generateOne(i + 1)));
        }

        const convId = activeConversationId || createTelemetryId("conv_");
        return {
          conversation: {
            id: convId,
            messages: [{ role: "assistant", content: `已通过「${modelObj.name}」（品牌预设：「${agentObj.name}」）生成 ${results.length} 张图片。` }],
          },
          task: {
            id: taskId,
            status: "completed",
            referenceAssets: refs,
            constraints: { aspectRatio: snapshot.aspectRatio, resolution: snapshot.resolution, batchSize: count },
            prompt: { positive, negative },
            results,
          },
        };
      }
