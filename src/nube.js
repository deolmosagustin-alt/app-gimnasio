// La unión del teléfono con la nube, sin React ni Firebase, para poder
// probarla (nube.test.js). Antes vivía en App.jsx.
//
// En todas las uniones hay una BASE (el lado más nuevo) y OTRO: el historial
// (series, sesiones, medidas) se suma, y donde los dos dicen algo distinto de
// lo mismo manda la base.

import { conPrivacidadDe } from "./privacidad.js";

const porFecha = (x, y) => (x?.date < y?.date ? -1 : x?.date > y?.date ? 1 : 0);
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const esMapa = (x) => !!x && typeof x === "object" && !Array.isArray(x);

// Una serie se guarda una vez por fecha, por día de la rutina (`dia`, sólo en
// los ejercicios que están en más de un día) y aparte si es de descarga.
const lugarDeSerie = (e) => `${e.date}|${e.dia ?? ""}|${e.deload ? "d" : ""}`;
const marcaDeSerie = (e) => `${e.date}|${e.kg ?? ""}|${e.reps ?? ""}|${e.minutes ?? ""}|${e.deload ? "d" : ""}`;

function unirSeries(base, otro) {
  const out = base.filter(Boolean);
  const lugares = new Set(out.map(lugarDeSerie));
  otro.filter(Boolean).forEach((e) => {
    // La misma serie. `dia` distinto son dos series (el mismo ejercicio en dos
    // días de la rutina); si un lado no lo tiene, es la misma y se conserva.
    const i = out.findIndex((x) => marcaDeSerie(x) === marcaDeSerie(e) && (x.dia == null || e.dia == null || x.dia === e.dia));
    if (i >= 0) { if (out[i].dia == null && e.dia != null) out[i] = { ...out[i], dia: e.dia }; return; }
    // El mismo lugar con otros números es una corrección (800 por 80): queda
    // la de la base. Sumar las dos dejaba el error como récord.
    if (lugares.has(lugarDeSerie(e))) return;
    out.push(e);
  });
  return out.sort(porFecha);
}

function unirRecordAMano(base, otro) {
  if (!base) return otro;
  if (!otro || (base.manual && otro.manual)) return base;
  if (base.minutes != null || otro.minutes != null) return (otro.minutes || 0) > (base.minutes || 0) ? otro : base;
  const rm = (o) => (o.kg || 0) * (1 + (o.reps || 0) / 30);
  return rm(otro) > rm(base) ? otro : base;
}

// Une los logs de dos perfiles, clave por clave (ejercicio_serie).
export function mergeLogs(base = {}, otro = {}) {
  const out = { ...(base || {}) };
  Object.entries(otro || {}).forEach(([key, val]) => {
    if (key.endsWith("_pr_override")) { out[key] = unirRecordAMano(out[key], val); return; }
    if (!Array.isArray(val)) { if (out[key] === undefined) out[key] = val; return; }
    out[key] = unirSeries(Array.isArray(out[key]) ? out[key] : [], val);
  });
  return out;
}

const firmaSesion = (x) => `${x.date}|${x.dayKey ?? x.day ?? ""}`;
const duraSesion = (x) => (x?.startedAt && x?.endedAt ? Math.max(0, new Date(x.endedAt) - new Date(x.startedAt)) : 0);

// Une las sesiones de entrenamiento por fecha+día sin duplicados. Si la
// misma sesión (fecha y día) está en los dos lados con horas distintas, queda
// la más larga (13/11: una sesión de prueba de un minuto le ganaba a la de la
// mañana de 44 minutos sólo por estar en el teléfono).
export function mergeSessions(a = [], b = []) {
  const out = (a || []).filter(Boolean);
  (b || []).filter(Boolean).forEach((x) => {
    const iguales = out.map((y, i) => (firmaSesion(y) === firmaSesion(x) ? i : -1)).filter((i) => i >= 0);
    if (!iguales.length) { out.push(x); return; }
    if (iguales.some((i) => out[i].startedAt === x.startedAt)) return;
    const masCorta = iguales.reduce((m, i) => (duraSesion(out[i]) < duraSesion(out[m]) ? i : m), iguales[0]);
    if (duraSesion(x) > duraSesion(out[masCorta])) out[masCorta] = x;
  });
  return out.sort(porFecha);
}

