// La unión del teléfono con la nube, sin React ni Firebase, para poder
// probarla (nube.test.js). Antes vivía en App.jsx.
//
// Merge inteligente al entrar desde un dispositivo nuevo: toma lo más
// reciente entre el local y el de la nube, campo por campo, usando
// _syncedAt como criterio. Si alguno de los dos no tiene _syncedAt
// (perfil viejo), gana el de la nube.
// Une los logs de dos perfiles clave por clave y entrada por entrada.
// Cada entrada se identifica por fecha (+kg+reps para desempatar): así
// entrenamientos hechos sin señal en un dispositivo no se pierden cuando
// otro dispositivo ya subió los suyos a la nube.
export function mergeLogs(a = {}, b = {}) {
  const out = { ...(a || {}) };
  Object.entries(b || {}).forEach(([key, val]) => {
    if (key.endsWith("_pr_override")) {
      // Overrides: gana el de mayor 1RM estimado
      const prev = out[key];
      if (!prev || !prev.kg) { out[key] = val; return; }
      const prevRM = (prev.kg || 0) * (1 + (prev.reps || 0) / 30);
      const newRM = (val?.kg || 0) * (1 + (val?.reps || 0) / 30);
      if (newRM > prevRM) out[key] = val;
      return;
    }
    if (!Array.isArray(val)) { if (out[key] === undefined) out[key] = val; return; }
    const prev = Array.isArray(out[key]) ? out[key] : [];
    const seen = new Set(prev.map((e) => `${e.date}|${e.kg ?? ""}|${e.reps ?? ""}|${e.minutes ?? ""}`));
    const mergedArr = [...prev];
    val.forEach((e) => {
      const sig = `${e.date}|${e.kg ?? ""}|${e.reps ?? ""}|${e.minutes ?? ""}`;
      if (!seen.has(sig)) { seen.add(sig); mergedArr.push(e); }
    });
    mergedArr.sort((x, y) => (x.date < y.date ? -1 : 1));
    out[key] = mergedArr;
  });
  return out;
}

// Une las sesiones de entrenamiento por fecha+día sin duplicados. Si la
// misma sesión (fecha y día) está en los dos lados con horas distintas, queda
// la más larga (13/11: una sesión de prueba de un minuto le ganaba a la de la
// mañana de 44 minutos sólo por estar en el teléfono).
export function mergeSessions(a = [], b = []) {
  const firma = (x) => `${x.date}|${x.dayKey ?? x.day ?? ""}`;
  const dura = (x) => (x?.startedAt && x?.endedAt ? Math.max(0, new Date(x.endedAt) - new Date(x.startedAt)) : 0);
  const out = [...(a || [])];
  (b || []).forEach((x) => {
    const iguales = out.map((y, i) => (firma(y) === firma(x) ? i : -1)).filter((i) => i >= 0);
    if (!iguales.length) { out.push(x); return; }
    if (iguales.some((i) => out[i].startedAt === x.startedAt)) return;
    const masCorta = iguales.reduce((m, i) => (dura(out[i]) < dura(out[m]) ? i : m), iguales[0]);
    if (dura(x) > dura(out[masCorta])) out[masCorta] = x;
  });
  out.sort((x, y) => (x.date < y.date ? -1 : 1));
  return out;
}

// `limpiar` saca los récords cargados a mano que el historial ya superó
// (cleanObsoleteOverrides, en App.jsx).
export function unirPerfiles(local, cloud, limpiar = (logs) => ({ logs })) {
  if (!cloud) return local;
  if (!local) return cloud;
  const localTime = local._syncedAt ? new Date(local._syncedAt).getTime() : 0;
  const cloudTime = cloud._syncedAt ? new Date(cloud._syncedAt).getTime() : Infinity;
  // Base: el perfil más reciente (ajustes, rutinas). Historial: SIEMPRE la
  // unión de los dos.
  const base = cloudTime >= localTime ? cloud : local;
  const { logs: mergedCleanLogs } = limpiar(mergeLogs(local.logs, cloud.logs));
  // Lo que vive sólo en el teléfono se conserva, y de las marcas de "ya
  // visto", la más adelantada.
  const masAdelante = (a, b) => (a && b ? (a > b ? a : b) : a || b);
  return {
    ...local,
    ...base,
    lastSeenMonthRecap: masAdelante(local.lastSeenMonthRecap, cloud.lastSeenMonthRecap),
    lastSeenYearRecap: masAdelante(local.lastSeenYearRecap, cloud.lastSeenYearRecap),
    logs: mergedCleanLogs,
    trainingSessions: mergeSessions(local.trainingSessions, cloud.trainingSessions),
    measurements: { ...(cloudTime >= localTime ? local.measurements : cloud.measurements), ...(cloudTime >= localTime ? cloud.measurements : local.measurements) },
  };
}

