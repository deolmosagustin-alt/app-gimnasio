// LO PLANEADO CONTRA LO HECHO, Y EL PRÓXIMO PASO (22/12/2026, pedido: "que
// analice qué hiciste, qué no hiciste, si estás subiendo, bajando"). Lo calcula
// la app, no el modelo: qué quedó sin hacer y hace cuánto, qué sube, qué está
// quieto y qué baja, con el número, y un paso concreto que se aplica con el
// botón de siempre (`pasos`: Kettle sólo elige cuál).
//
// Y LO QUE KETTLE TENDRÍA PARA DECIR EN CADA PANTALLA (`sugerenciaDeKettle`),
// sin llamar a la IA ni gastar cupo. Todavía no se muestra en ningún lado.
//
// Puro: sin React ni catálogo (llegan los nombres y los días ya armados).
// Pruebas: src/kettle-balance.test.js.
import { prScore, localDateStr } from "./utils.js";
import { copiasDeRutina, porFecha, rangoDeReps } from "./entrenamiento.js";
import { esOverride } from "./kettle-marcas.js";

const DIA_MS = 86400000;
const alMediodia = (d) => new Date(`${d}T12:00:00`);
const diasEntre = (a, b) => Math.round((alMediodia(b) - alMediodia(a)) / DIA_MS);
const masDias = (d, n) => { const f = alMediodia(d); f.setDate(f.getDate() + n); return localDateStr(f); };
const SEMANA = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
const diaSemana = (d) => SEMANA[(alMediodia(d).getDay() + 6) % 7];
const r1 = (n) => Math.round(n * 10) / 10;
const coma = (n) => String(r1(n)).replace(".", ",");
const hace = (n) => (n <= 0 ? "hoy" : n === 1 ? "ayer" : `hace ${n} días`);
const veces = (n) => (n === 1 ? "1 vez" : `${n} veces`);

function registrosPorEjercicio(logs) {
  const out = {};
  Object.entries(logs || {}).forEach(([k, v]) => {
    if (esOverride(k) || !Array.isArray(v)) return;
    const id = k.slice(0, k.lastIndexOf("_"));
    v.forEach((h) => { if (h?.date) ((out[id] ||= {})[h.date] ||= []).push(h); });
  });
  return out;
}
// Lo mejor de cada día, sin descargas ni la semana de adaptación (bajan a
// propósito). A peso corporal, las reps; el cardio no tiene tendencia.
function mejorPorDia(porDia) {
  const fechas = Object.keys(porDia || {}).sort();
  const propias = (f) => porDia[f].filter((h) => !h.deload && !h.adapt && h.reps > 0);
  const conPeso = fechas.some((f) => propias(f).some((h) => h.kg > 0));
  return fechas.map((f) => {
    const top = propias(f).filter((h) => !conPeso || h.kg > 0).reduce((m, h) => (!m || prScore(h.kg, h.reps) > prScore(m.kg, m.reps) ? h : m), null);
    return top ? { fecha: f, v: prScore(top.kg, top.reps), h: top, conPeso } : null;
  }).filter(Boolean);
}