// Las medidas son una lista por tipo ({ weight: [{ date, value }], … }), con
// una por fecha. Antes se tomaba la lista entera de un lado y se perdía lo
// anotado en el otro.
export function unirMedidas(base, otro) {
  if (!base && !otro) return base;
  const out = { ...(otro || {}), ...(base || {}) };
  Object.entries(otro || {}).forEach(([tipo, lista]) => {
    if (!Array.isArray(lista) || !Array.isArray(base?.[tipo])) return;
    const fechas = new Set(base[tipo].map((x) => x?.date));
    out[tipo] = [...base[tipo], ...lista.filter((x) => x && !fechas.has(x.date))].sort(porFecha);
  });
  return out;
}

// De los ajustes manda la base; lo que sólo está en el otro lado (un ajuste
// que la base no conoce, una nota de un ejercicio, una semana marcada) queda.
function unirAjustes(base, otro) {
  if (!esMapa(base)) return otro;
  if (!esMapa(otro)) return base;
  const out = { ...otro, ...base };
  ["exerciseNotes", "marcasSemana"].forEach((k) => {
    if (esMapa(base[k]) && esMapa(otro[k])) out[k] = { ...otro[k], ...base[k] };
  });
  // Hasta qué novedad le contamos: la más adelantada, así no se repite en el
  // otro teléfono (novedades.js).
  const vistas = [base.novedadVista, otro.novedadVista].filter(Number.isFinite);
  if (vistas.length) out.novedadVista = Math.max(...vistas);
  // Tu año sale una sola vez, aunque uses dos teléfonos.
  if (base.tuAnioVisto || otro.tuAnioVisto) out.tuAnioVisto = Math.max(base.tuAnioVisto || 0, otro.tuAnioVisto || 0);
  // La privacidad va entera y manda la última vez que se tocó, no el lado más
  // nuevo: otro teléfono que subió después sin enterarse no la desarma.
  // (Sin fecha en ninguno, son los dos interruptores de antes: lo apagado en un
  // lado no se prende.)
  if (!base.privacidadEn && !otro.privacidadEn) {
    ["shareStatsWithFriends", "shareRoutineWithFriends"].forEach((k) => { if (base[k] === false || otro[k] === false) out[k] = false; });
    return out;
  }
  const manda = (otro.privacidadEn || "") > (base.privacidadEn || "") ? otro : base;
  return conPrivacidadDe({ ...out, privacidadEn: "" }, manda);
}

/* ------------------------------ lo borrado ------------------------------ */
// LO BORRADO NO VUELVE (23/12). Al unir, el historial se suma, así que lo que
// borrabas en un teléfono volvía desde el otro. `perfil.bajas` viaja a la nube
// y dice qué se borró: { huella: segundos }, positivo si se borró y negativo si
// después lo volviste a anotar. Al unir, de cada huella manda la hora más nueva.
// - La huella sale del contenido (ejercicio, fecha, kilos, reps), así que sólo
//   saca esa misma marca: si en el otro teléfono dice otra cosa, se conserva.
//   Corregir una serie da de baja la versión anterior (800 por 80).
// - Va cifrada en pocas letras: ocupa poco y no deja escrito lo borrado.
// - "Resetear todo" es una sola clave, `z<fecha>`: todas las series y sesiones
//   de antes de ese día (las de ese día van una por una).
export const MAX_BAJAS = 1500; // unos 36 KB
const BAJAS_VALEN_S = 400 * 86400;
const enSegundos = (ms) => Math.floor(ms / 1000);

// cyrb53: 53 bits, de sobra para que dos marcas no choquen.
function huellaDe(texto) {
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < texto.length; i++) {
    const c = texto.charCodeAt(i);
    a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}

