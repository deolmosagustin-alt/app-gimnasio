// LA MEDICIÓN (18/12/2026, etapa 0 de docs/monetizacion.md, decidida ese día).
// Firebase Analytics de la web (anda en el WebView sin APK nuevo) y Remote
// Config, cargados en un import() aparte recién cuando se fue la pantalla de
// carga. APAGADA mientras VITE_MEDICION_ACTIVA no sea "1": se prende recién
// después de subir la declaración de datos a Play (npm run play -- datos --enviar).
// Nunca en desarrollo, nunca con un robot (salvo modusfit_medicion_prueba = "1"
// para las pruebas) y nunca si la persona dijo que no en Perfil.
// Sin nombre, mail, uid, kilos, medidas ni lo que se le escribe a Kettle.

export const MEDICION_ACTIVA = import.meta.env?.VITE_MEDICION_ACTIVA === "1";
export const CLAVE_NO_MEDIR = "modusfit_no_medir";

// Cada evento con los únicos parámetros que puede llevar y su forma.
const tramo15 = (n) => Math.min(240, Math.round(Math.max(0, Number(n) || 0) / 15) * 15);
const entero = (n) => Math.min(999, Math.max(0, Math.round(Number(n) || 0)));
const sino = (v) => (v ? 1 : 0);
const de = (...ok) => (v) => (ok.includes(v) ? v : "otro");
export const EVENTOS = {
  entrenamiento_iniciado: { cantidad_ejercicios: entero, es_descarga: sino },
  entrenamiento_finalizado: { minutos: tramo15, series: entero, es_descarga: sino },
  rutina_creada: { origen: de("armado", "importar", "ia", "preestablecida", "compartida") },
  kettle_consulta: { tipo: de("chat", "rutina", "planificar", "foto") },
  kettle_sin_cupo: {},
  recompensado_ofrecido: {}, recompensado_visto: {},
  intersticial_mostrado: {}, cerro_app_tras_anuncio: { segundos: entero },
  amigo_agregado: { canal: de("whatsapp", "qr", "buscador") },
  invitacion_enviada: { canal: de("whatsapp", "qr", "buscador") },
  compartir: { que: de("ticket", "record", "rango", "rutina", "resumen") },
  resumen_visto: { periodo: de("semana", "mes", "anio", "ciclo") },
  paywall_visto: { motivo: (v) => String(v || "").slice(0, 30) },
  compra_iniciada: { motivo: (v) => String(v || "").slice(0, 30) },
  screen_view: { firebase_screen: de("rutina", "progreso", "social", "rutinas", "entrenador_ia", "perfil") },
};

// Lo que sale: sólo eventos conocidos y sus parámetros, ya convertidos.
export function limpiarEvento(nombre, params = {}) {
  const forma = EVENTOS[nombre];
  if (!forma) return null;
  const limpio = {};
  for (const [k, f] of Object.entries(forma)) if (params[k] !== undefined) limpio[k] = f(params[k]);
  return limpio;
}

// Remote Config: los valores de fábrica (docs/monetizacion.md, sección 3).
export const CONFIG_DE_FABRICA = {
  anuncios_activos: false, banner_activo: true, intersticial_activo: true, recompensado_activo: true,
  banner_pestanas: '["progreso","social","rutinas"]',
  captacion_sesiones: 8, captacion_dias: 21, fundadores_hasta: "",
  intersticial_max_dia: 1, intersticial_max_semana: 4, intersticial_horas_min: 20,
  intersticial_sesion_min_minutos: 15, recompensado_consultas: 3, recompensado_max_dia: 2,
  riesgo_baja: 0.3, riesgo_pausa_dias: 14, fatiga_cierres: 2, fatiga_pausa_dias: 14,
  control_porcentaje: 10, cupo_ia_gratis: 15, cupo_ia_premium: 40,
  paywall_tras_tickets: 3, paywall_espera_dias: 3,
};
let CONFIG = { ...CONFIG_DE_FABRICA };
export const config = (clave) => CONFIG[clave];

const leer = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const guardar = (k, v) => { try { localStorage.setItem(k, v); } catch { /* sin almacenamiento */ } };
export const quiereSerMedido = () => leer(CLAVE_NO_MEDIR) !== "1";
// En Europa (España) no se mide hasta tener una pantalla de consentimiento
// (la ePrivacy pide permiso antes de guardar un identificador): por la zona
// horaria del teléfono, del lado conservador (pre-mortem del 18/12).
export const enEuropa = (zona) => /^Europe\//.test(zona || "") || /^Atlantic\/(Canary|Madeira|Azores|Faroe|Reykjavik)$/.test(zona || "");
const zonaDelTelefono = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { return ""; } };
export function puedeMedir() {
  if (!MEDICION_ACTIVA || import.meta.env?.DEV || typeof window === "undefined") return false;
  if (navigator.webdriver && leer("modusfit_medicion_prueba") !== "1") return false;
  return quiereSerMedido() && !enEuropa(zonaDelTelefono());
}

let analytics = null, sdk = null;
const cola = [];
export function medir(nombre, params) {
  const limpio = limpiarEvento(nombre, params);
  if (!limpio || !puedeMedir()) return;
  if (analytics) sdk.logEvent(analytics, nombre, limpio); else if (cola.length < 50) cola.push([nombre, limpio]);
}

export async function iniciarMedicion() {
  // MEDICION_ACTIVA es fija al armar: sin la bandera, el armado saca los
  // import() y nada de Analytics se baja ni lo guarda el service worker.
  if (!MEDICION_ACTIVA) return;
  if (!puedeMedir() || analytics) return;
  try {
    const [{ app }, an, rc] = await Promise.all([import("./firebase.js"), import("firebase/analytics"), import("firebase/remote-config")]);
    if (!(await an.isSupported())) return;
    sdk = an;
    analytics = an.initializeAnalytics(app, { config: {
      send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false,
      page_location: location.origin + "/", // sin #amigo= ni #r=
      page_title: "Modus Fit", page_referrer: "",
    } });
    // El grupo de control se elige una vez y queda en el teléfono.
    let azar = Number(leer("modusfit_azar"));
    if (!(azar >= 0 && azar < 100)) { azar = Math.floor(Math.random() * 100); guardar("modusfit_azar", String(azar)); }
    const remoto = rc.getRemoteConfig(app);
    remoto.settings.minimumFetchIntervalMillis = 12 * 3600 * 1000;
    remoto.defaultConfig = CONFIG_DE_FABRICA;
    rc.fetchAndActivate(remoto).then(() => {
      for (const k of Object.keys(CONFIG_DE_FABRICA)) {
        const v = rc.getValue(remoto, k), f = CONFIG_DE_FABRICA[k];
        CONFIG[k] = typeof f === "boolean" ? v.asBoolean() : typeof f === "number" ? v.asNumber() : v.asString();
      }
      an.setUserProperties(analytics, { grupo: azar < CONFIG.control_porcentaje ? "control" : "anuncios" });
    }).catch(() => {});
    cola.splice(0).forEach(([n, p]) => an.logEvent(analytics, n, p));
  } catch (e) { console.warn("[medicion]", e?.message || e); }
}

export function noMedir(si) {
  guardar(CLAVE_NO_MEDIR, si ? "1" : "0");
  if (si) cola.length = 0;
  if (analytics) sdk.setAnalyticsCollectionEnabled(analytics, !si);
}
