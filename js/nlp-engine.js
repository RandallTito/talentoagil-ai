/* ==========================================================================
   TalentoÁgil AI — Motor de Evaluación (Local + Gemini API Opcional)
   ========================================================================== */

(function (global) {
  function normalize(text) {
    return (text || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  }

  /**
   * Evalúa respuestas abiertas de entrevista (3, 5 o más preguntas).
   * Criterios limitados al puesto (disponibilidad, experiencia/técnica y habilidades blandas).
   */
  function evaluateInterview(input) {
    const qaPairs = Array.isArray(input.qaPairs) ? input.qaPairs : [];
    const byCat = {
      disponibilidad: [],
      experiencia: [],
      tecnica: [],
      situacional: [],
      actitud: []
    };

    qaPairs.forEach((p) => {
      const cat = p.category || "actitud";
      if (!byCat[cat]) byCat[cat] = [];
      byCat[cat].push(p.answer || "");
    });

    const av = normalize(
      input.availabilityText || byCat.disponibilidad.join(" ")
    );
    const ex = normalize(
      (input.experienceText || byCat.experiencia.join(" ")) +
        " " +
        (input.technicalText || byCat.tecnica.join(" "))
    );
    const si = normalize(
      (input.situationalText || byCat.situacional.join(" ")) +
        " " +
        byCat.actitud.join(" ")
    );

    // 1. Disponibilidad (0 - 100)
    let dispScore = 62;
    if (
      /(si|claro|completa|disponible|inmediat|rotativ|fin de semana|sabado|domingo|tarde|noche|manana|puntual)/.test(
        av
      )
    ) {
      dispScore += 22;
    }
    if (/(cerca|min|distrito|sin problema|total|movilidad)/.test(av)) {
      dispScore += 9;
    }
    if (
      /(no puedo|solo manana|no fines|dificil|complicado|limitad|ningun)/.test(
        av
      )
    ) {
      dispScore -= 26;
    }
    if (av.length < 6) dispScore -= 15;
    dispScore = Math.max(30, Math.min(98, dispScore));

    // 2. Experiencia básica + Conocimiento técnico/seguridad del puesto (0 - 100)
    let expScore = 58;
    if (
      /(\b[1-9]\s*(ano|anos)|\b[3-9]\s*mes|\b1[0-9]\s*mes|trabaje|experiencia|taller|obra|local)/.test(
        ex
      )
    ) {
      expScore += 20;
    }
    // Vocabulario técnico operativo transversal (limpieza, mecánico, soldador, comercio, restaurante, etc.)
    const techKeywords = [
      "pos",
      "caja",
      "yape",
      "plin",
      "arqueo",
      "comanda",
      "alergia",
      "crm",
      "guia",
      "peps",
      "inventario",
      "epp",
      "careta",
      "guante",
      "extintor",
      "inflamable",
      "electrodo",
      "mig",
      "tig",
      "smaw",
      "escoria",
      "escuadra",
      "torquimetro",
      "caballete",
      "freno",
      "suspension",
      "diagnostico",
      "lejia",
      "desinfect",
      "senal",
      "piso mojado",
      "ronda",
      "cuaderno",
      "relevo",
      "licencia",
      "soat"
    ];
    let techHits = 0;
    techKeywords.forEach((kw) => {
      if (ex.includes(kw)) techHits++;
    });
    expScore += Math.min(20, techHits * 5);
    if (ex.length > 90) expScore += 6;
    if (input.hasCv) expScore += 4;
    if (/(ninguna|sin experiencia|nunca|no se|no conozco)/.test(ex)) {
      expScore -= 16;
    }
    if (ex.length < 10) expScore -= 18;
    expScore = Math.max(30, Math.min(98, expScore));

    // 3. Habilidades blandas / criterio situacional (0 - 100)
    let softScore = 58;
    const positiveSoft = [
      "disculpa",
      "calma",
      "escuch",
      "amable",
      "respet",
      "empat",
      "solucion",
      "avisar",
      "encargado",
      "supervisor",
      "jefe",
      "seguridad",
      "limpi",
      "retir",
      "confirm",
      "verific",
      "protocolo",
      "equipo",
      "orden",
      "tranquil",
      "proteg"
    ];
    let softHits = 0;
    positiveSoft.forEach((kw) => {
      if (si.includes(kw)) softHits++;
    });
    softScore += Math.min(28, softHits * 6);
    if (si.length > 85) softScore += 7;
    if (
      /(discut|peleo|ignoro|culp|grit|no es mi problema|dejo ahi|me da igual|no hago nada)/.test(
        si
      )
    ) {
      softScore -= 30;
    }
    if (si.length < 12) softScore -= 18;
    softScore = Math.max(30, Math.min(98, softScore));

    const total = Math.round(
      dispScore * 0.3 + expScore * 0.35 + softScore * 0.35
    );

    const highlights = [];
    if (dispScore >= 82) highlights.push("alta disponibilidad horaria");
    else if (dispScore < 60)
      highlights.push("disponibilidad horaria restringida");

    if (expScore >= 82)
      highlights.push("buena experiencia y criterio técnico/seguridad del puesto");
    else if (expScore >= 65)
      highlights.push("experiencia base con inducción recomendada");
    else highlights.push("sin experiencia comprobada aún en el puesto");

    if (softScore >= 82)
      highlights.push("sólida actitud y manejo de situaciones bajo presión");
    else if (softScore < 60)
      highlights.push("criterio situacional por reforzar");

    if (input.hasCv) highlights.push("adjuntó CV de respaldo");

    return {
      score: total,
      breakdown: {
        disponibilidad: dispScore,
        experiencia: expScore,
        habilidadesBlandas: softScore
      },
      summary: "Evaluación abierta: " + highlights.join("; ") + ".",
      evaluatedBy: "Motor Local"
    };
  }

  /**
   * Llama a Gemini API (si existe API Key configurada por el usuario).
   */
  async function callGeminiJson(promptText) {
    const apiKey =
      global.TalentoData && global.TalentoData.getGeminiKey
        ? global.TalentoData.getGeminiKey()
        : "";
    if (!apiKey) return null;

    const endpoint =
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=" +
      encodeURIComponent(apiKey);

    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: promptText }] }],
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.4
        }
      })
    });

    if (!res.ok) {
      throw new Error("Gemini HTTP " + res.status);
    }
    const data = await res.json();
    const rawText =
      data &&
      data.candidates &&
      data.candidates[0] &&
      data.candidates[0].content &&
      data.candidates[0].content.parts &&
      data.candidates[0].content.parts[0] &&
      data.candidates[0].content.parts[0].text;
    if (!rawText) return null;
    return JSON.parse(rawText);
  }

  /**
   * Genera 5 preguntas abiertas adaptadas a cualquier puesto.
   * Usa Gemini si hay API Key; de lo contrario usa plantillas inteligentes locales.
   */
  async function suggestQuestionsWithAI({ title, roleKey, schedule }) {
    const fallback = () => ({
      questions: global.TalentoData.getDefaultQuestionsForVacancy(
        title,
        roleKey,
        schedule
      ),
      source: "Plantilla Inteligente Local"
    });

    const apiKey =
      global.TalentoData && global.TalentoData.getGeminiKey
        ? global.TalentoData.getGeminiKey()
        : "";
    if (!apiKey) return fallback();

    try {
      const prompt = `Eres un especialista en RR.HH. para PYMEs operativas en Latinoamérica.
Genera exactamente 5 preguntas abiertas de filtro laboral para el puesto: "${title}" con horario "${schedule}".
Reglas:
- Deben ser preguntas en español claro y cotidiano (sin opciones de respuesta).
- Cubre estas categorías en orden: 1) disponibilidad, 2) experiencia, 3) tecnica (herramientas/seguridad/proceso del oficio), 4) situacional (caso práctico real), 5) actitud.
- Devuelve JSON puro con esta estructura:
{"questions":[{"category":"disponibilidad","text":"..."},{"category":"experiencia","text":"..."},{"category":"tecnica","text":"..."},{"category":"situacional","text":"..."},{"category":"actitud","text":"..."}]}`;

      const parsed = await callGeminiJson(prompt);
      if (parsed && Array.isArray(parsed.questions) && parsed.questions.length >= 3) {
        return {
          questions: parsed.questions.slice(0, 6).map((q, idx) => ({
            id: "q-" + (idx + 1),
            category: q.category || "actitud",
            text: String(q.text || "").trim()
          })),
          source: "Gemini AI"
        };
      }
      return fallback();
    } catch (e) {
      return fallback();
    }
  }

  /**
   * Evalúa la entrevista completa con Gemini si hay clave configurada;
   * si no hay clave o falla la red, cae automáticamente al motor local.
   */
  async function evaluateWithGeminiOrLocal({ vacancy, qaPairs, hasCv, cvFileName }) {
    const localResult = evaluateInterview({ qaPairs, hasCv });

    const apiKey =
      global.TalentoData && global.TalentoData.getGeminiKey
        ? global.TalentoData.getGeminiKey()
        : "";
    if (!apiKey) return localResult;

    try {
      const qaBlock = qaPairs
        .map(
          (p, idx) =>
            `${idx + 1}. [${p.category}] Pregunta: ${p.question}\n   Respuesta: ${p.answer}`
        )
        .join("\n");

      const prompt = `Eres un asistente de selección para PYMEs. Evalúa de forma objetiva y sin sesgos al postulante para el puesto "${vacancy.title}" (Horario: "${vacancy.schedule}").
${hasCv ? `El postulante adjuntó un CV (${cvFileName || "archivo"}).` : "No adjuntó CV."}

Respuestas abiertas del postulante:
${qaBlock}

Devuelve exclusivamente un JSON válido con:
{
  "score": <entero 0-100>,
  "breakdown": {
    "disponibilidad": <entero 0-100>,
    "experiencia": <entero 0-100>,
    "habilidadesBlandas": <entero 0-100>
  },
  "summary": "<resumen ejecutivo breve en 1-2 oraciones en español sobre fortalezas y puntos a validar>"
}`;

      const parsed = await callGeminiJson(prompt);
      if (
        parsed &&
        typeof parsed.score === "number" &&
        parsed.breakdown &&
        parsed.summary
      ) {
        return {
          score: Math.max(0, Math.min(100, Math.round(parsed.score))),
          breakdown: {
            disponibilidad: Math.max(
              0,
              Math.min(100, Math.round(parsed.breakdown.disponibilidad || 70))
            ),
            experiencia: Math.max(
              0,
              Math.min(100, Math.round(parsed.breakdown.experiencia || 70))
            ),
            habilidadesBlandas: Math.max(
              0,
              Math.min(100, Math.round(parsed.breakdown.habilidadesBlandas || 70))
            )
          },
          summary: String(parsed.summary),
          evaluatedBy: "Gemini AI"
        };
      }
      return localResult;
    } catch (e) {
      return localResult;
    }
  }

  /**
   * Analiza sentimiento de respuestas quincenales de clima laboral.
   */
  function analyzeClimateResponse(text) {
    const t = normalize(text);

    const highRiskKeywords = [
      "renunci",
      "agotad",
      "cansad",
      "harto",
      "injusto",
      "nadie valora",
      "maltrato",
      "me voy",
      "buscar otro",
      "doble turno",
      "sobrecarga",
      "estres",
      "estress",
      "ya no aguanto"
    ];
    const mediumRiskKeywords = [
      "falta apoyo",
      "tensa",
      "demora",
      "desorden",
      "poco tiempo",
      "confuso",
      "presion",
      "a veces",
      "cansancio",
      "problema",
      "regular"
    ];
    const positiveKeywords = [
      "content",
      "bien",
      "excelente",
      "genial",
      "apoyo",
      "tranquil",
      "motivad",
      "gust",
      "comodo",
      "puntual",
      "respet"
    ];

    let highHits = 0;
    let medHits = 0;
    let posHits = 0;

    highRiskKeywords.forEach((k) => {
      if (t.includes(k)) highHits++;
    });
    mediumRiskKeywords.forEach((k) => {
      if (t.includes(k)) medHits++;
    });
    positiveKeywords.forEach((k) => {
      if (t.includes(k)) posHits++;
    });

    if (highHits >= 1) {
      return {
        sentiment: "Riesgo Alto",
        sentimentScore: Math.max(18, 36 - highHits * 6),
        riskLevel: "high",
        reason:
          "Se detectan señales claras de desgaste, sobrecarga o desmotivación con riesgo de renuncia temprana.",
        suggestedAction:
          "Conversar 1 a 1 esta semana, revisar carga de turnos y reconocer su aporte",
        actionOptions: [
          "Ajustar carga o rotación de turnos",
          "Agendar conversación 1 a 1 hoy",
          "Enviar reconocimiento y plan de descanso"
        ]
      };
    }

    if (medHits >= 1 || posHits === 0) {
      return {
        sentiment: "Riesgo Medio",
        sentimentScore: 55,
        riskLevel: "medium",
        reason:
          "Se identifican fricciones operativas puntuales que pueden escalar si no se atienden a tiempo.",
        suggestedAction:
          "Reforzar apoyo operativo en horas pico y hacer seguimiento breve",
        actionOptions: [
          "Asignar apoyo en hora punta",
          "Conversación breve de seguimiento",
          "Enviar reconocimiento al equipo"
        ]
      };
    }

    return {
      sentiment: "Positivo",
      sentimentScore: Math.min(96, 80 + posHits * 5),
      riskLevel: "low",
      reason:
        "Respuesta favorable: buena percepción de ambiente laboral y claridad de rol.",
      suggestedAction: "Mantener reconocimiento y encuesta quincenal",
      actionOptions: ["Enviar mensaje de reconocimiento por WhatsApp"]
    };
  }

  global.TalentoNLP = {
    evaluateInterview,
    suggestQuestionsWithAI,
    evaluateWithGeminiOrLocal,
    analyzeClimateResponse
  };
})(window);
