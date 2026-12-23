// QUÉ SE COMPARTE EN SOCIAL (22/12, pedido: "poder poner tu información
// privada… que sea una opción que esté no escondida y que por default esté
// apagada"). Sin React ni Firebase: qué se sube al perfil público en cada
// combinación (pruebas en privacidad.test.js). Lo oculto NO SE SUBE; no
// alcanza con esconderlo en la pantalla del otro.

export const COSAS = ["entrenos", "marcas", "medidas", "rutina"];
export const NOMBRE_DE_COSA = { entrenos: "Cuándo entrena", marcas: "Sus marcas", medidas: "Sus medidas", rutina: "Su rutina" };
export const NOMBRE_PROPIO = { entrenos: "Cuándo entrenás", marcas: "Tus marcas", medidas: "Tus medidas", rutina: "Tu rutina" };
// Las claves en settings. Viajan juntas (nube.js las une de a grupo).
export const CLAVES_PRIVACIDAD = ["perfilPrivado", "compartirEntrenos", "compartirMarcas", "compartirMedidas", "compartirRutina", "shareStatsWithFriends", "shareRoutineWithFriends", "privacidadEn"];

// Lo elegido. Hasta el 22/12 había dos interruptores: el de marcas valía por
// los entrenamientos, las marcas y las medidas juntos. Quien los apagó
// conserva exactamente eso.
export function leerPrivacidad(settings) {
  const s = settings || {};
  const elegido = (nuevo, viejo) => (typeof s[nuevo] === "boolean" ? s[nuevo] : s[viejo] !== false);
  return {
    privado: s.perfilPrivado === true,
    entrenos: elegido("compartirEntrenos", "shareStatsWithFriends"),
    marcas: elegido("compartirMarcas", "shareStatsWithFriends"),
    medidas: elegido("compartirMedidas", "shareStatsWithFriends"),
    rutina: elegido("compartirRutina", "shareRoutineWithFriends"),
  };
}

// Lo que se guarda al cambiar algo: todo explícito, y las dos claves viejas al
// lado más reservado, por si otro dispositivo todavía corre una versión anterior.
export function ajustesDePrivacidad(settings, cambios, ahora = new Date()) {
  const p = { ...leerPrivacidad(settings), ...cambios };
  return {
    perfilPrivado: p.privado,
    compartirEntrenos: p.entrenos, compartirMarcas: p.marcas, compartirMedidas: p.medidas, compartirRutina: p.rutina,
    shareStatsWithFriends: !p.privado && p.entrenos && p.marcas && p.medidas,
    shareRoutineWithFriends: !p.privado && p.rutina,
    privacidadEn: ahora.toISOString(),
  };
}

// Lo que de verdad ven los demás: con el perfil privado, nada de esto.
export function loCompartido(settings) {
  const p = leerPrivacidad(settings);
  return Object.fromEntries(COSAS.map((c) => [c, !p.privado && p[c]]));
}
export const esPerfilPrivado = (settings) => leerPrivacidad(settings).privado;
export const nadaCompartido = (comparte) => COSAS.every((c) => !comparte?.[c]);

// La privacidad de `nuevos` sobre `settings`, si se tocó después.
export function conPrivacidadDe(settings, nuevos) {
  if (!nuevos?.privacidadEn || nuevos.privacidadEn <= (settings?.privacidadEn || "")) return settings;
  const out = { ...settings };
  CLAVES_PRIVACIDAD.forEach((k) => { if (nuevos[k] === undefined) delete out[k]; else out[k] = nuevos[k]; });
  return out;
}

export function resumenDePrivacidad(settings) {
  const p = leerPrivacidad(settings);
  if (p.privado) return "Perfil privado";
  const no = COSAS.filter((c) => !p[c]);
  if (!no.length) return "Tus amigos ven todo";
  if (no.length === COSAS.length) return "Tus amigos ven sólo tu rango";
  return no.length === 1 ? `${NOMBRE_PROPIO[no[0]]}: oculto` : `${no.length} cosas ocultas`;
}

// Las marcas sin cuándo: las fechas de cada serie dicen qué días entrenaste, y
// cuántas hay, cuánto. Queda la mejor de cada serie, con una fecha fija.
const SIN_FECHA = "2000-01-01";
function marcasSinCuando(logs) {
  const rm = (e) => (e.kg || 0) * (1 + (e.reps || 0) / 30);
  const out = {};
  Object.entries(logs || {}).forEach(([k, v]) => {
    if (k.endsWith("_pr_override")) {
      if (v && typeof v === "object") { out[k] = { ...v }; delete out[k].date; }
      return;
    }
    if (!Array.isArray(v)) return;
    const series = v.filter((e) => e && !e.deload);
    const mejor = (f) => series.reduce((m, e) => (f(e) > 0 && (!m || f(e) > f(m)) ? e : m), null);
    const elegidas = [mejor(rm), mejor((e) => (e.kg ? 0 : e.reps || 0)), mejor((e) => e.minutes || 0)].filter(Boolean);
    if (!elegidas.length) return;
    out[k] = [...new Set(elegidas)].map((e) => {
      const x = { date: SIN_FECHA };
      ["kg", "reps", "minutes", "km", "exName", "exMuscle"].forEach((c) => { if (e[c] != null) x[c] = e[c]; });
      return x;
    });
  });
  return out;
}

