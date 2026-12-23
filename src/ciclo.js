// EL CICLO, sin React: en qué semana estás, de cuándo a cuándo fue cada ciclo y
// qué pasa al saltearte la descarga. Todo sale de una sola fecha, el inicio del
// ciclo (`cycleStart`); pruebas en ciclo.test.js.
import { localDateStr } from "./utils.js";

export const TRAIN_WEEKS = 7;
export const DELOAD_WEEKS = 1;
const masSemanas = (fecha, n) => { const d = new Date(fecha); d.setDate(d.getDate() + n * 7); return d; };

export function getWeekInfo(cycleStart, settings = {}, ahora = new Date()) {
  if (!cycleStart) return null;
  const { trainWeeks = TRAIN_WEEKS, deloadWeeks = DELOAD_WEEKS, deloadEnabled = true } = settings;
  // Un inicio en el futuro cuenta como hoy (daba "Semana 0", 2.19).
  const diffDays = Math.max(0, Math.floor((ahora - cycleStart) / 86400000));
  const totalWeek = Math.floor(diffDays / 7);
  // Con la descarga apagada, el ciclo es continuo: cada "vuelta" dura
  // trainWeeks nomás, nunca hay semana de descarga.
  if (deloadEnabled === false) {
    const weekInCycle = (totalWeek % trainWeeks) + 1;
    return { totalWeek: totalWeek + 1, weekInCycle, isDeload: false, cycleNumber: Math.floor(totalWeek / trainWeeks) + 1, cycleWeeks: trainWeeks, trainWeeks, deloadWeeks };
  }
  const cycleWeeks = trainWeeks + deloadWeeks;
  const weekInCycle = (totalWeek % cycleWeeks) + 1;
  const isDeload = weekInCycle > trainWeeks;
  return { totalWeek: totalWeek + 1, weekInCycle, isDeload, cycleNumber: Math.floor(totalWeek / cycleWeeks) + 1, cycleWeeks, trainWeeks, deloadWeeks };
}

// SALTEAR LA DESCARGA ES PASAR DE CICLO (22/12, pedido: "sería como para pasar
// al otro ciclo"): el ciclo nuevo arranca esta semana. Se corre el inicio para
// atrás las semanas de descarga que no hacés, y se anota cuántas fueron
// (`descargasSalteadas`), así las fechas de los ciclos que pasaron no se mueven
// (ver inicioDeCiclo). Devuelve null si ésta no es la semana de descarga.
const MAX_SALTEADAS = 12;
export function empezarProximoCiclo(cycleStart, settings = {}, ahora = new Date()) {
  const info = getWeekInfo(cycleStart, settings, ahora);
  if (!info?.isDeload) return null;
  const semanas = info.cycleWeeks - info.weekInCycle + 1;
  const previas = (Array.isArray(settings.descargasSalteadas) ? settings.descargasSalteadas : []).filter((s) => s?.ciclo < info.cycleNumber);
  return {
    ciclo: info.cycleNumber + 1,
    cycleStart: masSemanas(cycleStart, -semanas),
    settings: { descargaManual: null, descargaSalteada: null, descargasSalteadas: [...previas, { ciclo: info.cycleNumber, semanas }].slice(-MAX_SALTEADAS) },
  };
}
// Quien se la había salteado con la versión del 21/12 (`descargaSalteada`, el
// número de ese ciclo, sin mover la cuenta): si está en esa semana, pasa de
// ciclo ("empezar"); si la marcó de antes, se espera a que llegue; si ya pasó,
// se olvida ("limpiar") y nada se mueve.
export function salteoPendiente(cycleStart, settings = {}, ahora = new Date()) {
  const n = settings.descargaSalteada;
  const info = getWeekInfo(cycleStart, settings, ahora);
  if (n == null || !info) return null;
  if (n !== info.cycleNumber) return n < info.cycleNumber ? "limpiar" : null;
  return info.isDeload ? "empezar" : null;
}
// Cuándo empezó de verdad el ciclo n: cada descarga salteada corrió el inicio
// para atrás, así que los ciclos hasta ése empezaron más tarde de lo que da la
// cuenta.
export function inicioDeCiclo(cycleStart, settings, n, info) {
  const corridas = (Array.isArray(settings?.descargasSalteadas) ? settings.descargasSalteadas : [])
    .filter((s) => s?.semanas > 0 && s.ciclo >= n && s.ciclo < info.cycleNumber).reduce((t, s) => t + s.semanas, 0);
  return masSemanas(cycleStart, (n - 1) * info.cycleWeeks + corridas);
}
// Las fechas del ciclo n (1 es el primero): desde su lunes hasta el inicio del siguiente.
export function fechasDeCiclo(cycleStart, settings, numero, ahora = new Date()) {
  const info = getWeekInfo(cycleStart, settings, ahora);
  if (!info) return null;
  const n = Math.max(1, Math.min(numero || info.cycleNumber, info.cycleNumber));
  return { numero: n, desde: localDateStr(inicioDeCiclo(cycleStart, settings, n, info)), hasta: localDateStr(inicioDeCiclo(cycleStart, settings, n + 1, info)), enCurso: n === info.cycleNumber && !info.isDeload, semanas: info.trainWeeks };
}
// El día en que empezó la semana `n` del ciclo en curso (1 es la primera).
export const inicioDeSemana = (cycleStart, info, n) => masSemanas(cycleStart, (info.cycleNumber - 1) * info.cycleWeeks + n - 1);

// LA SEMANA DE ADAPTACIÓN (16/11, pedido: "hacé una semana de rampa al
// volver": los pesos normales con el 70-80 % de las series, a 2 del fallo, y
// recién la semana siguiente todo). Es la primera semana del ciclo, si en las
// dos anteriores marcaste series de descarga (quien se la salteó no la
// necesita: lo de descarga que haya anotado esta misma semana no cuenta). Se
// apaga en Perfil › Tu ciclo. Rutina recibe el día con las series recortadas
// (diaDeAdaptacion), así la barra, el dock y las tarjetas cuentan lo mismo; las
// series guardadas llevan `adapt: true`, que es la A de la gráfica de Evolución.
export function esSemanaDeAdaptacion(cycleStart, settings, logs, ahora = new Date()) {
  if (settings?.deloadEnabled === false || settings?.adaptacionTrasDescarga === false) return false;
  const info = getWeekInfo(cycleStart, settings, ahora);
  if (!info || info.isDeload || info.weekInCycle !== 1) return false;
  const desde = localDateStr(new Date(ahora.getTime() - 14 * 86400000)), hasta = localDateStr(inicioDeSemana(cycleStart, info, 1));
  for (const k in logs || {}) {
    const h = logs[k];
    if (Array.isArray(h) && h.some((e) => e?.deload && e.date >= desde && e.date < hasta)) return true;
  }
  return false;
}
