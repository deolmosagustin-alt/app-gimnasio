// CORREGIR LO ANOTADO, DE CUALQUIER DÍA (22/12/2026, pedido: "vos le podés
// decir: me confundí en tal récord, lo anoté mal, lo podés volver a anotar").
// Kettle dice qué ejercicio, qué día (como lo dijo la persona: "el lunes",
// "ayer", "14/12") y los números; acá la app busca la serie, avisa si hay más
// de una posible y arma los registros nuevos. Todo devuelve un `logs` nuevo:
// el récord, los rangos y las gráficas salen de ahí y se recalculan solos.
// Sin React ni catálogo. Pruebas: src/kettle-marcas.test.js.
import { prScore, localDateStr } from "./utils.js";

export const esOverride = (k) => k.endsWith("_pr_override");
const partir = (key) => { const i = key.lastIndexOf("_"); return { id: key.slice(0, i), set: parseInt(key.slice(i + 1), 10) }; };
const limpio = (s) => String(s ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9/ -]/g, " ").replace(/\s+/g, " ").trim();
const alMediodia = (d) => new Date(`${d}T12:00:00`);
const masDias = (d, n) => { const f = alMediodia(d); f.setDate(f.getDate() + n); return localDateStr(f); };
const SEMANA = ["domingo", "lunes", "martes", "miercoles", "jueves", "viernes", "sabado"];
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