// Sin la rutina, tampoco qué día era cada serie ni la meta del plan.
function marcasSinRutina(logs) {
  const out = {};
  Object.entries(logs || {}).forEach(([k, v]) => {
    out[k] = Array.isArray(v) ? v.map((e) => {
      const x = { ...e };
      ["dia", "meta", "paso", "planDe"].forEach((c) => delete x[c]);
      return x;
    }) : v;
  });
  return out;
}

// La rutina sin lo que no se comparte: adentro de cada serie viajan tus metas
// en kilos y tus récords, y cuándo armaste el plan.
function rutinaCompartida(rutina, comparte) {
  if (!rutina) return null;
  if (comparte.marcas && comparte.entrenos) return rutina;
  const fuera = [...(comparte.marcas ? [] : ["pr", "plannedProgression", "plannedPaused"]), "plannedAt", "plannedCycle"];
  const copia = JSON.parse(JSON.stringify(rutina));
  Object.values(copia.days || {}).forEach((d) => (d.exercises || []).forEach((e) => {
    if (Array.isArray(e.sets)) e.sets.forEach((s) => { if (s && typeof s === "object") fuera.forEach((c) => delete s[c]); });
  }));
  return copia;
}

// users/{uid}/public/full: lo que leen tus amigos y tu entrenador o alumno.
// - entrenos: las sesiones, la que está en curso y el ciclo;
// - marcas: las series, y el sexo y la edad, que son con lo que se calcula el
//   rango por músculo;
// - medidas: las medidas y el peso;
// - rutina: la activa, y en cada sesión, qué día y qué ejercicios.
export function perfilPublicoFull(profile, rutina, { edad = null, ahora = new Date() } = {}) {
  const s = profile.settings || {};
  const c = loCompartido(s);
  const sesion = (x) => {
    if (c.rutina) return x;
    const y = { ...x };
    ["dayKey", "day", "routineId", "dayExerciseIds"].forEach((k) => delete y[k]);
    return y;
  };
  const activa = profile.activeSession;
  return {
    comparte: { ...c, privado: esPerfilPrivado(s) },
    activeRoutineSnapshot: c.rutina ? rutinaCompartida(rutina, c) : null,
    logs: !c.marcas ? {} : !c.entrenos ? marcasSinCuando(profile.logs) : c.rutina ? (profile.logs || {}) : marcasSinRutina(profile.logs),
    trainingSessions: c.entrenos ? (profile.trainingSessions || []).map(sesion) : [],
    enCurso: c.entrenos && activa?.startedAt ? { startedAt: activa.startedAt, dayKey: c.rutina ? activa.dayKey || null : null } : null,
    measurements: c.medidas ? (profile.measurements || {}) : {},
    cycleStart: c.entrenos ? (profile.cycleStart || null) : null,
    sex: c.marcas ? (profile.sex || null) : null,
    age: c.marcas ? (edad || null) : null,
    settings: {
      bodyWeightKg: c.medidas ? (s.bodyWeightKg || 0) : 0,
      ...(nadaCompartido(c) ? {} : { trainWeeks: s.trainWeeks, deloadWeeks: s.deloadWeeks, deloadEnabled: s.deloadEnabled, ...(s.sinCiclo?.desde ? { sinCiclo: s.sinCiclo } : {}) }),
    },
    // Cuándo se actualizó también dice cuándo entrenaste.
    updatedAt: c.entrenos ? ahora.toISOString() : null,
  };
}

// users/{uid}/public/basic: el nombre, la foto y el rango, que se ven siempre.
export function perfilPublicoBasico(profile, topRank, ahora = new Date()) {
  return {
    username: profile.username || null,
    name: profile.name || null,
    avatarData: profile.avatarData || null,
    topRank: topRank || null,
    updatedAt: loCompartido(profile.settings).entrenos ? ahora.toISOString() : null,
  };
}

// Lo que comparte otra persona, de su perfil público. Una versión anterior de
// la app no lo dice: se toma como que comparte.
export function comparteDe(full) {
  const c = full?.comparte;
  return { ...Object.fromEntries(COSAS.map((k) => [k, !(c && typeof c === "object" && c[k] === false)])), privado: c?.privado === true };
}