// Lo que se une de a una pieza: la huella de cada una y, si "Resetear todo" la
// alcanza, su fecha.
const PIEZAS = {
  logs: (k, e) => (k.endsWith("_pr_override")
    ? { h: huellaDe(`p|${k}|${e?.kg ?? ""}|${e?.reps ?? ""}|${e?.minutes ?? ""}`) }
    : { h: huellaDe(`l|${k}|${marcaDeSerie(e)}|${e.dia ?? ""}`), fecha: e.date }),
  sesiones: (k, x) => ({ h: huellaDe(`s|${firmaSesion(x)}|${x.startedAt ?? ""}|${x.deload ? "d" : ""}`), fecha: x.date }),
  measurements: (k, x) => ({ h: huellaDe(`m|${k}|${x.date}|${x.value ?? ""}`) }),
  // Una rutina es ella aunque la edites: va por su id.
  routines: (k) => ({ h: huellaDe(`r|${k}`) }),
  exerciseNotes: (k, x) => ({ h: huellaDe(`n|${k}|${typeof x === "string" ? x : JSON.stringify(x)}`) }),
  marcasSemana: (k, x) => ({ h: huellaDe(`w|${k}|${typeof x === "string" ? x : JSON.stringify(x)}`) }),
};
const MAPAS_CON_BAJAS = ["logs", "measurements", "routines"];
const AJUSTES_CON_BAJAS = ["exerciseNotes", "marcasSemana"];

const elReseteo = (bajas) => {
  const k = Object.keys(bajas || {}).filter((x) => /^z\d{4}-/.test(x)).sort((x, y) => bajas[y] - bajas[x])[0];
  return k ? { hasta: k.slice(1), t: bajas[k] } : null;
};
// ¿Esta pieza está borrada? (y desde cuándo se sabe algo de ella)
function mirador(bajas) {
  const z = elReseteo(bajas);
  return ({ h, fecha }) => {
    const propia = bajas?.[h] || 0;
    const porReseteo = !!z && typeof fecha === "string" && fecha < z.hasta && z.t > Math.abs(propia);
    return { muerta: porReseteo || propia > 0, desde: Math.max(Math.abs(propia), porReseteo ? z.t : 0) };
  };
}

function podarBajas(bajas, ahora) {
  const vivas = Object.entries(bajas).filter(([, t]) => Number.isFinite(t) && t !== 0 && Math.abs(t) > ahora - BAJAS_VALEN_S);
  if (vivas.length === Object.keys(bajas).length && vivas.length <= MAX_BAJAS) return bajas;
  // Lo más viejo se olvida primero, y el reseteo siempre antes que lo que se
  // volvió a anotar después de él: olvidar nunca borra nada.
  return Object.fromEntries(vivas.sort((x, y) => Math.abs(y[1]) - Math.abs(x[1])).slice(0, MAX_BAJAS));
}
export function unirBajas(a, b, ahoraMs = Date.now()) {
  if (!esMapa(a) && !esMapa(b)) return undefined;
  const out = { ...(esMapa(a) ? a : {}) };
  // En el mismo segundo, gana lo que se conserva.
  Object.entries(esMapa(b) ? b : {}).forEach(([k, t]) => {
    if (out[k] === undefined || Math.abs(t) > Math.abs(out[k]) || (Math.abs(t) === Math.abs(out[k]) && t < out[k])) out[k] = t;
  });
  const z = elReseteo(out);
  Object.keys(out).forEach((k) => { if (/^z\d{4}-/.test(k) && k !== `z${z?.hasta}`) delete out[k]; });
  return podarBajas(out, enSegundos(ahoraMs));
}

const lista = (v) => (Array.isArray(v) ? v.filter(Boolean) : v === undefined || v === null || v === "" ? [] : [v]);