// Letras de diferencia entre dos palabras (para "savado", "mierc oles"…).
function distancia(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 9;
  let fila = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const sig = [i];
    for (let j = 1; j <= b.length; j++) sig[j] = Math.min(fila[j] + 1, sig[j - 1] + 1, fila[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    fila = sig;
  }
  return fila[b.length];
}
const parecida = (palabra, lista) => {
  if (palabra.length < 4) return -1;
  const igual = lista.indexOf(palabra);
  if (igual >= 0) return igual;
  const cerca = lista.map((x, i) => [distancia(palabra, x), i]).filter(([d, i]) => d <= (lista[i].length >= 7 ? 2 : 1)).sort((a, b) => a[0] - b[0]);
  // "marzo" y "martes" no se confunden; un empate no se adivina.
  return cerca.length && (cerca.length === 1 || cerca[0][0] < cerca[1][0]) ? cerca[0][1] : -1;
};
const fechaValida = (a, m, d) => {
  const f = new Date(a, m - 1, d, 12);
  return f.getFullYear() === a && f.getMonth() === m - 1 && f.getDate() === d ? localDateStr(f) : null;
};

// Las fechas que puede querer decir, la más probable primero; nunca futuras.
// null: no dijo ninguna. []: dijo algo que no se entiende (o que no existe).
export function fechasDe(texto, hoy) {
  const t = limpio(texto);
  if (!t) return null;
  const pasada = (xs) => xs.filter((x) => x && x <= hoy);
  const iso = t.match(/\b(\d{4})-(\d{1,2})-(\d{1,2})\b/);
  if (iso) return pasada([fechaValida(+iso[1], +iso[2], +iso[3])]);
  const anio = +hoy.slice(0, 4);
  const sinAnio = (m, d) => pasada([fechaValida(anio, m, d), fechaValida(anio - 1, m, d)]).slice(0, 1);
  const dm = t.match(/\b(\d{1,2})[/-](\d{1,2})(?:[/-](\d{2,4}))?\b/);
  if (dm) return dm[3] ? pasada([fechaValida(+dm[3] < 100 ? 2000 + +dm[3] : +dm[3], +dm[2], +dm[1])]) : sinAnio(+dm[2], +dm[1]);
  const palabras = t.split(" ");
  const nro = palabras.map(Number).find((n) => Number.isInteger(n) && n >= 1 && n <= 31);
  const hace = t.match(/hace (\d+|un|una|dos|tres|cuatro|cinco|seis) (dia|semana)/);
  if (hace) {
    const n = { un: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6 }[hace[1]] ?? +hace[1];
    return pasada([masDias(hoy, -n * (hace[2] === "semana" ? 7 : 1))]);
  }
  if (/\b(anteayer|antier|antes de ayer|antayer)\b/.test(t)) return [masDias(hoy, -2)];
  if (/\b(ayer|anoche)\b/.test(t)) return [masDias(hoy, -1)];
  if (/\b(hoy|recien|esta (manana|tarde|noche))\b/.test(t)) return [hoy];
  // El mes antes que el día de la semana: "martes 3 de marzo".
  const mes = nro ? palabras.map((p) => parecida(p, MESES)).find((i) => i >= 0) : undefined;
  if (nro && mes != null && / de /.test(` ${t} `)) {
    const suAnio = t.match(/\b(20\d\d)\b/);
    return suAnio ? pasada([fechaValida(+suAnio[1], mes + 1, nro)]) : sinAnio(mes + 1, nro);
  }
  const dia = palabras.map((p) => parecida(p, SEMANA)).find((i) => i >= 0);
  if (nro) {
    // "el 14", "lunes 14": el último 14 que pasó (y que cayó lunes, si lo dijo).
    const f = alMediodia(hoy);
    const xs = Array.from({ length: 13 }, (_, k) => fechaValida(new Date(f.getFullYear(), f.getMonth() - k, 1, 12).getFullYear(), new Date(f.getFullYear(), f.getMonth() - k, 1, 12).getMonth() + 1, nro));
    const ok = pasada(xs);
    const delDia = dia == null ? ok : ok.filter((x) => alMediodia(x).getDay() === dia);
    return delDia.slice(0, 1);
  }
  if (dia != null) {
    const hoyEs = alMediodia(hoy).getDay();
    // "el martes de la semana pasada": la de lunes a domingo anterior a ésta.
    if (/semana (pasada|anterior)/.test(t)) return [masDias(hoy, -((hoyEs + 6) % 7) - 7 + ((dia + 6) % 7))];
    // Si hoy es lunes y dice "el lunes", puede ser hoy o hace una semana.
    const ultimo = masDias(hoy, -((hoyEs - dia + 7) % 7));
    // Pero "el lunes pasado" nunca es hoy.
    if (ultimo === hoy && /\b(pasad[oa]|anterior)\b/.test(t)) return [masDias(hoy, -7)];
    return [ultimo, masDias(ultimo, -7)];
  }
  if (/\b(ultima|ultimo)\b/.test(t)) return null;
  return [];
}

// Todas las series anotadas de un ejercicio: [{ key, set, h }].
export function filasDe(logs, exId) {
  const out = [];
  Object.entries(logs || {}).forEach(([key, v]) => {
    if (esOverride(key) || !Array.isArray(v)) return;
    const { id, set } = partir(key);
    if (id === exId) v.forEach((h) => { if (h?.date) out.push({ key, set, h }); });
  });
  return out.sort((a, b) => (a.h.date < b.h.date ? 1 : a.h.date > b.h.date ? -1 : a.set - b.set));
}

const casi = (a, b) => Math.abs((Number(a) || 0) - (Number(b) || 0)) <= 0.3;
const coincide = (h, antes) => (antes.kg == null || casi(h.kg, antes.kg)) && (antes.reps == null || [h.reps, h.lados?.i, h.lados?.d].includes(antes.reps)) && (antes.minutes == null || casi(h.minutes, antes.minutes));

// Qué serie (o series) quiere decir. Devuelve:
//   { filas }   una sola posible, o todas si pidió todas
//   { varias }  más de una: hay que preguntar cuál
//   { nada: "sin-marcas" | "ese-dia" | "esa-serie" | "fecha", fechas }
export function buscarSeries(logs, exId, { fechas = null, set = null, antes = {}, dia = null, todas = false } = {}) {
  const todo = filasDe(logs, exId);
  if (!todo.length) return { nada: "sin-marcas", fechas: [] };
  const conDia = [...new Set(todo.map((x) => x.h.date))];
  if (fechas && !fechas.length) return { nada: "fecha", fechas: conDia.slice(0, 4) };
  const dichoAntes = antes.kg != null || antes.reps != null || antes.minutes != null;
  let xs;
  if (fechas) {
    // Entre las fechas posibles, la primera que tiene la marca que nombra; si
    // ninguna la tiene, la primera con algo anotado.
    const suyas = fechas.map((f) => todo.filter((x) => x.h.date === f)).filter((l) => l.length);
    if (!suyas.length) return { nada: "ese-dia", fechas: conDia.slice(0, 4) };
    xs = (dichoAntes && suyas.find((l) => l.some((x) => coincide(x.h, antes)))) || suyas[0];
  } else if (dichoAntes && todo.some((x) => coincide(x.h, antes))) xs = todo.filter((x) => coincide(x.h, antes));
  else xs = todo.filter((x) => x.h.date === conDia[0]);
  if (dia && xs.some((x) => x.h.dia === dia)) xs = xs.filter((x) => x.h.dia === dia);
  if (set != null) {
    const deEse = xs.filter((x) => x.set === set);
    if (!deEse.length) return { nada: "esa-serie", fechas: [xs[0].h.date], hay: xs.map((x) => x.set) };
    xs = deEse;
  }
  if (dichoAntes && xs.some((x) => coincide(x.h, antes))) xs = xs.filter((x) => coincide(x.h, antes));
  // "Todas" es de un día: nunca toca todo el historial de una vez.
  if (todas) return { filas: xs.filter((x) => x.h.date === xs[0].h.date) };
  return xs.length === 1 ? { filas: xs } : { varias: xs };
}

/* --------------------------- la firma de una serie --------------------------- */
// La propuesta guarda qué serie exacta tocaba: si cambió mientras tanto, no se
// aplica sobre otra.
export const firmaDe = (f) => ({ key: f.key, h: JSON.stringify(f.h) });
export function porFirma(logs, firmas) {
  const out = [];
  for (const s of firmas || []) {
    const h = (Array.isArray(logs?.[s.key]) ? logs[s.key] : []).find((x) => JSON.stringify(x) === s.h);
    if (!h) return null;
    out.push({ key: s.key, set: partir(s.key).set, h });
  }
  return out.length ? out : null;
}

/* -------------------------------- los cambios -------------------------------- */
const TOPE_KG = 700, TOPE_REPS = 500, TOPE_MIN = 1440;
const reps = (n) => (n > 0 && n <= TOPE_REPS ? Math.round(n) : null);
// La serie corregida, o null si el número no puede ser. `cambio`: { kg, reps,
// repsIzq, repsDer, rpe, minutes }, sólo lo que cambia.
export function serieCorregida(h, cambio) {
  const out = { ...h };
  if (cambio.minutes != null) {
    if (!(h.minutes != null) || !(cambio.minutes > 0 && cambio.minutes <= TOPE_MIN)) return null;
    out.minutes = cambio.minutes;
  }
  if (h.minutes != null && !(h.reps > 0) && (cambio.kg != null || cambio.reps != null)) return null;
  if (cambio.kg != null) { if (!(cambio.kg >= 0 && cambio.kg <= TOPE_KG)) return null; out.kg = cambio.kg; }
  if (cambio.repsIzq != null || cambio.repsDer != null) {
    const i = reps(cambio.repsIzq ?? h.lados?.i ?? h.reps), d = reps(cambio.repsDer ?? h.lados?.d ?? h.reps);
    if (!i || !d) return null;
    out.lados = { i, d };
    out.reps = Math.min(i, d);
  } else if (cambio.reps != null) {
    const r = reps(cambio.reps);
    if (!r) return null;
    out.reps = r;
    if (h.lados) out.lados = { i: r, d: r };
  }
  if (cambio.rpe != null) { if (!(cambio.rpe >= 1 && cambio.rpe <= 10)) return null; out.rpe = cambio.rpe; }
  return out;
}

const ordenar = (l) => l.map((x, i) => [x, i]).sort((a, b) => (a[0].date < b[0].date ? -1 : a[0].date > b[0].date ? 1 : a[1] - b[1])).map(([x]) => x);
const cambiarEn = (logs, fila, nueva) => {
  const lista = Array.isArray(logs[fila.key]) ? logs[fila.key] : [];
  const firma = JSON.stringify(fila.h);
  const i = lista.findIndex((x) => x === fila.h || JSON.stringify(x) === firma);
  if (i < 0) return logs;
  const l = nueva ? lista.map((x, j) => (j === i ? nueva : x)) : lista.filter((_, j) => j !== i);
  const out = { ...logs };
  if (l.length) out[fila.key] = l; else delete out[fila.key];
  return out;
};
// El récord guardado aparte (cargado a mano, o el que guarda el cardio) que
// salió de la serie que se corrige: si quedara, seguiría mostrando el error.
function soltarRecord(logs, key, h) {
  const k = `${key}_pr_override`, ov = logs[k];
  if (!ov) return logs;
  const out = { ...logs };
  if (ov.minutes != null) {
    if (!casi(ov.minutes, h.minutes)) return logs;
    const mejor = (logs[key] || []).filter((x) => x.minutes > 0).reduce((m, x) => (!m || x.minutes > m.minutes ? x : m), null);
    if (mejor) out[k] = { minutes: mejor.minutes, km: mejor.km ?? null, date: mejor.date }; else delete out[k];
    return out;
  }
  if (!casi(ov.kg, h.kg) || Number(ov.reps) !== Number(h.reps)) return logs;
  delete out[k];
  return out;
}
export function corregirSeries(logs, filas, cambio) {
  return filas.reduce((l, f) => {
    const nueva = serieCorregida(f.h, cambio);
    return nueva ? soltarRecord(cambiarEn(l, f, nueva), f.key, f.h) : l;
  }, logs);
}
export const borrarSeries = (logs, filas) => filas.reduce((l, f) => soltarRecord(cambiarEn(l, f, null), f.key, f.h), logs);

const MAX_SERIES = 12;
// Dónde entra una serie nueva de ese ejercicio en esa fecha: en su número si
// está libre; si no, en el primero que lo esté. Nunca pisa una anotada.
export function lugarLibre(logs, exId, fecha, preferido = 0) {
  const libre = (i) => !(Array.isArray(logs?.[`${exId}_${i}`]) ? logs[`${exId}_${i}`] : []).some((h) => h.date === fecha);
  if (preferido != null && preferido < MAX_SERIES && libre(preferido)) return preferido;
  for (let i = 0; i < MAX_SERIES; i++) if (libre(i)) return i;
  return null;
}
const sumarEn = (logs, key, h) => ({ ...logs, [key]: ordenar([...(Array.isArray(logs[key]) ? logs[key] : []), h]) });

// Pasar series a otro ejercicio o a otro día. `destino`: { exId?, nombre?,
// musculo?, fecha?, dia? }. La meta del plan era del ejercicio de antes: se va.
export function moverSeries(logs, filas, destino) {
  let out = borrarSeries(logs, filas);
  for (const f of filas) {
    const exId = destino.exId || partir(f.key).id;
    const h = { ...f.h, ...(destino.fecha ? { date: destino.fecha } : {}) };
    if (destino.exId) {
      ["meta", "paso", "planDe", "dia"].forEach((k) => delete h[k]);
      if (destino.nombre) h.exName = destino.nombre;
      if (destino.musculo) h.exMuscle = destino.musculo;
    }
    if (destino.dia) h.dia = destino.dia;
    const i = lugarLibre(out, exId, h.date, f.set);
    if (i == null) return null;
    out = sumarEn(out, `${exId}_${i}`, h);
  }
  return out;
}

// Anotar series de un día. `nuevas`: [{ exId, nombre, musculo, reps, kg,
// lados?, rpe?, minutes?, dia?, set? }]. Devuelve { logs, puestas } o null si
// no entran.
export function anotarSeries(logs, fecha, nuevas) {
  let out = logs;
  const puestas = [];
  for (const n of nuevas) {
    const i = lugarLibre(out, n.exId, fecha, n.set ?? 0);
    if (i == null) return null;
    const h = n.minutes != null ? { date: fecha, minutes: n.minutes } : { date: fecha, reps: n.reps, kg: n.kg };
    if (n.nombre) h.exName = n.nombre;
    if (n.musculo) h.exMuscle = n.musculo;
    if (n.lados) h.lados = n.lados;
    if (n.rpe != null) h.rpe = n.rpe;
    if (n.dia) h.dia = n.dia;
    out = sumarEn(out, `${n.exId}_${i}`, h);
    puestas.push({ exId: n.exId, set: i });
  }
  return { logs: out, puestas };
}

/* --------------------------------- el récord --------------------------------- */
// Tu mejor marca de un ejercicio (sin las descargas) y de dónde sale: la serie
// o el récord cargado a mano. { fila } | { manual, key } | null. Con la misma
// regla que la copa de la serie (recordDeSerie, entrenamiento.js): en su serie,
// el cargado a mano manda siempre; y el del cardio que la app guardaba sola
// vale sólo si no hay historia.
export function origenDelRecord(logs, exId, set = null) {
  const porSerie = new Map(), a = (s, x) => { const v = porSerie.get(s); if (!v || x.puntos > v.puntos) porSerie.set(s, x); };
  filasDe(logs, exId).forEach((f) => {
    if (f.h.deload || (set != null && f.set !== set)) return;
    a(f.set, { fila: f, h: f.h, puntos: f.h.minutes != null && !(f.h.reps > 0) ? f.h.minutes : prScore(f.h.kg, f.h.reps) });
  });
  Object.entries(logs || {}).forEach(([k, ov]) => {
    if (!esOverride(k) || !ov) return;
    const { id, set: s } = partir(k.slice(0, -"_pr_override".length));
    if (id !== exId || (set != null && s !== set)) return;
    const x = { manual: true, key: k, set: s, h: ov, puntos: ov.minutes ?? prScore(ov.kg, ov.reps) };
    if (ov.manual) porSerie.set(s, x);
    else if (ov.minutes == null || !porSerie.has(s)) a(s, x);
  });
  return [...porSerie.values()].reduce((m, x) => (x.puntos > (m?.puntos || 0) ? x : m), null);
}

/* ------------------------------- las medidas ------------------------------- */
// Corregir (valor) o borrar (null) la medida de una fecha: el historial nuevo.
export function medidaCorregida(historial, fecha, valor) {
  const otras = (Array.isArray(historial) ? historial : []).filter((h) => h?.date !== fecha);
  return valor == null ? otras : ordenar([...otras, { date: fecha, value: valor }]);
}

/* ------------------------------- las sesiones ------------------------------- */
// La sesión de esa fecha con otra duración: la hora de entrada queda.
export function sesionCorregida(s, { minutos = null, dayKey = null, ids = null }) {
  const out = { ...s };
  if (minutos != null) {
    if (!s.startedAt || !(minutos >= 1 && minutos <= 600)) return null;
    out.endedAt = new Date(new Date(s.startedAt).getTime() + Math.round(minutos) * 60000).toISOString();
  }
  if (dayKey) { out.dayKey = dayKey; if (ids?.length) out.dayExerciseIds = ids; else delete out.dayExerciseIds; }
  return out;
}

/* --------------------------------- deshacer --------------------------------- */
// Qué cambió una propuesta aplicada, para poder volver atrás. Se guarda con el
// mensaje, así que es chico: de los registros, sólo las series que entraron y
// salieron; del resto, cómo estaba y una huella de cómo quedó. Si después lo
// tocaste, deshacer no lo pisa: avisa.
const CAMPOS = ["routines", "settings", "measurements"]; // clave por clave
const ENTEROS = ["activeRoutineId", "trainingSessions", "suplementos", "suplementosTomas", "sex", "age", "birthDate", "heightCm", "deloadProgress"];
const NADA = "__nada__";
const texto = (x) => (x === undefined ? NADA : JSON.stringify(x));
export function huella(x) {
  const s = texto(x);
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
  return `${h}:${s.length}`;
}
const era = (antes, despues) => ({ ...(antes === undefined ? {} : { antes }), quedo: huella(despues) });
export function queCambio(antes, despues) {
  const out = {};
  const la = antes?.logs || {}, ld = despues?.logs || {};
  if (la !== ld) {
    const logs = {};
    new Set([...Object.keys(la), ...Object.keys(ld)]).forEach((k) => {
      if (la[k] === ld[k] || texto(la[k]) === texto(ld[k])) return;
      if (esOverride(k) || !Array.isArray(la[k] ?? []) || !Array.isArray(ld[k] ?? [])) { logs[k] = era(la[k], ld[k]); return; }
      const resto = (ld[k] || []).map(texto), salieron = [];
      (la[k] || []).forEach((h) => { const i = resto.indexOf(texto(h)); if (i >= 0) resto.splice(i, 1); else salieron.push(h); });
      logs[k] = { salieron, entraron: resto.map((x) => JSON.parse(x)) };
    });
    if (Object.keys(logs).length) out.logs = logs;
  }
  CAMPOS.forEach((c) => {
    const a = antes?.[c] || {}, d = despues?.[c] || {};
    if (a === d) return;
    const x = {};
    new Set([...Object.keys(a), ...Object.keys(d)]).forEach((k) => { if (a[k] !== d[k] && texto(a[k]) !== texto(d[k])) x[k] = era(a[k], d[k]); });
    if (Object.keys(x).length) out[c] = x;
  });
  ENTEROS.forEach((c) => { if (antes?.[c] !== despues?.[c] && texto(antes?.[c]) !== texto(despues?.[c])) out[c] = era(antes?.[c], despues?.[c]); });
  return Object.keys(out).length ? out : null;
}
// El parche que vuelve atrás ({ logs, settings… } enteros, para actualizar el
// perfil), o null si algo de eso cambió después.
export function parcheParaDeshacer(perfil, cambio) {
  if (!cambio) return null;
  const parche = {};
  if (cambio.logs) {
    const logs = { ...(perfil?.logs || {}) };
    for (const [k, c] of Object.entries(cambio.logs)) {
      if (c.quedo) {
        if (huella(logs[k]) !== c.quedo) return null;
        if ("antes" in c) logs[k] = c.antes; else delete logs[k];
        continue;
      }
      const lista = [...(Array.isArray(logs[k]) ? logs[k] : [])];
      for (const h of c.entraron) {
        const i = lista.findIndex((x) => texto(x) === texto(h));
        if (i < 0) return null;
        lista.splice(i, 1);
      }
      // Lo que vuelve no puede quedar repetido con otra marca de ese día.
      if (c.salieron.some((h) => lista.some((x) => x.date === h.date && (x.dia || null) === (h.dia || null) && !!x.deload === !!h.deload))) return null;
      const nueva = ordenar([...lista, ...c.salieron]);
      if (nueva.length) logs[k] = nueva; else delete logs[k];
    }
    parche.logs = logs;
  }
  for (const c of CAMPOS) {
    if (!cambio[c]) continue;
    const x = { ...(perfil?.[c] || {}) };
    for (const [k, v] of Object.entries(cambio[c])) {
      if (huella(x[k]) !== v.quedo) return null;
      if ("antes" in v) x[k] = v.antes; else delete x[k];
    }
    parche[c] = x;
  }
  for (const c of ENTEROS) {
    if (!cambio[c]) continue;
    if (huella(perfil?.[c]) !== cambio[c].quedo) return null;
    parche[c] = "antes" in cambio[c] ? cambio[c].antes : null;
  }
  return parche;
}