// `modelo`: la rutina activa armada (buildRoutineModel); `cronograma`: { mon:
// clave del día… }; `rutinaId`: para contar sólo las sesiones de esta rutina;
// `grupoDe(id)`: el músculo; `enDescarga`: esta semana se descarga (nada de lo
// que falte o baje es un aviso); `conPlan`: ids con metas cargadas.
export function planeadoContraHecho({ logs, sesiones = [], modelo = null, cronograma = null, rutinaId = null, hoy, grupoDe = () => null, enDescarga = false, conPlan = new Set(), unidad = "kg", peso = (k) => k, saltoKg = () => 2.5, puedeEmpezar = true } = {}) {
  const out = { dias: [], saltados: [], sube: [], quietos: [], bajan: [], pasos: [] };
  if (!modelo?.dayOrder?.length) return out;
  const u = unidad === "lbs" ? "lb" : "kg";
  const reg = registrosPorEjercicio(logs);
  const copias = copiasDeRutina(modelo);
  const propias = (sesiones || []).filter((s) => s?.date && s.date <= hoy && modelo.days[s.dayKey] && (!rutinaId || !s.routineId || s.routineId === rutinaId)).sort(porFecha);
  const paso = (texto, accion) => { const id = `p${out.pasos.length + 1}`; out.pasos.push({ id, texto, accion }); return id; };

  // Los días que faltaron: en los últimos 14 (sin contar hoy), cuántas veces
  // tocaba cada uno y cuántas lo hizo. Haberlo hecho otro día cuenta igual.
  const primera = propias[0]?.date || null;
  if (cronograma && primera) {
    const tocaba = {}, hizo = {};
    for (let k = 1; k <= 14; k++) {
      const d = masDias(hoy, -k);
      if (d < primera) break;
      const dk = cronograma[diaSemana(d)];
      if (dk && modelo.days[dk]) tocaba[dk] = (tocaba[dk] || 0) + 1;
    }
    propias.filter((s) => diasEntre(s.date, hoy) <= 14).forEach((s) => { hizo[s.dayKey] = (hizo[s.dayKey] || 0) + 1; });
    Object.entries(tocaba).forEach(([dk, n]) => {
      const faltan = n - (hizo[dk] || 0);
      const ultima = propias.filter((s) => s.dayKey === dk).pop()?.date || null;
      if (faltan > 0 && !(ultima && diasEntre(ultima, hoy) < 7)) out.dias.push({ dayKey: dk, dia: modelo.days[dk].label, faltan, tocaba: n, dias: ultima ? diasEntre(ultima, hoy) : null });
    });
    out.dias.sort((a, b) => (b.dias ?? 99) - (a.dias ?? 99) || b.faltan - a.faltan);
  }

  // Los ejercicios que salteás: de las últimas cuatro sesiones de ese día,
  // cuántas terminaste sin anotarlo (la foto del día que guarda cada sesión).
  copias.forEach((c) => {
    const ex = modelo.days[c.dayKey].exercises.find((e) => e.id === c.id);
    const suyas = propias.filter((s) => s.dayKey === c.dayKey && !s.deload && Array.isArray(s.dayExerciseIds) && s.dayExerciseIds.includes(c.id)
      // Una sesión sin ninguna serie anotada no dice qué salteó.
      && s.dayExerciseIds.some((id) => reg[id]?.[s.date])).slice(-4);
    const sin = suyas.filter((s) => !reg[c.id]?.[s.date]).length;
    if (suyas.length < 2 || sin < 2 || sin / suyas.length < 0.5) return;
    const ultima = Object.keys(reg[c.id] || {}).sort().pop() || null;
    out.saltados.push({ id: c.id, n: ex.name, dayKey: c.dayKey, dia: modelo.days[c.dayKey].label, sin, de: suyas.length, dias: ultima ? diasEntre(ultima, hoy) : null, lugar: modelo.days[c.dayKey].exercises.indexOf(ex) + 1, ex });
  });
  out.saltados.sort((a, b) => b.sin / b.de - a.sin / a.de || b.sin - a.sin);

  // Qué sube, qué está quieto y qué baja: lo mejor de las últimas tres veces
  // contra las tres de antes, sólo de lo que venís haciendo.
  const series28 = {};
  Object.entries(reg).forEach(([id, pd]) => { const g = grupoDe(id); if (g) Object.entries(pd).forEach(([d, l]) => { if (d <= hoy && diasEntre(d, hoy) < 28) series28[g] = (series28[g] || 0) + l.filter((h) => !h.deload).length; }); });
  const vistos = new Set();
  copias.forEach((c) => {
    if (vistos.has(c.id)) return;
    vistos.add(c.id);
    const ex = modelo.days[c.dayKey].exercises.find((e) => e.id === c.id);
    if (ex.cardio) return;
    const xs = mejorPorDia(reg[c.id]);
    const fin = xs[xs.length - 1];
    if (xs.length < 4 || diasEntre(fin.fecha, hoy) > 21) return;
    const ahora = Math.max(...xs.slice(-3).map((x) => x.v)), antes = Math.max(...xs.slice(-6, -3).map((x) => x.v));
    if (!(antes > 0)) return;
    const pct = ((ahora - antes) / antes) * 100;
    const mejor = xs.reduce((m, x) => (x.v > m.v ? x : m), xs[0]);
    const enTexto = (v) => (fin.conPeso ? `${coma(peso(v))} ${u}` : `${r1(v)} reps`);
    const fila = { id: c.id, n: ex.name, dayKey: c.dayKey, dia: modelo.days[c.dayKey].label, pct: r1(pct), antes: enTexto(antes), ahora: enTexto(ahora), semanas: Math.floor(diasEntre(mejor.fecha, hoy) / 7), ultima: fin, mejor: mejor.h, ex, repetido: c.repetido };
    if (pct > 2) out.sube.push(fila);
    else if (pct < -5) out.bajan.push(fila);
    else if (fila.semanas >= 3) out.quietos.push(fila);
  });
  out.sube.sort((a, b) => b.pct - a.pct);
  out.bajan.sort((a, b) => a.pct - b.pct);
  out.quietos.sort((a, b) => b.semanas - a.semanas);
  if (enDescarga) { out.dias = []; out.saltados = []; out.quietos = []; out.bajan = []; return out; }

  // LOS PASOS. Uno por hallazgo, y sólo si la app lo puede aplicar.
  const total = out.sube.length + out.bajan.length + out.quietos.length;
  const cansancio = out.bajan.length >= 3 && out.bajan.length >= total / 3;
  if (cansancio) out.descarga = paso(`Pasar esta semana a descarga: bajan ${out.bajan.length} ejercicios a la vez`, { type: "descarga_esta_semana", activar: true });
  if (puedeEmpezar) out.dias.slice(0, 1).forEach((d) => { d.paso = paso(`Hacer hoy ${d.dia}`, { type: "iniciar_sesion", day: d.dia }); });
  out.saltados.slice(0, 2).forEach((s) => {
    if (s.lugar > 2) s.paso = paso(`Pasar ${s.n} al 2.º lugar de ${s.dia}, así no queda para el final`, { type: "editar_rutina_activa", op: "mover", day: s.dia, exercise: s.n, posicion: 2 });
    else if (!s.ex.cardio) s.paso = paso(`Sumar ${s.n} sólo por hoy`, { type: "sumar_hoy", exercise: s.n, setsCount: s.ex.sets.length, repRange: s.ex.sets[0]?.repRange || "8-10" });
  });
  if (!cansancio) {
    out.bajan.slice(0, 2).forEach((b) => {
      // En dos días, el de cada uno es otro peso: no se adivina.
      // Y con metas cargadas, el plan ya decide cuándo baja.
      if (!(b.ultima.h.kg > 0) || b.repetido || conPlan.has(b.id)) return;
      const salto = saltoKg(b.id) || 2.5, kg = Math.max(salto, Math.floor((b.ultima.h.kg * 0.9 + 1e-6) / salto) * salto);
      if (kg >= b.ultima.h.kg) return;
      b.paso = paso(`${b.n}: esta semana ${b.ultima.h.reps} × ${coma(peso(kg))} ${u}, un 10 % menos, y volver a subir`, { type: "planificar_semana", sets: [{ exercise: b.n, kg: Math.round(kg * 1000) / 1000, reps: b.ultima.h.reps }] });
    });
  }
  out.quietos.slice(0, 2).forEach((q) => {
    // Con metas cargadas el plan manda: no se le cambia la rutina por atrás.
    if (conPlan.has(q.id)) return;
    const g = grupoDe(q.id), porSemana = g ? (series28[g] || 0) / 4 : null, n = q.ex.sets.length;
    if (porSemana != null && porSemana < 10 && n < 5) {
      q.paso = paso(`Sumarle una serie a ${q.n} (${n} → ${n + 1}): ese músculo lleva ${coma(porSemana)} por semana`, { type: "editar_rutina_activa", op: "ajustar", day: q.dia, exercise: q.n, setsCount: n + 1 });
      return;
    }
    const rango = rangoDeReps(q.ex.sets[0]?.repRange);
    if (!rango || !(q.ultima.h.kg > 0)) return;
    const nuevo = rango[0] >= 8 ? "6-8" : "8-10";
    q.paso = paso(`Cambiar ${q.n} a ${nuevo} reps por un tiempo (hoy ${rango[0]}-${rango[1]})`, { type: "editar_rutina_activa", op: "ajustar", day: q.dia, exercise: q.n, repRange: nuevo });
  });
  return out;
}

