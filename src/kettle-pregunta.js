// QUÉ TOCA LA PREGUNTA (22/12/2026, pedido: "que Kettle siempre tenga en cuenta
// tus datos… pero que no tarde tanto"). Antes de mandar el pedido, el teléfono
// mira qué ejercicio y qué fechas nombra: si hace falta historia que no está en
// el resumen, va pegada a la pregunta (antes Kettle la pedía con ###CONSULTA### y
// eran dos esperas). Y si la pregunta tiene una sola respuesta posible ("¿cuál es
// mi récord en banca?"), se contesta acá, sin IA y sin gastar cupo. Ante la
// duda, null: va a la IA. Sin React. Pruebas: src/kettle-pregunta.test.js.
import { normalizarTexto, palabrasDe } from "./buscar-ejercicios.js";
import { filasDe, fechasDe, origenDelRecord } from "./kettle-marcas.js";
import { consultaKettle, lunesDe } from "./kettle.js";
import { DIAS_LARGOS, MESES_LARGOS } from "./formato.js";
import { localDateStr } from "./utils.js";

const MESES = MESES_LARGOS.map(normalizarTexto);
const RE_MES = `(${MESES.join("|")}|setiembre)`;
const numeroDeMes = (m) => (m === "setiembre" ? 8 : MESES.indexOf(m));
const alMediodia = (d) => new Date(`${d}T12:00:00`);
const masDias = (d, n) => { const f = alMediodia(d); f.setDate(f.getDate() + n); return localDateStr(f); };
const elMes = (a, m) => ({ desde: localDateStr(new Date(a, m, 1, 12)), hasta: localDateStr(new Date(a, m + 1, 0, 12)) });
const fechaLarga = (d, hoy) => `${DIAS_LARGOS[alMediodia(d).getDay()]} ${+d.slice(8, 10)} de ${MESES_LARGOS[+d.slice(5, 7) - 1]}${d.slice(0, 4) === hoy.slice(0, 4) ? "" : ` de ${d.slice(0, 4)}`}`;
const NUMEROS = { un: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6 };

// Las fechas que nombra, como { desde, hasta }; null si no nombra ninguna.
export function periodoDe(texto, hoy) {
  const t = normalizarTexto(texto), f = alMediodia(hoy), a = f.getFullYear(), m = f.getMonth();
  const tope = (p) => (p.desde > hoy ? null : { desde: p.desde, hasta: p.hasta > hoy ? hoy : p.hasta });
  const semana = (d) => tope({ desde: lunesDe(d), hasta: masDias(lunesDe(d), 6) });
  // "la semana del 16 de noviembre", "la semana del 16/11".
  const del = String(texto || "").match(/semana del?\s+([^?,;]+)/i);
  if (del) { const d = (fechasDe(del[1], hoy) || [])[0]; if (d) return semana(d); }
  if (/\bsemana (pasada|anterior)\b/.test(t)) return semana(masDias(hoy, -7));
  if (/\besta semana\b/.test(t)) return semana(hoy);
  if (/\bmes (pasado|anterior)\b/.test(t)) return elMes(a, m - 1);
  if (/\beste mes\b/.test(t)) return tope(elMes(a, m));
  if (/\bano (pasado|anterior)\b/.test(t)) return { desde: `${a - 1}-01-01`, hasta: `${a - 1}-12-31` };
  if (/\beste ano\b/.test(t)) return { desde: `${a}-01-01`, hasta: hoy };
  const hace = t.match(/\b(?:hace|ultimos|ultimas) (\d{1,2}|un|una|dos|tres|cuatro|cinco|seis) (dia|semana|mes|ano)/);
  if (hace) {
    const n = NUMEROS[hace[1]] ?? +hace[1], suelto = /hace/.test(hace[0]) && !/desde hace/.test(t);
    if (hace[2] === "dia") { const d = masDias(hoy, -n); return { desde: d, hasta: suelto ? d : hoy }; }
    if (hace[2] === "semana") return suelto ? semana(masDias(hoy, -7 * n)) : { desde: masDias(hoy, -7 * n), hasta: hoy };
    const meses = hace[2] === "mes" ? n : 12 * n;
    return suelto && n > 0 ? tope(elMes(a, m - meses)) : { desde: localDateStr(new Date(a, m - meses, f.getDate(), 12)), hasta: hoy };
  }
  // Un día entero ("el 9 de noviembre", "9/11") antes que el mes solo.
  const dia = String(texto || "").match(/\b\d{1,2}\s*\/\s*\d{1,2}(\s*\/\s*\d{2,4})?\b/)?.[0] || t.match(new RegExp(`\\b\\d{1,2} (?:de )?${RE_MES}(?: (?:de |del )?20\\d\\d)?`))?.[0];
  if (dia) {
    const d = (fechasDe(/ de /.test(dia) || dia.includes("/") ? dia : dia.replace(" ", " de "), hoy) || [])[0];
    if (d) return { desde: d, hasta: /\bdesde\b/.test(t) ? hoy : d };
  }
  const mes = t.match(new RegExp(`\\b(desde |entre )?${RE_MES}(?: (?:de |del )?(20\\d\\d))?(?: (?:y|a|hasta) ${RE_MES})?`));
  if (mes) {
    const i = numeroDeMes(mes[2]), suAnio = mes[3] ? +mes[3] : i > m ? a - 1 : a;
    const p = elMes(suAnio, i);
    if (mes[4]) { const j = numeroDeMes(mes[4]); return tope({ desde: p.desde, hasta: elMes(j < i ? suAnio + 1 : suAnio, j).hasta }); }
    return mes[1]?.startsWith("desde") ? { desde: p.desde, hasta: hoy } : tope(p);
  }
  if (/\bayer\b|\banteayer\b|\bantes de ayer\b/.test(t)) { const d = fechasDe(t, hoy)[0]; return { desde: d, hasta: d }; }
  const sem = t.match(/\b(?:el|del) (lunes|martes|miercoles|jueves|viernes|sabado|domingo)( pasado)?\b/);
  if (sem) { const d = (fechasDe(sem[0], hoy) || [])[0]; if (d) return { desde: d, hasta: d }; }
  return null;
}