// Llamar en cada cambio del perfil: compara el de antes con el de después y
// anota lo que se fue y lo que volvió. Devuelve el mismo perfil si no hay nada.
// Un perfil sin Google no une nada, así que no lo necesita.
export function anotarBajas(antes, despues, ahoraMs = Date.now()) {
  if (!antes || !despues || antes === despues || !despues.googleUid || antes.googleUid !== despues.googleUid) return despues;
  // Deshacer puede traer las de antes: nunca se pierden.
  let bajas = antes.bajas === despues.bajas ? despues.bajas : unirBajas(antes.bajas, despues.bajas, ahoraMs);
  const ahora = enSegundos(ahoraMs);
  let nuevas = null, ver = mirador(bajas);
  const poner = (h, signo, desde) => { nuevas = nuevas || {}; nuevas[h] = signo * Math.max(ahora, desde + 1); };
  const comparar = (tipo, k, va, vd) => {
    if (va === vd) return;
    const huellas = (v) => new Map((tipo === "routines" ? (v ? [v] : []) : lista(v)).map((x) => { const p = PIEZAS[tipo](k, x); return [p.h, p]; }));
    const a = huellas(va), d = huellas(vd);
    a.forEach((p, h) => { if (!d.has(h)) { const e = ver(p); if (!e.muerta) poner(h, 1, e.desde); } });
    d.forEach((p, h) => { if (!a.has(h)) { const e = ver(p); if (e.muerta) poner(h, -1, e.desde); } });
  };
  const mapas = (tipo, a, d) => {
    if (a === d) return;
    new Set([...Object.keys(a || {}), ...Object.keys(d || {})]).forEach((k) => comparar(tipo, k, a?.[k], d?.[k]));
  };
  MAPAS_CON_BAJAS.forEach((c) => mapas(c, antes[c], despues[c]));
  AJUSTES_CON_BAJAS.forEach((c) => mapas(c, antes.settings?.[c], despues.settings?.[c]));
  comparar("sesiones", "", antes.trainingSessions, despues.trainingSessions);
  if (nuevas) bajas = podarBajas({ ...(bajas || {}), ...nuevas }, ahora);
  return bajas === despues.bajas ? despues : { ...despues, bajas };
}

// "Resetear todo": va con el perfil ya vacío. `hoy` es la fecha del teléfono.
export function bajasDelReseteo(bajas, hoy, ahoraMs = Date.now()) {
  const t = Math.max(enSegundos(ahoraMs), ...Object.values(bajas || {}).map((x) => Math.abs(x) + 1));
  // Lo suelto de antes sigue: pudo ser de hoy, o un récord o una medida.
  return unirBajas(bajas, { [`z${hoy}`]: t }, ahoraMs);
}

// El perfil sin lo que las bajas dicen que se borró.
export function sinLoBorrado(p, bajas) {
  if (!p || !esMapa(bajas) || !Object.keys(bajas).length) return p;
  const ver = mirador(bajas);
  const viva = (tipo, k, x) => !ver(PIEZAS[tipo](k, x)).muerta;
  const filtrar = (tipo, mapa) => {
    if (!esMapa(mapa)) return mapa;
    let out = mapa;
    Object.entries(mapa).forEach(([k, v]) => {
      if (Array.isArray(v)) {
        const quedan = v.filter((x) => !x || viva(tipo, k, x));
        if (quedan.length === v.length) return;
        if (out === mapa) out = { ...mapa };
        // Una medida sin nada es una lista vacía; un ejercicio, ninguna clave.
        if (quedan.length || tipo === "measurements") out[k] = quedan; else delete out[k];
      } else if (v != null && !viva(tipo, k, v)) { if (out === mapa) out = { ...mapa }; delete out[k]; }
    });
    return out;
  };
  const out = { ...p };
  MAPAS_CON_BAJAS.forEach((c) => { if (p[c]) out[c] = filtrar(c, p[c]); });
  if (Array.isArray(p.trainingSessions)) out.trainingSessions = p.trainingSessions.filter((x) => !x || viva("sesiones", "", x));
  AJUSTES_CON_BAJAS.forEach((c) => {
    const f = filtrar(c, p.settings?.[c]);
    if (f !== p.settings?.[c]) out.settings = { ...out.settings, [c]: f };
  });
  return out;
}

