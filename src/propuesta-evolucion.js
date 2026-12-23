/* La lógica de la propuesta de Evolución (22/12), sin React. */
import { localDateStr } from "./utils";

const DIA = 86400000;
export const ms = (iso) => new Date(`${iso}T12:00:00`).getTime();
// Tres o cuatro rayas en números redondos, con todo adentro.
export function marcasRedondas(min, max) {
  const crudo = (max - min) / 3, mag = 10 ** Math.floor(Math.log10(crudo)), paso = [1, 2, 2.5, 5, 10].map((k) => k * mag).find((k) => k >= crudo - 1e-9);
  const lo = Math.floor(min / paso + 1e-9) * paso, out = [];
  for (let v = lo; ; v += paso) { out.push(Math.round(v * 1e6) / 1e6); if (v >= max - 1e-9) return out; }
}
// Con muchas sesiones la línea es un serrucho: queda la mejor de cada semana.
// Las descargas pasan todas (van al pie, no en la línea).
export const MUCHAS = 45;
export function porSemana(puntos) {
  if (puntos.length <= MUCHAS) return puntos;
  const mejor = new Map(), l = new Date(ms(puntos[0].fecha)); l.setDate(l.getDate() - ((l.getDay() + 6) % 7));
  puntos.forEach((p) => { if (p.descarga) return; const k = Math.floor(Math.round((ms(p.fecha) - l) / DIA) / 7); const q = mejor.get(k); if (!q || p.v > q.v || (p.v === q.v && !q.record)) mejor.set(k, p); });
  const quedan = new Set(mejor.values());
  return puntos.filter((p) => p.descarga || quedan.has(p));
}
// Qué sesiones superaron a todas las anteriores (la descarga no cuenta).
export function conRecords(filas, valor) {
  let tope = -Infinity;
  return filas.map((d) => { const p = valor(d), es = !d.deload && p > tope; if (es) tope = p; return es; });
}

/* ---------- los datos de muestra ---------- */
export function filasDeMuestra(hoy, cual) {
  const atras = (d) => localDateStr(new Date(ms(hoy) - d * DIA));
  const una = (fecha, kg, reps, extra = {}) => ({ fecha, kg, reps, e1rm: Math.round(kg * (1 + reps / 30) * 10) / 10, volDia: Math.round(kg * reps * 2.9), repsDia: Math.round(reps * 2.8), minutos: null, km: null, ...extra });
  if (cual === "pocos") return [una(atras(3), 60, 8)];
  if (cual === "corporal") return [5, 6, 6, 7, 6, 8, 8, 9, 9, 10].map((r, i) => una(atras(38 - i * 4), 0, r));
  if (cual === "anio") return Array.from({ length: 96 }, (_, i) => {
    const s = i / 95, baja = i % 16 === 15, kg = Math.round((52 + 26 * Math.sqrt(s) + (i > 60 && i < 70 ? -5 : 0)) / 2.5) * 2.5, reps = 6 + ((i * 7) % 5) - (i % 9 === 4 ? 1 : 0);
    return baja ? una(atras(363 - i * 3.8), kg * 0.9, 5, { deload: true }) : una(atras(363 - i * 3.8), kg, reps);
  });
  return [[38, 70, 8], [35, 70, 9], [31, 72.5, 8], [28, 72.5, 7], [24, 72.5, 9], [21, 65, 5, { deload: true }], [17, 72.5, 8, { adapt: true }], [14, 75, 8], [10, 75, 9], [7, 77.5, 8], [3, 77.5, 7]].map(([d, kg, r, x]) => una(atras(d), kg, r, x));
}