// Palabras que solas no dicen qué ejercicio es.
const GENERICAS = new Set(["press", "maquina", "mancuerna", "barra", "polea", "elevacion", "extension", "agarre", "ancho", "pie", "banco", "cable", "alta", "alto", "baja", "bajo", "sentado", "parado", "convencional", "vez", "peso", "medio"]);

// Los ejercicios que nombra una frase, entre los de la persona: [{ id, nombre }].
// Van todos los que empatan en palabras coincidentes.
export function ejerciciosNombrados(texto, lista, max = 3) {
  const dichas = palabrasDe(texto);
  const xs = (lista || []).map((e) => {
    const suyas = palabrasDe(e.nombre), si = suyas.filter((p) => dichas.includes(p));
    // "Peso muerto" y "peso" a secas son cosas distintas: hace falta una propia.
    return { ...e, n: si.some((p) => !GENERICAS.has(p)) ? si.length : 0 };
  }).filter((e) => e.n > 0);
  const mejor = Math.max(0, ...xs.map((e) => e.n));
  return xs.filter((e) => e.n === mejor).slice(0, max).map(({ id, nombre }) => ({ id, nombre }));
}

// El único ejercicio que puede ser: todas las palabras dichas son suyas y no
// hay otro que también las tenga (salvo que lo haya nombrado entero).
function elUnico(dicho, lista) {
  const dichas = palabrasDe(dicho);
  if (!dichas.length || dichas.every((p) => GENERICAS.has(p))) return null;
  const xs = (lista || []).filter((e) => { const suyas = palabrasDe(e.nombre); return dichas.every((p) => suyas.includes(p)); });
  const igual = xs.filter((e) => normalizarTexto(e.nombre) === normalizarTexto(dicho));
  return igual.length === 1 ? igual[0] : xs.length === 1 ? xs[0] : null;
}