// `limpiar` saca los récords cargados a mano que el historial ya superó
// (cleanObsoleteOverrides, en App.jsx).
export function unirPerfiles(base, otro, limpiar = (logs) => ({ logs })) {
  if (!otro) return base;
  if (!base) return otro;
  // Lo borrado en cualquiera de los dos se saca ANTES de unir: una marca
  // corregida o borrada no puede taparle el lugar a la buena.
  let bajas = unirBajas(base.bajas, otro.bajas);
  // La rutina que se está usando no se saca, aunque el otro la haya borrado.
  const activa = base.activeRoutineId ?? otro.activeRoutineId;
  if (bajas && activa && (base.routines?.[activa] || otro.routines?.[activa])) {
    const { h } = PIEZAS.routines(activa);
    if (bajas[h] > 0) bajas = { ...bajas, [h]: -(bajas[h] + 1) };
  }
  const pesoAntes = base.settings?.bodyWeightKg;
  const conPeso = (m) => [...(m?.weight || [])].filter(Boolean).sort(porFecha).pop();
  const pesoQueHabia = conPeso(base.measurements);
  base = sinLoBorrado(base, bajas); otro = sinLoBorrado(otro, bajas);
  const masAdelante = (a, b) => (a && b ? (a > b ? a : b) : a || b);
  // Lo que la base no tiene se conserva del otro (lo que vive sólo en el
  // teléfono, o un dato que sólo llegó a la nube).
  const out = { ...otro };
  Object.entries(base).forEach(([k, v]) => { if (v !== undefined) out[k] = v; });
  delete out._syncedAt;
  if (bajas) out.bajas = bajas;
  out.lastSeenMonthRecap = masAdelante(base.lastSeenMonthRecap, otro.lastSeenMonthRecap);
  out.lastSeenYearRecap = masAdelante(base.lastSeenYearRecap, otro.lastSeenYearRecap);
  out.logs = limpiar(mergeLogs(base.logs, otro.logs)).logs;
  out.trainingSessions = mergeSessions(base.trainingSessions, otro.trainingSessions);
  out.measurements = unirMedidas(base.measurements, otro.measurements) || {};
  out.settings = unirAjustes(base.settings, otro.settings);
  // Una rutina armada en un solo lado no se pierde.
  if (esMapa(base.routines) && esMapa(otro.routines)) out.routines = { ...otro.routines, ...base.routines };
  // El peso del perfil es el último que quedó anotado, si lo trajo el otro.
  const ultimo = (m) => (Array.isArray(m?.weight) ? m.weight[m.weight.length - 1] : null);
  const peso = ultimo(out.measurements);
  const pesoBase = [...(base.measurements?.weight || [])].sort(porFecha).pop();
  if (out.settings && Number.isFinite(peso?.value) && peso.date > (pesoBase?.date || "")) out.settings = { ...out.settings, bodyWeightKg: peso.value };
  // Si el peso del perfil salía de una medida que se borró, vuelve al último.
  else if (out.settings && pesoQueHabia?.value === pesoAntes && conPeso(base.measurements)?.date !== pesoQueHabia?.date && Number.isFinite(peso?.value)) out.settings = { ...out.settings, bodyWeightKg: peso.value };
  return out;
}

// ¿QUIÉN SUBIÓ LO QUE HAY EN LA NUBE? (22/12). Cada subida lleva su `_syncedAt`
// y el teléfono guarda los suyos (`marcas`). Si el de la nube es uno de ésos,
// nadie más subió después. Hasta el 22/12 se comparaban las horas: con la hora
// de un teléfono adelantada, o una subida anotada que nunca llegó (la app
// cerrada a mitad), lo de otro dispositivo parecía viejo y se pisaba.
export function leerMarcas(crudo) {
  if (!crudo) return [];
  if (crudo[0] !== "[") return [crudo]; // el formato del 18/12: una sola hora
  try { return JSON.parse(crudo).filter((x) => typeof x === "string"); } catch { return []; }
}
export function sumarMarca(crudo, iso) {
  return JSON.stringify([...leerMarcas(crudo).filter((x) => x !== iso), iso].slice(-12));
}
export const nubeEsPropia = (marcas, nube) => !!nube?._syncedAt && marcas.includes(nube._syncedAt);

