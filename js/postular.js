/* ==========================================================================
   TalentoÁgil AI — Portal Único del Postulante y Trabajador (postular.html)
   - Postulante: respuestas 100% abiertas (sin pistas) + subida opcional de CV
   - Trabajador Onboarding: guía rápida y reto diario
   - Trabajador Clima: encuesta rápida de 1 minuto
   ========================================================================== */

(function () {
  const {
    ROLE_TEMPLATES,
    getDefaultQuestionsForVacancy,
    loadState,
    saveState,
    recomputeTernaForVacancy
  } = window.TalentoData;
  const { evaluateWithGeminiOrLocal, analyzeClimateResponse } =
    window.TalentoNLP;

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  document.addEventListener("DOMContentLoaded", () => {
    const params = new URLSearchParams(window.location.search);
    const mode = params.get("mode") || "postulacion";

    const bizEl = document.getElementById("portalBizName");
    const tokenEl = document.getElementById("portalTokenBadge");
    const metaEl = document.getElementById("portalMeta");
    const bodyEl = document.getElementById("portalBody");

    const state = loadState();
    bizEl.textContent = `${state.businessName} • Portal Simple`;

    if (mode === "onboarding") {
      renderWorkerOnboarding(params, state, { tokenEl, metaEl, bodyEl });
    } else if (mode === "clima") {
      renderWorkerClimate(state, { tokenEl, metaEl, bodyEl });
    } else {
      renderCandidateInterview(params, state, { tokenEl, metaEl, bodyEl });
    }
  });

  /* ========================================================================
     MODO 1: ENTREVISTA DEL POSTULANTE (Respuestas 100% libres + CV opcional)
     ======================================================================== */
  function readFileAsCvRecord(file) {
    return new Promise((resolve) => {
      if (!file) {
        resolve(null);
        return;
      }
      const maxInlineBytes = 900 * 1024; // ~900 KB seguro para localStorage
      if (file.size > maxInlineBytes) {
        resolve({
          name: file.name,
          type: file.type || "application/octet-stream",
          size: file.size,
          dataUrl: null,
          note: "Archivo mayor a 900 KB: registrado como referencia en la demo."
        });
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        resolve({
          name: file.name,
          type: file.type || "application/octet-stream",
          size: file.size,
          dataUrl: reader.result
        });
      };
      reader.onerror = () => {
        resolve({
          name: file.name,
          type: file.type || "application/octet-stream",
          size: file.size,
          dataUrl: null,
          note: "No se pudo previsualizar el archivo en el navegador."
        });
      };
      reader.readAsDataURL(file);
    });
  }

  function renderCandidateInterview(params, initialState, ui) {
    let state = initialState;
    const vacId = params.get("vac");
    const rawInviteId = params.get("invite");
    const isPersonalInvite = Boolean(rawInviteId);
    const inviteId = rawInviteId || "pub-" + Date.now();
    const prefilledName = (params.get("name") || "").trim();

    const vacancy =
      state.vacancies.find((v) => v.id === vacId) || state.vacancies[0];
    const existingInvite = isPersonalInvite
      ? (state.invites || []).find((i) => i.id === rawInviteId)
      : null;

    if (!vacancy) {
      ui.bodyEl.innerHTML = `<div style="padding: 28px;">No hay una vacante activa para este enlace.</div>`;
      return;
    }

    const questions =
      Array.isArray(vacancy.questions) && vacancy.questions.length
        ? vacancy.questions
        : getDefaultQuestionsForVacancy(
            vacancy.title,
            vacancy.roleKey,
            vacancy.schedule
          );

    ui.tokenEl.textContent = `Entrevista (${questions.length} preguntas)`;
    ui.metaEl.innerHTML = `
      <span><strong>Puesto:</strong> ${escapeHtml(vacancy.title)}</span>
      <span><strong>Horario:</strong> ${escapeHtml(vacancy.schedule)}</span>
    `;

    if (existingInvite && existingInvite.status === "Completada") {
      const doneCand = state.candidates.find(
        (c) => c.id === existingInvite.candidateId
      );
      ui.bodyEl.innerHTML = `
        <div style="padding: 32px 24px; text-align: center; display: grid; gap: 10px;">
          <div style="font-size: 2.4rem;">✅</div>
          <h2 style="margin: 0;">Ya enviaste tus respuestas</h2>
          <p style="margin: 0; color: var(--ink-muted); font-size: 0.94rem;">
            ${
              doneCand
                ? `Gracias <strong>${escapeHtml(doneCand.name)}</strong>, tu entrevista para <strong>${escapeHtml(vacancy.title)}</strong> ya fue recibida por la empresa.`
                : "Este enlace único ya fue completado."
            }
          </p>
        </div>
      `;
      return;
    }

    const session = {
      step: "intro", // "intro" | "chat" | "evaluating" | "done"
      qIndex: 0,
      candidateName: prefilledName,
      candidatePhone: "",
      cvFile: null,
      qaPairs: [],
      messages: [
        {
          sender: "bot",
          text: `👋 ¡Hola${prefilledName ? " " + prefilledName : ""}! Estás postulando a *${vacancy.title}* en *${state.businessName}*.`
        }
      ]
    };

    async function finishInterview() {
      session.step = "evaluating";
      render();

      const evaluation = await evaluateWithGeminiOrLocal({
        vacancy,
        qaPairs: session.qaPairs,
        hasCv: Boolean(session.cvFile),
        cvFileName: session.cvFile ? session.cvFile.name : ""
      });

      state = loadState();
      const vac = state.vacancies.find((v) => v.id === vacancy.id);
      if (vac) {
        vac.totalApplicantsFiltered = (vac.totalApplicantsFiltered || 0) + 1;
      }

      const newCand = {
        id: "cand-" + Date.now(),
        vacancyId: vacancy.id,
        name: session.candidateName,
        phone: session.candidatePhone || (isPersonalInvite ? "Enlace único" : "Enlace público"),
        source: isPersonalInvite ? "Enlace único" : "Enlace público / QR",
        inviteId,
        cvFile: session.cvFile,
        evaluatedBy: evaluation.evaluatedBy,
        score: evaluation.score,
        breakdown: evaluation.breakdown,
        summary: evaluation.summary,
        status: "filtered",
        consent: true,
        transcript: session.messages.slice()
      };

      state.candidates.push(newCand);
      recomputeTernaForVacancy(state, vacancy.id);

      if (!Array.isArray(state.invites)) state.invites = [];
      const inv = state.invites.find((i) => i.id === inviteId);
      if (inv) {
        inv.status = "Completada";
        inv.candidateHint = session.candidateName;
        inv.candidateId = newCand.id;
      } else {
        state.invites.unshift({
          id: inviteId,
          vacancyId: vacancy.id,
          candidateHint: session.candidateName,
          status: "Completada",
          createdAt: "Ahora",
          candidateId: newCand.id
        });
      }

      state.hoursSavedWeekly = Number((state.hoursSavedWeekly + 0.2).toFixed(1));
      saveState(state);

      session.step = "done";
      render();
    }

    async function handleOpenAnswer(rawText) {
      const text = (rawText || "").trim();
      if (!text || session.step !== "chat") return;

      const currentQ = questions[session.qIndex];
      session.messages.push({ sender: "user", text });
      session.qaPairs.push({
        category: currentQ.category,
        question: currentQ.text,
        answer: text
      });

      if (session.qIndex + 1 < questions.length) {
        session.qIndex += 1;
        const nextQ = questions[session.qIndex];
        session.messages.push({
          sender: "bot",
          text: `${session.qIndex + 1}️⃣ ${nextQ.text}`
        });
        render();
      } else {
        await finishInterview();
      }
    }

    function render() {
      if (session.step === "intro") {
        ui.bodyEl.innerHTML = `
          <div style="padding: 22px; display: grid; gap: 16px;">
            <div style="background: var(--brand-light); color: var(--brand-dark); padding: 12px 14px; border-radius: 12px; font-size: 0.9rem;">
              <strong>👋 ¡Hola${prefilledName ? " " + escapeHtml(prefilledName) : ""}!</strong>
              Responderás <strong>${questions.length} preguntas abiertas</strong> con tus propias palabras (sin opciones prefabricadas). No necesitas crear cuenta.
            </div>

            <form id="portalStartForm" class="form-grid">
              <div class="form-row-2">
                <div class="field">
                  <label for="candName">Tu nombre y apellido *</label>
                  <input
                    type="text"
                    id="candName"
                    required
                    value="${escapeHtml(session.candidateName)}"
                    placeholder="Ej. Andrea Salazar"
                  />
                </div>

                <div class="field">
                  <label for="candPhone">Tu número de celular / WhatsApp *</label>
                  <input
                    type="tel"
                    id="candPhone"
                    required
                    placeholder="+51 987 654 321"
                  />
                </div>
              </div>

              <div class="field">
                <label for="candCvFile">Adjuntar CV (Opcional — PDF, imagen o Word)</label>
                <input
                  type="file"
                  id="candCvFile"
                  accept=".pdf,.png,.jpg,.jpeg,.txt,.doc,.docx"
                  style="padding: 8px; background: var(--surface-alt);"
                />
                <span style="display: block; font-size: 0.76rem; color: var(--ink-soft); margin-top: 4px;">
                  Si no tienes un CV en archivo, déjalo vacío y solo cuéntanos tu experiencia en las preguntas.
                </span>
              </div>

              <label style="display: flex; align-items: flex-start; gap: 10px; font-size: 0.84rem; color: var(--ink-muted); background: var(--surface-alt); padding: 12px; border-radius: 10px; cursor: pointer;">
                <input type="checkbox" id="candConsent" required style="margin-top: 3px;" />
                <span>
                  Autorizo usar mis respuestas${""} y CV (si lo adjunto) únicamente para evaluar mi postulación en <strong>${escapeHtml(state.businessName)}</strong>.
                </span>
              </label>

              <button type="submit" class="btn btn-primary btn-lg" id="startInterviewBtn">
                Empezar Entrevista (${questions.length} preguntas) →
              </button>
            </form>
          </div>
        `;

        document
          .getElementById("portalStartForm")
          .addEventListener("submit", async (e) => {
            e.preventDefault();
            const btn = document.getElementById("startInterviewBtn");
            if (btn) {
              btn.disabled = true;
              btn.textContent = "Preparando entrevista...";
            }
            session.candidateName = document.getElementById("candName").value.trim();
            session.candidatePhone = document.getElementById("candPhone").value.trim();
            const fileInput = document.getElementById("candCvFile");
            const file = fileInput && fileInput.files ? fileInput.files[0] : null;
            session.cvFile = await readFileAsCvRecord(file);

            if (session.cvFile) {
              session.messages.push({
                sender: "user",
                text: `📎 Adjunté mi CV: ${session.cvFile.name}`
              });
            }

            session.step = "chat";
            session.qIndex = 0;
            session.messages.push({
              sender: "bot",
              text: `1️⃣ ${questions[0].text}`
            });
            render();
          });
        return;
      }

      if (session.step === "evaluating") {
        ui.bodyEl.innerHTML = `
          <div style="padding: 40px 24px; text-align: center; display: grid; gap: 10px;">
            <div style="font-size: 2.2rem;">⏳</div>
            <h2 style="margin: 0;">Enviando y procesando tu postulación...</h2>
            <p style="margin: 0; color: var(--ink-muted); font-size: 0.92rem;">
              Un momento por favor.
            </p>
          </div>
        `;
        return;
      }

      if (session.step === "done") {
        ui.bodyEl.innerHTML = `
          <div style="padding: 34px 24px; text-align: center; display: grid; gap: 12px;">
            <div style="font-size: 2.6rem;">🎉</div>
            <h2 style="margin: 0;">¡Listo, ${escapeHtml(session.candidateName)}!</h2>
            <p style="margin: 0; color: var(--ink-muted); font-size: 0.95rem;">
              Tus ${questions.length} respuestas${session.cvFile ? " y tu CV adjunto" : ""} ya fueron enviados a <strong>${escapeHtml(state.businessName)}</strong>.
              Si quedas preseleccionado, te contactarán por WhatsApp o llamada.
            </p>
            <div style="margin-top: 6px;">
              <span class="badge badge-green">✓ Postulación registrada correctamente</span>
            </div>
          </div>
        `;
        return;
      }

      // Pantalla de chat abierto (SIN respuestas sugeridas)
      ui.bodyEl.innerHTML = `
        <div class="wa-sim-box" style="border: none; border-radius: 0;">
          <div style="background: #fff; padding: 10px 16px; border-bottom: 1px solid var(--border); display: flex; justify-content: space-between; align-items: center; font-size: 0.82rem; font-weight: 700; color: var(--brand-dark);">
            <span>Pregunta ${session.qIndex + 1} de ${questions.length}</span>
            <span style="color: var(--ink-soft); font-weight: 500;">Respuesta abierta con tus palabras</span>
          </div>

          <div class="wa-sim-messages" id="portalChatMessages" style="min-height: 310px;">
            ${session.messages
              .map(
                (m) => `
              <div class="wa-bubble ${m.sender === "bot" ? "in" : "out"}">
                ${escapeHtml(m.text)}
              </div>
            `
              )
              .join("")}
          </div>

          <form class="wa-input-bar" id="portalChatForm" style="align-items: flex-end;">
            <textarea
              id="portalChatInput"
              rows="2"
              required
              placeholder="Escribe aquí tu respuesta con tus propias palabras..."
              style="flex: 1; border: 1px solid var(--border); border-radius: 12px; padding: 9px 12px; font-size: 0.9rem; resize: vertical; background: #fff;"
            ></textarea>
            <button type="submit" class="btn btn-primary btn-sm" style="height: 40px;">
              Enviar
            </button>
          </form>
        </div>
      `;

      const chatBox = document.getElementById("portalChatMessages");
      if (chatBox) chatBox.scrollTop = chatBox.scrollHeight;

      const inputEl = document.getElementById("portalChatInput");
      if (inputEl) {
        inputEl.focus();
        inputEl.addEventListener("keydown", (e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            handleOpenAnswer(inputEl.value);
          }
        });
      }

      document
        .getElementById("portalChatForm")
        .addEventListener("submit", (e) => {
          e.preventDefault();
          handleOpenAnswer(inputEl ? inputEl.value : "");
        });
    }

    render();
  }

  /* ========================================================================
     MODO 2: GUÍA Y RETO DIARIO DEL TRABAJADOR (Onboarding 7 días)
     ======================================================================== */
  function renderWorkerOnboarding(params, initialState, ui) {
    let state = initialState;
    const empId = params.get("emp");
    let emp =
      state.onboardingEmployees.find((e) => e.id === empId) ||
      state.onboardingEmployees[0];

    if (!emp) {
      ui.bodyEl.innerHTML = `<div style="padding: 28px;">No se encontró tu ficha de bienvenida.</div>`;
      return;
    }

    const tpl = ROLE_TEMPLATES[emp.roleKey] || ROLE_TEMPLATES.mozo;

    ui.tokenEl.textContent = "Guía Rápida (1 min)";
    ui.metaEl.innerHTML = `
      <span><strong>Hola, ${escapeHtml(emp.name)}</strong></span>
      <span><strong>Puesto:</strong> ${escapeHtml(tpl.roleLabel)}</span>
    `;

    function render(feedbackMsg) {
      const doneCount = emp.completedDays.length;
      const pct = Math.round((doneCount / 7) * 100);
      const currentQuiz =
        tpl.quizzes.find((q) => !emp.completedDays.includes(q.day)) || null;

      ui.bodyEl.innerHTML = `
        <div style="padding: 22px; display: grid; gap: 18px;">
          <div>
            <div class="mini-bar-label">
              <span><strong>Tu progreso de bienvenida</strong></span>
              <strong>${doneCount} de 7 días (${pct}%)</strong>
            </div>
            <div class="progress-track" style="height: 10px;">
              <div class="progress-fill" style="width: ${pct}%;"></div>
            </div>
          </div>

          <details style="background: var(--surface-alt); border: 1px solid var(--border); border-radius: 12px; padding: 12px 14px;">
            <summary style="cursor: pointer; font-weight: 700; font-size: 0.92rem;">
              📖 Ver tu Guía Rápida de ${escapeHtml(tpl.roleLabel)}
            </summary>
            <div style="margin-top: 10px; font-size: 0.86rem; color: var(--ink-muted);">
              <p style="margin: 0 0 8px;"><strong>Objetivo:</strong> ${escapeHtml(tpl.manual.mision)}</p>
              <ul style="margin: 0 0 0 18px; padding: 0;">
                ${tpl.manual.reglas.map((r) => `<li style="margin-bottom: 4px;">${escapeHtml(r)}</li>`).join("")}
              </ul>
            </div>
          </details>

          ${
            feedbackMsg
              ? `<div style="padding: 12px 14px; border-radius: 10px; background: var(--brand-light); color: var(--brand-dark); font-size: 0.88rem; font-weight: 600;">${escapeHtml(feedbackMsg)}</div>`
              : ""
          }

          ${
            currentQuiz
              ? `
            <div style="border: 1px solid var(--border); border-radius: 14px; padding: 16px; display: grid; gap: 12px;">
              <div style="display: flex; justify-content: space-between; align-items: center;">
                <span class="badge badge-blue">Reto del Día ${currentQuiz.day}</span>
                <span style="font-size: 0.78rem; color: var(--ink-soft);">
                  ${currentQuiz.format === "Audio" ? "🎧 Audio / Lectura corta" : "💬 Pregunta rápida"}
                </span>
              </div>
              <strong style="font-size: 1rem;">${escapeHtml(currentQuiz.question)}</strong>
              <div style="display: grid; gap: 8px;">
                ${currentQuiz.options
                  .map(
                    (opt, idx) => `
                  <button
                    type="button"
                    class="btn btn-outline worker-quiz-btn"
                    data-opt-idx="${idx}"
                    style="justify-content: flex-start; text-align: left; font-weight: 500;"
                  >
                    ${escapeHtml(opt)}
                  </button>
                `
                  )
                  .join("")}
              </div>
            </div>
          `
              : `
            <div style="text-align: center; padding: 18px; background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 14px;">
              <div style="font-size: 2rem;">🏆</div>
              <h3 style="margin: 6px 0;">¡Completaste los 7 días!</h3>
              <p style="margin: 0; font-size: 0.9rem; color: var(--ink-muted);">
                Tu avance ya quedó al 100% en el panel de tu encargado.
              </p>
            </div>
          `
          }
        </div>
      `;

      ui.bodyEl.querySelectorAll(".worker-quiz-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const idx = Number(btn.getAttribute("data-opt-idx"));
          state = loadState();
          const target = state.onboardingEmployees.find((e) => e.id === emp.id);
          if (!target || !currentQuiz) return;

          if (idx === currentQuiz.correctIndex) {
            if (!target.completedDays.includes(currentQuiz.day)) {
              target.completedDays.push(currentQuiz.day);
              target.completedDays.sort((a, b) => a - b);
            }
            if (!target.masteredTopics.includes(currentQuiz.topic)) {
              target.masteredTopics.push(currentQuiz.topic);
            }
            target.weakTopics = target.weakTopics.filter(
              (w) => !w.toLowerCase().includes(currentQuiz.topic.toLowerCase())
            );
            saveState(state);
            emp = target;
            render(`✅ ¡Muy bien! Completaste el Día ${currentQuiz.day}.`);
          } else {
            const note = `${currentQuiz.topic} (repasar Día ${currentQuiz.day})`;
            if (!target.weakTopics.includes(note)) {
              target.weakTopics.push(note);
            }
            saveState(state);
            emp = target;
            render(
              "💡 Buena práctica: revisa la guía rápida arriba e intenta nuevamente."
            );
          }
        });
      });
    }

    render(null);
  }

  /* ========================================================================
     MODO 3: ENCUESTA RÁPIDA DE CLIMA (Trabajador: 1 minuto)
     ======================================================================== */
  function renderWorkerClimate(initialState, ui) {
    let state = initialState;
    ui.tokenEl.textContent = "Encuesta 1 min";
    ui.metaEl.innerHTML = `
      <span><strong>¿Cómo te sientes esta semana?</strong></span>
      <span>Confidencial para mejorar turnos</span>
    `;

    ui.bodyEl.innerHTML = `
      <div style="padding: 22px; display: grid; gap: 16px;">
        <form id="workerClimateForm" class="form-grid">
          <div class="form-row-2">
            <div class="field">
              <label for="wcName">Tu nombre *</label>
              <input type="text" id="wcName" required placeholder="Ej. Diego Quispe" />
            </div>
            <div class="field">
              <label for="wcRole">Tu puesto *</label>
              <input type="text" id="wcRole" required placeholder="Ej. Soldador / Limpieza" />
            </div>
          </div>

          <div class="field">
            <label for="wcText">¿Cómo te has sentido con tus turnos y el equipo estas 2 semanas? *</label>
            <textarea id="wcText" rows="3" required placeholder="Escribe aquí con confianza cómo te sientes..."></textarea>
          </div>

          <button type="submit" class="btn btn-primary btn-lg">
            Enviar Encuesta →
          </button>
        </form>
      </div>
    `;

    document
      .getElementById("workerClimateForm")
      .addEventListener("submit", (e) => {
        e.preventDefault();
        state = loadState();
        const empName = document.getElementById("wcName").value.trim();
        const empRole = document.getElementById("wcRole").value.trim();
        const responseText = document.getElementById("wcText").value.trim();

        const analysis = analyzeClimateResponse(responseText);
        state.climateSurveys.unshift({
          id: "cli-" + Date.now(),
          employeeName: empName,
          roleLabel: empRole,
          tenure: "Equipo actual",
          date: "Encuesta quincenal (ahora)",
          responseText,
          sentiment: analysis.sentiment,
          sentimentScore: analysis.sentimentScore,
          riskLevel: analysis.riskLevel,
          reason: analysis.reason,
          suggestedAction: analysis.suggestedAction,
          actionOptions: analysis.actionOptions,
          resolved: analysis.riskLevel === "low",
          actionTaken: analysis.riskLevel === "low" ? "Clima positivo" : null
        });
        saveState(state);

        ui.bodyEl.innerHTML = `
          <div style="padding: 34px 24px; text-align: center; display: grid; gap: 12px;">
            <div style="font-size: 2.5rem;">🙌</div>
            <h2 style="margin: 0;">¡Gracias por responder, ${escapeHtml(empName)}!</h2>
            <p style="margin: 0; color: var(--ink-muted); font-size: 0.94rem;">
              Tu comentario ya fue enviado de forma ordenada al encargado de <strong>${escapeHtml(state.businessName)}</strong> para mejorar el ambiente y los turnos.
            </p>
          </div>
        `;
      });
  }
})();