// Lo mismo, en pocas líneas para la IA. Sólo lo que hay; null si no hay nada.
export function balanceEnTexto(b, max = 4) {
  if (!b) return null;
  const con = (x) => (x.paso ? ` [${x.paso}]` : ""), est = (x) => (x.ultima.conPeso ? "1RM estimado " : "");
  const out = {
    diasQueFaltaron: b.dias.slice(0, max).map((d) => `${d.dia}: faltó ${d.faltan} de ${d.tocaba} en dos semanas${d.dias != null ? `, última ${hace(d.dias)}` : ", nunca la hizo"}${con(d)}`),
    ejerciciosSalteados: b.saltados.slice(0, max).map((s) => `${s.n} (${s.dia}): sin hacer ${s.sin} de las últimas ${s.de}${s.dias != null ? `, último ${hace(s.dias)}` : ", nunca"}${con(s)}`),
    sube: b.sube.slice(0, max).map((s) => `${s.n} +${coma(s.pct)} % (${est(s)}${s.antes} → ${s.ahora})`),
    quieto: b.quietos.slice(0, max).map((q) => `${q.n}: ${q.semanas} semanas en ${est(q)}${q.ahora}${con(q)}`),
    baja: b.bajan.slice(0, max).map((x) => `${x.n} ${coma(x.pct)} % (${est(x)}${x.antes} → ${x.ahora})${con(x)}`),
    pasos: Object.fromEntries(b.pasos.map((p) => [p.id, p.texto])),
  };
  Object.keys(out).forEach((k) => { if (!Object.keys(out[k]).length) delete out[k]; });
  return Object.keys(out).length ? out : null;
}