// Si en la nube hay una sesión del mismo día y la misma fecha pero más larga
// que la del teléfono (13/11: una de prueba de un minuto le había ganado a la
// de la mañana, de 44), se queda la más larga. Sólo REEMPLAZA sesiones que ya
// están en los dos lados: no agrega ni revive nada borrado. null si no cambia.
export function sesionesMasLargas(local = [], nube = []) {
  if (!Array.isArray(local) || !Array.isArray(nube)) return null;
  let cambio = false;
  const out = local.map((x) => {
    if (local.filter((y) => firmaSesion(y) === firmaSesion(x)).length !== 1) return x;
    const mejor = nube.filter((y) => y && firmaSesion(y) === firmaSesion(x) && y.startedAt !== x.startedAt).sort((a, b) => duraSesion(b) - duraSesion(a))[0];
    if (mejor && duraSesion(mejor) > duraSesion(x)) { cambio = true; return mejor; }
    return x;
  });
  return cambio ? out : null;
}

// Qué subir cuando se acaba de leer la nube:
// - si lo último lo subió este teléfono, lo del teléfono (con la sesión más
//   larga): unir reviviría lo que borraste acá desde entonces;
// - si lo subió otro, la unión, con los ajustes y rutinas de la nube;
// - sin marcas (localStorage borrado) no se sabe quién fue: la unión, con los
//   ajustes del teléfono.
export function unirAntesDeSubir(perfil, nube, marcas = [], limpiar) {
  if (!nube) return perfil;
  if (nubeEsPropia(marcas, nube)) {
    const corregidas = sesionesMasLargas(perfil.trainingSessions, sinLoBorrado(nube, perfil.bajas).trainingSessions);
    return corregidas ? { ...perfil, trainingSessions: corregidas } : perfil;
  }
  return marcas.length ? unirPerfiles(nube, perfil, limpiar) : unirPerfiles(perfil, nube, limpiar);
}

// El último día con algo anotado.
function ultimaActividad(p) {
  let max = "";
  const ver = (x) => { if (typeof x?.date === "string" && x.date > max) max = x.date; };
  Object.values(p?.logs || {}).forEach((v) => { if (Array.isArray(v)) v.forEach(ver); });
  (p?.trainingSessions || []).forEach(ver);
  Object.values(p?.measurements || {}).forEach((v) => { if (Array.isArray(v)) v.forEach(ver); });
  return max;
}

// Al entrar con Google, vincular o "Volver a entrar": siempre la unión (el
// perfil del teléfono puede estar vacío). La base es el teléfono si la nube la
// subió él, o si no se sabe y acá entrenaste después; si no, la nube. Antes
// era siempre la nube: con la sesión perdida, volver a entrar devolvía las
// rutinas y los ajustes de semanas atrás.
export function unirAlEntrar(local, nube, marcas = [], limpiar) {
  if (!nube) return local;
  if (!local) return nube;
  const mandaElTelefono = marcas.length ? nubeEsPropia(marcas, nube) : ultimaActividad(local) > ultimaActividad(nube);
  return mandaElTelefono ? unirPerfiles(local, nube, limpiar) : unirPerfiles(nube, local, limpiar);
}

