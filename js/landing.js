/* ==========================================================================
   TalentoÁgil AI — Landing Page Interactivity
   ========================================================================== */

(function () {
  const PREVIEW_CHATS = {
    entrevista: [
      {
        type: "in",
        text: "Hola 👋 Recibiste tu enlace único para postular a Soldador / Mozo. Adjunta tu CV (opcional) y responde 5 preguntas abiertas con tus palabras.",
        time: "10:12"
      },
      {
        type: "out",
        text: "📎 Adjunté mi CV (cv_raul.pdf) y autorizo el uso de mis datos para esta vacante.",
        time: "10:12"
      },
      {
        type: "in",
        text: "Pregunta 4/5: Si hay cartones o solventes cerca del área de trabajo en caliente, ¿qué haces antes de encender el equipo?",
        time: "10:13"
      },
      {
        type: "out",
        text: "Retiro todo material inflamable a más de 10 m, coloco mampara ignífuga, verifico el extintor y uso mi EPP completo.",
        time: "10:14"
      },
      {
        type: "in",
        text: "✅ Evaluación abierta: 91/100. Enviado al Panel RR.HH. en la Terna Top 3.",
        time: "10:14"
      }
    ],
    onboarding: [
      {
        type: "in",
        text: "🎉 ¡Bienvenida Sofía! Abre tu enlace fijo de Onboarding: Guía rápida de Mozo + Reto del Día 2 (1 min).",
        time: "09:00"
      },
      {
        type: "in",
        text: "💬 Reto Día 2: Si cocina avisa un retraso de 12 min en una mesa, ¿qué haces primero?",
        time: "09:01"
      },
      {
        type: "out",
        text: "Aviso de inmediato a la mesa con cortesía, pido disculpas y ofrezco agua o cortesía.",
        time: "09:02"
      },
      {
        type: "in",
        text: "⭐ ¡Correcto! Tu avance subió a 43% en el Panel del dueño.",
        time: "09:02"
      }
    ],
    clima: [
      {
        type: "in",
        text: "Hola equipo 😊 Encuesta quincenal (1 min) por enlace privado: ¿cómo se han sentido con sus turnos estas 2 semanas?",
        time: "14:20"
      },
      {
        type: "out",
        text: "El equipo es bueno, pero llevo 2 semanas cubriendo cierres seguidos y salgo muy agotada.",
        time: "14:25"
      },
      {
        type: "in",
        text: "⚠️ [Alerta en Panel RR.HH.] Riesgo Alto de fatiga. Sugerencia: rotar turno de cierre y conversar 10 min esta semana.",
        time: "14:25"
      }
    ]
  };

  function renderPreviewChat(key) {
    const container = document.getElementById("heroWaChat");
    if (!container) return;
    const msgs = PREVIEW_CHATS[key] || PREVIEW_CHATS.entrevista;
    container.innerHTML = msgs
      .map(
        (m) => `
        <div class="wa-bubble ${m.type}">
          ${m.text}
          <span class="wa-time">${m.time}</span>
        </div>
      `
      )
      .join("");
  }

  document.addEventListener("DOMContentLoaded", () => {
    // 1. Mobile Menu
    const mobileBtn = document.getElementById("mobileMenuBtn");
    const navLinks = document.getElementById("navLinks");
    if (mobileBtn && navLinks) {
      mobileBtn.addEventListener("click", () => {
        navLinks.classList.toggle("open");
      });
      navLinks.querySelectorAll("a").forEach((a) => {
        a.addEventListener("click", () => navLinks.classList.remove("open"));
      });
    }

    // 2. Hero WhatsApp Preview Tabs
    renderPreviewChat("entrevista");
    document.querySelectorAll(".phone-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        document
          .querySelectorAll(".phone-tab")
          .forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        renderPreviewChat(btn.getAttribute("data-preview"));
      });
    });

    // 3. ROI Calculator
    const workersInput = document.getElementById("calcWorkers");
    const vacInput = document.getElementById("calcVacancies");
    const workersVal = document.getElementById("calcWorkersVal");
    const vacVal = document.getElementById("calcVacanciesVal");
    const roiHours = document.getElementById("roiHours");

    function updateRoi() {
      if (!workersInput || !vacInput) return;
      const w = Number(workersInput.value);
      const v = Number(vacInput.value);
      workersVal.textContent = `${w} trabajadores`;
      vacVal.textContent = `${v} ${v === 1 ? "vacante" : "vacantes"}`;

      // Base 6-8 h/semana según documento, ajustado proporcionalmente a vacantes/equipo
      const weeklyHours = Math.min(12, Math.max(6, Math.round(5 + v * 0.5 + w * 0.04)));
      const monthlyHours = weeklyHours * 4;
      roiHours.textContent = `${monthlyHours} horas (${weeklyHours} h/sem)`;
    }

    if (workersInput && vacInput) {
      workersInput.addEventListener("input", updateRoi);
      vacInput.addEventListener("input", updateRoi);
      updateRoi();
    }

    // 4. Plan selection shortcuts
    const leadPlan = document.getElementById("leadPlan");
    document.querySelectorAll(".plan-select-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const plan = btn.getAttribute("data-plan");
        if (leadPlan && plan) {
          leadPlan.value = plan;
        }
      });
    });

    // 5. FAQ Accordion
    document.querySelectorAll(".faq-question").forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = btn.closest(".faq-item");
        item.classList.toggle("open");
      });
    });

    // 6. Demo Request Form
    const demoForm = document.getElementById("demoForm");
    const demoConfirm = document.getElementById("demoConfirmation");
    if (demoForm && demoConfirm) {
      demoForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const lead = {
          name: document.getElementById("leadName").value.trim(),
          business: document.getElementById("leadBusiness").value.trim(),
          sector: document.getElementById("leadSector").value,
          size: document.getElementById("leadSize").value,
          whatsapp: document.getElementById("leadWhatsapp").value.trim(),
          plan: document.getElementById("leadPlan").value,
          notes: document.getElementById("leadNotes").value.trim()
        };

        if (window.TalentoData) {
          window.TalentoData.saveDemoLead(lead);
        }

        demoConfirm.style.display = "block";
        demoConfirm.innerHTML = `
          <strong>✅ ¡Solicitud registrada para ${lead.business}!</strong><br />
          Hemos simulado el envío de bienvenida al WhatsApp <strong>${lead.whatsapp}</strong> para el plan <strong>${lead.plan}</strong>.<br />
          <div style="margin-top: 10px;">
            <a href="app.html" class="btn btn-primary btn-sm">
              Abrir la App Web Interactiva ahora →
            </a>
          </div>
        `;
        demoForm.reset();
      });
    }
  });
})();