const MAX_DETALLE = 7000;
// Los datos que le faltarían al resumen para contestar esta pregunta. `lista`:
// los ejercicios con marcas; `anterior`: la pregunta de antes ("¿y en agosto?").
// { texto, mirando } o null.
export function detalleDeLaPregunta(texto, { logs, hoy, lista = [], anterior = "", unidad = "kg" } = {}) {
  const periodo = periodoDe(texto, hoy);
  let ejs = ejerciciosNombrados(texto, lista);
  if (!ejs.length && periodo && anterior && palabrasDe(texto).length <= 4) ejs = ejerciciosNombrados(anterior, lista);
  if (!ejs.length && !periodo) return null;
  const info = (id) => { const e = lista.find((x) => x.id === id); return e ? { nombre: e.nombre } : null; };
  const partes = ejs.map((e) => {
    // Con fechas viejas, su historia desde ahí y no las últimas 60 sesiones.
    const suyos = Object.fromEntries(Object.entries(logs || {}).filter(([k, v]) => Array.isArray(v) && k.slice(0, k.lastIndexOf("_")) === e.id)
      .map(([k, v]) => [k, periodo && periodo.hasta < masDias(hoy, -60) ? v.filter((h) => String(h?.date) >= masDias(periodo.desde, -14) && String(h?.date) <= masDias(periodo.hasta, 14)) : v]));
    const max = Math.max(12, Math.floor(60 / ejs.length));
    return Object.values(suyos).some((v) => v.length) ? consultaKettle({ tipo: "historial", ejercicio: e.nombre }, { logs: suyos, info, buscar: () => e.id, hoy, unidad, max }) : `No hay registros de ${e.nombre} cerca de esas fechas.`;
  });
  if (!ejs.length) {
    partes.push(consultaKettle({ tipo: "periodo", ...periodo }, { logs, info, hoy, unidad }));
    partes.push(`Días que entrenó entre ${periodo.desde} y ${periodo.hasta}: ${diasEntrenados(logs, [], periodo).length}.`);
  }
  let t = partes.join("\n");
  if (t.length > MAX_DETALLE) t = `${t.slice(0, MAX_DETALLE).replace(/\n[^\n]*$/, "")}\n(cortado: hay más)`;
  const nombres = ejs.map((e) => e.nombre);
  return { texto: t, mirando: nombres.length === 1 ? `Mirando tu historial de ${nombres[0]}` : nombres.length ? "Mirando tu historial de esos ejercicios" : "Mirando lo que hiciste en esas fechas" };
}

function diasEntrenados(logs, sesiones, { desde, hasta }) {
  const dias = new Set();
  Object.entries(logs || {}).forEach(([k, v]) => { if (Array.isArray(v) && !k.endsWith("_pr_override")) v.forEach((h) => { if (h?.date && (h.reps > 0 || h.minutes > 0)) dias.add(String(h.date).slice(0, 10)); }); });
  (sesiones || []).forEach((s) => { if (s?.date) dias.add(String(s.date).slice(0, 10)); });
  return [...dias].filter((d) => d >= desde && d <= hasta).sort();
}

const VUELTAS = /^(?:(?:hola|che|kettle|buenas|decime|me decis|sabes|y|pero) )+/;
const RECORD = /^(?:cual es |cual fue |cuanto es |cuanto tengo de )?(?:mi |el )?(?:record|pr|mejor marca|marca maxima) (?:en|de|del|haciendo) (.+)$/;
const ULTIMA = /^(?:cuando (?:fue la ultima vez que |hice por ultima vez |entrene por ultima vez )(?:hice |entrene )?)(.+)$/;
const PESO_HOY = /^(?:con )?(?:cuanto|cuantos|que) (?:peso|kilos|kg|carga) (?:arranco|empiezo|hago|uso|pongo|le pongo|me toca)(?: hoy)? (?:en |con |para |a )?(.+?)( hoy)?$/;
const HOY = /^(?:que (?:me )?toca(?: entrenar| hacer)?|que entreno|que (?:dia|rutina) (?:me )?toca|que tengo que (?:entrenar|hacer)) hoy$/;
const CUANTOS = /^cuant[oa]s (?:dias|veces) (?:fui(?: al gimnasio| al gym)?|entrene|vine|llevo entrenad[oa]s) (.+)$/;
const PESAJE = /^(?:cuanto (?:pesaba|pese) la ultima vez(?: que me pese)?|cual (?:es|fue) mi ultimo (?:peso|pesaje)(?: registrado| anotado)?)$/;
const articulo = (s) => s.replace(/^(?:el|la|los|las|un|una) /, "");

