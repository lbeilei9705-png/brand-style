      const chPrimaryApiBase = "https://hub-page-web.easycash.id";
      const chFallbackApiBases = [
        "https://hub-page-api.easycash.id",
        "http://localhost:18903",
        "http://localhost:8003",
      ];
      let resolvedHubApiBase = "";
      let runtimeSecrets = null;
      let modelsCatalog = [];
      let agentsCatalog = [];
      let shapeArchitecturesCatalog = [];
      let scenarioAgentCasesCatalog = [];
      let loginAuthMode = "password";
      let memberEmailInput = null;
      let memberSendCodeButton = null;
      let loginModePasswordButton = null;
      let loginModeCodeButton = null;

      function setupCreativeHubLoginDom() {
        const card = memberLoginOverlay?.querySelector(".member-login-card");
        if (!card || card.dataset.chUpgraded === "true") return;
        card.dataset.chUpgraded = "true";
        const desc = card.querySelector("p");
        if (desc) {
          desc.textContent = "使用 Hub-Page 账号邮箱登录，登录后自动加载云端预设与直连密钥。";
        }
        const modeBar = document.createElement("div");
        modeBar.className = "diagnostic-actions";
        modeBar.style.cssText = "justify-content:center;margin-bottom:10px;";
        loginModePasswordButton = document.createElement("button");
        loginModePasswordButton.type = "button";
        loginModePasswordButton.textContent = "密码登录";
        loginModeCodeButton = document.createElement("button");
        loginModeCodeButton.type = "button";
        loginModeCodeButton.textContent = "验证码登录";
        modeBar.append(loginModePasswordButton, loginModeCodeButton);
        memberLoginForm.parentNode.insertBefore(modeBar, memberLoginForm);

        memberEmailInput = document.createElement("input");
        memberEmailInput.id = "member-email-input";
        memberEmailInput.type = "email";
        memberEmailInput.autocomplete = "email";
        memberEmailInput.placeholder = "name@fintopia.tech";
        memberEmailInput.required = true;
        memberLoginForm.insertBefore(memberEmailInput, memberInviteCodeInput);

        memberInviteCodeInput.type = "password";
        memberInviteCodeInput.placeholder = "请输入账户密码";

        memberSendCodeButton = document.createElement("button");
        memberSendCodeButton.type = "button";
        memberSendCodeButton.hidden = true;
        memberSendCodeButton.textContent = "发送邮箱验证码";
        memberLoginForm.insertBefore(memberSendCodeButton, memberLoginButton);
        memberLoginButton.textContent = "登录并进入";

        loginModePasswordButton.addEventListener("click", () => {
          loginAuthMode = "password";
          memberInviteCodeInput.type = "password";
          memberInviteCodeInput.placeholder = "请输入账户密码";
          memberSendCodeButton.hidden = true;
          memberLoginStatus.textContent = "";
        });
        loginModeCodeButton.addEventListener("click", () => {
          loginAuthMode = "code";
          memberInviteCodeInput.type = "text";
          memberInviteCodeInput.placeholder = "请输入 6 位邮箱验证码";
          memberSendCodeButton.hidden = false;
          memberLoginStatus.textContent = "";
        });
        memberSendCodeButton.addEventListener("click", async () => {
          const email = (memberEmailInput?.value || "").trim().toLowerCase();
          if (!email || !email.includes("@")) {
            memberLoginStatus.textContent = "请先输入有效的 Hub-Page 账号邮箱。";
            memberEmailInput?.focus();
            return;
          }
          memberSendCodeButton.disabled = true;
          memberSendCodeButton.textContent = "发送中...";
          try {
            const resp = await apiFetch("/api/auth/send-code", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ email }),
              skipAuth: true,
            });
            const data = await resp.json().catch(() => ({}));
            if (!resp.ok) throw new Error(data?.detail || data?.error || "验证码发送失败");
            memberLoginStatus.textContent = "验证码已发送至邮箱，请查收并输入。";
          } catch (err) {
            memberLoginStatus.textContent = getReadableError(err);
          } finally {
            memberSendCodeButton.disabled = false;
            memberSendCodeButton.textContent = "发送邮箱验证码";
          }
        });
      }

      setupCreativeHubLoginDom();

      function normalizeBrandStyleApiPath(path) {
        const clean = String(path || "");
        if (
          clean.startsWith("/api/auth/")
          || clean.startsWith("/api/brand-style/")
          || clean.startsWith("/api/desktop/")
        ) {
          return clean;
        }
        if (clean.startsWith("/api/")) {
          return `/api/brand-style${clean.slice(4)}`;
        }
        return clean;
      }

      async function apiFetch(path, options = {}) {
        const normalizedPath = normalizeBrandStyleApiPath(path);
        const clientRequestId = createTelemetryId("req_");
        const headers = {
          ...(options.headers || {}),
          "X-Client": "extension",
          "x-client-session-id": clientSessionId,
          "x-client-request-id": clientRequestId,
          "x-client-version": pluginBuild.version,
          "x-client-commit": pluginBuild.commit,
        };
        if (memberSessionToken && !options.skipAuth) {
          headers.Authorization = `Bearer ${memberSessionToken}`;
        }
        const startedAt = Date.now();
        addBreadcrumb("api_request", { path: normalizedPath, method: options.method || "GET", clientRequestId });
        const { skipAuth, ...fetchOptions } = options;
        const candidates = [
          ...(resolvedHubApiBase ? [resolvedHubApiBase] : []),
          chPrimaryApiBase,
          ...chFallbackApiBases,
        ].filter((base, idx, arr) => Boolean(base) && arr.indexOf(base) === idx);

        let response = null;
        let lastError = null;
        for (const base of candidates) {
          try {
            const candidateResp = await fetch(`${base}${normalizedPath}`, {
              ...fetchOptions,
              headers,
            });
            const ct = (candidateResp.headers.get("content-type") || "").toLowerCase();
            const isRouteMissingOrHtml =
              candidateResp.status === 404
              || candidateResp.status === 405
              || ct.includes("text/html");
            response = candidateResp;
            if (!isRouteMissingOrHtml) {
              if (candidateResp.ok && ct.includes("json")) {
                resolvedHubApiBase = base;
              }
              break;
            }
          } catch (err) {
            lastError = err;
          }
        }
        if (!response) {
          const err = lastError || new Error("Network request failed");
          err.requestId = clientRequestId;
          recordClientError(err, { operation: "api_fetch", path: normalizedPath, clientRequestId });
          throw err;
        }
        response.requestId = response.headers.get("x-request-id") || clientRequestId;
        response.issueId = response.headers.get("x-issue-id") || undefined;
        addBreadcrumb("api_response", {
          path: normalizedPath,
          status: response.status,
          requestId: response.requestId,
          durationMs: Date.now() - startedAt,
        });
        if (response.status === 401 && !normalizedPath.startsWith("/api/auth/")) {
          clearMemberSession();
          showMemberLogin("登录已失效，请重新使用 Hub-Page 账号登录。");
        }
        return response;
      }

      function renderMemberSession() {
        if (!memberSession) {
          memberSessionSummary.hidden = true;
          memberSessionLabel.textContent = "";
          return;
        }
        memberSessionSummary.hidden = false;
        const directTag = runtimeSecrets?.googleApiKey ? "Google直连已就绪" : "已连接 Hub-Page";
        memberSessionLabel.textContent = `${memberSession.memberName || memberSession.email} · ${directTag}`;
      }

      async function initializeMemberSession() {
        setupCreativeHubLoginDom();
        if (!memberSessionToken) {
          memberSessionToken = await requestStoredMemberSessionToken();
        }
        if (!memberSessionToken) {
          showMemberLogin();
          return false;
        }
        const response = await apiFetch("/api/auth/me");
        if (!response.ok) {
          showMemberLogin("登录已失效，请使用 Hub-Page 账号登录。");
          return false;
        }
        const data = await response.json();
        memberSession = {
          email: data.email,
          memberName: data.name || data.email,
          remainingToday: 99,
          dailyLimit: 99,
        };
        renderMemberSession();
        hideMemberLogin();
        return true;
      }

      async function refreshMemberSession() {
        if (!memberSessionToken) return;
        const response = await apiFetch("/api/auth/me");
        if (!response.ok) return;
        const data = await response.json();
        memberSession = {
          email: data.email,
          memberName: data.name || data.email,
          remainingToday: 99,
          dailyLimit: 99,
        };
        renderMemberSession();
      }

      async function submitMemberLogin() {
        setupCreativeHubLoginDom();
        if (memberLoginButton.dataset.loading === "true") return;
        const email = (memberEmailInput?.value || "").trim().toLowerCase();
        const secret = memberInviteCodeInput.value.trim();
        if (!email || !email.includes("@")) {
          memberLoginStatus.textContent = "请输入有效的 Hub-Page 账号邮箱。";
          memberEmailInput?.focus();
          return;
        }
        if (!secret) {
          memberLoginStatus.textContent = loginAuthMode === "code" ? "请输入邮箱验证码。" : "请输入账户密码。";
          memberInviteCodeInput.focus();
          return;
        }
        memberLoginButton.dataset.loading = "true";
        memberLoginButton.disabled = true;
        memberLoginButton.textContent = "登录中...";
        memberLoginStatus.textContent = "";
        trackEvent("login_start", { mode: loginAuthMode });
        try {
          const endpoint = loginAuthMode === "code" ? "/api/auth/verify-code" : "/api/auth/login/email";
          const payload = loginAuthMode === "code" ? { email, code: secret } : { email, password: secret };
          const response = await apiFetch(endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json", "X-Client": "extension" },
            body: JSON.stringify(payload),
            skipAuth: true,
          });
          const data = await response.json().catch(() => ({}));
          if (!response.ok || !data.token) {
            const msg = data?.detail || data?.error || "邮箱或密码校验失败。";
            const err = new Error(msg);
            err.status = response.status;
            throw err;
          }
          saveMemberSession(data.token, {
            email: data.user?.email || email,
            memberName: data.user?.name || email.split("@")[0],
            remainingToday: 99,
            dailyLimit: 99,
          });
          hideMemberLogin();
          isCollapsed = false;
          document.body.classList.remove("is-collapsed");
          chat.innerHTML = "";
          addMessage("system", "登录成功，正在同步云端预设与 Google 直连密钥...");
          trackEvent("login_success");
          await loadConfig({ force: true });
          updateRunState();
          scheduleInitialComposerActionsScroll();
        } catch (error) {
          trackEvent("login_fail", { issueId: ensureIssueId(error), requestId: error?.requestId });
          showMemberLogin(getReadableError(error));
          memberLoginStatus.textContent = getReadableError(error);
        } finally {
          memberLoginButton.dataset.loading = "";
          memberLoginButton.disabled = false;
          memberLoginButton.textContent = "登录并进入";
        }
      }

      function resolveMaterialPreviewUrl(url) {
        const value = String(url || "").trim();
        if (!value) return "";
        if (/^(https?:|data:|blob:)/i.test(value)) return value;
        const base = resolvedHubApiBase || chPrimaryApiBase;
        if (value.startsWith("/api/brand-style/")) return `${base}${value}`;
        if (value.startsWith("/assets/")) return `${base}/api/brand-style${value}`;
        return `${base}${value.startsWith("/") ? value : `/${value}`}`;
      }