// LA PRIMERA SUBIDA DE CADA APERTURA (18/12, análisis de calidad 2.2): la
// subida es un setDoc que reemplaza la nube entera. Si otro dispositivo (o la
// web) subió después de la última subida de este teléfono, la nube es más
// nueva: se une antes de subir, así no se pierden sus series.
// `subidoAntes` es el _syncedAt de la última subida de este teléfono (ISO o
// null si nunca subió o es de antes de este cambio).
export function nubeEsMasNueva(subidoAntes, nube) {
  if (!nube?._syncedAt) return false;
  if (!subidoAntes) return true;
  return new Date(nube._syncedAt).getTime() > new Date(subidoAntes).getTime();
}

// Si en la nube hay una sesión del mismo día y la misma fecha pero más larga
// que la del teléfono (13/11: una de prueba de un minuto le había ganado a la
// de la mañana, de 44), se queda la más larga. Sólo REEMPLAZA sesiones que ya
// están en los dos lados: no agrega ni revive nada borrado. null si no cambia.
export function sesionesMasLargas(local = [], nube = []) {
  if (!Array.isArray(local) || !Array.isArray(nube)) return null;
  const firma = (x) => `${x.date}|${x.dayKey ?? x.day ?? ""}`;
  const dura = (x) => (x?.startedAt && x?.endedAt ? Math.max(0, new Date(x.endedAt) - new Date(x.startedAt)) : 0);
  let cambio = false;
  const out = local.map((x) => {
    if (local.filter((y) => firma(y) === firma(x)).length !== 1) return x;
    const mejor = nube.filter((y) => y && firma(y) === firma(x) && y.startedAt !== x.startedAt).sort((a, b) => dura(b) - dura(a))[0];
    if (mejor && dura(mejor) > dura(x)) { cambio = true; return mejor; }
    return x;
  });
  return cambio ? out : null;
}

// Qué subir en la primera subida de la apertura:
// - si otro dispositivo subió después que este teléfono (la nube es más
//   nueva), el perfil unido: el historial de los dos lados y los ajustes y
//   rutinas de la nube. Así no se pierden sus series.
// - si no, el del teléfono, sólo con la sesión más larga de la nube
//   (sesionesMasLargas): unir siempre reviviría lo que borraste acá desde la
//   última subida.
// Devuelve el perfil (sin _syncedAt).
// Sin `subidoAntes` (la primera apertura después de este cambio, o
// localStorage borrado) no se sabe quién subió último: se une el historial
// (sumar no pierde nada) pero los ajustes y rutinas quedan los del teléfono.
export function unirAntesDeSubir(perfil, nube, subidoAntes, limpiar) {
  if (!nube) return perfil;
  if (subidoAntes && !nubeEsMasNueva(subidoAntes, nube)) {
    const corregidas = sesionesMasLargas(perfil.trainingSessions, nube.trainingSessions);
    return corregidas ? { ...perfil, trainingSessions: corregidas } : perfil;
  }
  const local = { ...perfil };
  local._syncedAt = subidoAntes || "9999-12-31T00:00:00.000Z";
  const out = { ...unirPerfiles(local, nube, limpiar) };
  delete out._syncedAt;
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
  return t(fechaIdb) > t(fechaLocal) + 1000 ? "idb" : "local";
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

// Lo que la unión cambió y el teléfono no tocó mientras se leía la nube: lo
// que se aplica al teléfono. `antes` es el perfil que se mandó a unir, `unido`
// lo que salió y `ahora` el perfil del teléfono al volver. El historial (logs,
// sesiones) se trata aparte: se suma.
export function cambiosDeLaNube(antes, unido, ahora, campos) {
  const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const out = {};
  campos.forEach((k) => {
    if (k === "logs" || k === "trainingSessions") return;
    if (igual(antes?.[k], unido?.[k])) return; // la nube no lo cambió
    if (!igual(antes?.[k], ahora?.[k])) return; // lo cambiaste vos mientras tanto
    out[k] = unido[k];
  });
  return out;
}