// La respuesta, si la pregunta entera es una de éstas y no puede querer decir
// otra cosa. `hoyIA`: lo mismo que recibe Kettle en "hoy"; `marca(h)` escribe
// una serie y `peso`: la última medida ({ valor, fecha } con su unidad).
export function respuestaExacta(texto, { logs, sesiones = [], hoy, lista = [], hoyIA = null, marca = () => "", peso = null } = {}) {
  if (/\n/.test(String(texto || "").trim()) || String(texto || "").length > 90) return null;
  const t = normalizarTexto(texto).replace(VUELTAS, "");
  let m;
  if ((m = t.match(RECORD))) {
    const ej = elUnico(articulo(m[1]), lista), r = ej && origenDelRecord(logs, ej.id);
    if (!r || !(r.h.reps > 0)) return null;
    if (r.manual) return `Tu récord en **${ej.nombre}** es **${marca(r.h)}**, el que cargaste a mano.`;
    // El día que lo hizo por primera vez, no la última que lo repitió.
    const dia = filasDe(logs, ej.id).filter((f) => !f.h.deload && f.h.kg === r.h.kg && f.h.reps === r.h.reps).at(-1).h.date;
    return `Tu récord en **${ej.nombre}** es **${marca(r.h)}**, del ${fechaLarga(dia, hoy)}.`;
  }
  if ((m = t.match(ULTIMA))) {
    const ej = elUnico(articulo(m[1]), lista), filas = ej ? filasDe(logs, ej.id) : [];
    if (!filas.length) return null;
    const d = filas[0].h.date, n = Math.round((alMediodia(hoy) - alMediodia(d)) / 86400000);
    const cuando = n === 0 ? "hoy" : n === 1 ? "ayer" : `el ${fechaLarga(d, hoy)}, hace ${n} días`;
    return `La última vez que hiciste **${ej.nombre}** fue ${cuando}: ${filas.filter((f) => f.h.date === d).map((f) => marca(f.h)).join(", ")}.`;
  }
  const series = hoyIA?.series ? Object.fromEntries(Object.entries(hoyIA.series).map(([n, x]) => [n, String(x).replace(/(\d)\.(\d)/g, "$1,$2")])) : null;
  const enTexto = Object.entries(series || {}).map(([n, s]) => `- ${n}: ${s}`);
  if (HOY.test(t)) {
    if (!hoyIA || hoyIA.leToca === "sin rutina activa" || hoyIA.sesionIniciada) return null;
    if (hoyIA.leToca === "descanso") return "Hoy te toca **descanso**.";
    if (!enTexto.length) return null;
    return `Hoy te toca **${hoyIA.leToca}**${hoyIA.esSemanaDeDescarga ? ", en semana de descarga" : ""}:\n${enTexto.join("\n")}`;
  }
  if ((m = t.match(PESO_HOY)) && series) {
    const ej = elUnico(articulo(m[1]), Object.keys(series).map((nombre) => ({ id: nombre, nombre })));
    return ej && !/sin marca/.test(series[ej.nombre]) ? `Hoy en **${ej.nombre}**: ${series[ej.nombre]}.` : null;
  }
  if ((m = t.match(CUANTOS))) {
    if (!new RegExp(`^(?:esta semana|la semana pasada|este mes|el mes pasado|este ano|en ${RE_MES}(?: de 20\\d\\d)?)$`).test(m[1])) return null;
    const p = periodoDe(m[1], hoy);
    if (!p) return null;
    const n = diasEntrenados(logs, sesiones, p).length;
    return n ? `Entrenaste **${n} ${n === 1 ? "día" : "días"}** ${m[1].replace("ano", "año")}.` : `No tenés entrenamientos anotados ${m[1].replace("ano", "año")}.`;
  }
  if (PESAJE.test(t) && peso) return `La última vez que te pesaste, el ${fechaLarga(peso.fecha, hoy)}, estabas en **${peso.valor}**.`;
  return null;
}
