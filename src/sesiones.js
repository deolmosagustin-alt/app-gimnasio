// El registro de una sesión al cerrarla, sin React (casos en sesiones.test.js).
import { localDateStr as fechaLocal } from "./utils.js";

const SESION_LARGA_MS = 6 * 3600000;

// De qué día es la sesión (análisis 2.14): el de más series de ese día entre
// el que empezó y hoy, y si no hay ninguna o empatan, el que empezó. Antes era
// siempre hoy: terminar pasada la medianoche, o cerrar al día siguiente una
// olvidada, la corría de día y dejaba el real sin sesión ni ticket.
export function fechaDeSesion(startedAt, logs, exerciseIds = [], ahora = new Date()) {
  const hoy = fechaLocal(ahora);
  const inicio = startedAt ? new Date(startedAt) : null;
  if (!inicio || Number.isNaN(inicio.getTime())) return hoy;
  const empezo = fechaLocal(inicio);
  if (empezo >= hoy) return hoy;
  const ids = new Set(exerciseIds);
  const cuenta = {};
  Object.entries(logs || {}).forEach(([k, v]) => {
    if (!Array.isArray(v) || !ids.has(k.slice(0, k.lastIndexOf("_")))) return;
    v.forEach((e) => { if (e?.date >= empezo && e.date <= hoy) cuenta[e.date] = (cuenta[e.date] || 0) + 1; });
  });
  return Object.keys(cuenta).sort().reduce((m, f) => (cuenta[f] > (cuenta[m] || 0) ? f : m), empezo);
}

// El "hoy" de quien está entrenando: con una sesión abierta hace menos de seis
// horas, el día en que la empezó. Sin eso, a las 00:00 lo hecho se borraba de la
// pantalla y las series que faltaban quedaban en el día siguiente, sin sesión.
export function hoyDeEntrenar(activa, ahora = new Date()) {
  const inicio = activa?.startedAt ? new Date(activa.startedAt) : null;
  const pasaron = inicio ? ahora - inicio : NaN;
  return pasaron >= 0 && pasaron < SESION_LARGA_MS ? fechaLocal(inicio) : fechaLocal(ahora);
}

// La sesión terminada, como se guarda en trainingSessions.
export function sesionTerminada(activa, { logs, exerciseIds = [], routineId = null, ahora = new Date() } = {}) {
  const s = { date: fechaDeSesion(activa.startedAt, logs, exerciseIds, ahora), dayKey: activa.dayKey, startedAt: activa.startedAt, endedAt: ahora.toISOString() };
  if (activa.deload) s.deload = true;
  if (routineId) s.routineId = routineId;
  if (exerciseIds.length) s.dayExerciseIds = exerciseIds;
  return s;
}

// Iniciar otro día con una sesión en curso (análisis 2.12): la de antes se
// guarda si anotaste algo en ella; sin nada anotado, se descarta. Una olvidada
// de hace horas no suma horas que no entrenaste.
export function sesionQueSeCierra(activa, opciones) {
  if (!activa?.startedAt) return null;
  const { logs, exerciseIds = [], ahora = new Date() } = opciones;
  const s = sesionTerminada(activa, opciones);
  const ids = new Set(exerciseIds);
  const anoto = Object.entries(logs || {}).some(([k, v]) => Array.isArray(v) && ids.has(k.slice(0, k.lastIndexOf("_"))) && v.some((e) => e?.date === s.date && !e.noSession));
  if (!anoto) return null;
  if (ahora - new Date(activa.startedAt) > SESION_LARGA_MS) s.endedAt = activa.startedAt;
  return s;
}

// ¿La serie que se guarda queda "sin sesión" (no cuenta como día entrenado)?
// Corregir una que ya contaba no la saca: después de finalizar, cambiar 5 reps
// por 6 borraba el día del Historial (consultor, 29/12).
export const sinSesion = (hayActiva, yaGuardadaHoy) => !hayActiva && (!yaGuardadaHoy || !!yaGuardadaHoy.noSession);
