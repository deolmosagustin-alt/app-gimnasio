/* La lógica (sin React) de la propuesta del 22/12: el calendario del Historial
   y Medidas. Sólo vive en la rama previa-progreso. */
import { localDateStr } from "./utils";

export const CLAVES = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
const fecha = (iso) => new Date(`${iso}T12:00:00`);
export const sumarDias = (iso, n) => { const d = fecha(iso); d.setDate(d.getDate() + n); return localDateStr(d); };
export const diasEntre = (a, b) => Math.round((fecha(b) - fecha(a)) / 86400000);
export const claveDe = (iso) => CLAVES[(fecha(iso).getDay() + 6) % 7];
export const lunes = (iso) => sumarDias(iso, -((fecha(iso).getDay() + 6) % 7));

// Lo planeado contra lo hecho, semana por semana. Dentro de una semana da lo
// mismo qué día fuiste: ir el sábado en vez del viernes cuenta igual. El día de
// hoy, si todavía no fuiste, no se cuenta como falta. Si faltó una, es la última
// que quedó sin hacer: las anteriores se corrieron de día.
export function planContraHecho({ fechas, cronograma, desde, semanas = 6, hoy }) {
  const fue = new Set(fechas);
  const primera = [...fue].sort()[0] || hoy;
  const filas = Array.from({ length: semanas }, (_, i) => {
    const l = sumarDias(desde, i * 7);
    const dias = Array.from({ length: 7 }, (_, d) => sumarDias(l, d));
    const planeados = dias.filter((d) => cronograma?.[claveDe(d)] && d >= primera && (d < hoy || (d === hoy && fue.has(d))));
    const hechos = dias.filter((d) => fue.has(d) && d <= hoy);
    const faltan = Math.max(0, planeados.length - hechos.length);
    // Lo que suma en la línea: hasta lo que pide la semana entera (una de más
    // no tapa la falta de otra semana). Sin cronograma, suma todo.
    const pide = dias.filter((d) => cronograma?.[claveDe(d)]).length;
    return { lunes: l, enCurso: dias.includes(hoy), planeados, hechos, cuentan: pide ? hechos.slice(0, pide) : hechos, faltas: faltan ? planeados.filter((d) => !fue.has(d)).slice(-faltan) : [] };
  });
  const suma = (f) => filas.reduce((t, x) => t + f(x), 0);
  const plan = suma((x) => x.planeados.length);
  return { filas, plan, hechas: suma((x) => x.hechos.length), cumplidas: suma((x) => Math.min(x.planeados.length, x.hechos.length)), faltas: filas.flatMap((x) => x.faltas) };
}

// Lo que queda de esta semana: el próximo día del cronograma (hoy incluido).
export function loQueSigue({ fechas, cronograma, hoy }) {
  const fue = new Set(fechas);
  for (let i = 0; i < 7; i++) {
    const d = sumarDias(hoy, i);
    if (cronograma?.[claveDe(d)] && !fue.has(d)) return { date: d, dayKey: cronograma[claveDe(d)] };
  }
  return null;
}

// Un carril por día de la rutina: sus sesiones y hace cuánto fue la última.
export function carriles({ sesiones, cronograma, hoy, desde, hasta }) {
  const orden = [...new Set(CLAVES.map((k) => cronograma?.[k]).filter(Boolean))];
  sesiones.forEach((s) => { if (s.date >= desde && s.date <= hasta) (s.dayKeys.length ? s.dayKeys : ["otro"]).forEach((k) => { if (!orden.includes(k)) orden.push(k); }); });
  return orden.map((k) => {
    const suyas = sesiones.filter((s) => (s.dayKeys.length ? s.dayKeys : ["otro"]).includes(k) && s.date <= hoy).sort((a, b) => (a.date < b.date ? -1 : 1));
    const ultima = suyas[suyas.length - 1]?.date || null, toca = Object.values(cronograma || {}).includes(k);
    return { dayKey: k, toca, sesiones: suyas.filter((s) => s.date >= desde && s.date <= hasta), hace: ultima ? diasEntre(ultima, hoy) : null };
  });
}
export const haceCuanto = (n) => (n == null ? "todavía no" : n === 0 ? "hoy" : n === 1 ? "ayer" : `hace ${n} días`);
