// Unified Single-Menu UI & Toolbar Button Injector for Google Photos AI Description Extension
// Uses clean text buttons matching Google Photos native UI — no icons, no multi-level navigation rails.

(function () {
  const TRIGGER_BTN_ID = "wphoto-trigger-btn";
  const MENU_CARD_ID = "wphoto-menu-card";
  const STATUS_BAR_ID = "wphoto-status-bar";
  const STATUS_BAR_AUTO_DISMISS_MS = 4500;
  const AI_STUDIO_LINK =
    '<a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer" style="color:inherit;text-decoration:underline;">Google AI Studio</a>';
  let statusAutoDismissTimer = null;
  let apiKeyStatusTimer = null;

  const state = {
    menuOpen: false,
    view: "main",
    lang: "en",
    model: "cloud",
    overwrite: "no",
    verbose: false,
    apiKey: "",
    apiKeyDraft: "",
    showApiKeyPlain: false,
    apiKeyStatusKey: "",
    apiKeyErrorDetail: "",
    nanoStatus: "idle",
    nanoReason: "",
    nanoProgressPct: 0,
    enumeratingAlbum: false,
    activeBatch: null
  };

  const UI_I18N = {
    en: {
      menuAriaLabel: "AI Plus Menu",
      apiKeyBtn: "API Key",
      apiKeySetBtn: "API Key (Set)",
      languageLabel: "Language",
      modelLabel: "Model",
      modelCloud: "Cloud",
      modelLocal: "Local",
      localChecking: "Checking local AI model...",
      localReady: "Local Gemini Nano model is ready.",
      localDownloadNeeded: "Local Gemini Nano model requires a one-time download. ",
      downloadModelBtn: "Download model",
      localDownloading: (pct) => `Downloading local model (${pct}%)...`,
      localContextInvalidated:
        "Extension was reloaded. Refresh Google Photos to check the local AI model.",
      localNeedsMultimodalFlag:
        "Gemini Nano text is available, but image input is disabled. Enable chrome://flags/#prompt-api-for-gemini-nano-multimodal-input and restart Chrome.",
      localNeedsFlag:
        "Chrome built-in AI (LanguageModel) is not enabled in this browser. Use Chrome 138+, enable chrome://flags/#prompt-api-for-gemini-nano-multimodal-input, and restart Chrome.",
      localUnavailable:
        "Local AI model unavailable on this device; descriptions will use photo metadata (people, place, year).",
      cloudNeedsKey: "Cloud model requires a Google AI Studio API key. ",
      setApiKeyBtn: "Set API Key",
      overwriteLabel: "Overwrite existing descriptions",
      no: "No",
      yes: "Yes",
      verboseLog: "Verbose log",
      downloadLog: "Download log",
      readingAlbum: "Reading album...",
      describeCount: (n) => `Describe ${n} photo${n === 1 ? "" : "s"}`,
      describeAlbum: "Describe album photos",
      selectPhotos: "Select photos to start",
      apiKeyTitle: "Google AI Studio API Key",
      backBtn: "Back",
      apiKeyHelperHtml: `Enter your Gemini API key from ${AI_STUDIO_LINK}. Stored locally on this browser only.`,
      currentKey: (masked) => `Current key: ${masked}`,
      apiKeyInputAria: "Gemini API Key",
      showBtn: "Show",
      hideBtn: "Hide",
      saveKeyBtn: "Save Key",
      testKeyBtn: "Test",
      clearBtn: "Clear",
      keySaved: "Key saved",
      keyCleared: "Key cleared",
      keySaveFailed: (err) => "Failed to save key" + (err ? ": " + err : ""),
      keySaveContextInvalidated:
        "Extension was reloaded. Refresh Google Photos and try saving again.",
      keyTesting: "Testing key...",
      keyValid: "Key is valid",
      keyInvalid: (err) => "Key invalid" + (err ? ": " + err : ""),
      statusRunning: (cur, total, done, skipped) =>
        `AI Plus: ${cur} / ${total} (${done} done, ${skipped} skipped)`,
      statusPaused: (processed, total, done, skipped) =>
        `Paused at ${processed} / ${total} (${done} done, ${skipped} skipped)`,
      statusCancelled: (done, skipped) => `Cancelled: ${done} described, ${skipped} skipped`,
      statusFinished: (done, skipped, failed) =>
        `Finished: ${done} described, ${skipped} skipped, ${failed} failed`,
      statusFailedSuffix: (n) => `, ${n} failed`,
      stepNavigating: "Opening photo...",
      stepOpeningPanel: "Opening info panel...",
      stepReadingMetadata: "Reading people & location...",
      stepPreparingImage: "Preparing photo...",
      stepCallingCloud: (model) => `Generating with ${model}...`,
      stepDiscoveringModels: "Searching for an available Gemini model...",
      stepCloudFallback: (to) => `Primary model slow/unavailable — trying ${to}...`,
      stepCloudThinkingFallback: "Adjusting cloud model settings...",
      stepCloudRetry429: (attempt, secs) => `Rate limited — retrying in ${secs}s (attempt ${attempt})...`,
      stepCallingLocal: "Generating with local Gemini Nano...",
      stepFallbackMetadata: "Using photo metadata fallback...",
      stepWritingCaption: "Writing description...",
      stepPropagatingStack: (idx, total) => `Applying to photo stack (${idx}/${total})...`,
      stepRetryingPhoto: "Retrying photo after UI hiccup...",
      lastErrorPrefix: (count) => (count > 1 ? `Last error (${count} total): ` : "Error: "),
      errorsSummary: (count) => `${count} photo${count === 1 ? "" : "s"} had errors.`,
      errTimeout: "Cloud AI request timed out (model was slow or overloaded). Retry or check your network.",
      errMissingKey: "Missing Gemini API key. Open AI Plus → API Key to configure it.",
      errAuthRejected: "API key was rejected or lacks permission. Verify your key in AI Plus → API Key.",
      errRateLimit: "Gemini API rate limit or quota exceeded. Wait a moment or check your quota.",
      errModelUnavailable: "Requested Gemini model is unavailable or retired. Refresh Google Photos to retry with automatic model discovery.",
      errServer: "Gemini API server error. Try again shortly.",
      errNetwork: "Network error contacting Gemini API. Check your connection.",
      errEmptyReply: "Cloud AI returned an empty response.",
      errInfoPanel: "Could not open or read the Google Photos info panel.",
      errFocusField: "Could not focus the description field.",
      errPhotoTimeout: "Timed out waiting for this photo to finish.",
      errAttach: "Could not attach Chrome debugger to automate input.",
      pauseBtn: "Pause",
      cancelBtn: "Cancel",
      resumeBtn: "Resume",
      dismissBtn: "Dismiss"
    },
    fr: {
      menuAriaLabel: "Menu AI Plus",
      apiKeyBtn: "Clé API",
      apiKeySetBtn: "Clé API (Active)",
      languageLabel: "Langue",
      modelLabel: "Modèle",
      modelCloud: "Cloud",
      modelLocal: "Local",
      localChecking: "Vérification du modèle IA local...",
      localReady: "Le modèle local Gemini Nano est prêt.",
      localDownloadNeeded: "Le modèle local Gemini Nano nécessite un téléchargement unique. ",
      downloadModelBtn: "Télécharger le modèle",
      localDownloading: (pct) => `Téléchargement du modèle local (${pct}%)...`,
      localContextInvalidated:
        "L'extension a été rechargée. Actualisez Google Photos pour vérifier le modèle local.",
      localNeedsMultimodalFlag:
        "Gemini Nano texte est disponible, mais l'entrée image est désactivée. Activez chrome://flags/#prompt-api-for-gemini-nano-multimodal-input et redémarrez Chrome.",
      localNeedsFlag:
        "L'IA intégrée de Chrome (LanguageModel) n'est pas activée. Utilisez Chrome 138+, activez chrome://flags/#prompt-api-for-gemini-nano-multimodal-input et redémarrez Chrome.",
      localUnavailable:
        "Modèle IA local indisponible sur cet appareil ; les descriptions utiliseront les métadonnées (personnes, lieu, année).",
      cloudNeedsKey: "Le modèle Cloud nécessite une clé API Google AI Studio. ",
      setApiKeyBtn: "Configurer la clé API",
      overwriteLabel: "Remplacer les descriptions existantes",
      no: "Non",
      yes: "Oui",
      verboseLog: "Journal détaillé",
      downloadLog: "Télécharger le journal",
      readingAlbum: "Lecture de l'album...",
      describeCount: (n) => `Décrire ${n} photo${n === 1 ? "" : "s"}`,
      describeAlbum: "Décrire les photos de l'album",
      selectPhotos: "Sélectionnez des photos",
      apiKeyTitle: "Clé API Google AI Studio",
      backBtn: "Retour",
      apiKeyHelperHtml: `Saisissez votre clé API Gemini depuis ${AI_STUDIO_LINK}. Stockée uniquement sur ce navigateur.`,
      currentKey: (masked) => `Clé actuelle : ${masked}`,
      apiKeyInputAria: "Clé API Gemini",
      showBtn: "Afficher",
      hideBtn: "Masquer",
      saveKeyBtn: "Enregistrer",
      testKeyBtn: "Tester",
      clearBtn: "Effacer",
      keySaved: "Clé enregistrée",
      keyCleared: "Clé effacée",
      keySaveFailed: (err) => "Échec de l'enregistrement" + (err ? " : " + err : ""),
      keySaveContextInvalidated:
        "L'extension a été rechargée. Actualisez Google Photos et réessayez.",
      keyTesting: "Vérification...",
      keyValid: "Clé valide",
      keyInvalid: (err) => "Clé invalide" + (err ? " : " + err : ""),
      statusRunning: (cur, total, done, skipped) =>
        `AI Plus : ${cur} / ${total} (${done} terminé${done > 1 ? "s" : ""}, ${skipped} ignoré${skipped > 1 ? "s" : ""})`,
      statusPaused: (processed, total, done, skipped) =>
        `En pause à ${processed} / ${total} (${done} terminé${done > 1 ? "s" : ""}, ${skipped} ignoré${skipped > 1 ? "s" : ""})`,
      statusCancelled: (done, skipped) =>
        `Annulé : ${done} décrite${done > 1 ? "s" : ""}, ${skipped} ignorée${skipped > 1 ? "s" : ""}`,
      statusFinished: (done, skipped, failed) =>
        `Terminé : ${done} décrite${done > 1 ? "s" : ""}, ${skipped} ignorée${skipped > 1 ? "s" : ""}, ${failed} échec${failed > 1 ? "s" : ""}`,
      statusFailedSuffix: (n) => `, ${n} échec${n > 1 ? "s" : ""}`,
      stepNavigating: "Ouverture de la photo...",
      stepOpeningPanel: "Ouverture du panneau d'infos...",
      stepReadingMetadata: "Lecture des personnes et du lieu...",
      stepPreparingImage: "Préparation de la photo...",
      stepCallingCloud: (model) => `Génération avec ${model}...`,
      stepDiscoveringModels: "Recherche d'un modèle Gemini disponible...",
      stepCloudFallback: (to) => `Modèle principal lent/indisponible — essai de ${to}...`,
      stepCloudThinkingFallback: "Ajustement des paramètres du modèle...",
      stepCloudRetry429: (attempt, secs) => `Limite atteinte — nouvel essai dans ${secs}s (essai ${attempt})...`,
      stepCallingLocal: "Génération avec Gemini Nano local...",
      stepFallbackMetadata: "Utilisation des métadonnées de la photo...",
      stepWritingCaption: "Écriture de la description...",
      stepPropagatingStack: (idx, total) => `Application à la pile (${idx}/${total})...`,
      stepRetryingPhoto: "Nouvel essai après un souci d'interface...",
      lastErrorPrefix: (count) => (count > 1 ? `Dernière erreur (${count} au total) : ` : "Erreur : "),
      errorsSummary: (count) => `${count} photo${count > 1 ? "s ont" : " a"} rencontré une erreur.`,
      errTimeout: "Délai dépassé pour la requête IA Cloud (modèle lent ou surchargé). Réessayez ou vérifiez le réseau.",
      errMissingKey: "Clé API Gemini manquante. Ouvrez AI Plus → Clé API pour la configurer.",
      errAuthRejected: "Clé API refusée ou autorisation insuffisante. Vérifiez votre clé dans AI Plus → Clé API.",
      errRateLimit: "Limite ou quota de l'API Gemini atteint. Patientez ou vérifiez votre quota.",
      errModelUnavailable: "Le modèle Gemini demandé est indisponible ou retiré. Actualisez Google Photos pour réessayer avec la détection automatique.",
      errServer: "Erreur serveur de l'API Gemini. Réessayez plus tard.",
      errNetwork: "Erreur réseau lors de l'appel à l'API Gemini. Vérifiez votre connexion.",
      errEmptyReply: "L'IA Cloud a renvoyé une réponse vide.",
      errInfoPanel: "Impossible d'ouvrir ou de lire le panneau d'infos Google Photos.",
      errFocusField: "Impossible de sélectionner le champ de description.",
      errPhotoTimeout: "Délai dépassé pour le traitement de cette photo.",
      errAttach: "Impossible d'attacher le débogueur Chrome pour automatiser la saisie.",
      pauseBtn: "Pause",
      cancelBtn: "Annuler",
      resumeBtn: "Reprendre",
      dismissBtn: "Fermer"
    },
    es: {
      menuAriaLabel: "Menú AI Plus",
      apiKeyBtn: "Clave API",
      apiKeySetBtn: "Clave API (Activa)",
      languageLabel: "Idioma",
      modelLabel: "Modelo",
      modelCloud: "Nube",
      modelLocal: "Local",
      localChecking: "Comprobando modelo IA local...",
      localReady: "El modelo local Gemini Nano está listo.",
      localDownloadNeeded: "El modelo local Gemini Nano requiere una descarga única. ",
      downloadModelBtn: "Descargar modelo",
      localDownloading: (pct) => `Descargando modelo local (${pct}%)...`,
      localContextInvalidated:
        "La extensión se recargó. Actualiza Google Photos para comprobar el modelo local.",
      localNeedsMultimodalFlag:
        "Gemini Nano de texto está disponible, pero la entrada de imagen está desactivada. Activa chrome://flags/#prompt-api-for-gemini-nano-multimodal-input y reinicia Chrome.",
      localNeedsFlag:
        "La IA integrada de Chrome (LanguageModel) no está activada. Usa Chrome 138+, activa chrome://flags/#prompt-api-for-gemini-nano-multimodal-input y reinicia Chrome.",
      localUnavailable:
        "Modelo IA local no disponible en este dispositivo; las descripciones usarán los metadatos (personas, lugar, año).",
      cloudNeedsKey: "El modelo en la nube requiere una clave API de Google AI Studio. ",
      setApiKeyBtn: "Configurar clave API",
      overwriteLabel: "Sobrescribir descripciones existentes",
      no: "No",
      yes: "Sí",
      verboseLog: "Registro detallado",
      downloadLog: "Descargar registro",
      readingAlbum: "Leyendo álbum...",
      describeCount: (n) => `Describir ${n} foto${n === 1 ? "" : "s"}`,
      describeAlbum: "Describir fotos del álbum",
      selectPhotos: "Selecciona fotos",
      apiKeyTitle: "Clave API de Google AI Studio",
      backBtn: "Volver",
      apiKeyHelperHtml: `Ingresa tu clave API de Gemini desde ${AI_STUDIO_LINK}. Guardada localmente solo en este navegador.`,
      currentKey: (masked) => `Clave actual: ${masked}`,
      apiKeyInputAria: "Clave API de Gemini",
      showBtn: "Mostrar",
      hideBtn: "Ocultar",
      saveKeyBtn: "Guardar clave",
      testKeyBtn: "Probar",
      clearBtn: "Borrar",
      keySaved: "Clave guardada",
      keyCleared: "Clave borrada",
      keySaveFailed: (err) => "Error al guardar la clave" + (err ? ": " + err : ""),
      keySaveContextInvalidated:
        "La extensión se recargó. Actualiza Google Photos e inténtalo de nuevo.",
      keyTesting: "Probando...",
      keyValid: "Clave válida",
      keyInvalid: (err) => "Clave inválida" + (err ? ": " + err : ""),
      statusRunning: (cur, total, done, skipped) =>
        `AI Plus: ${cur} / ${total} (${done} completada${done === 1 ? "" : "s"}, ${skipped} omitida${skipped === 1 ? "" : "s"})`,
      statusPaused: (processed, total, done, skipped) =>
        `En pausa en ${processed} / ${total} (${done} completada${done === 1 ? "" : "s"}, ${skipped} omitida${skipped === 1 ? "" : "s"})`,
      statusCancelled: (done, skipped) =>
        `Cancelado: ${done} descrita${done === 1 ? "" : "s"}, ${skipped} omitida${skipped === 1 ? "" : "s"}`,
      statusFinished: (done, skipped, failed) =>
        `Finalizado: ${done} descrita${done === 1 ? "" : "s"}, ${skipped} omitida${skipped === 1 ? "" : "s"}, ${failed} fallida${failed === 1 ? "" : "s"}`,
      statusFailedSuffix: (n) => `, ${n} fallida${n === 1 ? "" : "s"}`,
      stepNavigating: "Abriendo foto...",
      stepOpeningPanel: "Abriendo panel de información...",
      stepReadingMetadata: "Leyendo personas y ubicación...",
      stepPreparingImage: "Preparando foto...",
      stepCallingCloud: (model) => `Generando con ${model}...`,
      stepDiscoveringModels: "Buscando un modelo Gemini disponible...",
      stepCloudFallback: (to) => `Modelo principal lento/no disponible — probando ${to}...`,
      stepCloudThinkingFallback: "Ajustando parámetros del modelo...",
      stepCloudRetry429: (attempt, secs) => `Límite alcanzado — reintentando en ${secs}s (intento ${attempt})...`,
      stepCallingLocal: "Generando con Gemini Nano local...",
      stepFallbackMetadata: "Usando metadatos de la foto...",
      stepWritingCaption: "Escribiendo descripción...",
      stepPropagatingStack: (idx, total) => `Aplicando a la pila (${idx}/${total})...`,
      stepRetryingPhoto: "Reintentando foto tras un fallo de interfaz...",
      lastErrorPrefix: (count) => (count > 1 ? `Último error (${count} en total): ` : "Error: "),
      errorsSummary: (count) => `${count} foto${count === 1 ? "" : "s tuvieron"} error${count === 1 ? "" : "es"}.`,
      errTimeout: "La solicitud a la IA en la nube agotó el tiempo de espera. Reintenta o revisa tu conexión.",
      errMissingKey: "Falta la clave API de Gemini. Abre AI Plus → Clave API para configurarla.",
      errAuthRejected: "La clave API fue rechazada o no tiene permisos. Verifica tu clave en AI Plus → Clave API.",
      errRateLimit: "Límite o cuota de la API de Gemini excedido. Espera un momento o revisa tu cuota.",
      errModelUnavailable: "El modelo Gemini solicitado no está disponible o fue retirado. Actualiza Google Photos para reintentar con detección automática.",
      errServer: "Error del servidor de la API de Gemini. Inténtalo de nuevo más tarde.",
      errNetwork: "Error de red al contactar la API de Gemini. Revisa tu conexión.",
      errEmptyReply: "La IA en la nube devolvió una respuesta vacía.",
      errInfoPanel: "No se pudo abrir o leer el panel de información de Google Photos.",
      errFocusField: "No se pudo enfocar el campo de descripción.",
      errPhotoTimeout: "Se agotó el tiempo de espera para procesar esta foto.",
      errAttach: "No se pudo conectar el depurador de Chrome para automatizar la entrada.",
      pauseBtn: "Pausar",
      cancelBtn: "Cancelar",
      resumeBtn: "Reanudar",
      dismissBtn: "Cerrar"
    }
  };

  function getUiStrings(lang) {
    const base = UI_I18N[lang] || UI_I18N.en;
    const customUi = window.WPHOTO_PROMPTS?.[lang]?.ui;
    return customUi ? { ...base, ...customUi } : base;
  }

  function formatBatchError(rawError, lang) {
    const raw = String(rawError || "").trim();
    if (!raw) return "";
    const t = getUiStrings(lang || state.lang || "en");
    let friendly = "";
    if (/gemini_fetch_timeout/i.test(raw)) friendly = t.errTimeout;
    else if (/missing_gemini_api_key/i.test(raw)) friendly = t.errMissingKey;
    else if (/gemini_api_error_(401|403)/i.test(raw)) friendly = t.errAuthRejected;
    else if (/gemini_api_error_404/i.test(raw)) friendly = t.errModelUnavailable;
    else if (/gemini_api_error_429/i.test(raw)) friendly = t.errRateLimit;
    else if (/gemini_api_error_5\d\d/i.test(raw)) friendly = t.errServer;
    else if (/gemini_fetch_failed/i.test(raw)) friendly = t.errNetwork;
    else if (/empty_gemini_reply|empty caption/i.test(raw)) friendly = t.errEmptyReply;
    else if (/info_panel_did_not_open|info_button_not_found|textarea_not_visible/i.test(raw)) friendly = t.errInfoPanel;
    else if (/caption_focus_failed|click_dispatch_failed|insert_text_failed|key_dispatch_failed/i.test(raw)) {
      friendly = t.errFocusField;
    } else if (/photo_timeout/i.test(raw)) friendly = t.errPhotoTimeout;
    else if (/attach_failed|attach_denied|not_attached/i.test(raw)) friendly = t.errAttach;
    return friendly ? `${friendly} (${raw})` : raw;
  }

  function formatLiveStep(activity, lang) {
    if (!activity || !activity.step) return "";
    const t = getUiStrings(lang || state.lang || "en");
    const d = activity.detail;
    switch (activity.step) {
      case "navigating":
        return t.stepNavigating;
      case "opening_panel":
        return t.stepOpeningPanel;
      case "reading_metadata":
        return t.stepReadingMetadata;
      case "preparing_image":
        return t.stepPreparingImage;
      case "calling_cloud":
        return t.stepCallingCloud(typeof d === "string" && d ? d : "Gemini");
      case "discovering_models":
        return t.stepDiscoveringModels;
      case "cloud_fallback":
        return t.stepCloudFallback(d?.to || "gemini-flash-lite-latest");
      case "cloud_thinking_fallback":
        return t.stepCloudThinkingFallback;
      case "cloud_retry_429":
        return t.stepCloudRetry429(d?.attempt || 1, d?.secs || 2);
      case "calling_local":
        return t.stepCallingLocal;
      case "fallback_metadata":
        return t.stepFallbackMetadata;
      case "writing_caption":
        return t.stepWritingCaption;
      case "propagating_stack":
        return t.stepPropagatingStack(d?.idx || 1, d?.total || 2);
      case "retrying_photo":
        return t.stepRetryingPhoto;
      default:
        return "";
    }
  }

  function maskApiKey(key) {
    if (!key || typeof key !== "string") return "";
    const trimmed = key.trim();
    return trimmed.length <= 8 ? "••••••••" : `${trimmed.slice(0, 4)}••••••••${trimmed.slice(-4)}`;
  }

  async function loadStoredPrefs() {
    try {
      const data = await chrome.storage.local.get([
        "wphotoPrefs",
        "geminiApiKey",
        "aiDescriptionVerbose",
        "activeBatch"
      ]);
      const p = data?.wphotoPrefs;
      if (p) {
        if (p.lang && window.WPHOTO_PROMPTS?.[p.lang]) state.lang = p.lang;
        if (p.model === "local" || p.model === "cloud") state.model = p.model;
        if (p.overwrite === "yes" || p.overwrite === "no") state.overwrite = p.overwrite;
      }
      state.apiKey = typeof data?.geminiApiKey === "string" ? data.geminiApiKey.trim() : "";
      state.apiKeyDraft = state.apiKey;
      if (typeof data?.aiDescriptionVerbose === "boolean") state.verbose = data.aiDescriptionVerbose;
      if (data?.activeBatch) {
        const b = data.activeBatch;
        const isTerminal = b.completedAt !== null && b.lastReason !== "paused";
        const hasErr =
          Boolean(b.lastError) &&
          ((b.failedIds?.length || 0) > 0 || (b.errorCount || 0) > 0 || (b.completedIds?.length || 0) === 0);
        const maxAgeMs = hasErr ? 600000 : STATUS_BAR_AUTO_DISMISS_MS;
        if (isTerminal && typeof b.completedAt === "number" && Date.now() - b.completedAt >= maxAgeMs) {
          state.activeBatch = null;
          try {
            chrome.storage.local.remove("activeBatch");
          } catch (e) {}
        } else {
          state.activeBatch = b;
        }
      }
    } catch (e) {}
  }

  function saveStoredPrefs() {
    try {
      chrome.storage.local.set({
        wphotoPrefs: { lang: state.lang, model: state.model, overwrite: state.overwrite }
      });
    } catch (e) {}
  }

  function isContextInvalidatedError(err) {
    const msg = String(err?.message || err || "");
    if (/context invalidated/i.test(msg)) return true;
    return typeof chrome !== "undefined" && chrome.runtime && "id" in chrome.runtime && !chrome.runtime.id;
  }

  function storageLocalOp(method, arg) {
    return new Promise((resolve, reject) => {
      if (typeof chrome === "undefined" || (chrome.runtime && "id" in chrome.runtime && !chrome.runtime.id)) {
        return reject(new Error("Extension context invalidated."));
      }
      const area = chrome.storage?.local;
      if (!area || typeof area[method] !== "function") {
        return reject(new Error("Storage API unavailable."));
      }
      let settled = false;
      const done = (ok, val) => {
        if (settled) return;
        settled = true;
        if (ok) resolve(val);
        else reject(val);
      };
      try {
        const ret = area[method](arg, (res) => {
          const le = chrome.runtime?.lastError;
          if (le) done(false, new Error(le.message || String(le)));
          else done(true, res);
        });
        if (ret && typeof ret.then === "function") {
          ret.then(
            (res) => {
              const le = chrome.runtime?.lastError;
              if (le) done(false, new Error(le.message || String(le)));
              else done(true, res);
            },
            (err) => done(false, err)
          );
        } else if (area[method].length < 2) {
          done(true, ret);
        }
      } catch (err) {
        done(false, err);
      }
    });
  }

  async function saveGeminiApiKey(rawKey) {
    const cleaned =
      typeof rawKey === "string" ? rawKey.replace(/[\u200B-\u200D\uFEFF]/g, "").trim() : "";
    let delayMs = 2500;
    try {
      if (cleaned) {
        try {
          await storageLocalOp("set", { geminiApiKey: cleaned });
        } catch (e) {
          if (!isContextInvalidatedError(e) && /quota/i.test(String(e?.message || e))) {
            await storageLocalOp("remove", "aiDescriptionVerboseLog").catch(() => {});
            await storageLocalOp("set", { geminiApiKey: cleaned });
          } else {
            throw e;
          }
        }
        state.apiKey = cleaned;
        state.apiKeyDraft = cleaned;
        state.apiKeyStatusKey = "keySaved";
        state.apiKeyErrorDetail = "";
        window.WPhotoAiEngine?.resetCloudModelCache?.();
      } else {
        await storageLocalOp("remove", "geminiApiKey");
        state.apiKey = "";
        state.apiKeyDraft = "";
        state.apiKeyStatusKey = "keyCleared";
        state.apiKeyErrorDetail = "";
        window.WPhotoAiEngine?.resetCloudModelCache?.();
      }
    } catch (e) {
      delayMs = 6000;
      state.apiKeyDraft = cleaned || (typeof rawKey === "string" ? rawKey : "");
      if (isContextInvalidatedError(e)) {
        state.apiKeyStatusKey = "keySaveContextInvalidated";
        state.apiKeyErrorDetail = "";
      } else {
        state.apiKeyStatusKey = "keySaveFailed";
        state.apiKeyErrorDetail = String(e?.message || e || "");
      }
    }
    if (apiKeyStatusTimer) clearTimeout(apiKeyStatusTimer);
    renderMenu();
    apiKeyStatusTimer = setTimeout(() => {
      apiKeyStatusTimer = null;
      state.apiKeyStatusKey = "";
      state.apiKeyErrorDetail = "";
      if (state.menuOpen) renderMenu();
    }, delayMs);
  }

  const clearGeminiApiKey = () => saveGeminiApiKey("");

  function getCtaLabel(lang, summary) {
    const t = getUiStrings(lang);
    if (state.enumeratingAlbum) return t.readingAlbum;
    if (summary.eligible > 0) return t.describeCount(summary.eligible);
    return summary.inAlbum ? t.describeAlbum : t.selectPhotos;
  }

  async function triggerLocalProbe() {
    if (state.model !== "local") return;
    state.nanoStatus = "checking";
    state.nanoReason = "";
    renderMenu();
    state.nanoStatus = await window.WPhotoAiEngine.probeNanoAvailability();
    state.nanoReason = window.WPhotoAiEngine.getLastNanoReason?.() || "";
    if (state.menuOpen) renderMenu();
  }

  async function handleDownloadLocalModel() {
    if (state.nanoStatus === "downloading") return;
    state.nanoStatus = "downloading";
    state.nanoReason = "";
    state.nanoProgressPct = 0;
    renderMenu();
    state.nanoStatus = await window.WPhotoAiEngine.downloadNanoModel((pct) => {
      state.nanoProgressPct = pct;
      if (state.menuOpen) renderMenu();
    });
    state.nanoReason = window.WPhotoAiEngine.getLastNanoReason?.() || "";
    if (state.menuOpen) renderMenu();
  }

  async function handleDownloadLog() {
    try {
      let logText = (await window.WPhotoAiEngine.getAiDescLog()) || "";
      const b = state.activeBatch;
      if (b && (b.lastError || (b.recentErrors && b.recentErrors.length > 0) || Object.keys(b.failureReasons || {}).length > 0)) {
        const summaryLines = [
          "--- Batch Summary ---",
          `Model: ${b.options?.model || "cloud"} | Lang: ${b.options?.lang || "en"} | Overwrite: ${Boolean(b.options?.overwrite)}`,
          `Total: ${b.photoIds?.length || 0} | Done: ${b.completedIds?.length || 0} | Skipped: ${b.skippedIds?.length || 0} | Failed: ${b.failedIds?.length || 0} | Errors: ${b.errorCount || 0}`,
          b.lastError ? `Last error: ${b.lastError}` : ""
        ];
        if (Array.isArray(b.recentErrors) && b.recentErrors.length > 0) {
          summaryLines.push("Recent errors:");
          for (const entry of b.recentErrors) {
            summaryLines.push(`  - Photo ${entry.photoNum}: ${entry.code} (${entry.detail})`);
          }
        }
        const failureEntries = Object.entries(b.failureReasons || {});
        if (failureEntries.length > 0) {
          summaryLines.push("Failure reasons:");
          for (const [pid, reason] of failureEntries) {
            summaryLines.push(`  - ${pid}: ${reason}`);
          }
        }
        const summaryText = summaryLines.filter(Boolean).join("\n");
        if (!logText.includes("--- Batch Summary ---")) {
          logText = logText ? `${logText}\n${summaryText}\n` : `${summaryText}\n`;
        }
      }
      const url = URL.createObjectURL(new Blob([logText], { type: "text/plain;charset=utf-8" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = "ai_summary_log.txt";
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        a.remove();
        URL.revokeObjectURL(url);
      }, 1000);
    } catch (e) {}
  }

  async function handleStartBatch() {
    if (state.enumeratingAlbum) return;
    if (state.model === "cloud" && !state.apiKey) {
      state.apiKeyDraft = state.apiKey;
      state.view = "apikey";
      renderMenu();
      return;
    }

    const summary = window.WPhotoSelection.getSummary();
    let photoIds = [];
    let skippedIds = [];
    if (summary.eligible > 0) {
      photoIds = window.WPhotoSelection.getEligibleIds();
      skippedIds = window.WPhotoSelection.getSkippedIds();
    } else if (summary.inAlbum) {
      state.enumeratingAlbum = true;
      renderMenu();
      try {
        const albumRes = await window.WPhotoSelection.enumerateCurrentAlbum();
        photoIds = albumRes.ids || [];
        skippedIds = albumRes.skippedIds || [];
      } catch (e) {
        state.enumeratingAlbum = false;
        renderMenu();
        throw e;
      } finally {
        state.enumeratingAlbum = false;
      }
    }

    if (photoIds.length === 0) {
      renderMenu();
      return;
    }

    closeMenu();
    await window.WPhotoBatchRunner.kickOffBatch({
      photoIds,
      skippedIds,
      originUrl: location.href,
      options: {
        lang: state.lang,
        model: state.model,
        overwrite: state.overwrite === "yes",
        verbose: state.verbose
      }
    });
  }

  function positionMenuCard(card) {
    const btn = document.getElementById(TRIGGER_BTN_ID);
    if (!btn) {
      card.style.top = "56px";
      card.style.right = "24px";
      return;
    }
    const rect = btn.getBoundingClientRect();
    const rightSpace = window.innerWidth - rect.right;
    card.style.top = `${Math.max(8, Math.round(rect.bottom + 8))}px`;
    if (rightSpace >= 16 && rect.right >= 320) {
      card.style.right = `${Math.max(12, Math.round(rightSpace))}px`;
      card.style.left = "auto";
    } else {
      card.style.left = `${Math.max(12, Math.round(rect.left))}px`;
      card.style.right = "auto";
    }
  }

  function parseColorDarkness(cssColor) {
    if (!cssColor || cssColor === "transparent") return null;
    const m = cssColor.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?\s*\)$/);
    if (!m || (m[4] !== undefined && Number(m[4]) < 0.5)) return null;
    return 0.299 * Number(m[1]) + 0.587 * Number(m[2]) + 0.114 * Number(m[3]) < 128;
  }

  function detectGooglePhotosTheme() {
    if (typeof window === "undefined" || typeof document === "undefined") return "light";
    if (typeof getComputedStyle === "function") {
      for (const node of [document.body, document.documentElement]) {
        if (!node) continue;
        const dark = parseColorDarkness(getComputedStyle(node).backgroundColor);
        if (dark !== null) return dark ? "dark" : "light";
      }
    }
    return window.matchMedia?.("(prefers-color-scheme: dark)")?.matches ? "dark" : "light";
  }

  function applyThemeAttr(node) {
    node?.setAttribute("data-theme", detectGooglePhotosTheme());
  }

  function shouldHideTriggerAndMenu() {
    if (!window.WPhotoSelection || window.WPhotoSelection.parsePhotoIdFromPath()) return true;
    const summary = window.WPhotoSelection.getSummary();
    return summary.mode === "viewer" || (!summary.inAlbum && summary.eligible === 0);
  }

  function closeMenu() {
    state.menuOpen = false;
    state.view = "main";
    state.apiKeyDraft = state.apiKey;
    state.apiKeyErrorDetail = "";
    if (typeof document === "undefined") return;
    document.getElementById(TRIGGER_BTN_ID)?.setAttribute("aria-expanded", "false");
    document.getElementById(MENU_CARD_ID)?.remove();
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function createActionBtn(label, className, onClick) {
    const btn = el("button", className, label);
    btn.type = "button";
    btn.addEventListener("click", onClick);
    return btn;
  }

  function createLabeledSegmentedField(attrName, labelText, options, activeVal, onSelect) {
    const field = el("div", "wphoto-field");
    field.setAttribute(attrName, "true");
    field.appendChild(el("span", "wphoto-label", labelText));

    const group = el("div", "wphoto-segmented");
    group.setAttribute("role", "group");
    group.setAttribute("aria-label", labelText);
    for (const opt of options) {
      const btn = createActionBtn(opt.label, "wphoto-seg-btn", () => onSelect(opt.value));
      btn.setAttribute("aria-pressed", String(opt.value === activeVal));
      group.appendChild(btn);
    }
    field.appendChild(group);
    return field;
  }

  function renderMenu() {
    const hideNow = shouldHideTriggerAndMenu();
    if (!state.menuOpen || typeof document === "undefined" || hideNow) {
      if (hideNow) state.menuOpen = false;
      if (typeof document !== "undefined") document.getElementById(MENU_CARD_ID)?.remove();
      return;
    }

    const t = getUiStrings(state.lang);
    let card = document.getElementById(MENU_CARD_ID);
    if (!card) {
      card = document.createElement("div");
      card.id = MENU_CARD_ID;
      card.setAttribute("role", "dialog");
      document.body.appendChild(card);
    }
    card.setAttribute("aria-label", t.menuAriaLabel);
    applyThemeAttr(card);
    positionMenuCard(card);
    card.innerHTML = "";

    if (state.view === "apikey") renderApiKeyView(card);
    else renderMainView(card);
  }

  function renderApiKeyView(card) {
    const t = getUiStrings(state.lang);
    const header = el("div", "wphoto-header");
    header.appendChild(el("span", "wphoto-title", t.apiKeyTitle));
    header.appendChild(
      createActionBtn(t.backBtn, "wphoto-text-btn", () => {
        state.view = "main";
        renderMenu();
      })
    );
    card.appendChild(header);

    const helper = el("div", "wphoto-note");
    helper.innerHTML = t.apiKeyHelperHtml;
    card.appendChild(helper);

    if (state.apiKey) {
      const statusRow = el("div", "wphoto-field", t.currentKey(maskApiKey(state.apiKey)));
      statusRow.style.fontSize = "12px";
      card.appendChild(statusRow);
    }

    const inputRow = el("div", "wphoto-input-row");
    const input = el("input", "wphoto-input");
    input.type = state.showApiKeyPlain ? "text" : "password";
    input.placeholder = "AIzaSy...";
    input.value = state.apiKeyDraft;
    input.setAttribute("aria-label", t.apiKeyInputAria);
    input.addEventListener("input", () => {
      state.apiKeyDraft = input.value;
    });

    const toggleBtn = createActionBtn(
      state.showApiKeyPlain ? t.hideBtn : t.showBtn,
      "wphoto-text-btn",
      () => {
        state.showApiKeyPlain = !state.showApiKeyPlain;
        input.type = state.showApiKeyPlain ? "text" : "password";
        toggleBtn.textContent = state.showApiKeyPlain ? t.hideBtn : t.showBtn;
      }
    );
    inputRow.appendChild(input);
    inputRow.appendChild(toggleBtn);
    card.appendChild(inputRow);

    const statusEntry = state.apiKeyStatusKey ? t[state.apiKeyStatusKey] : "";
    const statusText =
      typeof statusEntry === "function" ? statusEntry(state.apiKeyErrorDetail) : statusEntry || "";
    const msg = el("div", "wphoto-key-status", statusText);
    msg.style.fontSize = "12px";
    msg.style.marginBottom = msg.textContent ? "8px" : "0";
    msg.style.color =
      state.apiKeyStatusKey === "keySaveFailed" || state.apiKeyStatusKey === "keySaveContextInvalidated"
        ? "#c5221f"
        : "var(--wphoto-primary)";
    card.appendChild(msg);

    const actions = el("div", "wphoto-actions-row");
    const saveBtn = createActionBtn(t.saveKeyBtn, "wphoto-primary-btn", () => saveGeminiApiKey(input.value));
    saveBtn.style.flex = "1";
    const testBtn = createActionBtn(t.testKeyBtn, "wphoto-text-btn", async () => {
      testBtn.disabled = true;
      msg.textContent = t.keyTesting;
      msg.style.marginBottom = "8px";
      try {
        const res = await window.WPhotoAiEngine.testGeminiApiKey(input.value);
        msg.textContent = res?.ok ? t.keyValid : t.keyInvalid(res?.status ? `HTTP ${res.status}` : res?.error || "");
      } catch (e) {
        msg.textContent = t.keyInvalid(String(e?.message || e));
      } finally {
        testBtn.disabled = false;
      }
    });
    actions.appendChild(saveBtn);
    actions.appendChild(testBtn);
    actions.appendChild(
      createActionBtn(t.clearBtn, "wphoto-text-btn", () => {
        state.apiKeyDraft = "";
        input.value = "";
        clearGeminiApiKey();
      })
    );
    card.appendChild(actions);
  }

  function renderMainView(card) {
    const t = getUiStrings(state.lang);
    const header = el("div", "wphoto-header");
    header.appendChild(el("span", "wphoto-title", "AI Plus"));
    header.appendChild(
      createActionBtn(state.apiKey ? t.apiKeySetBtn : t.apiKeyBtn, "wphoto-text-btn", () => {
        state.apiKeyDraft = state.apiKey;
        state.view = "apikey";
        renderMenu();
      })
    );
    card.appendChild(header);

    const langOptions = Object.entries(window.WPHOTO_PROMPTS || { en: { label: "English" } }).map(
      ([code, cfg]) => ({ value: code, label: cfg.label || code.toUpperCase() })
    );
    card.appendChild(
      createLabeledSegmentedField("data-wphoto-lang-toggle", t.languageLabel, langOptions, state.lang, (val) => {
        state.lang = val;
        saveStoredPrefs();
        renderMenu();
        renderStatusBar();
      })
    );

    card.appendChild(
      createLabeledSegmentedField(
        "data-wphoto-model-toggle",
        t.modelLabel,
        [
          { value: "cloud", label: t.modelCloud },
          { value: "local", label: t.modelLocal }
        ],
        state.model,
        (val) => {
          state.model = val;
          saveStoredPrefs();
          if (val === "local") triggerLocalProbe();
          else renderMenu();
        }
      )
    );

    if (state.model === "local") {
      const localNote = el("div", "wphoto-note");
      if (state.nanoStatus === "checking" || state.nanoStatus === "idle") {
        localNote.textContent = t.localChecking;
      } else if (state.nanoStatus === "available") {
        localNote.textContent = t.localReady;
      } else if (state.nanoStatus === "downloadable") {
        localNote.textContent = t.localDownloadNeeded;
        localNote.appendChild(createActionBtn(t.downloadModelBtn, "wphoto-link-btn", handleDownloadLocalModel));
      } else if (state.nanoStatus === "downloading") {
        localNote.textContent = t.localDownloading(state.nanoProgressPct);
      } else if (state.nanoReason === "context_invalidated") {
        localNote.textContent = t.localContextInvalidated;
      } else if (state.nanoReason === "no_multimodal") {
        localNote.textContent = t.localNeedsMultimodalFlag;
      } else if (state.nanoReason === "no_api") {
        localNote.textContent = t.localNeedsFlag;
      } else {
        localNote.textContent = t.localUnavailable;
      }
      card.appendChild(localNote);
    } else if (!state.apiKey) {
      const keyWarning = el("div", "wphoto-note", t.cloudNeedsKey);
      keyWarning.appendChild(
        createActionBtn(t.setApiKeyBtn, "wphoto-link-btn", () => {
          state.apiKeyDraft = state.apiKey;
          state.view = "apikey";
          renderMenu();
        })
      );
      card.appendChild(keyWarning);
    }

    card.appendChild(
      createLabeledSegmentedField(
        "data-wphoto-overwrite-toggle",
        t.overwriteLabel,
        [
          { value: "no", label: t.no },
          { value: "yes", label: t.yes }
        ],
        state.overwrite,
        (val) => {
          state.overwrite = val;
          saveStoredPrefs();
          renderMenu();
        }
      )
    );

    const verboseRow = el("div", "wphoto-row-between");
    verboseRow.setAttribute("data-wphoto-verbose-toggle", "true");
    const checkLabel = el("label", "wphoto-checkbox-label");
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = state.verbose;
    checkbox.addEventListener("change", (e) => {
      state.verbose = !!e.target.checked;
      try {
        chrome.storage.local.set({
          aiDescriptionVerbose: state.verbose,
          ...(!state.verbose ? { aiDescriptionVerboseLog: "" } : {})
        });
      } catch (err) {}
      renderMenu();
    });
    checkLabel.appendChild(checkbox);
    checkLabel.appendChild(el("span", "", t.verboseLog));
    verboseRow.appendChild(checkLabel);
    if (state.verbose) {
      verboseRow.appendChild(createActionBtn(t.downloadLog, "wphoto-link-btn", handleDownloadLog));
    }
    card.appendChild(verboseRow);

    const summary = window.WPhotoSelection.getSummary();
    const canStart = summary.eligible > 0 || summary.inAlbum;
    const primaryBtn = createActionBtn(getCtaLabel(state.lang, summary), "wphoto-primary-btn", handleStartBatch);
    primaryBtn.setAttribute("data-wphoto-primary-cta", "true");
    primaryBtn.disabled = !canStart || state.enumeratingAlbum;
    card.appendChild(primaryBtn);
  }

  function renderStatusBar() {
    if (typeof document === "undefined") return;
    if (statusAutoDismissTimer) {
      clearTimeout(statusAutoDismissTimer);
      statusAutoDismissTimer = null;
    }
    const batch = state.activeBatch;
    let bar = document.getElementById(STATUS_BAR_ID);
    if (!batch) {
      bar?.remove();
      return;
    }
    if (!bar) {
      bar = document.createElement("div");
      bar.id = STATUS_BAR_ID;
      document.body.appendChild(bar);
    }
    applyThemeAttr(bar);
    bar.innerHTML = "";

    const uiLang = state.lang || batch.options?.lang || "en";
    const t = getUiStrings(uiLang);
    const total = batch.photoIds?.length || 0;
    const done = batch.completedIds?.length || 0;
    const skipped = batch.skippedIds?.length || 0;
    const failed = batch.failedIds?.length || 0;
    const errorCount = typeof batch.errorCount === "number" ? batch.errorCount : 0;
    const processed = window.WPhotoBatchRunner.getProcessedCount(batch);
    const isRunning = batch.completedAt === null && batch.lastReason === null;
    const isPaused = batch.lastReason === "paused";
    const isCancelled = batch.lastReason === "cancelled";

    const hasFinishError =
      !isRunning && !isPaused && !isCancelled && (failed > 0 || errorCount > 0 || done === 0) && Boolean(batch.lastError);
    const msg = isRunning
      ? t.statusRunning(Math.min(processed + 1, total), total, done, skipped) +
        (failed > 0 ? t.statusFailedSuffix(failed) : "")
      : isPaused
      ? t.statusPaused(processed, total, done, skipped)
      : isCancelled
      ? t.statusCancelled(done, skipped)
      : t.statusFinished(done, skipped, failed) +
        (hasFinishError ? ` — ${formatBatchError(batch.lastError, uiLang)}` : "");
    bar.appendChild(el("span", "wphoto-status-main", msg));

    if (isRunning) {
      const activity = window.WPhotoBatchRunner.getLiveActivity?.() || batch.currentStep;
      const stepText = formatLiveStep(activity, uiLang);
      if (stepText) bar.appendChild(el("div", "wphoto-status-step", stepText));
    }

    if ((isRunning || isPaused) && batch.lastError) {
      bar.appendChild(
        el(
          "div",
          "wphoto-status-error",
          t.lastErrorPrefix(errorCount || 1) + formatBatchError(batch.lastError, uiLang)
        )
      );
    } else if (hasFinishError && errorCount > 1) {
      const distinct = [];
      for (const entry of batch.recentErrors || []) {
        const label = formatBatchError(entry.detail || entry.code, uiLang);
        if (label && !distinct.includes(label)) distinct.push(label);
      }
      const extra = distinct.length > 1 ? ` ${distinct.slice(-2).join(" | ")}` : "";
      bar.appendChild(el("div", "wphoto-status-error", t.errorsSummary(errorCount) + extra));
    }

    const actions = el("div", "wphoto-status-actions");
    const showDownloadLog = Boolean(hasFinishError || batch.lastError || batch.options?.verbose);
    if (isRunning) {
      actions.appendChild(createActionBtn(t.pauseBtn, "wphoto-text-btn", () => window.WPhotoBatchRunner.pauseBatch()));
      actions.appendChild(createActionBtn(t.cancelBtn, "wphoto-text-btn", () => window.WPhotoBatchRunner.cancelBatch()));
    } else if (isPaused) {
      actions.appendChild(createActionBtn(t.resumeBtn, "wphoto-text-btn", () => window.WPhotoBatchRunner.resumeBatch()));
      if (showDownloadLog) {
        actions.appendChild(createActionBtn(t.downloadLog, "wphoto-text-btn", handleDownloadLog));
      }
      actions.appendChild(createActionBtn(t.cancelBtn, "wphoto-text-btn", () => window.WPhotoBatchRunner.clearActiveBatch()));
    } else {
      if (state.menuOpen) closeMenu();
      if (showDownloadLog) {
        actions.appendChild(createActionBtn(t.downloadLog, "wphoto-text-btn", handleDownloadLog));
      }
      actions.appendChild(createActionBtn(t.dismissBtn, "wphoto-text-btn", () => window.WPhotoBatchRunner.clearActiveBatch()));
      if (!hasFinishError) {
        const ageMs = typeof batch.completedAt === "number" ? Math.max(0, Date.now() - batch.completedAt) : 0;
        statusAutoDismissTimer = setTimeout(() => {
          statusAutoDismissTimer = null;
          if (state.activeBatch && state.activeBatch.completedAt !== null && state.activeBatch.lastReason !== "paused") {
            state.activeBatch = null;
            window.WPhotoBatchRunner.clearActiveBatch();
            renderStatusBar();
          }
        }, Math.max(500, STATUS_BAR_AUTO_DISMISS_MS - ageMs));
      }
    }
    bar.appendChild(actions);
  }

  function isElementVisible(node) {
    if (!node) return false;
    if (typeof node.checkVisibility === "function") {
      return node.checkVisibility({ visibilityProperty: true, opacityProperty: true, contentVisibilityAuto: true });
    }
    return node.offsetParent !== null;
  }

  function findSelectionActionContainer() {
    const clearBtn = document.querySelector(
      'button[aria-label="Clear selection"], [aria-label="Clear selection"], button[aria-label="Annuler la sélection"], button[aria-label="Borrar selección"], button[jslog*="8886"]'
    );
    if (!clearBtn || !isElementVisible(clearBtn)) return null;

    let cur = clearBtn.parentElement;
    let shareBtn = null;
    while (
      cur &&
      !(shareBtn = cur.querySelector(
        '[aria-label="Share"], button[aria-label="Partager"], button[aria-label="Compartir"], button[jslog*="8919"]'
      ))
    ) {
      cur = cur.parentElement;
    }

    if (shareBtn && isElementVisible(shareBtn)) {
      const clearAncestors = new Set();
      for (let p = clearBtn; p; p = p.parentElement) clearAncestors.add(p);
      let commonAncestor = shareBtn;
      while (commonAncestor && !clearAncestors.has(commonAncestor)) {
        commonAncestor = commonAncestor.parentElement;
      }
      if (commonAncestor?.children) {
        for (const child of Array.from(commonAncestor.children)) {
          if (child.contains?.(shareBtn)) return child;
        }
        return commonAncestor;
      }
      return shareBtn.parentElement;
    }
    return clearBtn.parentElement;
  }

  function getTopSearchContainers() {
    const containers = [];
    if (typeof document === "undefined") return containers;
    for (const input of Array.from(document.querySelectorAll('input[type="text"], input:not([type]), textarea'))) {
      const r = input.getBoundingClientRect?.();
      if (!r || r.top >= 60 || r.width <= 0) continue;
      let cur = input;
      for (let i = 0; cur && i < 6 && !(i > 0 && cur.getBoundingClientRect?.().width > 1.5 * r.width); i++, cur = cur.parentElement) {
        containers.push(cur);
      }
    }
    return containers;
  }

  function isExcludedTopBarNode(node, searchContainers) {
    return !node || Boolean(node.closest?.('#gb, [class*="gb_"], [role="search"], form')) || searchContainers.some((c) => c.contains?.(node));
  }

  const isRtlDoc = () =>
    typeof getComputedStyle === "function" &&
    document.documentElement &&
    getComputedStyle(document.documentElement).direction === "rtl";

  function findHomeHeaderAnchor() {
    if (typeof document === "undefined") return null;
    const isRtl = isRtlDoc();
    const searchContainers = getTopSearchContainers();
    const candidates = Array.from(
      document.querySelectorAll('a[aria-label], button[aria-label], [role="button"][aria-label]')
    )
      .reduce((acc, node) => {
        if (node.id === TRIGGER_BTN_ID || !isElementVisible(node) || isExcludedTopBarNode(node, searchContainers)) {
          return acc;
        }
        const r = node.getBoundingClientRect?.();
        if (r && r.top < 60 && r.width >= 24 && r.width <= 60 && r.height >= 24 && r.height <= 60) {
          acc.push({ el: node, r, x: isRtl ? -r.left : r.left });
        }
        return acc;
      }, [])
      .sort((a, b) => a.x - b.x);

    if (candidates.length === 0) return null;
    let anchor = candidates[candidates.length - 1];
    for (let i = candidates.length - 1; i > 0; i--) {
      if (candidates[i].x - candidates[i - 1].x > 120) break;
      anchor = candidates[i - 1];
    }
    const halfW = (typeof window !== "undefined" ? window.innerWidth : 1280) / 2;
    return (isRtl ? anchor.r.left < halfW : anchor.r.left > halfW) ? anchor.el : null;
  }

  function findHomeFlexHeaderBar() {
    if (typeof document === "undefined") return null;
    const searchContainers = getTopSearchContainers();
    const firstTopItem = Array.from(document.querySelectorAll("a[aria-label], button[aria-label]")).find(
      (node) =>
        node.id !== TRIGGER_BTN_ID &&
        isElementVisible(node) &&
        !isExcludedTopBarNode(node, searchContainers) &&
        node.getBoundingClientRect?.().top < 60
    );
    if (!firstTopItem) return null;
    let cur = firstTopItem.parentElement;
    const winW = typeof window !== "undefined" ? window.innerWidth : 1280;
    for (let i = 0; i < 8 && cur; i++, cur = cur.parentElement) {
      const r = cur.getBoundingClientRect?.();
      const style = typeof getComputedStyle === "function" ? getComputedStyle(cur) : null;
      if (style?.display === "flex" && r && r.top < 20 && r.height > 0 && r.height < 100 && r.width >= 0.9 * winW) {
        if (searchContainers.includes(cur) || (cur.querySelector?.('input[type="text"], [role="search"]') && cur.children.length <= 1)) {
          continue;
        }
        return cur;
      }
    }
    return null;
  }

  function insertBeforeTopBarAnchor(btn, anchor) {
    const parent = anchor.parentElement;
    if (!parent) return;
    parent.insertBefore(btn, anchor);
    for (let i = 0; i < 8; i++) {
      const curParent = btn.parentElement;
      if (!curParent?.parentElement) return;
      const rect = curParent.getBoundingClientRect?.();
      if (!rect || rect.width > 60) return;
      curParent.parentElement.insertBefore(btn, curParent);
    }
  }

  function alignTopBarButtonVertically(btn, anchor) {
    const bRect = btn.getBoundingClientRect?.();
    const aRect = anchor.getBoundingClientRect?.();
    if (!bRect || !aRect || bRect.height === 0 || aRect.height === 0) return;
    const delta = Math.round(aRect.top + aRect.height / 2 - (bRect.top + bRect.height / 2));
    if (Math.abs(delta) < 2 || Math.abs(delta) > 12) return;
    btn.style.position = "relative";
    btn.style.top = `${(parseFloat(btn.style.top) || 0) + delta}px`;
  }

  function isAdjacentToAnchor(btn, anchor) {
    const next = btn.nextElementSibling;
    return Boolean(btn.parentElement?.contains?.(anchor) && next && (next === anchor || next.contains?.(anchor)));
  }

  function isMountedInValidTopBarPosition(btn) {
    const r = btn.getBoundingClientRect?.();
    if (!r || (r.width === 0 && r.height === 0)) return false;
    const halfW = (typeof window !== "undefined" ? window.innerWidth : 1280) / 2;
    return isRtlDoc() ? r.left < halfW : r.left > halfW;
  }

  function ensureTriggerButtonMounted() {
    if (typeof document === "undefined" || !document.body) return;
    if (shouldHideTriggerAndMenu()) {
      if (state.menuOpen) closeMenu();
      document.getElementById(TRIGGER_BTN_ID)?.remove();
      return;
    }

    let btn = document.getElementById(TRIGGER_BTN_ID);
    if (!btn) {
      btn = createActionBtn("AI Plus", "", (e) => {
        e.stopPropagation();
        if (state.menuOpen) {
          closeMenu();
          return;
        }
        state.menuOpen = true;
        btn.setAttribute("aria-expanded", "true");
        if (state.model === "local") triggerLocalProbe();
        else renderMenu();
      });
      btn.id = TRIGGER_BTN_ID;
      btn.dir = "ltr";
      btn.setAttribute("aria-label", "AI Plus");
      btn.setAttribute("aria-haspopup", "dialog");
    }
    applyThemeAttr(btn);
    btn.setAttribute("aria-expanded", String(state.menuOpen));

    const resetInlinePos = () => {
      btn.style.position = "";
      btn.style.top = "";
    };

    const selContainer = findSelectionActionContainer();
    if (btn.parentElement && btn.getAttribute("data-pinned") === null) {
      const placement = btn.getAttribute("data-placement");
      if (placement === "selection" && selContainer === btn.parentElement && btn.previousElementSibling === null) return;
      if (
        placement === "home" &&
        !selContainer &&
        btn.nextElementSibling &&
        isElementVisible(btn.nextElementSibling) &&
        isMountedInValidTopBarPosition(btn)
      ) {
        return;
      }
    }

    if (selContainer) {
      btn.removeAttribute("data-pinned");
      btn.setAttribute("data-placement", "selection");
      resetInlinePos();
      if (btn.parentElement !== selContainer || btn.previousElementSibling !== null) {
        selContainer.insertBefore(btn, selContainer.firstChild);
      }
      return;
    }

    btn.setAttribute("data-placement", "home");
    const anchor = findHomeHeaderAnchor();
    if (anchor?.parentElement) {
      btn.removeAttribute("data-pinned");
      if (!isAdjacentToAnchor(btn, anchor)) {
        resetInlinePos();
        insertBeforeTopBarAnchor(btn, anchor);
      }
      if (isMountedInValidTopBarPosition(btn)) {
        alignTopBarButtonVertically(btn, anchor);
        return;
      }
    }

    const flexBar = findHomeFlexHeaderBar();
    if (flexBar) {
      btn.removeAttribute("data-pinned");
      resetInlinePos();
      if (btn.parentElement !== flexBar) flexBar.appendChild(btn);
      if (isMountedInValidTopBarPosition(btn)) return;
    }

    btn.setAttribute("data-pinned", "true");
    resetInlinePos();
    if (btn.parentElement !== document.body) document.body.appendChild(btn);
  }

  if (typeof document !== "undefined") {
    document.addEventListener(
      "mousedown",
      (e) => {
        if (!state.menuOpen) return;
        const card = document.getElementById(MENU_CARD_ID);
        const btn = document.getElementById(TRIGGER_BTN_ID);
        const path = e.composedPath ? e.composedPath() : [];
        if ((card && path.includes(card)) || (btn && path.includes(btn))) return;
        closeMenu();
      },
      true
    );

    window.addEventListener(
      "keydown",
      (e) => {
        if (state.menuOpen && e.key === "Escape") {
          e.stopPropagation();
          e.preventDefault();
          closeMenu();
        }
      },
      true
    );
  }

  async function initUi() {
    await loadStoredPrefs();
    ensureTriggerButtonMounted();
    renderStatusBar();

    const syncUi = () => {
      ensureTriggerButtonMounted();
      if (state.menuOpen && state.view !== "apikey") renderMenu();
    };
    window.WPhotoSelection.onChange(syncUi);
    window.WPhotoBatchRunner.onStateChange((batch) => {
      state.activeBatch = batch;
      renderStatusBar();
    });
    window.addEventListener?.("popstate", syncUi);
    setInterval(() => {
      if (typeof document === "undefined" || document.hidden !== true) ensureTriggerButtonMounted();
    }, 1000);
    await window.WPhotoBatchRunner.continueBatchIfActive();
  }

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initUi);
    else initUi();
  }

  window.WPhotoUi = {
    state,
    getUiStrings,
    formatBatchError,
    formatLiveStep,
    maskApiKey,
    detectGooglePhotosTheme,
    findSelectionActionContainer,
    findHomeHeaderAnchor,
    saveGeminiApiKey,
    clearGeminiApiKey,
    renderMenu,
    renderStatusBar,
    closeMenu,
    ensureTriggerButtonMounted
  };
})();