/* ------------------------- lo que diría en cada pantalla ------------------------- */
// Una marca tan arriba de las demás que parece mal tipeada (180 por 80): de las
// últimas dos semanas, con tres días antes para comparar y sin otra que la
// confirme.
export function marcaRara(logs, hoy) {
  let peor = null;
  Object.entries(registrosPorEjercicio(logs)).forEach(([id, pd]) => {
    const xs = mejorPorDia(pd);
    xs.forEach((x, i) => {
      if (i < 3 || diasEntre(x.fecha, hoy) > 14 || x.fecha > hoy) return;
      const antes = xs.slice(0, i).reduce((m, y) => (y.v > m.v ? y : m), xs[0]);
      if (!(x.v > antes.v * 1.4) || xs.slice(i + 1).some((y) => y.v > antes.v * 1.2)) return;
      const veces = x.v / antes.v;
      if (!peor || veces > peor.veces) peor = { id, fecha: x.fecha, h: x.h, antes: antes.h, veces };
    });
  });
  return peor;
}

// Lo más útil que Kettle tendría para decir en esa pantalla, o null.
// `pantalla`: rutina | progreso | rutinas | perfil | entrenador_ia (las demás,
// null). Devuelve { id, texto, etiqueta, accion, pregunta, prioridad }: `accion`
// es la misma que propone en el chat (se confirma igual) y `pregunta`, lo que
// conviene mandarle si hace falta hablarlo. `id` cambia con el hallazgo: sirve
// para no repetir uno que la persona ya cerró. `prioridad`, de 0 a 100.
export function sugerenciaDeKettle({ pantalla, hoy, logs, sesiones = [], modelo = null, balance = null, sesionActiva = false, enDescarga = false, recordatorio = true, nombreDe = (id) => id, escribir = (h) => `${h.reps} × ${coma(h.kg)}` } = {}) {
  // En plena sesión no interrumpe.
  if (sesionActiva || !["rutina", "progreso", "rutinas", "perfil", "entrenador_ia"].includes(pantalla)) return null;
  const xs = [];
  const decir = (donde, s) => { if (pantalla === "entrenador_ia" || donde.includes(pantalla)) xs.push({ accion: null, pregunta: null, ...s }); };
  if (!modelo?.dayOrder?.length) {
    decir(["rutina", "rutinas"], { id: "sin-rutina", texto: "Todavía no tenés una rutina activa. Te armo una con cinco preguntas.", etiqueta: "Armar mi rutina", pregunta: "Armame una rutina", prioridad: 95 });
    return xs[0] || null;
  }
  const fechas = [...new Set([...Object.values(registrosPorEjercicio(logs)).flatMap((pd) => Object.keys(pd)), ...(sesiones || []).map((s) => s?.date).filter(Boolean)])].filter((d) => d <= hoy).sort();
  // Recién empieza: el recorrido guiado ya le habla.
  if (fechas.length < 3) return null;
  const b = balance || planeadoContraHecho({ logs, sesiones, modelo, hoy, enDescarga });
  const accionDe = (id) => b.pasos.find((p) => p.id === id) || null;
  const rara = marcaRara(logs, hoy);
  if (rara) {
    const dm = `${Number(rara.fecha.slice(8, 10))}/${Number(rara.fecha.slice(5, 7))}`, n = nombreDe(rara.id);
    decir(["rutina", "progreso"], { id: `rara:${rara.id}:${rara.fecha}:${rara.h.kg}`, texto: `El ${dm} anotaste ${escribir(rara.h)} en ${n} y tu mejor marca era ${escribir(rara.antes)}. ¿Se te fue un número?`, etiqueta: "Corregirla", pregunta: `Anoté mal ${n} el ${dm}: puse ${escribir(rara.h)}. Lo correcto era `, prioridad: 90 });
  }
  const sinIr = diasEntre(fechas[fechas.length - 1], hoy);
  if (sinIr >= 10 && sinIr <= 120) decir(["rutina"], { id: `vuelta:${fechas[fechas.length - 1]}`, texto: `Van ${sinIr} días sin entrenar. Hoy, los pesos de la última vez y sin buscar marcas.`, etiqueta: "Empezar", accion: { type: "iniciar_sesion" }, prioridad: 85 });
  else if (!enDescarga) {
    if (b.descarga) decir(["rutina", "progreso"], { id: `descarga:${fechas[fechas.length - 1].slice(0, 7)}:${b.bajan.length}`, texto: `Bajan ${b.bajan.length} ejercicios a la vez: ${b.bajan.slice(0, 2).map((x) => x.n).join(" y ")}, entre otros. Parece cansancio.`, etiqueta: "Hacer descarga esta semana", accion: accionDe(b.descarga).accion, prioridad: 80 });
    const d = b.dias[0];
    if (d && sinIr > 0) decir(["rutina"], { id: `dia:${d.dayKey}:${d.dias}`, texto: d.dias != null ? `Hace ${d.dias} días que no hacés ${d.dia}.` : `${d.dia} todavía no la hiciste.`, etiqueta: `Hacer ${d.dia} hoy`, accion: accionDe(d.paso)?.accion || null, prioridad: 70 });
    const s = b.saltados[0];
    if (s?.paso) decir(["rutina", "rutinas"], { id: `salteado:${s.id}:${s.dayKey}:${s.sin}`, texto: `${s.n} quedó sin hacer ${s.sin} de las últimas ${veces(s.de)} de ${s.dia}.`, etiqueta: accionDe(s.paso).accion.op === "mover" ? "Pasarlo al principio" : "Sumarlo hoy", accion: accionDe(s.paso).accion, prioridad: 60 });
    const x = !b.descarga && b.bajan.find((y) => y.paso);
    if (x) decir(["progreso"], { id: `baja:${x.id}:${x.ultima.fecha}`, texto: `${x.n} bajó ${coma(-x.pct)} %: ${x.ultima.conPeso ? "tu 1RM estimado pasó de" : "de"} ${x.antes} a ${x.ahora}.`, etiqueta: "Bajar 10 % y volver a subir", accion: accionDe(x.paso).accion, prioridad: 75 });
    const q = b.quietos.find((y) => y.paso);
    if (q) decir(["progreso", "rutinas"], { id: `quieto:${q.id}:${q.semanas}`, texto: `${q.n} lleva ${q.semanas} semanas sin superar ${escribir(q.mejor)}.`, etiqueta: accionDe(q.paso).accion.setsCount ? "Sumarle una serie" : "Cambiarle el rango", accion: accionDe(q.paso).accion, prioridad: 65 });
    if (!recordatorio && b.dias.reduce((n, y) => n + y.faltan, 0) >= 2) decir(["perfil"], { id: "recordatorio", texto: `En dos semanas faltaron ${b.dias.reduce((n, y) => n + y.faltan, 0)} días de los que tocaban. Te aviso los días que entrenás.`, etiqueta: "Prender el recordatorio", accion: { type: "config_notificaciones", reminderEnabled: true }, prioridad: 50 });
  }
  const mejor = b.sube[0];
  if (mejor && sinIr < 10) decir(["progreso"], { id: `sube:${mejor.id}:${mejor.ultima.fecha}`, texto: `${mejor.n} viene subiendo ${coma(mejor.pct)} %: ${mejor.ultima.conPeso ? "tu 1RM estimado pasó de" : "de"} ${mejor.antes} a ${mejor.ahora}.`, etiqueta: null, prioridad: 30 });
  // Lo demás que tenía para decir va en `otras` (los consejos del widget).
  const [primera, ...otras] = xs.sort((a, c) => c.prioridad - a.prioridad);
  return primera ? { ...primera, otras } : null;
}