// Lo que salió de la unión, aplicado al teléfono. `antes` es el perfil que se
// mandó a unir, `unido` lo que salió y `ahora` el del teléfono al volver de la
// red: lo que cambiaste mientras tanto no se pisa.
export function cambiosDeLaNube(antes, unido, ahora, campos) {
  const out = {};
  campos.forEach((k) => {
    if (igual(antes?.[k], unido?.[k])) return; // la nube no lo cambió
    if (!igual(antes?.[k], ahora?.[k])) return; // lo cambiaste vos mientras tanto
    out[k] = unido[k];
  });
  return out;
}
// Clave por clave de un mapa; las que tocaste acá, unidas con `unir`.
function mapaUnido(antes, unido, ahora, unir) {
  const out = { ...(ahora || {}) };
  new Set([...Object.keys(unido || {}), ...Object.keys(ahora || {})]).forEach((k) => {
    if (igual(antes?.[k], ahora?.[k])) {
      if (unido?.[k] === undefined) delete out[k]; else out[k] = unido[k];
    } else if (ahora?.[k] !== undefined && unido?.[k] !== undefined && unir) out[k] = unir(ahora[k], unido[k], k);
  });
  return out;
}
const MAPAS = ["logs", "measurements", "settings", "routines"];
export function aplicarUnion(antes, unido, ahora, campos) {
  // Lo que borraste mientras se leía la nube tampoco vuelve.
  const bajas = unirBajas(ahora.bajas, unido.bajas);
  antes = sinLoBorrado(antes, bajas); unido = sinLoBorrado(unido, bajas); ahora = sinLoBorrado(ahora, bajas);
  const out = { ...ahora, ...cambiosDeLaNube(antes, unido, ahora, campos.filter((k) => !MAPAS.includes(k) && k !== "trainingSessions")) };
  if (bajas) out.bajas = bajas;
  out.logs = mapaUnido(antes.logs, unido.logs, ahora.logs, (a, b, k) => mergeLogs({ [k]: a }, { [k]: b })[k]);
  out.measurements = mapaUnido(antes.measurements, unido.measurements, ahora.measurements, (a, b) => unirMedidas({ x: a }, { x: b }).x);
  out.settings = mapaUnido(antes.settings, unido.settings, ahora.settings, (a, b, k) => (k === "novedadVista" ? Math.max(a, b) : a));
  if (unido.routines || ahora.routines) out.routines = mapaUnido(antes.routines, unido.routines, ahora.routines);
  if (igual(antes.trainingSessions, ahora.trainingSessions)) out.trainingSessions = unido.trainingSessions;
  else {
    const quedan = new Set((ahora.trainingSessions || []).map((x) => JSON.stringify(x)));
    const borradas = new Set((antes.trainingSessions || []).map((x) => JSON.stringify(x)).filter((x) => !quedan.has(x)));
    out.trainingSessions = mergeSessions(ahora.trainingSessions, (unido.trainingSessions || []).filter((x) => !borradas.has(JSON.stringify(x))));
  }
  return out;
}

// SIN ESPACIO (análisis 2.3): el teléfono guarda dos copias, en localStorage
// y en IndexedDB, cada una con su hora. Si la de localStorage no se pudo
// escribir (lleno), al abrir queda la vieja: se usa la más nueva.
export function copiaMasNueva(fechaLocal, fechaIdb) {
  const t = (x) => (x ? new Date(x).getTime() || 0 : 0);
  // Sin hora en localStorage (de antes de este cambio) no se sabe cuál es
  // más nueva: queda localStorage, como siempre.
  if (!fechaLocal) return "local";
  return t(fechaIdb) > t(fechaLocal) ? "idb" : "local";
}
// La hora de un guardado, siempre después de la del anterior: con la hora del
// teléfono atrasada, el respaldo más nuevo parecía el más viejo.
export function horaDeGuardado(anterior, ahora = Date.now()) {
  const t = anterior ? new Date(anterior).getTime() || 0 : 0;
  return new Date(Math.max(ahora, t + 1)).toISOString();
}

// Las charlas con Kettle guardadas: las más nuevas, a lo sumo MAX_CHARLAS.
// No tenían tope y un teléfono con años de charlas llenaba localStorage.
export const MAX_CHARLAS = 30;
export function topeCharlas(charlas, activa) {
  if (!Array.isArray(charlas) || charlas.length <= MAX_CHARLAS) return charlas;
  const orden = [...charlas].sort((a, b) => String(b?.updatedAt || "").localeCompare(String(a?.updatedAt || "")));
  const quedan = new Set(orden.slice(0, MAX_CHARLAS).map((c) => c?.id));
  if (activa) quedan.add(activa);
  return charlas.filter((c) => quedan.has(c?.id));
}
// Sin espacio: los mismos perfiles con las charlas topadas, para probar de
// nuevo; null si no había nada que sacar.
export function perfilesConCharlasTopadas(perfiles) {
  let cambio = false;
  const out = {};
  Object.entries(perfiles || {}).forEach(([n, p]) => {
    const charlas = topeCharlas(p?.aiConversations, p?.activeAiConversationId);
    if (charlas !== p?.aiConversations) { cambio = true; out[n] = { ...p, aiConversations: charlas }; } else out[n] = p;
  });
  return cambio ? out : null;
}
