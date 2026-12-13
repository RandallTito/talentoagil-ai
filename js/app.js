/* ==========================================================================
   TalentoÁgil AI — Panel Único Administrador de RR.HH. con Acceso (app.html)
   ========================================================================== */

(function () {
  const {
    ROLE_TEMPLATES,
    DEFAULT_ACCOUNT,
    inferRoleKeyFromTitle,
    getDefaultQuestionsForVacancy,
    getGeminiKey,
    setGeminiKey,
    authenticate,
    registerAccount,
    getCurrentSession,
    logoutSession,
    loadState,
    saveState,
    resetState,
    getDemoLeads,
    recomputeTernaForVacancy,
    createUniqueInvite,
    buildInviteUrl,
    buildPublicVacancyUrl,
    buildWorkerUrl
  } = window.TalentoData;
  const { suggestQuestionsWithAI } = window.TalentoNLP;

  let state = loadState();
  let currentSession = getCurrentSession();
  let currentView = "resumen";
  let selectedVacancyId = state.vacancies[0] ? state.vacancies[0].id : null;
  let selectedOnboardingId = state.onboardingEmployees[0]
    ? state.onboardingEmployees[0].id
    : null;
  let climateFilter = "all"; // "all" | "pending" | "resolved"
  let draftQuestions = [];

  const VIEW_META = {
    resumen: {
      title: "Resumen General",
      subtitle:
        "Estado rápido de tus vacantes, capacitaciones de 7 días y alertas de clima."
    },
    reclutamiento: {
      title: "Reclutamiento y Terna Top 3",
      subtitle:
        "Comparte el enlace público o enlaces únicos 1 a 1 y decide sobre los 3 mejores perfiles."
    },
    onboarding: {
      title: "Onboarding y Capacitación (7 días)",
      subtitle:
        "Manuales por puesto, envío de enlace al trabajador y seguimiento paso a paso."
    },
    clima: {
      title: "Clima Laboral y Alertas",
      subtitle:
        "Envía la encuesta rápida por enlace y atiende alertas tempranas de rotación."
    }
  };

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getInitials(name) {
    return (name || "AD")
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join("");
  }

  function showToast(msg) {
    const toast = document.getElementById("appToast");
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => toast.classList.remove("show"), 3200);
  }

  function copyToClipboard(text, okMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        () => showToast(okMsg),
        () => showToast("Copia el enlace mostrado en pantalla.")
      );
    } else {
      showToast("Copia el enlace mostrado en pantalla.");
    }
  }

  function persistAndRefresh() {
    saveState(state);
    updateSidebarBadges();
    renderCurrentView();
  }

  function updateAiModeBadge() {
    const badge = document.getElementById("aiModeBadge");
    if (!badge) return;
    const hasKey = Boolean(getGeminiKey());
    badge.textContent = hasKey
      ? "● Panel RR.HH. • Gemini AI Activo"
      : "● Panel RR.HH. • Motor Local";
    badge.className = hasKey ? "badge badge-blue" : "badge badge-green";
  }

  function updateSidebarBadges() {
    const activeVacs = state.vacancies.filter((v) => v.status === "Activa").length;
    const onbCount = state.onboardingEmployees.length;
    const alertCount = state.climateSurveys.filter(
      (s) => !s.resolved && (s.riskLevel === "high" || s.riskLevel === "medium")
    ).length;

    const pVac = document.getElementById("pillVacancies");
    const pOnb = document.getElementById("pillOnboarding");
    const pCli = document.getElementById("pillAlerts");
    const biz = document.getElementById("sidebarBizName");
    const owner = document.getElementById("sidebarOwnerName");
    const avatar = document.getElementById("userAvatarInitials");

    const ownerDisplay =
      (currentSession && currentSession.ownerName) || state.ownerName;
    const bizDisplay =
      (currentSession && currentSession.businessName) || state.businessName;

    if (pVac) pVac.textContent = activeVacs;
    if (pOnb) pOnb.textContent = onbCount;
    if (pCli) pCli.textContent = alertCount;
    if (biz) biz.textContent = bizDisplay;
    if (owner) owner.textContent = ownerDisplay;
    if (avatar) avatar.textContent = getInitials(ownerDisplay);
    updateAiModeBadge();
  }

  function applyAuthVisibility() {
    const authScreen = document.getElementById("authScreen");
    const appShell = document.getElementById("appShell");
    if (!authScreen || !appShell) return;

    if (currentSession) {
      authScreen.style.display = "none";
      appShell.style.display = "grid";
      state = loadState();
      if (currentSession.businessName) {
        state.businessName = currentSession.businessName;
        state.ownerName = currentSession.ownerName;
      }
      updateSidebarBadges();
      const initialHash = (window.location.hash || "").replace("#", "");
      switchView(VIEW_META[initialHash] ? initialHash : "resumen");
    } else {
      authScreen.style.display = "grid";
      appShell.style.display = "none";
    }
  }

  function switchView(view) {
    if (!VIEW_META[view]) view = "resumen";
    currentView = view;
    if (window.location.hash !== `#${view}`) {
      history.replaceState(null, "", `#${view}`);
    }

    document.querySelectorAll(".sidebar-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-view") === view);
    });

    document.querySelectorAll(".app-view").forEach((sec) => {
      sec.style.display = sec.id === `view-${view}` ? "grid" : "none";
    });

    document.getElementById("viewTitle").textContent = VIEW_META[view].title;
    document.getElementById("viewSubtitle").textContent =
      VIEW_META[view].subtitle;

    renderCurrentView();
  }

  function renderCurrentView() {
    if (!currentSession) return;
    if (currentView === "resumen") renderResumen();
    else if (currentView === "reclutamiento") renderReclutamiento();
    else if (currentView === "onboarding") renderOnboarding();
    else if (currentView === "clima") renderClima();
  }

  /* ========================================================================
     1. RESUMEN GENERAL
     ======================================================================== */
  function renderResumen() {
    const container = document.getElementById("view-resumen");
    const totalFiltered = state.vacancies.reduce(
      (sum, v) => sum + (v.totalApplicantsFiltered || 0),
      0
    );
    const activeAlerts = state.climateSurveys.filter(
      (s) => !s.resolved && s.riskLevel !== "low"
    );
    const avgProgress = state.onboardingEmployees.length
      ? Math.round(
          state.onboardingEmployees.reduce(
            (acc, emp) => acc + (emp.completedDays.length / 7) * 100,
            0
          ) / state.onboardingEmployees.length
        )
      : 0;
    const leads = getDemoLeads();

    const totalCli = state.climateSurveys.length || 1;
    const highCli = state.climateSurveys.filter(
      (s) => !s.resolved && s.riskLevel === "high"
    ).length;
    const medCli = state.climateSurveys.filter(
      (s) => !s.resolved && s.riskLevel === "medium"
    ).length;
    const okCli = totalCli - highCli - medCli;
    const okPct = Math.round((okCli / totalCli) * 100);
    const medPct = Math.round((medCli / totalCli) * 100);
    const highPct = Math.max(0, 100 - okPct - medPct);

    container.innerHTML = `
      <div class="stats-grid-4">
        <div class="stat-card">
          <div class="stat-card-top"><span>Vacantes Activas</span><span>📌</span></div>
          <div class="stat-card-val">${state.vacancies.length}</div>
          <div class="stat-card-note">${totalFiltered} postulantes evaluados</div>
        </div>

        <div class="stat-card">
          <div class="stat-card-top"><span>Tiempo de Contratación</span><span>⚡</span></div>
          <div class="stat-card-val">&lt; 4 días</div>
          <div class="stat-card-note">-70% vs proceso manual</div>
        </div>

        <div class="stat-card">
          <div class="stat-card-top"><span>Ahorro Semanal</span><span>⏱️</span></div>
          <div class="stat-card-val">${state.hoursSavedWeekly} h</div>
          <div class="stat-card-note">Recuperadas para el negocio</div>
        </div>

        <div class="stat-card">
          <div class="stat-card-top"><span>Alertas de Clima</span><span>🚨</span></div>
          <div class="stat-card-val">${activeAlerts.length}</div>
          <div class="stat-card-note">Avance onboarding: ${avgProgress}%</div>
        </div>
      </div>

      <div class="app-grid-2">
        <div class="panel">
          <div class="panel-header">
            <h2>Acciones Prioritarias de Hoy</h2>
            <span class="badge badge-green">Hola, ${escapeHtml((currentSession && currentSession.ownerName) || state.ownerName)}</span>
          </div>

          <div style="display: grid; gap: 10px;">
            <div style="padding: 13px; border: 1px solid var(--border); border-radius: 10px; display: flex; justify-content: space-between; align-items: center; gap: 10px;">
              <div style="font-size: 0.88rem;">
                <strong>1. Revisar Terna Top 3 y enlaces</strong><br />
                <span style="color: var(--ink-muted);">${
                  state.candidates.filter((c) => c.status === "terna").length
                } candidatos recomendados esperando tu decisión</span>
              </div>
              <button class="btn btn-primary btn-sm go-view-btn" data-target="reclutamiento" type="button">
                Reclutamiento
              </button>
            </div>

            <div style="padding: 13px; border: 1px solid var(--border); border-radius: 10px; display: flex; justify-content: space-between; align-items: center; gap: 10px;">
              <div style="font-size: 0.88rem;">
                <strong>2. Seguimiento de Onboarding (7 días)</strong><br />
                <span style="color: var(--ink-muted);">${
                  state.onboardingEmployees.length
                } nuevo(s) ingreso(s) en capacitación (${avgProgress}% promedio)</span>
              </div>
              <button class="btn btn-outline btn-sm go-view-btn" data-target="onboarding" type="button">
                Ver Avance
              </button>
            </div>

            <div style="padding: 13px; border: 1px solid var(--border); border-radius: 10px; display: flex; justify-content: space-between; align-items: center; gap: 10px;">
              <div style="font-size: 0.88rem;">
                <strong>3. Atender Alertas de Rotación</strong><br />
                <span style="color: var(--ink-muted);">${
                  activeAlerts.length
                    ? `${activeAlerts.length} alerta(s) pendiente(s) de atención`
                    : "Equipo estable: sin alertas pendientes"
                }</span>
              </div>
              <button class="btn btn-outline btn-sm go-view-btn" data-target="clima" type="button">
                Ver Clima
              </button>
            </div>
          </div>
        </div>

        <div class="panel">
          <div class="panel-header">
            <h2>Pulso Operativo de ${escapeHtml(state.businessName)}</h2>
            <span class="badge badge-slate">En tiempo real</span>
          </div>

          <div style="display: grid; gap: 16px;">
            <div>
              <div class="mini-bar-label">
                <span>Tiempo de contratación (Antes 21 días → Hoy &lt; 4 días)</span>
                <strong style="color: var(--brand-dark);">-70%</strong>
              </div>
              <div class="progress-track" style="height: 10px;">
                <div class="progress-fill" style="width: 18%;"></div>
              </div>
            </div>

            <div>
              <div class="mini-bar-label">
                <span>Semáforo de Clima Laboral</span>
                <strong>${okPct}% favorable</strong>
              </div>
              <div class="climate-bar" style="margin-top: 5px;">
                <div style="width: ${okPct}%; background: var(--brand);" title="Favorable"></div>
                <div style="width: ${medPct}%; background: var(--amber);" title="Riesgo medio"></div>
                <div style="width: ${highPct}%; background: var(--danger);" title="Riesgo alto"></div>
              </div>
              <div style="display: flex; gap: 12px; font-size: 0.76rem; color: var(--ink-soft); margin-top: 5px;">
                <span>🟢 Favorable: ${okCli}</span>
                <span>🟠 Medio: ${medCli}</span>
                <span>🔴 Alto: ${highCli}</span>
              </div>
            </div>

            <div style="border-top: 1px solid var(--border); padding-top: 12px;">
              <strong style="font-size: 0.84rem; display: block; margin-bottom: 6px;">Vacantes abiertas ahora:</strong>
              <div style="display: flex; flex-wrap: wrap; gap: 6px;">
                ${state.vacancies
                  .map(
                    (v) => `
                  <button type="button" class="day-pill quick-vac-jump" data-jump-vac="${v.id}">
                    ${escapeHtml(v.title)} (${
                      state.candidates.filter((c) => c.vacancyId === v.id && c.status !== "discarded").length
                    })
                  </button>
                `
                  )
                  .join("")}
              </div>
            </div>
          </div>
        </div>
      </div>

      ${
        leads.length
          ? `
        <div class="panel">
          <div class="panel-header">
            <h3>Solicitudes de Demo desde la Landing Page</h3>
            <span class="badge badge-blue">${leads.length}</span>
          </div>
          <div style="display: grid; gap: 8px; font-size: 0.88rem;">
            ${leads
              .slice(0, 3)
              .map(
                (l) => `
              <div style="padding: 10px 12px; background: var(--surface-alt); border-radius: 9px; display: flex; justify-content: space-between; flex-wrap: wrap; gap: 8px;">
                <span><strong>${escapeHtml(l.business)}</strong> — ${escapeHtml(l.name)} (${escapeHtml(l.sector)})</span>
                <span class="badge badge-green">${escapeHtml(l.plan)} • ${escapeHtml(l.whatsapp)}</span>
              </div>
            `
              )
              .join("")}
          </div>
        </div>
      `
          : ""
      }
    `;

    container.querySelectorAll(".go-view-btn").forEach((btn) => {
      btn.addEventListener("click", () =>
        switchView(btn.getAttribute("data-target"))
      );
    });

    container.querySelectorAll(".quick-vac-jump").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedVacancyId = btn.getAttribute("data-jump-vac");
        switchView("reclutamiento");
      });
    });
  }

  /* ========================================================================
     2. RECLUTAMIENTO (Enlace Público/QR + Invitaciones 1 a 1 + Terna Top 3)
     ======================================================================== */
  function getSelectedVacancy() {
    let vac = state.vacancies.find((v) => v.id === selectedVacancyId);
    if (!vac && state.vacancies.length) {
      vac = state.vacancies[0];
      selectedVacancyId = vac.id;
    }
    return vac;
  }

  function renderReclutamiento() {
    const container = document.getElementById("view-reclutamiento");
    const vacancy = getSelectedVacancy();
    if (!vacancy) {
      container.innerHTML = `<div class="panel">Crea una vacante usando el botón "+ Nueva Vacante".</div>`;
      return;
    }

    const vacCandidates = state.candidates
      .filter((c) => c.vacancyId === vacancy.id && c.status !== "discarded")
      .sort((a, b) => b.score - a.score);

    const vacInvites = (state.invites || []).filter(
      (i) => i.vacancyId === vacancy.id
    );

    const terna = vacCandidates.filter((c) => c.status === "terna").slice(0, 3);
    const others = vacCandidates.filter((c) => c.status !== "terna");
    const publicUrl = buildPublicVacancyUrl(vacancy.id);

    container.innerHTML = `
      <!-- Selector de Vacante -->
      <div class="panel" style="padding: 14px 18px;">
        <div style="display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap;">
          <div style="display: flex; gap: 8px; flex-wrap: wrap; align-items: center;">
            <strong style="font-size: 0.9rem; color: var(--ink-muted);">Vacante:</strong>
            ${state.vacancies
              .map(
                (v) => `
              <button
                type="button"
                class="day-pill ${v.id === vacancy.id ? "active" : ""}"
                data-vac-id="${v.id}"
              >
                ${escapeHtml(v.title)}
              </button>
            `
              )
              .join("")}
          </div>
          <div style="display: flex; gap: 8px; align-items: center; flex-wrap: wrap;">
            <span class="badge badge-slate">${escapeHtml(vacancy.schedule)}</span>
            <button type="button" class="btn btn-outline btn-sm" id="editVacQuestionsBtn">
              ✏️ Preguntas (${(vacancy.questions || []).length})
            </button>
            <button type="button" class="btn btn-outline btn-sm" id="syncPanelBtn">
              ↻ Actualizar
            </button>
          </div>
        </div>
      </div>

      <div class="app-grid-2">
        <!-- IZQUIERDA: Difusión (Enlace Público + Enlaces Únicos 1 a 1) -->
        <div style="display: grid; gap: 18px;">
          <!-- Enlace Público para Avisos / QR -->
          <div class="panel">
            <div class="panel-header" style="margin-bottom: 10px;">
              <div>
                <h2>1. Enlace Público de la Vacante</h2>
                <span style="font-size: 0.81rem; color: var(--ink-soft);">
                  Pégalo en Facebook, bolsas de empleo o en un QR en puerta (acepta múltiples postulantes)
                </span>
              </div>
              <span class="badge badge-green">Multiuso</span>
            </div>
            <div style="padding: 10px 12px; background: var(--surface-alt); border: 1px solid var(--border); border-radius: 10px; font-size: 0.77rem; color: var(--ink-soft); word-break: break-all; margin-bottom: 10px;">
              ${escapeHtml(publicUrl)}
            </div>
            <div style="display: flex; gap: 8px; flex-wrap: wrap;">
              <button type="button" class="btn btn-outline btn-sm" id="copyPublicUrlBtn">
                📋 Copiar enlace público
              </button>
              <a href="${escapeHtml(publicUrl)}" target="_blank" rel="noopener" class="btn btn-dark btn-sm">
                Probar vista postulante ↗
              </a>
            </div>
          </div>

          <!-- Enlaces Únicos 1 a 1 -->
          <div class="panel">
            <div class="panel-header" style="margin-bottom: 12px;">
              <div>
                <h2>2. Enlaces Únicos Individuales (1 a 1)</h2>
                <span style="font-size: 0.81rem; color: var(--ink-soft);">
                  Genera un link personal por candidato para enviar por WhatsApp (se marca completado al usarse)
                </span>
              </div>
              <span class="badge badge-blue">${vacInvites.length}</span>
            </div>

            <form id="generateInviteForm" style="display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 14px;">
              <input
                type="text"
                id="inviteCandidateHint"
                placeholder="Nombre del postulante (opcional)"
                style="flex: 1; min-width: 180px; padding: 9px 12px; border: 1px solid var(--border); border-radius: 9px; font-size: 0.9rem;"
              />
              <button type="submit" class="btn btn-primary btn-sm">
                + Generar Enlace
              </button>
            </form>

            <div style="display: grid; gap: 10px;">
              ${
                vacInvites.length
                  ? vacInvites
                      .slice(0, 5)
                      .map((inv) => {
                        const url = buildInviteUrl(inv);
                        const doneCand = inv.candidateId
                          ? state.candidates.find((c) => c.id === inv.candidateId)
                          : null;
                        return `
                          <div style="padding: 12px; border: 1px solid var(--border); border-radius: 10px; background: var(--surface-alt); display: grid; gap: 8px;">
                            <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap;">
                              <strong style="font-size: 0.88rem;">${escapeHtml(inv.candidateHint)}</strong>
                              <span class="badge ${
                                inv.status === "Completada" ? "badge-green" : "badge-amber"
                              }">
                                ${escapeHtml(inv.status)}${
                                  doneCand ? " • " + doneCand.score + "/100" : ""
                                }
                              </span>
                            </div>
                            <div style="display: flex; gap: 6px; flex-wrap: wrap;">
                              <button type="button" class="btn btn-outline btn-sm copy-invite-btn" data-url="${escapeHtml(url)}">
                                📋 Copiar enlace
                              </button>
                              <button type="button" class="btn btn-outline btn-sm copy-wa-msg-btn" data-url="${escapeHtml(url)}" data-hint="${escapeHtml(inv.candidateHint)}">
                                💬 Msg WhatsApp
                              </button>
                              <a href="${escapeHtml(url)}" target="_blank" rel="noopener" class="btn btn-dark btn-sm">
                                Abrir ↗
                              </a>
                            </div>
                          </div>
                        `;
                      })
                      .join("")
                  : `<p style="font-size: 0.86rem; color: var(--ink-soft); margin: 0;">Aún no generas invitaciones 1 a 1 para esta vacante.</p>`
              }
            </div>
          </div>
        </div>

        <!-- DERECHA: Terna Top 3 -->
        <div class="panel">
          <div class="panel-header">
            <div>
              <h2>3. Terna Recomendada (Top 3)</h2>
              <span style="font-size: 0.82rem; color: var(--ink-soft);">
                Los 3 mejores perfiles evaluados en respuestas abiertas (decisión humana final)
              </span>
            </div>
            <span class="badge badge-green">${terna.length} en terna</span>
          </div>

          <div class="candidate-list">
            ${
              terna.length
                ? terna
                    .map((c, idx) => renderCandidateCard(c, idx + 1, true))
                    .join("")
                : `<p style="color: var(--ink-muted); font-size: 0.9rem;">Aún no hay postulantes completados en esta vacante. Comparte el enlace público o genera uno 1 a 1.</p>`
            }
          </div>

          ${
            others.length
              ? `
            <details style="margin-top: 16px; padding-top: 12px; border-top: 1px solid var(--border);">
              <summary style="cursor: pointer; font-size: 0.86rem; font-weight: 600; color: var(--ink-muted);">
                Ver otros postulantes evaluados (${others.length})
              </summary>
              <div class="candidate-list" style="margin-top: 10px;">
                ${others
                  .map((c) => renderCandidateCard(c, null, false))
                  .join("")}
              </div>
            </details>
          `
              : ""
          }
        </div>
      </div>
    `;

    container.querySelectorAll("[data-vac-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedVacancyId = btn.getAttribute("data-vac-id");
        renderReclutamiento();
      });
    });

    const editQBtn = document.getElementById("editVacQuestionsBtn");
    if (editQBtn) {
      editQBtn.addEventListener("click", () => {
        if (window._openVacancyEditor) window._openVacancyEditor(vacancy);
      });
    }

    const syncBtn = document.getElementById("syncPanelBtn");
    if (syncBtn) {
      syncBtn.addEventListener("click", () => {
        state = loadState();
        updateSidebarBadges();
        renderReclutamiento();
        showToast("Panel actualizado.");
      });
    }

    const copyPubBtn = document.getElementById("copyPublicUrlBtn");
    if (copyPubBtn) {
      copyPubBtn.addEventListener("click", () => {
        copyToClipboard(
          publicUrl,
          "Enlace público copiado para redes sociales o QR."
        );
      });
    }

    const inviteForm = document.getElementById("generateInviteForm");
    if (inviteForm) {
      inviteForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const hintInput = document.getElementById("inviteCandidateHint");
        const inv = createUniqueInvite(state, {
          vacancyId: vacancy.id,
          candidateHint: hintInput ? hintInput.value : ""
        });
        const url = buildInviteUrl(inv);
        copyToClipboard(url, "Enlace único generado y copiado.");
        renderReclutamiento();
      });
    }

    container.querySelectorAll(".copy-invite-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        copyToClipboard(btn.getAttribute("data-url"), "Enlace copiado.");
      });
    });

    container.querySelectorAll(".copy-wa-msg-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const url = btn.getAttribute("data-url");
        const hint = btn.getAttribute("data-hint");
        const greeting =
          hint && !hint.startsWith("Postulante") ? `Hola ${hint}` : "Hola";
        const qCount = (vacancy.questions || []).length || 5;
        const msg = `${greeting}, para continuar con tu postulación a ${vacancy.title} en ${state.businessName}, responde ${qCount} preguntas rápidas en este enlace único: ${url}`;
        copyToClipboard(msg, "Mensaje listo para pegar en WhatsApp.");
      });
    });

    container.querySelectorAll("[data-cv-cand-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const cid = btn.getAttribute("data-cv-cand-id");
        const cand = state.candidates.find((c) => c.id === cid);
        if (cand && cand.cvFile) openCvModal(cand);
      });
    });

    container.querySelectorAll("[data-hire-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        hireCandidate(btn.getAttribute("data-hire-id"));
      });
    });

    container.querySelectorAll("[data-discard-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const cid = btn.getAttribute("data-discard-id");
        const cand = state.candidates.find((c) => c.id === cid);
        if (cand) {
          cand.status = "discarded";
          recomputeTernaForVacancy(state, cand.vacancyId);
          persistAndRefresh();
          showToast(`${cand.name} descartado.`);
        }
      });
    });
  }

  function renderCandidateCard(c, rank, isTop) {
    const isHired = c.status === "hired";
    return `
      <div class="candidate-card ${isTop && !isHired ? "top-rank" : ""}">
        <div class="candidate-head">
          <div>
            <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
              ${
                rank && !isHired
                  ? `<span class="badge badge-green">#${rank} Terna</span>`
                  : ""
              }
              ${
                isHired
                  ? `<span class="badge badge-blue">✓ Contratado</span>`
                  : ""
              }
              <strong>${escapeHtml(c.name)}</strong>
            </div>
            <span style="font-size: 0.78rem; color: var(--ink-soft);">
              ${escapeHtml(c.source || "Enlace único")}: ${escapeHtml(c.phone)} • Consentimiento ✓${
                c.evaluatedBy ? " • " + escapeHtml(c.evaluatedBy) : ""
              }
            </span>
          </div>
          <div class="score-pill ${c.score >= 85 ? "high" : ""}">
            ${c.score}/100
          </div>
        </div>

        <p style="font-size: 0.85rem; color: var(--ink-muted); margin: 10px 0;">
          ${escapeHtml(c.summary)}
        </p>

        <div class="mini-bars">
          <div>
            <div class="mini-bar-label"><span>Disponib.</span><strong>${c.breakdown.disponibilidad}%</strong></div>
            <div class="progress-track"><div class="progress-fill" style="width:${c.breakdown.disponibilidad}%"></div></div>
          </div>
          <div>
            <div class="mini-bar-label"><span>Experien.</span><strong>${c.breakdown.experiencia}%</strong></div>
            <div class="progress-track"><div class="progress-fill" style="width:${c.breakdown.experiencia}%"></div></div>
          </div>
          <div>
            <div class="mini-bar-label"><span>H. Blandas</span><strong>${c.breakdown.habilidadesBlandas}%</strong></div>
            <div class="progress-track"><div class="progress-fill" style="width:${c.breakdown.habilidadesBlandas}%"></div></div>
          </div>
        </div>

        ${
          c.cvFile
            ? `
          <div style="margin-top: 8px; display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; background: var(--surface-alt); padding: 8px 10px; border-radius: 9px; font-size: 0.82rem;">
            <span>📎 <strong>CV adjunto:</strong> ${escapeHtml(c.cvFile.name)}</span>
            <button type="button" class="btn btn-outline btn-sm" data-cv-cand-id="${c.id}">
              📄 Ver / Descargar CV
            </button>
          </div>
        `
            : ""
        }

        ${
          Array.isArray(c.transcript) && c.transcript.length
            ? `
          <details style="margin-top: 8px; font-size: 0.82rem;">
            <summary style="cursor: pointer; color: var(--accent-blue); font-weight: 600;">
              Ver respuestas de la entrevista (${c.transcript.length} mensajes)
            </summary>
            <div style="margin-top: 8px; padding: 10px; background: var(--surface-alt); border-radius: 9px; display: grid; gap: 6px; max-height: 170px; overflow-y: auto;">
              ${c.transcript
                .map(
                  (m) => `
                <div>
                  <strong>${m.sender === "bot" ? "TalentoÁgil IA" : escapeHtml(c.name)}:</strong>
                  <span style="color: var(--ink-muted);">${escapeHtml(m.text)}</span>
                </div>
              `
                )
                .join("")}
            </div>
          </details>
        `
            : ""
        }

        ${
          !isHired
            ? `
          <div style="display: flex; gap: 8px; flex-wrap: wrap; margin-top: 10px;">
            <button class="btn btn-primary btn-sm" data-hire-id="${c.id}" type="button">
              ✓ Contratar y pasar a Onboarding
            </button>
            <button class="btn btn-outline btn-sm" data-discard-id="${c.id}" type="button">
              Descartar
            </button>
          </div>
        `
            : ""
        }
      </div>
    `;
  }

  function openCvModal(cand) {
    const modal = document.getElementById("cvModal");
    const titleEl = document.getElementById("cvModalTitle");
    const bodyEl = document.getElementById("cvModalBody");
    if (!modal || !cand || !cand.cvFile) return;

    const cv = cand.cvFile;
    titleEl.textContent = `CV de ${cand.name} (${cv.name})`;

    let previewHtml = "";
    if (cv.dataUrl) {
      if ((cv.type || "").startsWith("image/")) {
        previewHtml = `<img src="${cv.dataUrl}" alt="CV de ${escapeHtml(cand.name)}" style="max-width: 100%; border-radius: 10px; border: 1px solid var(--border);" />`;
      } else if ((cv.type || "").includes("pdf")) {
        previewHtml = `<iframe src="${cv.dataUrl}" style="width: 100%; height: 420px; border: 1px solid var(--border); border-radius: 10px;"></iframe>`;
      } else {
        previewHtml = `<div style="padding: 14px; background: var(--surface-alt); border-radius: 10px; font-size: 0.88rem;">Archivo listo para descargar (${Math.round((cv.size || 0) / 1024)} KB).</div>`;
      }
      previewHtml += `
        <div style="display: flex; justify-content: flex-end;">
          <a href="${cv.dataUrl}" download="${escapeHtml(cv.name)}" class="btn btn-primary btn-sm">
            ⬇ Descargar CV (${escapeHtml(cv.name)})
          </a>
        </div>
      `;
    } else {
      previewHtml = `
        <div style="padding: 16px; background: var(--surface-alt); border-radius: 10px; font-size: 0.9rem; color: var(--ink-muted);">
          El postulante adjuntó <strong>${escapeHtml(cv.name)}</strong> (${Math.round((cv.size || 0) / 1024)} KB).<br />
          ${escapeHtml(cv.note || "Archivo pesado: en producción se guarda en almacenamiento en la nube.")}
        </div>
      `;
    }

    bodyEl.innerHTML = previewHtml;
    modal.classList.add("open");
  }

  function hireCandidate(candidateId) {
    const cand = state.candidates.find((c) => c.id === candidateId);
    if (!cand) return;

    const vac = state.vacancies.find((v) => v.id === cand.vacancyId);
    const roleKey = vac ? vac.roleKey : "mozo";
    const tpl = ROLE_TEMPLATES[roleKey] || ROLE_TEMPLATES.mozo;

    cand.status = "hired";
    recomputeTernaForVacancy(state, cand.vacancyId);

    const newEmp = {
      id: "onb-" + Date.now(),
      name: cand.name,
      roleKey,
      startDate: "Hoy",
      currentDay: 1,
      completedDays: [],
      masteredTopics: [],
      weakTopics: [tpl.quizzes[0].topic + " (pendiente Día 1)"],
      manualSentViaWhatsApp: false
    };

    state.onboardingEmployees.unshift(newEmp);
    selectedOnboardingId = newEmp.id;
    saveState(state);
    updateSidebarBadges();

    showToast(`¡${cand.name} contratado! Ya puedes enviarle su enlace de Onboarding.`);
    switchView("onboarding");
  }

  /* ========================================================================
     3. ONBOARDING 7 DÍAS (Con Timeline limpio Día 1 al 7)
     ======================================================================== */
  function renderOnboarding() {
    const container = document.getElementById("view-onboarding");
    let emp = state.onboardingEmployees.find(
      (e) => e.id === selectedOnboardingId
    );
    if (!emp && state.onboardingEmployees.length) {
      emp = state.onboardingEmployees[0];
      selectedOnboardingId = emp.id;
    }

    if (!emp) {
      container.innerHTML = `<div class="panel">Contrata a un candidato desde Reclutamiento para iniciar su Onboarding de 7 días.</div>`;
      return;
    }

    const tpl = ROLE_TEMPLATES[emp.roleKey] || ROLE_TEMPLATES.mozo;
    const progressPct = Math.round((emp.completedDays.length / 7) * 100);
    const workerUrl = buildWorkerUrl("onboarding", emp.id);

    container.innerHTML = `
      <!-- Selector de colaborador -->
      <div class="panel" style="padding: 14px 18px;">
        <div style="display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap;">
          <div style="display: flex; gap: 8px; flex-wrap: wrap; align-items: center;">
            <strong style="font-size: 0.9rem; color: var(--ink-muted);">Trabajador:</strong>
            ${state.onboardingEmployees
              .map(
                (e) => `
              <button
                type="button"
                class="day-pill ${e.id === emp.id ? "active" : ""}"
                data-emp-id="${e.id}"
              >
                ${escapeHtml(e.name)} (${Math.round((e.completedDays.length / 7) * 100)}%)
              </button>
            `
              )
              .join("")}
          </div>

          <div style="display: flex; gap: 8px; align-items: center;">
            <label for="changeRoleTemplate" style="font-size: 0.82rem; color: var(--ink-soft);">Puesto:</label>
            <select id="changeRoleTemplate" style="padding: 6px 10px; border-radius: 8px; border: 1px solid var(--border); font-size: 0.85rem;">
              ${Object.values(ROLE_TEMPLATES)
                .map(
                  (r) => `
                <option value="${r.roleKey}" ${
                    r.roleKey === emp.roleKey ? "selected" : ""
                  }>
                  ${escapeHtml(r.roleLabel)}
                </option>
              `
                )
                .join("")}
            </select>
          </div>
        </div>
      </div>

      <!-- Enlace fijo para el trabajador -->
      <div class="panel" style="padding: 16px 20px;">
        <div style="display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap;">
          <div>
            <h2 style="margin: 0; font-size: 1rem;">Enlace Fijo de Capacitación para ${escapeHtml(emp.name)}</h2>
            <span style="font-size: 0.82rem; color: var(--ink-soft);">
              Un solo link sin contraseñas que muestra automáticamente el reto de cada día (Días 1–7)
            </span>
          </div>
          <div style="display: flex; gap: 8px; flex-wrap: wrap;">
            <button type="button" class="btn btn-outline btn-sm" id="copyWorkerOnbBtn">
              📋 Copiar enlace
            </button>
            <button type="button" class="btn btn-outline btn-sm" id="copyWorkerOnbMsgBtn">
              💬 Msg WhatsApp
            </button>
            <a href="${escapeHtml(workerUrl)}" target="_blank" rel="noopener" class="btn btn-dark btn-sm">
              Abrir vista trabajador ↗
            </a>
          </div>
        </div>
      </div>

      <div class="app-grid-2">
        <!-- Manual generado -->
        <div class="panel">
          <div class="panel-header">
            <h2>Manual de Bienvenida (${escapeHtml(tpl.roleLabel)})</h2>
            <span class="badge badge-blue">Adaptado al puesto</span>
          </div>

          <div class="manual-box">
            <h4>${escapeHtml(tpl.manual.titulo)}</h4>
            <p style="margin: 0 0 12px; color: var(--ink-muted);">
              <strong>Misión:</strong> ${escapeHtml(tpl.manual.mision)}
            </p>
            <strong style="font-size: 0.85rem;">Reglas clave:</strong>
            <ul style="margin: 6px 0 12px 18px; padding: 0; color: var(--ink-muted);">
              ${tpl.manual.reglas
                .map((r) => `<li style="margin-bottom: 4px;">${escapeHtml(r)}</li>`)
                .join("")}
            </ul>
            <strong style="font-size: 0.85rem;">Checklist Día 1:</strong>
            <ul style="margin: 6px 0 0 18px; padding: 0; color: var(--ink-muted);">
              ${tpl.manual.checklistDia1
                .map((c) => `<li style="margin-bottom: 4px;">${escapeHtml(c)}</li>`)
                .join("")}
            </ul>
          </div>
        </div>

        <!-- Reporte de avance 7 días con timeline -->
        <div class="panel">
          <div class="panel-header">
            <h2>Plan y Avance (Días 1 al 7)</h2>
            <span class="badge ${progressPct === 100 ? "badge-green" : "badge-amber"}">
              ${emp.completedDays.length}/7 días (${progressPct}%)
            </span>
          </div>

          <div class="progress-track" style="height: 11px; margin-bottom: 14px;">
            <div class="progress-fill" style="width: ${progressPct}%;"></div>
          </div>

          <div class="timeline-list">
            ${tpl.quizzes
              .map((q) => {
                const done = emp.completedDays.includes(q.day);
                return `
                  <div class="timeline-row ${done ? "done" : ""}">
                    <div>
                      <strong>Día ${q.day}:</strong> ${escapeHtml(q.topic)}
                      <span style="font-size: 0.75rem; color: var(--ink-soft);"> (${escapeHtml(q.format)})</span>
                    </div>
                    <span class="badge ${done ? "badge-green" : "badge-slate"}">
                      ${done ? "✓ Dominado" : "Pendiente"}
                    </span>
                  </div>
                `;
              })
              .join("")}
          </div>

          ${
            emp.weakTopics.length
              ? `
            <div style="margin-top: 14px; background: #fffbeb; border: 1px solid #fde68a; border-radius: 10px; padding: 12px; font-size: 0.84rem;">
              <strong style="color: #b45309;">⚠️ Temas por reforzar con el trabajador:</strong>
              <ul style="margin: 6px 0 0 16px; padding: 0;">
                ${emp.weakTopics.map((t) => `<li>${escapeHtml(t)}</li>`).join("")}
              </ul>
            </div>
          `
              : ""
          }
        </div>
      </div>
    `;

    container.querySelectorAll("[data-emp-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedOnboardingId = btn.getAttribute("data-emp-id");
        renderOnboarding();
      });
    });

    const roleSelect = document.getElementById("changeRoleTemplate");
    if (roleSelect) {
      roleSelect.addEventListener("change", () => {
        emp.roleKey = roleSelect.value;
        emp.completedDays = [];
        emp.masteredTopics = [];
        emp.weakTopics = [
          ROLE_TEMPLATES[emp.roleKey].quizzes[0].topic + " (pendiente)"
        ];
        persistAndRefresh();
        showToast(
          `Manual actualizado para ${ROLE_TEMPLATES[emp.roleKey].roleLabel}.`
        );
      });
    }

    const copyBtn = document.getElementById("copyWorkerOnbBtn");
    if (copyBtn) {
      copyBtn.addEventListener("click", () => {
        copyToClipboard(workerUrl, "Enlace de capacitación copiado.");
      });
    }

    const copyMsgBtn = document.getElementById("copyWorkerOnbMsgBtn");
    if (copyMsgBtn) {
      copyMsgBtn.addEventListener("click", () => {
        const msg = `Hola ${emp.name}, bienvenido a ${state.businessName}. Revisa tu guía rápida y responde el reto de hoy (1 min) aquí: ${workerUrl}`;
        copyToClipboard(msg, "Mensaje de onboarding copiado para WhatsApp.");
      });
    }
  }

  /* ========================================================================
     4. CLIMA LABORAL Y ALERTAS (Con Semáforo + Filtro Rápido)
     ======================================================================== */
  function renderClima() {
    const container = document.getElementById("view-clima");
    const total = state.climateSurveys.length || 1;
    const highCount = state.climateSurveys.filter(
      (s) => s.riskLevel === "high" && !s.resolved
    ).length;
    const medCount = state.climateSurveys.filter(
      (s) => s.riskLevel === "medium" && !s.resolved
    ).length;
    const posCount = state.climateSurveys.filter(
      (s) => s.riskLevel === "low" || s.resolved
    ).length;
    const posPct = Math.round((posCount / total) * 100);
    const medPct = Math.round((medCount / total) * 100);
    const highPct = Math.max(0, 100 - posPct - medPct);
    const surveyUrl = buildWorkerUrl("clima");

    const filteredSurveys = state.climateSurveys.filter((s) => {
      if (climateFilter === "pending") return !s.resolved;
      if (climateFilter === "resolved") return s.resolved;
      return true;
    });

    container.innerHTML = `
      <div class="stats-grid-4">
        <div class="stat-card">
          <div class="stat-card-top"><span>Clima Favorable</span><span>🟢</span></div>
          <div class="stat-card-val">${posPct}%</div>
          <div class="stat-card-note">${posCount} de ${total} respuestas</div>
        </div>
        <div class="stat-card">
          <div class="stat-card-top"><span>Riesgo Alto</span><span>🔴</span></div>
          <div class="stat-card-val">${highCount}</div>
          <div class="stat-card-note">Atención prioritaria</div>
        </div>
        <div class="stat-card">
          <div class="stat-card-top"><span>Riesgo Medio</span><span>🟠</span></div>
          <div class="stat-card-val">${medCount}</div>
          <div class="stat-card-note">Seguimiento operativo</div>
        </div>
        <div class="stat-card">
          <div class="stat-card-top"><span>Frecuencia</span><span>📅</span></div>
          <div class="stat-card-val">Quincenal</div>
          <div class="stat-card-note">Encuesta de 1 minuto</div>
        </div>
      </div>

      <!-- Enlace de encuesta rápida -->
      <div class="panel" style="padding: 16px 20px; display: grid; gap: 12px;">
        <div style="display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap;">
          <div>
            <h2 style="margin: 0; font-size: 1rem;">Enlace Privado de Encuesta Quincenal</h2>
            <span style="font-size: 0.82rem; color: var(--ink-soft);">
              Compártelo por WhatsApp o en un QR del área de personal para medir el clima en 1 minuto
            </span>
          </div>
          <div style="display: flex; gap: 8px; flex-wrap: wrap;">
            <button type="button" class="btn btn-outline btn-sm" id="copyClimateUrlBtn">
              📋 Copiar enlace
            </button>
            <button type="button" class="btn btn-outline btn-sm" id="copyClimateMsgBtn">
              💬 Msg WhatsApp
            </button>
            <a href="${escapeHtml(surveyUrl)}" target="_blank" rel="noopener" class="btn btn-dark btn-sm">
              Abrir encuesta trabajador ↗
            </a>
          </div>
        </div>
        <div class="climate-bar">
          <div style="width: ${posPct}%; background: var(--brand);"></div>
          <div style="width: ${medPct}%; background: var(--amber);"></div>
          <div style="width: ${highPct}%; background: var(--danger);"></div>
        </div>
      </div>

      <!-- Alertas y Respuestas -->
      <div class="panel">
        <div class="panel-header">
          <div>
            <h2>Alertas Tempranas y Respuestas del Equipo</h2>
            <span style="font-size: 0.82rem; color: var(--ink-soft);">
              Análisis de sentimiento con sugerencias de acción para evitar renuncias
            </span>
          </div>
          <div class="filter-pills">
            <button type="button" class="day-pill ${climateFilter === "all" ? "active" : ""}" data-cli-filter="all">Todas (${state.climateSurveys.length})</button>
            <button type="button" class="day-pill ${climateFilter === "pending" ? "active" : ""}" data-cli-filter="pending">Pendientes (${highCount + medCount})</button>
            <button type="button" class="day-pill ${climateFilter === "resolved" ? "active" : ""}" data-cli-filter="resolved">Atendidas (${posCount})</button>
          </div>
        </div>

        <div class="app-grid-2">
          ${
            filteredSurveys.length
              ? filteredSurveys
                  .map(
                    (s) => `
                  <div class="alert-card ${
                    s.resolved
                      ? "resolved"
                      : s.riskLevel === "medium"
                      ? "medium"
                      : ""
                  }">
                    <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 10px; flex-wrap: wrap;">
                      <div>
                        <strong>${escapeHtml(s.employeeName)}</strong>
                        <span style="font-size: 0.8rem; color: var(--ink-soft);">
                          • ${escapeHtml(s.roleLabel)} (${escapeHtml(s.tenure)})
                        </span>
                      </div>
                      <span class="badge ${
                        s.resolved
                          ? "badge-green"
                          : s.riskLevel === "high"
                          ? "badge-red"
                          : s.riskLevel === "medium"
                          ? "badge-amber"
                          : "badge-green"
                      }">
                        ${
                          s.resolved
                            ? "✓ Atendida (" + escapeHtml(s.actionTaken || "Resuelta") + ")"
                            : escapeHtml(s.sentiment) + " • " + s.sentimentScore + "/100"
                        }
                      </span>
                    </div>

                    <div style="background: var(--surface-alt); padding: 10px 12px; border-radius: 9px; font-size: 0.86rem; font-style: italic; color: var(--ink);">
                      “${escapeHtml(s.responseText)}”
                    </div>

                    <div style="font-size: 0.83rem; color: var(--ink-muted);">
                      <strong>Diagnóstico IA:</strong> ${escapeHtml(s.reason)}
                    </div>

                    ${
                      !s.resolved
                        ? `
                      <div style="display: flex; gap: 6px; flex-wrap: wrap;">
                        ${s.actionOptions
                          .map(
                            (act) => `
                          <button
                            type="button"
                            class="btn btn-outline btn-sm climate-action-btn"
                            data-survey-id="${s.id}"
                            data-action="${escapeHtml(act)}"
                          >
                            ✓ ${escapeHtml(act)}
                          </button>
                        `
                          )
                          .join("")}
                      </div>
                    `
                        : ""
                    }
                  </div>
                `
                  )
                  .join("")
              : `<p style="color: var(--ink-soft); font-size: 0.9rem; margin: 0;">No hay registros en este filtro.</p>`
          }
        </div>
      </div>
    `;

    container.querySelectorAll("[data-cli-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        climateFilter = btn.getAttribute("data-cli-filter");
        renderClima();
      });
    });

    const copyUrlBtn = document.getElementById("copyClimateUrlBtn");
    if (copyUrlBtn) {
      copyUrlBtn.addEventListener("click", () => {
        copyToClipboard(surveyUrl, "Enlace de encuesta copiado.");
      });
    }

    const copyMsgBtn = document.getElementById("copyClimateMsgBtn");
    if (copyMsgBtn) {
      copyMsgBtn.addEventListener("click", () => {
        const msg = `Hola equipo de ${state.businessName} 👋 Tomará menos de 1 minuto: cuéntennos cómo se han sentido estas 2 semanas en este enlace confidencial: ${surveyUrl}`;
        copyToClipboard(msg, "Mensaje de encuesta copiado para WhatsApp.");
      });
    }

    container.querySelectorAll(".climate-action-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const sid = btn.getAttribute("data-survey-id");
        const act = btn.getAttribute("data-action");
        const item = state.climateSurveys.find((s) => s.id === sid);
        if (item) {
          item.resolved = true;
          item.actionTaken = act;
          persistAndRefresh();
          showToast(`Acción registrada para ${item.employeeName}: "${act}".`);
        }
      });
    });
  }

  /* ========================================================================
     AUTENTICACIÓN, INICIALIZACIÓN Y MODALES
     ======================================================================== */
  document.addEventListener("DOMContentLoaded", () => {
    // 1. Auth Tabs & Forms
    const authError = document.getElementById("authError");
    const loginForm = document.getElementById("loginForm");
    const registerForm = document.getElementById("registerForm");
    const fillDemoBtn = document.getElementById("fillDemoCredsBtn");

    function setAuthError(msg) {
      if (!authError) return;
      if (msg) {
        authError.textContent = msg;
        authError.classList.add("show");
      } else {
        authError.textContent = "";
        authError.classList.remove("show");
      }
    }

    document.querySelectorAll("[data-auth-tab]").forEach((tab) => {
      tab.addEventListener("click", () => {
        const mode = tab.getAttribute("data-auth-tab");
        document
          .querySelectorAll("[data-auth-tab]")
          .forEach((b) => b.classList.toggle("active", b === tab));
        if (loginForm) loginForm.style.display = mode === "login" ? "grid" : "none";
        if (registerForm)
          registerForm.style.display = mode === "register" ? "grid" : "none";
        setAuthError("");
      });
    });

    if (fillDemoBtn) {
      fillDemoBtn.addEventListener("click", () => {
        document.getElementById("loginEmail").value = DEFAULT_ACCOUNT.email;
        document.getElementById("loginPassword").value = DEFAULT_ACCOUNT.password;
        setAuthError("");
      });
    }

    if (loginForm) {
      loginForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const email = document.getElementById("loginEmail").value;
        const pass = document.getElementById("loginPassword").value;
        const session = authenticate(email, pass);
        if (!session) {
          setAuthError(
            "Correo o contraseña incorrectos. Puedes usar el acceso demo o crear una cuenta PYME."
          );
          return;
        }
        setAuthError("");
        currentSession = session;
        applyAuthVisibility();
        showToast(`Bienvenido, ${session.ownerName}.`);
      });
    }

    if (registerForm) {
      registerForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const res = registerAccount({
          ownerName: document.getElementById("regOwner").value,
          businessName: document.getElementById("regBusiness").value,
          email: document.getElementById("regEmail").value,
          password: document.getElementById("regPassword").value
        });
        if (res.error) {
          setAuthError(res.error);
          return;
        }
        setAuthError("");
        currentSession = res.session;
        registerForm.reset();
        applyAuthVisibility();
        showToast(`Cuenta creada para ${currentSession.businessName}.`);
      });
    }

    function handleLogout() {
      logoutSession();
      currentSession = null;
      applyAuthVisibility();
    }

    const logoutBtn = document.getElementById("logoutBtn");
    const topbarLogoutBtn = document.getElementById("topbarLogoutBtn");
    if (logoutBtn) logoutBtn.addEventListener("click", handleLogout);
    if (topbarLogoutBtn) topbarLogoutBtn.addEventListener("click", handleLogout);

    // 2. Sidebar Navigation
    document.querySelectorAll(".sidebar-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        switchView(btn.getAttribute("data-view"));
      });
    });

    window.addEventListener("hashchange", () => {
      if (!currentSession) return;
      const nextHash = (window.location.hash || "").replace("#", "");
      if (VIEW_META[nextHash] && nextHash !== currentView) {
        switchView(nextHash);
      }
    });

    window.addEventListener("storage", (e) => {
      if (e.key === "talentoagil_ai_state_v1" && currentSession) {
        state = loadState();
        updateSidebarBadges();
        renderCurrentView();
        showToast("Nueva respuesta recibida desde el portal del postulante/trabajador.");
      }
    });

    const resetBtn = document.getElementById("resetDemoBtn");
    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        state = resetState();
        if (currentSession) {
          state.businessName = currentSession.businessName;
          state.ownerName = currentSession.ownerName;
          saveState(state);
        }
        selectedVacancyId = state.vacancies[0].id;
        selectedOnboardingId = state.onboardingEmployees[0].id;
        updateSidebarBadges();
        renderCurrentView();
        showToast("Datos de demostración restaurados.");
      });
    }

    // 3. Modal Nueva / Editar Vacante y Preguntas
    const modal = document.getElementById("vacancyModal");
    const openModalBtn = document.getElementById("openNewVacancyBtn");
    const closeModalBtn = document.getElementById("closeVacancyModal");
    const cancelModalBtn = document.getElementById("cancelVacancyModal");
    const newVacForm = document.getElementById("newVacancyForm");
    const vacTitleInput = document.getElementById("vacTitle");
    const vacRoleSelect = document.getElementById("vacRoleKey");
    const vacScheduleInput = document.getElementById("vacSchedule");
    const editingIdInput = document.getElementById("editingVacancyId");
    const modalTitleEl = document.getElementById("vacancyModalTitle");
    const questionsEditorEl = document.getElementById("vacQuestionsEditor");
    const suggestBtn = document.getElementById("suggestQuestionsBtn");
    const addManualQBtn = document.getElementById("addManualQuestionBtn");

    function closeModal() {
      if (modal) modal.classList.remove("open");
    }

    function renderQuestionsEditor() {
      if (!questionsEditorEl) return;
      if (!draftQuestions.length) {
        questionsEditorEl.innerHTML = `<div style="font-size: 0.85rem; color: var(--ink-soft);">Agrega al menos 1 pregunta para el postulante.</div>`;
        return;
      }

      questionsEditorEl.innerHTML = draftQuestions
        .map(
          (q, idx) => `
          <div style="border: 1px solid var(--border); border-radius: 10px; padding: 10px; background: var(--surface-alt); display: grid; gap: 6px;">
            <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px;">
              <div style="display: flex; align-items: center; gap: 8px;">
                <strong style="font-size: 0.82rem;">Pregunta ${idx + 1}</strong>
                <select class="q-cat-select" data-q-idx="${idx}" style="font-size: 0.78rem; padding: 3px 6px; border-radius: 6px; border: 1px solid var(--border);">
                  <option value="disponibilidad" ${q.category === "disponibilidad" ? "selected" : ""}>Disponibilidad</option>
                  <option value="experiencia" ${q.category === "experiencia" ? "selected" : ""}>Experiencia</option>
                  <option value="tecnica" ${q.category === "tecnica" ? "selected" : ""}>Técnica / Seguridad</option>
                  <option value="situacional" ${q.category === "situacional" ? "selected" : ""}>Caso situacional</option>
                  <option value="actitud" ${q.category === "actitud" ? "selected" : ""}>Actitud / Equipo</option>
                </select>
              </div>
              <button type="button" class="btn btn-ghost btn-sm remove-q-btn" data-q-idx="${idx}" style="color: var(--danger); padding: 2px 8px;">
                ✕ Quitar
              </button>
            </div>
            <textarea class="q-text-input" data-q-idx="${idx}" rows="2" style="width: 100%; padding: 7px 10px; border: 1px solid var(--border); border-radius: 8px; font-size: 0.86rem;">${escapeHtml(q.text)}</textarea>
          </div>
        `
        )
        .join("");

      questionsEditorEl.querySelectorAll(".q-cat-select").forEach((sel) => {
        sel.addEventListener("change", () => {
          const i = Number(sel.getAttribute("data-q-idx"));
          if (draftQuestions[i]) draftQuestions[i].category = sel.value;
        });
      });

      questionsEditorEl.querySelectorAll(".q-text-input").forEach((ta) => {
        ta.addEventListener("input", () => {
          const i = Number(ta.getAttribute("data-q-idx"));
          if (draftQuestions[i]) draftQuestions[i].text = ta.value;
        });
      });

      questionsEditorEl.querySelectorAll(".remove-q-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const i = Number(btn.getAttribute("data-q-idx"));
          draftQuestions.splice(i, 1);
          renderQuestionsEditor();
        });
      });
    }

    function openVacancyEditor(existingVac) {
      if (!modal) return;
      if (existingVac) {
        editingIdInput.value = existingVac.id;
        modalTitleEl.textContent = "Editar Vacante y Preguntas";
        vacTitleInput.value = existingVac.title;
        vacRoleSelect.value = existingVac.roleKey || "auto";
        vacScheduleInput.value = existingVac.schedule;
        draftQuestions = (
          existingVac.questions ||
          getDefaultQuestionsForVacancy(
            existingVac.title,
            existingVac.roleKey,
            existingVac.schedule
          )
        ).map((q) => ({ ...q }));
      } else {
        editingIdInput.value = "";
        modalTitleEl.textContent = "Nueva Vacante y Preguntas de Filtro";
        vacTitleInput.value = "";
        vacRoleSelect.value = "auto";
        vacScheduleInput.value = "Lunes a sábado 8:00 a.m. - 5:00 p.m.";
        draftQuestions = getDefaultQuestionsForVacancy(
          "el puesto",
          "auto",
          vacScheduleInput.value
        );
      }
      renderQuestionsEditor();
      modal.classList.add("open");
    }

    window._openVacancyEditor = openVacancyEditor;

    if (openModalBtn) openModalBtn.addEventListener("click", () => openVacancyEditor(null));
    if (closeModalBtn) closeModalBtn.addEventListener("click", closeModal);
    if (cancelModalBtn) cancelModalBtn.addEventListener("click", closeModal);

    if (suggestBtn) {
      suggestBtn.addEventListener("click", async () => {
        const title = vacTitleInput.value.trim() || "Operario general";
        const roleKey = vacRoleSelect.value;
        const schedule = vacScheduleInput.value.trim() || "Horario completo";
        suggestBtn.disabled = true;
        suggestBtn.textContent = "⏳ Generando...";
        const result = await suggestQuestionsWithAI({ title, roleKey, schedule });
        draftQuestions = result.questions;
        renderQuestionsEditor();
        suggestBtn.disabled = false;
        suggestBtn.textContent = "✨ Sugerir con IA";
        showToast(`5 preguntas generadas (${result.source}).`);
      });
    }

    if (addManualQBtn) {
      addManualQBtn.addEventListener("click", () => {
        draftQuestions.push({
          id: "q-" + Date.now(),
          category: "tecnica",
          text: ""
        });
        renderQuestionsEditor();
      });
    }

    if (newVacForm) {
      newVacForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const title = vacTitleInput.value.trim();
        const selectedRole = vacRoleSelect.value;
        const resolvedRoleKey =
          selectedRole === "auto" ? inferRoleKeyFromTitle(title) : selectedRole;
        const schedule = vacScheduleInput.value.trim();
        const tpl = ROLE_TEMPLATES[resolvedRoleKey] || ROLE_TEMPLATES.mozo;

        const cleanQuestions = draftQuestions
          .map((q, idx) => ({
            id: q.id || "q-" + (idx + 1),
            category: q.category || "actitud",
            text: (q.text || "").trim()
          }))
          .filter((q) => q.text.length > 0);

        if (!cleanQuestions.length) {
          showToast("Agrega al menos una pregunta válida.");
          return;
        }

        const editId = editingIdInput.value;
        if (editId) {
          const existing = state.vacancies.find((v) => v.id === editId);
          if (existing) {
            existing.title = title;
            existing.roleKey = resolvedRoleKey === "custom" ? "mozo" : resolvedRoleKey;
            existing.rubro = resolvedRoleKey === "custom" ? "Personalizado" : tpl.rubro;
            existing.schedule = schedule;
            existing.questions = cleanQuestions;
          }
          saveState(state);
          closeModal();
          renderReclutamiento();
          showToast(`Vacante "${title}" actualizada (${cleanQuestions.length} preguntas).`);
          return;
        }

        const newVac = {
          id: "vac-" + Date.now(),
          title,
          roleKey: resolvedRoleKey === "custom" ? "mozo" : resolvedRoleKey,
          rubro: resolvedRoleKey === "custom" ? "Personalizado" : tpl.rubro,
          schedule,
          status: "Activa",
          totalApplicantsFiltered: 0,
          createdDaysAgo: 0,
          questions: cleanQuestions
        };

        state.vacancies.unshift(newVac);
        selectedVacancyId = newVac.id;
        saveState(state);
        updateSidebarBadges();
        closeModal();
        switchView("reclutamiento");
        showToast(`Vacante "${title}" creada con ${cleanQuestions.length} preguntas.`);
      });
    }

    // 4. Modal Gemini API
    const geminiModal = document.getElementById("geminiModal");
    const openGeminiBtn = document.getElementById("openGeminiModalBtn");
    const closeGeminiBtn = document.getElementById("closeGeminiModal");
    const cancelGeminiBtn = document.getElementById("cancelGeminiModal");
    const geminiForm = document.getElementById("geminiForm");
    const geminiInput = document.getElementById("geminiApiKeyInput");
    const clearGeminiBtn = document.getElementById("clearGeminiKeyBtn");

    function closeGemini() {
      if (geminiModal) geminiModal.classList.remove("open");
    }

    if (openGeminiBtn && geminiModal) {
      openGeminiBtn.addEventListener("click", () => {
        if (geminiInput) geminiInput.value = getGeminiKey();
        geminiModal.classList.add("open");
      });
    }
    if (closeGeminiBtn) closeGeminiBtn.addEventListener("click", closeGemini);
    if (cancelGeminiBtn) cancelGeminiBtn.addEventListener("click", closeGemini);
    if (clearGeminiBtn) {
      clearGeminiBtn.addEventListener("click", () => {
        setGeminiKey("");
        if (geminiInput) geminiInput.value = "";
        updateAiModeBadge();
        closeGemini();
        showToast("Modo Motor Local activado.");
      });
    }
    if (geminiForm) {
      geminiForm.addEventListener("submit", (e) => {
        e.preventDefault();
        setGeminiKey(geminiInput ? geminiInput.value : "");
        updateAiModeBadge();
        closeGemini();
        showToast(
          getGeminiKey()
            ? "Gemini API Key guardada en este navegador."
            : "Modo Motor Local activado."
        );
      });
    }

    // 5. Modal Visor CV
    const cvModal = document.getElementById("cvModal");
    const closeCvBtn = document.getElementById("closeCvModal");
    if (closeCvBtn && cvModal) {
      closeCvBtn.addEventListener("click", () => cvModal.classList.remove("open"));
    }

    // Iniciar visibilidad según sesión
    applyAuthVisibility();
  });
})();
