// LOS AJUSTES QUE KETTLE PUEDE CAMBIAR (22/12/2026), en una sola tabla: cómo se
// llama en la app, cómo se lee lo que mandó y cómo se muestra. Con lo que tenés
// puesto arma el antes y el después. Un ajuste nuevo de la app se suma acá y en
// la línea `config` de kettle-prompt.js. Pruebas: src/kettle-config.test.js.
import { numero } from "./kettle-acciones.js";

const siNo = (label, def = true) => ({ label, def, leer: (v) => (typeof v === "boolean" ? v : /^(true|si|sí)$/i.test(v) ? true : /^(false|no)$/i.test(v) ? false : undefined), ver: (v) => (v ? "Sí" : "No") });
const entre = (label, min, max, ver = String, def = undefined) => ({ label, def, leer: (v) => { const n = numero(v); return n > 0 ? Math.min(max, Math.max(min, Math.round(n))) : undefined; }, ver });
const uno = (label, opciones, def = undefined) => ({ label, def, leer: (v) => (Object.keys(opciones).includes(String(v)) ? String(v) : undefined), ver: (v) => opciones[v] || "" });
const min = (s) => (s % 60 ? `${s} s` : `${s / 60} min`);
const LETRAS = [[0.9, "Chica"], [1, "Normal"], [1.15, "Grande"], [1.3, "Muy grande"]];

export const AJUSTES_DE_KETTLE = {
  // Tu ciclo
  deloadEnabled: siNo("Semanas de descarga"),
  trainWeeks: entre("Semanas de entrenamiento", 2, 12),
  deloadWeeks: entre("Semanas de descarga por ciclo", 1, 4),
  deloadPct: { label: "Peso en la descarga", leer: (v) => { const n = numero(v); return n > 0 ? Math.min(1, Math.max(0.5, Math.round((n > 1 ? n / 100 : n) * 100) / 100)) : undefined; }, ver: (v) => `${Math.round(v * 100)} %` },
  deloadSetDivisor: { label: "Series en la descarga", leer: (v) => { const n = numero(v); return n > 0 ? Math.min(4, Math.max(2, Math.round(n))) : undefined; }, ver: (v) => ({ 2: "La mitad", 3: "Un tercio", 4: "Un cuarto" }[v] || `÷${v}`) },
  adaptacionTrasDescarga: siNo("Semana de adaptación al volver"),
  // Descansos
  alertType: uno("Aviso al terminar", { sound: "Sonido", vibration: "Vibración", both: "Los dos" }),
  restLong: entre("Descanso en los pesados", 30, 600, min),
  restShort: entre("Descanso en el resto", 30, 600, min),
  autoStartRestTimer: siNo("El descanso arranca solo"),
  restBetweenExercises: siNo("Descanso entre ejercicios"),
  restBetweenExercisesSec: entre("Cuánto entre ejercicios", 30, 600, min),
  keepScreenOn: siNo("Pantalla encendida en la sesión"),
  modoGimnasio: siNo("Modo gimnasio", false),
  sonidosGimnasio: siNo("Sonidos del gimnasio", false),
  // Avisos
  reminderEnabled: siNo("Avisarte los días que entrenás", false),
  reminderTime: { label: "Hora del aviso", leer: (v) => { const m = String(v ?? "").match(/^([01]?\d|2[0-3])(?::([0-5]\d))?$/); return m ? `${m[1].padStart(2, "0")}:${m[2] || "00"}` : undefined; }, ver: String },
  weeklyRecapEnabled: siNo("Resúmenes de progreso"),
  avisosSociales: siNo("Avisos de Social"),
  avisoAmigoEntrena: siNo("Cuando un amigo empieza a entrenar"),
  autoShowPrShare: siNo("La imagen de cada récord"),
  // Apariencia
  theme: uno("Tema", { dark: "Oscuro", light: "Claro" }),
  textScale: { label: "Tamaño de letra", leer: (v) => { const t = String(v ?? "").toLowerCase(); return (LETRAS.find(([, n]) => n.toLowerCase() === t) || LETRAS.find(([n]) => n === numero(v)))?.[0]; }, ver: (v) => LETRAS.find(([n]) => n === v)?.[1] || String(v) },
  allowZoom: siNo("Zoom con los dedos", false),
  weightUnit: { label: "Unidad de peso", leer: (v) => (/^kgs?$/i.test(v) ? "kg" : /^(lbs?|libras)$/i.test(v) ? "lbs" : undefined), ver: (v) => (v === "lbs" ? "Libras" : "Kilos") },
  muscleRankMode: uno("El rango se mide", { general: "En general", relative: "Según tu peso, sexo y edad" }, "general"),
  // Qué ves al registrar
  showGeneralWarmup: siNo("Calentamiento general"),
  showWarmup: siNo("Aproximaciones"),
  showRpe: siNo("Esfuerzo (RPE)"),
  rpeDisplayMode: uno("El esfuerzo, como", { rpe: "RPE", rir: "RIR" }, "rpe"),
  show1RMPercent: siNo("Porcentaje del 1RM"),
  showCoaching: siNo("Cómo te fue en cada serie"),
  showProgressionSuggestion: siNo("Progresión de entrenador"),
  showStagnation: siNo("Aviso de estancamiento"),
  showExerciseNote: siNo("Consejo de técnica"),
  showPersonalNote: siNo("Tus notas"),
  showMuscle: siNo("El músculo de cada ejercicio"),
  showKm: siNo("Kilómetros en el cardio"),
  compactSetRow: siNo("Filas compactas", false),
};

// { patch, cambios: [{ campo, label, antes, ahora }], iguales } con sólo lo que
// de verdad cambia. `iguales`: pidió algo que ya estaba así.
export function leerConfig(accion, settings) {
  const patch = {}, cambios = [];
  let iguales = 0;
  Object.entries(accion || {}).forEach(([campo, v]) => {
    const def = AJUSTES_DE_KETTLE[campo];
    if (!def || v == null) return;
    const ahora = def.leer(v);
    if (ahora === undefined) return;
    const antes = settings?.[campo] ?? def.def;
    if (antes === ahora) { iguales++; return; }
    patch[campo] = ahora;
    cambios.push({ campo, label: def.label, antes: antes === undefined ? null : def.ver(antes), ahora: def.ver(ahora) });
  });
  if (patch.deloadPct != null) patch.descargaElegida = true;
  // Una hora nueva para el aviso apagado lo prende: si no, no avisaría nunca.
  if (patch.reminderTime && settings?.reminderEnabled !== true && accion.reminderEnabled == null) {
    patch.reminderEnabled = true;
    cambios.push({ campo: "reminderEnabled", label: AJUSTES_DE_KETTLE.reminderEnabled.label, antes: "No", ahora: "Sí" });
  }
  return { patch, cambios, iguales };
}
