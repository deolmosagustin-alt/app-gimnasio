/* La lógica de la propuesta de Evolución (22/12), sin React. */
import { localDateStr } from "./utils";

const DIA = 86400000;
export const ms = (iso) => new Date(`${iso}T12:00:00`).getTime();
const MES_C = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const MES_L = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const corta = (t) => { const d = new Date(t); return `${d.getDate()}/${d.getMonth() + 1}`; };

// Los tramos: por semana, cada dos semanas o por mes, según cuánto abarque el
// período. De cada uno, el promedio de tu mejor serie de cada sesión (sin las
// de descarga, que son livianas a propósito).
export function tramos(puntos) {
  const buenos = puntos.filter((p) => !p.descarga);
  if (!buenos.length) return [];
  const t0 = ms(buenos[0].fecha), dias = (ms(buenos[buenos.length - 1].fecha) - t0) / DIA;
  const porMes = dias > 120, semanas = dias > 49 ? 2 : 1;
  const l = new Date(t0); l.setDate(l.getDate() - ((l.getDay() + 6) % 7)); const base = l.getTime();
  const grupos = new Map();
  buenos.forEach((p) => {
    const k = porMes ? p.fecha.slice(0, 7) : Math.floor(Math.round((ms(p.fecha) - base) / DIA) / (7 * semanas));
    (grupos.get(k) || grupos.set(k, []).get(k)).push(p);
  });
  return [...grupos].map(([k, ps]) => {
    let desde, hasta, texto, largo, pie;
    if (porMes) {
      const [a, m] = k.split("-").map(Number);
      desde = new Date(a, m - 1, 1, 12).getTime(); hasta = new Date(a, m, 0, 12).getTime(); texto = MES_C[m - 1]; pie = `${texto} ${a}`; largo = `${MES_L[m - 1]}${new Date(ms(buenos[buenos.length - 1].fecha)).getFullYear() === a ? "" : ` de ${a}`}`;
    } else {
      const d = new Date(base); d.setDate(d.getDate() + k * 7 * semanas); desde = d.getTime();
      const h = new Date(desde); h.setDate(h.getDate() + 7 * semanas - 1); hasta = h.getTime(); texto = corta(desde); pie = texto; largo = `${corta(desde)} al ${corta(hasta)}`;
    }
    return { desde, hasta, texto, pie, largo, n: ps.length, v: ps.reduce((t, p) => t + p.v, 0) / ps.length };
  });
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
// El primer punto y el récord son los dos números escritos sobre la línea: si
// quedan pegados, sobra uno (gana el récord). El último ya es el número grande.
export function rotulos(puntos, xs, ancho) {
  const n = puntos.length;
  if (n < 2) return [];
  let r = -1;
  puntos.forEach((p, i) => { if (p.record) r = i; });
  const out = [];
  if (r >= 0 && r < n - 1) out.push({ i: r, record: true });
  if (r === n - 1) out.push({ i: r, record: true, ultimo: true });
  if (r !== 0 && !(out.length && !out[0].ultimo && xs[r] - xs[0] < Math.min(96, ancho / 3))) out.push({ i: 0 });
  return out;
}

// Lo que va al pie: la descarga, la adaptación y las semanas marcadas, con su
// palabra. Si no entran, la letra (D, A) o sólo la rayita.
export function alPie(marcas, w, letra = 6) {
  const orden = [...marcas].sort((a, b) => a.x - b.x);
  const cabe = (f) => { let fin = -Infinity; return orden.every((m) => { const an = f(m).length * letra, x = Math.max(an / 2, Math.min(w - an / 2, m.x)), ok = x - an / 2 > fin + 8; fin = x + an / 2; return ok; }); };
  const larga = cabe((m) => m.texto);
  return orden.map((m) => ({ ...m, dice: larga ? m.texto : m.corto }));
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
