// LAS CUENTAS DE LOS RESÚMENES, sin React (23/12; pruebas en
// resumen-datos.test.js): qué resumen toca al abrir la app, el número de la
// semana, la racha del año y cómo se escribe un peso muy grande.
import { localDateStr } from "./utils.js";
import { fechaDelAnio } from "./entrenamiento.js";

const alMediodia = (iso) => new Date(`${iso}T12:00:00`);
const lunesIso = (iso) => { const d = alMediodia(iso); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return localDateStr(d); };

// El número de semana ISO (la 1 es la del primer jueves del año). En UTC: con
// horas locales, un jueves al mediodía contaba medio día de más y todo 2027
// salía corrido una semana.
export function numeroDeSemana(fecha) {
  const d = new Date(Date.UTC(fecha.getFullYear(), fecha.getMonth(), fecha.getDate()));
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
  return Math.ceil(((d - Date.UTC(d.getUTCFullYear(), 0, 1)) / 86400000 + 1) / 7);
}

// Las semanas seguidas con al menos un día, de las fechas (AAAA-MM-DD) del año.
export function rachaDeSemanas(fechas = []) {
  const semanas = [...new Set(fechas.filter(Boolean).map(lunesIso))].sort();
  let mejor = 0, actual = 0, previa = null;
  semanas.forEach((s) => {
    const sigue = previa && Math.round((alMediodia(s) - alMediodia(previa)) / 86400000) === 7;
    actual = sigue ? actual + 1 : 1;
    mejor = Math.max(mejor, actual);
    previa = s;
  });
  return mejor;
}

// Un total levantado, en la unidad de la app: toneladas o miles de libras, y
// si no llega a mil, los kilos o las libras (antes "0,0 toneladas").
export function pesoGrande(kg = 0, unit = "kg") {
  const v = unit === "lbs" ? kg * 2.20462 : kg;
  if (v < 1000) return { valor: Math.round(v), dec: 0, unidad: unit === "lbs" ? "libras" : "kilos", corta: unit === "lbs" ? "lb" : "kg" };
  const miles = v / 1000;
  return { valor: miles, dec: miles < 10 ? 1 : 0, unidad: unit === "lbs" ? "mil libras" : miles.toFixed(1) === "1.0" ? "tonelada" : "toneladas", corta: unit === "lbs" ? "mil lb" : "t" };
}

const mesPrevio = (hoy) => {
  const [a, m] = hoy.split("-").map(Number);
  return m === 1 ? `${a - 1}-12` : `${a}-${String(m - 1).padStart(2, "0")}`;
};
// QUÉ RESUMEN TOCA AL ABRIR (uno por apertura). Tu año manda sobre el mes: sale
// desde la fecha del Wrapped o, si no se vio, al empezar el año siguiente, con 5
// días o más. `marcar` es lo que se anota como visto (los períodos vacíos
// también, para no volver a mirarlos). Una marca más adelantada que el período
// (la de otro teléfono) cuenta como vista.
export function resumenPendiente({ hoy, mesVisto = "", anioVisto = "", tuAnioVisto = 0, diasDelAnio = () => 0, hayMes = () => false }) {
  const anio = Number(hoy.slice(0, 4)), previo = anio - 1;
  const enFecha = hoy >= fechaDelAnio(anio);
  const falta = String(anioVisto || "") < String(previo);
  const candidato = enFecha ? anio : falta ? previo : null;
  const marcar = {};
  if (!enFecha && falta) marcar.lastSeenYearRecap = String(previo);
  if (candidato && !(Number(tuAnioVisto) >= candidato) && diasDelAnio(candidato) >= 5) return { tipo: "anio", anio: candidato, marcar };
  const mes = mesPrevio(hoy);
  if (String(mesVisto || "") >= mes) return { tipo: null, marcar };
  marcar.lastSeenMonthRecap = mes;
  return hayMes(mes) ? { tipo: "mes", prefijo: mes, marcar } : { tipo: null, marcar };
}
