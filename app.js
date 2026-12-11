(() => {
  "use strict";

  // Duración aproximada de exposición + procesamiento (~10 segundos)
  const PROCESSING_DURATION_MS = 10000;
  const WELLBEING_STEP_LOSS = 5;
  const WELLBEING_FLOOR = 25;

  // Matriz discreta de 9 escenarios (sin interpolación ni estados intermedios)
  const SCENARIOS = {
    "BAJO|BAJO": {
      id: 1,
      kvClass: "BAJO",
      masClass: "BAJO",
      quality: 15,
      qualityLevel: "poor",
      title: "Escenario 1 — kV bajo + mAs bajo",
      technical: [
        "Imagen muy clara (subexpuesta).",
        "Ruido importante.",
        "Penetración insuficiente.",
        "Se pierde detalle profundo."
      ],
      interpretation:
        "El haz tiene poca energía (kV bajo) y pocos fotones (mAs bajo). La silueta cardíaca y los tejidos profundos del tórax de Aurora quedan ocultos tras estructuras claras y un granulado intenso.",
      recommendation:
        "Aumenta el kV para lograr mayor penetración del haz y aumenta los mAs (incrementando mA o tiempo s) para aportar más fotones y reducir el ruido.",
      visual: {
        filter: "brightness(1.38) contrast(1.48)",
        veil: "rgba(235, 240, 246, 0.22)",
        noiseOpacity: 0.72,
        noiseStrength: 115
      }
    },
    "BAJO|CORRECTO": {
      id: 2,
      kvClass: "BAJO",
      masClass: "CORRECTO",
      quality: 45,
      qualityLevel: "poor",
      title: "Escenario 2 — kV bajo + mAs correcto",
      technical: [
        "Alto contraste.",
        "Costillas muy marcadas.",
        "Penetración insuficiente."
      ],
      interpretation:
        "La cantidad de fotones es adecuada (bajo ruido), pero la baja energía del haz genera una escala corta de grises: huesos muy blancos y contraste exagerado que dificultan ver tejidos profundos.",
      recommendation:
        "Mantén los mAs actuales y aumenta el kV para mejorar la penetración del haz y obtener un contraste diagnóstico más equilibrado.",
      visual: {
        filter: "brightness(1.04) contrast(1.92)",
        veil: "transparent",
        noiseOpacity: 0,
        noiseStrength: 0
      }
    },
    "BAJO|ALTO": {
      id: 3,
      kvClass: "BAJO",
      masClass: "ALTO",
      quality: 25,
      qualityLevel: "poor",
      title: "Escenario 3 — kV bajo + mAs alto",
      technical: [
        "Imagen oscura.",
        "Penetración insuficiente.",
        "Exceso de exposición."
      ],
      interpretation:
        "Aunque se emitió una gran cantidad de radiación (mAs alto) y la placa se oscurece, el haz sigue teniendo poca energía (kV bajo). No atraviesa bien estructuras densas y genera exposición innecesaria.",
      recommendation:
        "Disminuye los mAs (bajando mA o tiempo s) para corregir la sobreexposición y aumenta el kV para mejorar la penetración.",
      visual: {
        filter: "brightness(0.42) contrast(1.85)",
        veil: "rgba(0, 0, 0, 0.28)",
        noiseOpacity: 0,
        noiseStrength: 0
      }
    },
    "CORRECTO|BAJO": {
      id: 4,
      kvClass: "CORRECTO",
      masClass: "BAJO",
      quality: 60,
      qualityLevel: "moderate",
      title: "Escenario 4 — kV correcto + mAs bajo",
      technical: [
        "Contraste adecuado.",
        "Ruido cuántico.",
        "Falta de fotones."
      ],
      interpretation:
        "La energía del haz (kV) es apropiada y diferencia bien pulmón, corazón y costillas, pero la escasez de fotones produce una imagen granulada (ruido cuántico) donde los detalles finos se pierden.",
      recommendation:
        "Mantén el kV actual y aumenta los mAs (incrementando mA o tiempo s) para aportar suficientes fotones y eliminar el ruido cuántico.",
      visual: {
        filter: "brightness(1.16) contrast(1.05)",
        veil: "rgba(224, 232, 240, 0.08)",
        noiseOpacity: 0.65,
        noiseStrength: 105
      }
    },
    "CORRECTO|CORRECTO": {
      id: 5,
      kvClass: "CORRECTO",
      masClass: "CORRECTO",
      quality: 100,
      qualityLevel: "ideal",
      title: "Escenario 5 — kV correcto + mAs correcto",
      technical: [
        "Imagen diagnóstica ideal.",
        "Penetración adecuada.",
        "Contraste diagnóstico.",
        "Bajo ruido."
      ],
      interpretation:
        "Equilibrio óptimo entre energía del haz (kV) y cantidad de fotones (mAs). Se visualizan nítidamente el parénquima pulmonar, la trama vascular, la silueta cardíaca, el diafragma y la columna torácica de Aurora.",
      recommendation:
        "¡Objetivo logrado! Obtuviste la máxima calidad diagnóstica cuidando la eficiencia del estudio y el bienestar de Aurora.",
      visual: {
        filter: "brightness(1.00) contrast(1.04)",
        veil: "transparent",
        noiseOpacity: 0,
        noiseStrength: 0
      }
    },
    "CORRECTO|ALTO": {
      id: 6,
      kvClass: "CORRECTO",
      masClass: "ALTO",
      quality: 70,
      qualityLevel: "moderate",
      title: "Escenario 6 — kV correcto + mAs alto",
      technical: [
        "Buena penetración.",
        "Poco ruido.",
        "Exposición excesiva."
      ],
      interpretation:
        "El kV correcto logra buena penetración y bajo ruido, pero la cantidad excesiva de fotones oscurece la imagen por sobreexposición y supone una radiación mayor a la necesaria.",
      recommendation:
        "Mantén el kV actual y reduce los mAs (disminuyendo mA o tiempo s) para lograr una densidad radiográfica equilibrada.",
      visual: {
        filter: "brightness(0.52) contrast(1.08)",
        veil: "rgba(5, 8, 12, 0.24)",
        noiseOpacity: 0,
        noiseStrength: 0
      }
    },
    "ALTO|BAJO": {
      id: 7,
      kvClass: "ALTO",
      masClass: "BAJO",
      quality: 20,
      qualityLevel: "poor",
      title: "Escenario 7 — kV alto + mAs bajo",
      technical: [
        "Penetración excesiva.",
        "Bajo contraste.",
        "Ruido importante."
      ],
      interpretation:
        "El haz tiene demasiada energía (aplana la diferencia de tonos entre hueso y tejido blando) y pocos fotones (provoca granulado intenso). La imagen resulta grisácea, ruidosa y poco informativa.",
      recommendation:
        "Reduce el kV para recuperar el contraste diagnóstico y aumenta los mAs (subiendo mA o tiempo s) para disminuir el ruido.",
      visual: {
        filter: "brightness(1.16) contrast(0.54)",
        veil: "rgba(145, 152, 160, 0.20)",
        noiseOpacity: 0.72,
        noiseStrength: 115
      }
    },
    "ALTO|CORRECTO": {
      id: 8,
      kvClass: "ALTO",
      masClass: "CORRECTO",
      quality: 65,
      qualityLevel: "moderate",
      title: "Escenario 8 — kV alto + mAs correcto",
      technical: [
        "Escala larga de grises.",
        "Contraste reducido.",
        "Costillas suavizadas."
      ],
      interpretation:
        "La cantidad de fotones es adecuada (bajo ruido), pero la alta energía del haz atraviesa casi por igual tejidos blandos y óseos, suavizando las costillas y reduciendo la diferenciación anatómica.",
      recommendation:
        "Mantén los mAs actuales y reduce el kV para recuperar un contraste diagnóstico adecuado en el tórax.",
      visual: {
        filter: "brightness(1.02) contrast(0.56)",
        veil: "rgba(130, 138, 146, 0.14)",
        noiseOpacity: 0,
        noiseStrength: 0
      }
    },
    "ALTO|ALTO": {
      id: 9,
      kvClass: "ALTO",
      masClass: "ALTO",
      quality: 10,
      qualityLevel: "poor",
      title: "Escenario 9 — kV alto + mAs alto",
      technical: [
        "Muy bajo contraste.",
        "Imagen gris.",
        "Exposición excesiva.",
        "Pérdida de información diagnóstica."
      ],
      interpretation:
        "Combinación de energía excesiva (kV alto) y exceso de fotones (mAs alto). La radiografía luce gris, lavada y quemada, con pérdida severa de información diagnóstica.",
      recommendation:
        "Reduce tanto el kV como los mAs (disminuyendo mA o tiempo s) para restablecer el contraste y la densidad adecuados.",
      visual: {
        filter: "brightness(0.62) contrast(0.36)",
        veil: "rgba(85, 90, 96, 0.34)",
        noiseOpacity: 0,
        noiseStrength: 0
      }
    }
  };

  // Estado de la aplicación
  const state = {
    kv: 60,
    ma: 100,
    timeSec: 0.03,
    exposures: 0,
    wellbeing: 100,
    isProcessing: false,
    history: [],
    selectedAttemptId: null,
    timers: {
      intervalId: null,
      timeoutId: null
    }
  };

  // Referencias del DOM
  const el = {
    sliderKv: document.getElementById("slider-kv"),
    sliderMa: document.getElementById("slider-ma"),
    sliderTime: document.getElementById("slider-time"),
    valueKv: document.getElementById("value-kv"),
    valueMa: document.getElementById("value-ma"),
    valueTime: document.getElementById("value-time"),
    masFormula: document.getElementById("mas-formula"),
    valueMas: document.getElementById("value-mas"),
    btnFire: document.getElementById("btn-fire"),
    stepButtons: Array.from(document.querySelectorAll(".step-btn")),

    wellbeingValue: document.getElementById("wellbeing-value"),
    wellbeingBar: document.getElementById("wellbeing-bar"),
    wellbeingBarTrack: document.getElementById("wellbeing-bar-track"),
    wellbeingNote: document.getElementById("wellbeing-note"),

    viewerBadge: document.getElementById("viewer-badge"),
    viewerEmpty: document.getElementById("viewer-empty"),
    viewerProcessing: document.getElementById("viewer-processing"),
    exposureFlash: document.getElementById("exposure-flash"),
    processingTitle: document.getElementById("processing-title"),
    processingSubtitle: document.getElementById("processing-subtitle"),
    processingBarFill: document.getElementById("processing-bar-fill"),
    processingTimer: document.getElementById("processing-timer"),
    viewerImageWrap: document.getElementById("viewer-image-wrap"),
    radiographImg: document.getElementById("radiograph-img"),
    radiographVeil: document.getElementById("radiograph-veil"),
    noiseCanvas: document.getElementById("noise-canvas"),
    shotKv: document.getElementById("shot-kv"),
    shotMa: document.getElementById("shot-ma"),
    shotTime: document.getElementById("shot-time"),
    shotMas: document.getElementById("shot-mas"),
    shotReviewPill: document.getElementById("shot-review-pill"),
    viewerFooterNote: document.getElementById("viewer-footer-note"),

    metricExposures: document.getElementById("metric-exposures"),
    metricWellbeing: document.getElementById("metric-wellbeing"),
    metricScenario: document.getElementById("metric-scenario"),
    feedbackEmpty: document.getElementById("feedback-empty"),
    feedbackContent: document.getElementById("feedback-content"),
    qualityCard: document.getElementById("quality-card"),
    scenarioTitle: document.getElementById("scenario-title"),
    qualityScore: document.getElementById("quality-score"),
    qualityBar: document.getElementById("quality-bar"),
    pillKv: document.getElementById("pill-kv"),
    pillMas: document.getElementById("pill-mas"),
    feedbackBullets: document.getElementById("feedback-bullets"),
    feedbackInterpretation: document.getElementById("feedback-interpretation"),
    recommendationBlock: document.getElementById("recommendation-block"),
    feedbackRecommendation: document.getElementById("feedback-recommendation"),
    historyCount: document.getElementById("history-count"),
    historyList: document.getElementById("history-list"),

    btnReset: document.getElementById("btn-reset"),
    btnOpenPhysics: document.getElementById("btn-open-physics"),
    btnOpenMatrix: document.getElementById("btn-open-matrix"),
    modalBackdrop: document.getElementById("modal-backdrop"),
    modalTitle: document.getElementById("modal-title"),
    modalWarning: document.getElementById("modal-warning"),
    btnRevealMatrix: document.getElementById("btn-reveal-matrix"),
    modalImage: document.getElementById("modal-image"),
    modalClose: document.getElementById("modal-close")
  };

  function clamp(val, min, max) {
    return Math.min(max, Math.max(min, val));
  }

  function round2(num) {
    return Math.round((num + Number.EPSILON) * 100) / 100;
  }

  function formatDecimalEs(num, fixedDecimals) {
    if (typeof fixedDecimals === "number") {
      return num.toFixed(fixedDecimals).replace(".", ",");
    }
    const rounded = round2(num);
    if (Number.isInteger(rounded)) {
      return String(rounded);
    }
    return rounded.toFixed(2).replace(".", ",");
  }

  function computeMas(ma, timeSec) {
    return round2(ma * timeSec);
  }

  // Clasificación discreta interna (3 estados kV × 3 estados mAs)
  function classifyKv(kv) {
    if (kv < 70) return "BAJO";
    if (kv <= 90) return "CORRECTO";
    return "ALTO";
  }

  function classifyMas(mas) {
    if (mas < 5) return "BAJO";
    if (mas <= 8) return "CORRECTO";
    return "ALTO";
  }

  function evaluateParameters(kv, ma, timeSec) {
    const mas = computeMas(ma, timeSec);
    const kvClass = classifyKv(kv);
    const masClass = classifyMas(mas);
    const scenario = SCENARIOS[`${kvClass}|${masClass}`];
    return { kv, ma, timeSec, mas, scenario };
  }

  function formatClassLabel(cls) {
    if (cls === "BAJO") return "Bajo";
    if (cls === "CORRECTO") return "Correcto";
    return "Alto";
  }

  function classToCss(cls) {
    if (cls === "BAJO") return "low";
    if (cls === "CORRECTO") return "correct";
    return "high";
  }

  // Generador determinístico de ruido cuántico procedural (evita taint en file://)
  function renderQuantumNoise(strength, seedOffset) {
    const canvas = el.noiseCanvas;
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;

    if (strength <= 0) {
      ctx.clearRect(0, 0, w, h);
      return;
    }

    const imageData = ctx.createImageData(w, h);
    const data = imageData.data;
    let seed = (seedOffset * 9301 + 49297) % 233280;

    for (let i = 0; i < data.length; i += 4) {
      seed = (seed * 9301 + 49297) % 233280;
      const rand = seed / 233280;
      // Ruido centrado en gris neutro (128) para overlay
      const delta = (rand - 0.5) * 2 * strength;
      const val = clamp(Math.round(128 + delta), 0, 255);
      data[i] = val;
      data[i + 1] = val;
      data[i + 2] = val;
      data[i + 3] = 255;
    }
    ctx.putImageData(imageData, 0, 0);
  }

  function updateConsoleDisplay() {
    const mas = computeMas(state.ma, state.timeSec);
    const timeFormatted = formatDecimalEs(state.timeSec, 2);
    const masFormatted = formatDecimalEs(mas);

    el.sliderKv.value = String(state.kv);
    el.sliderMa.value = String(state.ma);
    el.sliderTime.value = state.timeSec.toFixed(2);

    el.valueKv.textContent = `${state.kv} kV`;
    el.valueMa.textContent = `${state.ma} mA`;
    el.valueTime.textContent = `${timeFormatted} s`;

    el.masFormula.textContent = `${state.ma} mA × ${timeFormatted} s =`;
    el.valueMas.textContent = `${masFormatted} mAs`;
  }

  function setControlsDisabled(disabled) {
    el.sliderKv.disabled = disabled;
    el.sliderMa.disabled = disabled;
    el.sliderTime.disabled = disabled;
    el.btnFire.disabled = disabled;
    el.stepButtons.forEach((btn) => {
      btn.disabled = disabled;
    });
  }

  function updateWellbeingUI() {
    const wb = state.wellbeing;
    let emoji = "😀";
    let barClass = "wellbeing-high";
    let note = "Tranquila y cómoda. Cada exposición prolonga el estudio; optimiza tus ajustes.";

    if (wb < 90 && wb >= 75) {
      emoji = "🙂";
      barClass = "wellbeing-high";
      note = "Relajada y colaboradora. Procura acercarte al equilibrio óptimo en pocas exposiciones.";
    } else if (wb < 75 && wb >= 55) {
      emoji = "😐";
      barClass = "wellbeing-mid";
      note = "Algo inquieta por el tiempo en la mesa. Revisa la retroalimentación antes de repetir.";
    } else if (wb < 55) {
      emoji = "😕";
      barClass = "wellbeing-low";
      note = "Cansada por la duración del procedimiento. Analiza kV y mAs para resolverlo pronto.";
    }

    el.wellbeingValue.textContent = `${emoji} ${wb} %`;
    el.wellbeingBar.style.width = `${wb}%`;
    el.wellbeingBar.className = `progress-fill ${barClass}`;
    el.wellbeingBarTrack.setAttribute("aria-valuenow", String(wb));
    el.wellbeingNote.textContent = note;

    el.metricExposures.textContent = String(state.exposures);
    el.metricWellbeing.textContent = `${wb} %`;
  }

  function applyRadiographAppearance(attempt, isReview) {
    const { scenario, kv, ma, timeSec, mas, attemptNumber } = attempt;

    el.viewerEmpty.classList.add("hidden");
    el.viewerProcessing.classList.add("hidden");
    el.viewerImageWrap.classList.remove("hidden");

    el.radiographImg.style.filter = scenario.visual.filter;
    el.radiographVeil.style.backgroundColor = scenario.visual.veil;
    el.noiseCanvas.style.opacity = String(scenario.visual.noiseOpacity);
    renderQuantumNoise(scenario.visual.noiseStrength, attemptNumber * 17 + scenario.id);

    el.shotKv.textContent = String(kv);
    el.shotMa.textContent = String(ma);
    el.shotTime.textContent = formatDecimalEs(timeSec, 2);
    el.shotMas.textContent = formatDecimalEs(mas);

    if (isReview) {
      el.shotReviewPill.textContent = `Revisando disparo #${attemptNumber}`;
      el.shotReviewPill.classList.remove("hidden");
      el.viewerFooterNote.textContent = `Visualizando intento #${attemptNumber} · Escenario ${scenario.id}`;
    } else {
      el.shotReviewPill.classList.add("hidden");
      el.viewerFooterNote.textContent = `Última adquisición (#${attemptNumber}) · Escenario ${scenario.id}`;
    }

    el.viewerBadge.textContent = `Escenario ${scenario.id} · ${scenario.quality} %`;
    el.viewerBadge.className = "viewer-status-badge ready";
  }

  function renderFeedback(attempt) {
    const { scenario } = attempt;

    el.feedbackEmpty.classList.add("hidden");
    el.feedbackContent.classList.remove("hidden");

    el.metricScenario.textContent = `${scenario.id} / 9`;
    el.scenarioTitle.textContent = scenario.title;
    el.qualityScore.textContent = `${scenario.quality} %`;

    el.qualityCard.className = `quality-card state-${scenario.qualityLevel}`;
    el.qualityBar.style.width = `${scenario.quality}%`;
    el.qualityBar.className = "progress-fill " + (
      scenario.qualityLevel === "ideal"
        ? "wellbeing-high"
        : scenario.qualityLevel === "moderate"
        ? "wellbeing-mid"
        : "wellbeing-low"
    );

    el.pillKv.textContent = `kV: ${formatClassLabel(scenario.kvClass)}`;
    el.pillKv.className = `class-pill ${classToCss(scenario.kvClass)}`;

    el.pillMas.textContent = `mAs: ${formatClassLabel(scenario.masClass)}`;
    el.pillMas.className = `class-pill ${classToCss(scenario.masClass)}`;

    el.feedbackBullets.innerHTML = "";
    scenario.technical.forEach((line) => {
      const li = document.createElement("li");
      li.textContent = line;
      el.feedbackBullets.appendChild(li);
    });

    el.feedbackInterpretation.textContent = scenario.interpretation;
    el.feedbackRecommendation.textContent = scenario.recommendation;
    el.recommendationBlock.classList.toggle("is-ideal", scenario.id === 5);
  }

  function renderHistory() {
    const count = state.history.length;
    el.historyCount.textContent = `${count} ${count === 1 ? "disparo" : "disparos"}`;

    if (count === 0) {
      el.historyList.innerHTML =
        '<p class="history-empty">Tus disparos aparecerán aquí para comparar parámetros y resultados.</p>';
      return;
    }

    el.historyList.innerHTML = "";
    // Mostrar los intentos más recientes arriba
    const reversed = [...state.history].reverse();
    reversed.forEach((attempt) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "history-item";
      if (attempt.attemptNumber === state.selectedAttemptId) {
        btn.classList.add("selected");
      }

      const scoreClass =
        attempt.scenario.id === 5
          ? "score-ideal"
          : attempt.scenario.quality >= 60
          ? "score-mid"
          : "score-low";

      btn.innerHTML = `
        <div class="history-item-main">
          <span class="history-item-title">Disparo #${attempt.attemptNumber} · Escenario ${attempt.scenario.id}</span>
          <span class="history-item-params">${attempt.kv} kV · ${attempt.ma} mA × ${formatDecimalEs(attempt.timeSec, 2)} s = ${formatDecimalEs(attempt.mas)} mAs</span>
        </div>
        <span class="history-item-score ${scoreClass}">${attempt.scenario.quality} %</span>
      `;

      btn.addEventListener("click", () => {
        if (state.isProcessing) return;
        state.selectedAttemptId = attempt.attemptNumber;
        const latestNumber = state.history[state.history.length - 1].attemptNumber;
        applyRadiographAppearance(attempt, attempt.attemptNumber !== latestNumber);
        renderFeedback(attempt);
        renderHistory();
      });

      el.historyList.appendChild(btn);
    });
  }

  function clearProcessingTimers() {
    if (state.timers.intervalId !== null) {
      clearInterval(state.timers.intervalId);
      state.timers.intervalId = null;
    }
    if (state.timers.timeoutId !== null) {
      clearTimeout(state.timers.timeoutId);
      state.timers.timeoutId = null;
    }
  }

  function handleFire() {
    if (state.isProcessing) return;

    const evaluation = evaluateParameters(state.kv, state.ma, state.timeSec);
    state.isProcessing = true;
    setControlsDisabled(true);

    // Mostrar animación de exposición + mensaje "Procesando imagen..." durante ~10 segundos
    el.viewerEmpty.classList.add("hidden");
    el.viewerImageWrap.classList.add("hidden");
    el.viewerProcessing.classList.remove("hidden");

    el.viewerBadge.textContent = "Exposición / Procesando";
    el.viewerBadge.className = "viewer-status-badge active";
    el.viewerFooterNote.textContent = "Adquisición en curso...";

    // Reiniciar animación de destello
    el.exposureFlash.classList.remove("flash-animate");
    void el.exposureFlash.offsetWidth;
    el.exposureFlash.classList.add("flash-animate");

    el.processingTitle.textContent = "Exposición realizada";
    el.processingSubtitle.textContent = "Procesando imagen...";
    el.processingBarFill.style.width = "0%";
    el.processingTimer.textContent = "10 s";

    const startedAt = Date.now();
    state.timers.intervalId = setInterval(() => {
      const elapsed = Date.now() - startedAt;
      const pct = clamp((elapsed / PROCESSING_DURATION_MS) * 100, 0, 100);
      const remainingSec = Math.max(0, Math.ceil((PROCESSING_DURATION_MS - elapsed) / 1000));

      el.processingBarFill.style.width = `${pct.toFixed(1)}%`;
      el.processingTimer.textContent = `${remainingSec} s`;

      if (elapsed > 1400) {
        el.processingTitle.textContent = "Procesando imagen...";
        el.processingSubtitle.textContent = "Revelando radiografía digital de tórax";
      }
    }, 100);

    state.timers.timeoutId = setTimeout(() => {
      clearProcessingTimers();

      state.exposures += 1;
      state.wellbeing = Math.max(WELLBEING_FLOOR, 100 - state.exposures * WELLBEING_STEP_LOSS);

      const attempt = {
        attemptNumber: state.exposures,
        ...evaluation
      };

      state.history.push(attempt);
      state.selectedAttemptId = attempt.attemptNumber;
      state.isProcessing = false;

      setControlsDisabled(false);
      updateWellbeingUI();
      applyRadiographAppearance(attempt, false);
      renderFeedback(attempt);
      renderHistory();
    }, PROCESSING_DURATION_MS);
  }

  function handleReset() {
    clearProcessingTimers();
    state.isProcessing = false;
    state.kv = 60;
    state.ma = 100;
    state.timeSec = 0.03;
    state.exposures = 0;
    state.wellbeing = 100;
    state.history = [];
    state.selectedAttemptId = null;

    setControlsDisabled(false);
    updateConsoleDisplay();
    updateWellbeingUI();

    el.viewerProcessing.classList.add("hidden");
    el.viewerImageWrap.classList.add("hidden");
    el.viewerEmpty.classList.remove("hidden");
    el.viewerBadge.textContent = "En espera";
    el.viewerBadge.className = "viewer-status-badge";
    el.viewerFooterNote.textContent = "Sin adquisición activa";

    el.metricScenario.textContent = "— / 9";
    el.feedbackContent.classList.add("hidden");
    el.feedbackEmpty.classList.remove("hidden");
    renderHistory();
  }

  // Modal de infografías
  function openModal(mode) {
    el.modalBackdrop.classList.remove("hidden");
    if (mode === "physics") {
      el.modalTitle.textContent = "Infografía: Efecto combinado de kV y mAs";
      el.modalWarning.classList.add("hidden");
      el.modalImage.src = "Designer (8).png";
      el.modalImage.alt = "Infografía de física radiográfica: efecto combinado de kV y mAs";
      el.modalImage.classList.remove("hidden");
    } else {
      el.modalTitle.textContent = "Infografía: Matriz del simulador (9 escenarios)";
      el.modalWarning.classList.remove("hidden");
      el.modalImage.classList.add("hidden");
      el.modalImage.src = "Designer (9).png";
      el.modalImage.alt = "Infografía de la matriz completa del simulador con los 9 escenarios";
    }
  }

  function closeModal() {
    el.modalBackdrop.classList.add("hidden");
  }

  // Eventos de consola
  el.sliderKv.addEventListener("input", (e) => {
    state.kv = Number(e.target.value);
    updateConsoleDisplay();
  });

  el.sliderMa.addEventListener("input", (e) => {
    state.ma = Number(e.target.value);
    updateConsoleDisplay();
  });

  el.sliderTime.addEventListener("input", (e) => {
    state.timeSec = round2(Number(e.target.value));
    updateConsoleDisplay();
  });

  el.stepButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      if (state.isProcessing) return;
      const target = btn.dataset.target;
      const delta = Number(btn.dataset.delta);

      if (target === "kv") {
        state.kv = clamp(state.kv + delta, 0, 300);
      } else if (target === "ma") {
        state.ma = clamp(state.ma + delta, 0, 1500);
      } else if (target === "time") {
        state.timeSec = round2(clamp(state.timeSec + delta, 0, 1));
      }
      updateConsoleDisplay();
    });
  });

  el.btnFire.addEventListener("click", handleFire);
  el.btnReset.addEventListener("click", handleReset);

  el.btnOpenPhysics.addEventListener("click", () => openModal("physics"));
  el.btnOpenMatrix.addEventListener("click", () => openModal("matrix"));
  el.btnRevealMatrix.addEventListener("click", () => {
    el.modalWarning.classList.add("hidden");
    el.modalImage.classList.remove("hidden");
  });
  el.modalClose.addEventListener("click", closeModal);
  el.modalBackdrop.addEventListener("click", (e) => {
    if (e.target === el.modalBackdrop) {
      closeModal();
    }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !el.modalBackdrop.classList.contains("hidden")) {
      closeModal();
    }
  });

  // Inicialización
  updateConsoleDisplay();
  updateWellbeingUI();
  renderHistory();
})();
