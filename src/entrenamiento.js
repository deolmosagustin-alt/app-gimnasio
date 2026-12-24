// Las cuentas de la lógica de entrenamiento, sin React: la doble progresión,
// la carga y las series de la descarga, y el aviso de que venís bajando.
// Salieron de App.jsx para probarlas con Vitest (src/entrenamiento.test.js).
// La crítica con la evidencia, en docs/critica-entrenamiento.md.
import { kgToDisplay, displayToKg, estimate1RM, localDateStr, prScore, todayStr } from "./utils";

// El rango de reps de una serie: "8-12" → [8, 12]; "5" → [5, 5].
export function rangoDeReps(repRange) {
  const m = String(repRange || "").match(/(\d+)\s*[-–]\s*(\d+)/);
  if (m) { const a = Number(m[1]), b = Number(m[2]); return a <= b ? [a, b] : [b, a]; }
  const n = parseInt(repRange, 10);
  return Number.isFinite(n) && n > 0 ? [n, n] : null;
}
// LA PROGRESIÓN DE UN ENTRENADOR (doble progresión): con el mismo peso, una
// rep más por vez hasta el tope del rango; ahí sube el peso un salto y las
// reps vuelven al piso del rango. Pedido: "que juegue más con la cantidad de
// reps y recién ahí suba el peso y baje las reps, como la que haría un
// entrenador personal". Todo en la unidad que se muestra; a peso corporal,
// sólo reps.
// Dos correcciones con la evidencia (docs/critica-entrenamiento.md):
//  · si la vez pasada llegaste al fallo (RPE 9,5 o más, que se anota con el
//    esfuerzo), hoy se repite en vez de sumar una rep: subir sobre una serie
//    al fallo suma fatiga y no más músculo (Robinson et al., 2024);
//  · si el salto es más del 10 % del peso (2,5 kg sobre 20 kg), antes de
//    saltar se suman hasta dos reps arriba del tope: el ACSM (2009) recomienda
//    subir la carga de a 2-10 %, menos en los músculos chicos, "cuando se
//    pueden hacer una o dos repeticiones más que las buscadas"; con un salto
//    grande, ir al piso del rango era casi imposible y la progresión se
//    trababa.
// A qué se redondea un peso al sumar saltos (22/12): a 0,25 kg si el salto es
// de discos en kilos; si viene de libras (5 lb son 2,268 kg), a gramos. A
// 0,25, el paso siguiente a 100 lb quedaba en 105,25: no se puede cargar.
export function redondearAlSalto(kg, salto) {
  const enCuartos = !(salto > 0) || Math.abs(salto * 4 - Math.round(salto * 4)) < 1e-6;
  return enCuartos ? Math.round(kg * 4) / 4 : Math.round(kg * 1000) / 1000;
}
// El rango con el que progresa una serie: el suyo o, si no tiene, uno corto y
// fijo desde las reps de partida.
export const rangoParaProgresar = (repRange, reps) => (rangoDeReps(repRange) ? repRange : `${Math.max(1, reps || 8)}-${Math.max(1, reps || 8) + 2}`);
export function siguientePaso(kg, reps, repRange, salto, { rpe = null } = {}) {
  const r = rangoDeReps(repRange);
  if (!r || !(reps > 0)) return null;
  const [piso, tope] = r;
  if (rpe != null && rpe >= 9.5 && reps <= tope) return { kg, reps, motivo: "fallo" };
  if (!(kg > 0)) return { kg: 0, reps: reps + 1, motivo: "rep" };
  if (reps >= tope) {
    // Sin salto (el objetivo "Mantener"), al tope se queda: volver al piso con
    // el mismo peso hacía un serrucho (10, 11, 12, 8, 9…).
    if (!(salto > 0)) return { kg, reps, motivo: "tope" };
    if (salto / kg > 0.1 && reps < tope + 2) return { kg, reps: reps + 1, motivo: "rep" };
    return { kg: redondearAlSalto(kg + salto, salto), reps: piso, motivo: "peso" };
  }
  return { kg, reps: reps + 1, motivo: "rep" };
}

// CADA LADO CON LO SUYO (23/12, pedido: 7 con uno y 5 con el otro, la próxima 7
// y 6). El que hizo menos suma una y el fuerte repite hasta que lo alcance; con
// los dos iguales, los dos suman. El peso sube cuando los DOS llegan al tope:
// `reps` es la del lado que hizo menos, así que la cuenta es la de siempre.
// `sube` dice qué lado suma, si es uno solo.
export function pasoPorLado(kg, lados, repRange, salto, { rpe = null } = {}) {
  const { i, d } = lados;
  const p = siguientePaso(kg, Math.min(i, d), repRange, salto, { rpe });
  if (!p) return null;
  if (p.motivo === "peso") return { ...p, lados: { i: p.reps, d: p.reps } };
  return { ...p, lados: { i: Math.max(i, p.reps), d: Math.max(d, p.reps) }, ...(p.motivo === "rep" && i !== d ? { sube: i < d ? "i" : "d" } : {}) };
}
// La meta de un plan, repartida en los dos lados. Con el mismo peso que la vez
// pasada, la misma regla: el débil suma una (sin pasarse de la meta) y el fuerte
// repite; ninguno recibe menos de lo que hizo. Con otro peso, la meta para los
// dos. null = la meta tal cual en los dos.
export function ladosDeMeta(meta, ultima) {
  const l = ultima?.lados;
  if (!(meta?.reps > 0) || !(l?.i > 0) || !(l?.d > 0) || Math.abs((meta.kg || 0) - (ultima.kg || 0)) > 0.01) return null;
  if (l.i === l.d) return l.i > meta.reps ? { lados: { i: l.i, d: l.d } } : null;
  const debil = Math.min(l.i, l.d);
  const nuevo = ultima.rpe >= 9.5 ? debil : Math.max(debil, Math.min(meta.reps, debil + 1));
  return { lados: { i: Math.max(l.i, nuevo), d: Math.max(l.d, nuevo) }, ...(nuevo > debil ? { sube: l.i < l.d ? "i" : "d" } : {}) };
}

// VOLVER DE UN PARÓN (23/12, pedido: "capaz que a las 3 bajar un 10
// directamente, porque no sé si vas a performar tanto"): desde las tres semanas
// sin hacer el ejercicio, la serie viene un 10 % más liviana, con plan o sin él.
export const DIAS_DE_PARON = 21;
const diasDe = (a, b) => Math.round((new Date(`${b}T12:00:00`) - new Date(`${a}T12:00:00`)) / 86400000);
// Todas las fechas en que hiciste el ejercicio antes de hoy: cualquier serie y
// cualquier día de la rutina, y también las de descarga (no es un parón).
export function fechasDelEjercicio(logs, id, hoy) {
  const fechas = new Set();
  for (let i = 0; i < MAX_SERIES; i++) (Array.isArray(logs?.[`${id}_${i}`]) ? logs[`${id}_${i}`] : []).forEach((h) => { if (h?.date && h.date < hoy) fechas.add(h.date); });
  return [...fechas].sort();
}
// ¿Hubo un parón desde la última vez de ESTA serie? Se mira el ejercicio entero
// (una serie que siempre salteás no es un parón) pero cada serie vuelve una vez:
// si el lunes volviste e hiciste dos, la tercera del jueves también vuelve.
export function huboParon(fechas, desde, hoy) {
  if (!desde) return false;
  const todas = [desde, ...(fechas || []).filter((f) => f > desde && f < hoy), hoy];
  return todas.some((f, i) => i > 0 && diasDe(todas[i - 1], f) >= DIAS_DE_PARON);
}
// Un 10 % menos de reps, al menos una menos y nunca menos de una.
export const menosReps = (reps) => Math.max(1, Math.min(reps - 1, Math.floor(reps * 0.9)));
// La marca con un 10 % menos: el peso hacia abajo, a lo que se puede cargar, y
// si el salto lo baja de más, las reps compensan. A peso corporal, o si no hay un
// peso más liviano que cargar, bajan las reps; en cardio, los minutos.
export function vueltaDeParon({ kg = 0, reps, lados = null, minutes = null }, salto) {
  if (minutes != null) return { minutes: Math.max(1, Math.round(minutes * 0.9)) };
  const s = salto > 0 ? salto : 2.5;
  const r = kg > 0 ? redondearConReps(kg * 0.9, reps, s, { hacia: "abajo" }) : null;
  if (!r || r.kg > kg - 0.01) return { kg: kg > 0 ? kg : 0, reps: menosReps(reps), ...(lados ? { lados: { i: menosReps(lados.i), d: menosReps(lados.d) } } : {}) };
  const dif = r.reps - reps;
  return { kg: redondearAlSalto(r.kg, s), reps: r.reps, ...(lados ? { lados: { i: Math.max(1, lados.i + dif), d: Math.max(1, lados.d + dif) } } : {}) };
}
// CON QUÉ VIENE ESCRITA UNA SERIE SIN PLAN, en la unidad que se muestra. La
// misma cuenta para Rutina y para Kettle. `ultima` es la de marcasDeLaSerie;
// null = tal cual la vez pasada.
export function propuestaDeSerie(ultima, { repRange = null, salto = 2.5, unit = "kg", fechas = [], hoy, adaptacion = false, porLado = false } = {}) {
  if (!ultima) return null;
  const vuelve = huboParon(fechas, ultima.date, hoy);
  if (ultima.minutes != null && !(ultima.reps > 0)) return vuelve ? { ...vueltaDeParon(ultima, salto), motivo: "vuelta" } : null;
  if (!(ultima.reps > 0)) return null;
  const kg = kgToDisplay(ultima.kg || 0, unit);
  const lados = porLado && ultima.lados?.i > 0 && ultima.lados?.d > 0 ? { i: ultima.lados.i, d: ultima.lados.d } : null;
  if (vuelve) return { ...vueltaDeParon({ kg, reps: ultima.reps, lados }, salto), motivo: "vuelta" };
  // Lo prestado de otra serie va tal cual: la progresión es de cada serie.
  if (ultima.deSerie) return null;
  if (adaptacion) return { kg, reps: ultima.reps, ...(lados ? { lados } : {}), motivo: "adaptacion" };
  const rpe = ultima.rpe ?? null;
  return lados ? pasoPorLado(kg, lados, repRange, salto, { rpe }) : siguientePaso(kg, ultima.reps, repRange, salto, { rpe });
}

// Cuántas series quedan en la descarga: la mitad (o un tercio, o un cuarto),
// nunca menos de una.
export const seriesDeDescarga = (n, divisor = 2) => Math.max(1, Math.ceil((n || 0) / Math.max(1, divisor || 2)));

// LA SERIE DE LA DESCARGA (16/11, pedido: "mantené el peso alto, recortá sólo
// el volumen y el esfuerzo": con el 75 % del peso, a la vuelta se sentía
// débil). Casi todo el peso (90 % de fábrica, hasta 100 %), la mitad de las
// series (seriesDeDescarga) y menos reps, para cortar a 3 o 4 del fallo. La
// evidencia: en el consenso Delphi de Bell et al. (2023) hubo acuerdo en que
// "la intensidad puede quedar igual durante la descarga, pero sólo si baja el
// volumen" (95 %) y en que se puede bajar el volumen con menos series y menos
// reps (100 %); su guía práctica (Bell et al., 2024) propone bajar el %RM un
// 10 % o sacar reps con la misma carga.
// El peso se redondea a lo que se puede cargar (el salto del ejercicio) y
// nunca pasa del de siempre. En cardio, menos minutos (a lo sumo el 75 %).
export const repsDeDescarga = (reps) => Math.max(1, reps - Math.min(4, Math.max(1, Math.round(reps * 0.35))));
export function cargaDeDescarga(base, { pct = 0.9, salto = 2.5, unit = "kg", cardio = false } = {}) {
  if (!base) return null;
  if (cardio) return { minutes: Math.max(1, Math.round((base.minutes || 0) * Math.min(pct, 0.75))) };
  const reps = base.reps || 0;
  if (!(reps > 0)) return null;
  const menos = repsDeDescarga(reps);
  if (!(base.kg > 0)) return { reps: menos, kg: 0, kgVista: 0 };
  const paso = salto > 0 ? salto : unit === "lbs" ? 5 : 2.5;
  const original = kgToDisplay(base.kg, unit);
  const objetivo = original * pct;
  // Al más cercano y, en un empate, al más liviano: es una descarga.
  let vista = Math.round(objetivo / paso - 1e-6) * paso;
  if (vista > original) vista = Math.floor(original / paso + 1e-6) * paso;
  if (vista <= 0) vista = original;
  vista = Math.round(vista * 100) / 100;
  return { reps: menos, kg: Math.abs(vista - original) < 0.005 ? base.kg : displayToKg(vista, unit), kgVista: vista };
}
// LA SEMANA DE ADAPTACIÓN, la primera después de una descarga: los pesos de
// siempre con tres cuartos de las series (4 → 3, 3 → 2) y sin sumar reps, a
// unas 2 del fallo; el volumen entero vuelve la semana siguiente. En el
// consenso de Bell et al. (2023), "la intensidad puede ser más baja en la
// primera semana de un mesociclo nuevo" (84 %).
export const seriesDeAdaptacion = (n) => ((n || 0) <= 2 ? Math.max(1, n || 0) : Math.max(2, Math.round(n * 0.75)));
// ¿VENÍS BAJANDO? Para ofrecer adelantar la descarga. La descarga puede ser
// planeada y también autorregulada (consenso Delphi de Bell et al., 2023), y
// los atletas la adelantan cuando se estancan o les duelen las articulaciones
// (encuesta de Rogerson et al., 2024). Cuenta los ejercicios cuyas dos
// últimas sesiones quedaron, las dos, un 5 % o más abajo de su mejor serie de
// las cuatro semanas anteriores (en 1RM estimado), sin haber subido el peso:
// el salto de la doble progresión (12 × 80 → 8 × 82,5) baja el 1RM estimado
// a propósito y no cuenta. La última, de las dos últimas semanas.
// Lo ya calculado de cada historia: guardar una serie cambia una sola lista, y
// repasar las de toda la rutina en cada guardado era tiempo del toque.
const MEJORES = new WeakMap();
function mejoresPorFecha(lista) {
  if (!Array.isArray(lista)) return [];
  let out = MEJORES.get(lista);
  if (!out) {
    out = lista.filter((h) => h?.date && !h.deload && h.kg > 0 && h.reps > 0).map((h) => ({ date: h.date, p: estimate1RM(h.kg, h.reps), kg: h.kg }));
    MEJORES.set(lista, out);
  }
  return out;
}
export function ejerciciosEnBaja(logs, routine, hoy = todayStr()) {
  const lista = [];
  const vistos = new Set();
  const haceDias = (fecha, dias) => localDateStr(new Date(new Date(`${fecha}T12:00:00`).getTime() - dias * 86400000));
  Object.values(routine || {}).forEach((d) => (d?.exercises || []).forEach((ex) => {
    if (!ex?.id || ex.cardio || vistos.has(ex.id)) return;
    vistos.add(ex.id);
    const porFecha = {};
    (ex.sets || []).forEach((_, i) => mejoresPorFecha(logs?.[`${ex.id}_${i}`]).forEach((h) => {
      if (h.date < hoy && (!porFecha[h.date] || h.p > porFecha[h.date].p)) porFecha[h.date] = h;
    }));
    const fechas = Object.keys(porFecha).sort();
    if (fechas.length < 4) return;
    const ultima = fechas[fechas.length - 1], anteultima = fechas[fechas.length - 2];
    if (ultima < haceDias(hoy, 14)) return;
    const desde = haceDias(anteultima, 28); // una sola vez: armar la fecha por cada sesión era casi todo el costo
    const previas = fechas.slice(0, -2).filter((f) => f >= desde);
    if (!previas.length) return;
    const mejor = previas.reduce((a, f) => (porFecha[f].p > a.p ? porFecha[f] : a), { p: 0, kg: 0 });
    const abajo = (f) => porFecha[f].p <= mejor.p * 0.95 && porFecha[f].kg <= mejor.kg + 0.01;
    if (abajo(ultima) && abajo(anteultima)) lista.push(ex.name);
  }));
  return lista;
}

// EL PLAN DE UN ENTRENADOR, SEMANA POR SEMANA (04/11, pedido: "planificaciones
// coherentes, nada de saltos muy bruscos"). Desde lo último que hiciste en
// esa serie (`base`, en la unidad que se ve), cada semana repite o da UN
// paso de la doble progresión (siguientePaso). Cuándo da el paso depende de
// la experiencia: el principiante, todas las semanas; el intermedio, dos de
// cada tres (la tercera consolida); el avanzado, una de cada dos. Mantener no
// sube nada. La evidencia: el ACSM (2009) sube la carga de a 2-10 % cuando
// sobran una o dos reps, y la fuerza crece del orden de 1,5 a 2,6 % por
// semana (metaanálisis de frecuencia, Stronger by Science); una rep más ronda
// un 3 % de 1RM estimado, así que nunca hay más de un paso por semana.
export const CADENCIAS = { principiante: [true], intermedio: [true, true, false], avanzado: [true, false], mantenimiento: [false] };
export function planDeEntrenador(base, { repRange, salto = 2.5, desde = 1, semanas = 4, cadencia = "intermedio" } = {}) {
  if (!base || !(base.reps > 0)) return [];
  const patron = CADENCIAS[cadencia] || CADENCIAS.intermedio;
  const out = [];
  let actual = { kg: base.kg || 0, reps: base.reps };
  // Sin rango en la serie, uno corto alrededor de la base, FIJO (21/12): se
  // recalculaba cada semana desde las reps de esa semana, así que las reps
  // subían para siempre y el peso nunca.
  const rango = rangoParaProgresar(repRange, base.reps);
  for (let k = 0; k < Math.max(1, semanas); k++) {
    if (patron[k % patron.length]) {
      const p = siguientePaso(actual.kg, actual.reps, rango, salto);
      if (p) actual = { kg: p.kg, reps: p.reps };
    }
    out.push({ week: desde + k, kg: actual.kg, reps: actual.reps });
  }
  return out;
}

// REDONDEAR CON COHERENCIA (05/11, pedido: "que en los redondeos haya
// coherencia; capaz bajar una rep si se redondea para arriba o al revés,
// meterle mucho a eso"). Cuando un peso calculado (un porcentaje, la
// descarga, una aproximación) se redondea a lo que se puede cargar, las reps
// se ajustan para que el esfuerzo sea el mismo: se busca la cantidad de reps
// que, con el peso redondeado, da el mismo 1RM estimado (Epley) que el peso
// exacto con las reps pensadas. Nunca cambia más de dos reps ni baja de una,
// y si la diferencia es chica no toca nada.
export function equilibrarReps(objetivo, redondeado, reps, { maxCambio = 2, soloBajar = false } = {}) {
  if (!(objetivo > 0) || !(redondeado > 0) || !(reps > 0)) return reps;
  const rm = objetivo * (1 + reps / 30);
  const exactas = 30 * (rm / redondeado - 1);
  let nuevas = Math.round(exactas);
  // Si el peso quedó más pesado, alcanza media rep de diferencia para bajar
  // una (no pasarse); si quedó más liviano, sube sólo con una rep entera.
  const dif = exactas - reps;
  if (dif > -0.5 && dif < 1) return reps;
  nuevas = Math.max(reps - maxCambio, Math.min(reps + maxCambio, nuevas));
  if (soloBajar) nuevas = Math.min(nuevas, reps);
  return Math.max(1, nuevas);
}
// Redondear un peso al salto del ejercicio, y las reps con él.
export function redondearConReps(kg, reps, salto = 2.5, { hacia = "cerca", soloBajar = false } = {}) {
  if (!(kg > 0) || !(salto > 0)) return { kg, reps };
  // El margen va hacia el lado contrario al redondeo: con el mismo margen
  // para todos, un múltiplo justo (45 kg de a 2,5) bajaba otro salto.
  // Y de 0,005 saltos (22/12): en libras los kilos guardados traen gramos de
  // más o de menos, y el 90 % de 100 lb bajaba a 85 en vez de 90.
  const x = kg / salto;
  let r = (hacia === "abajo" ? Math.floor(x + 0.005) : hacia === "arriba" ? Math.ceil(x - 0.005) : Math.round(x - 1e-9)) * salto;
  if (r <= 0) r = salto;
  r = Math.round(r * 100) / 100;
  return { kg: r, reps: equilibrarReps(kg, r, reps, { soloBajar }) };
}

// EL RESUMEN DEL CICLO (12/11, pedido: "que al final de cada ciclo te muestre
// en comparación todos los ejercicios, con las mejores marcas antes de
// empezar y con los récords nuevos"). Por ejercicio (todas sus series
// juntas, sin las de descarga): la mejor serie de antes del ciclo y la mejor
// del ciclo, por 1RM estimado (a peso corporal, por reps). `desde` y `hasta`
// son fechas AAAA-MM-DD; `hasta` no entra.
export function resumenDeCiclo(logs, desde, hasta) {
  const porEjercicio = {};
  const puntaje = (h) => (h.kg > 0 ? estimate1RM(h.kg, h.reps) : h.reps || 0);
  Object.entries(logs || {}).forEach(([clave, historial]) => {
    if (!Array.isArray(historial)) return;
    const id = clave.replace(/_\d+$/, "");
    historial.forEach((h) => {
      if (!h?.date || h.deload || !(h.reps > 0) || h.minutes != null || h.date >= hasta) return;
      const e = porEjercicio[id] || (porEjercicio[id] = { id, series: 0, peso: {}, corporal: {} });
      if (h.date >= desde) e.series++;
      // Los kilos se comparan con kilos y las reps con reps: unas dominadas
      // con lastre no tienen nada que ver con las de a peso corporal.
      const modo = h.kg > 0 ? e.peso : e.corporal, cuando = h.date < desde ? "antes" : "ahora";
      if (!modo[cuando] || puntaje(h) > puntaje(modo[cuando])) modo[cuando] = h;
    });
  });
  const filas = Object.values(porEjercicio).filter((e) => e.series).map((e) => {
    // El modo que tiene las dos puntas; si no hay, el de este ciclo.
    const modo = [e.peso, e.corporal].find((m) => m.antes && m.ahora) || (e.peso.ahora ? e.peso : e.corporal);
    const { antes, ahora } = modo, corporal = modo === e.corporal;
    const a = antes ? puntaje(antes) : 0, b = puntaje(ahora);
    return {
      id: e.id, series: e.series, corporal,
      antes: antes ? { kg: antes.kg || 0, reps: antes.reps, rm: corporal ? null : Math.round(a * 10) / 10 } : null,
      ahora: { kg: ahora.kg || 0, reps: ahora.reps, rm: corporal ? null : Math.round(b * 10) / 10, date: ahora.date },
      esRecord: !!antes && b > a + 1e-6,
      nuevo: !antes,
      cambio: antes && a > 0 ? Math.round(((b - a) / a) * 1000) / 10 : null,
    };
  }).sort((x, y) => (y.esRecord - x.esRecord) || ((y.cambio ?? -999) - (x.cambio ?? -999)));
  return { filas, records: filas.filter((f) => f.esRecord).length, nuevos: filas.filter((f) => f.nuevo).length };
}

// DE QUÉ DÍA ES UNA SERIE (23/11): un ejercicio que está en dos días de la
// rutina lleva marcas aparte en cada uno (ver useLogsDelDia en App.jsx). Las
// series nuevas anotan `dia`; las de antes se ubican por las sesiones
// (`fechasPorDia`: { día: Set de fechas }), y las que no se pueden ubicar
// cuentan para los dos días.
export function esDelDia(h, dia, fechasPorDia) {
  if (!h) return false;
  if (h.dia) return h.dia === dia;
  if (fechasPorDia?.[dia]?.has(h.date)) return true;
  for (const k in fechasPorDia || {}) if (k !== dia && fechasPorDia[k].has(h.date)) return false;
  return true;
}
// UN EJERCICIO, CADA DÍA QUE ESTÁ (22/12): la rutina resuelta tiene una copia
// por día, con sus series y su plan. `repetido` dice si está en más de uno: ahí
// se planifica y se mide por día, como las marcas. `pk` la identifica (el
// mismo ejercicio dos veces en un día es una sola: comparte marcas y plan).
export function copiasDeRutina(model) {
  const copias = [], veces = {}, vistas = new Set();
  (model?.dayOrder || []).forEach((dayKey) => (model.days?.[dayKey]?.exercises || []).forEach((ex) => {
    const pk = `${dayKey}|${ex.id}`;
    if (vistas.has(pk)) return;
    vistas.add(pk);
    veces[ex.id] = (veces[ex.id] || 0) + 1;
    copias.push({ ...ex, dayKey, pk });
  }));
  return copias.map((c) => ({ ...c, repetido: veces[c.id] > 1 }));
}
// Qué fechas entrenaste cada día de la rutina (para esDelDia).
export function fechasDeSesiones(sesiones) {
  const m = {};
  (Array.isArray(sesiones) ? sesiones : []).forEach((x) => { if (x?.dayKey && x?.date) (m[x.dayKey] || (m[x.dayKey] = new Set())).add(String(x.date).slice(0, 10)); });
  return m;
}
// Los registros como los ve un día de la rutina: sólo sus marcas en ese
// ejercicio. Sin `dia` (está en un solo día), los de siempre.
export function logsDelDia(logs, id, series, dia, fechasPorDia) {
  if (!dia || !id) return logs;
  const v = { ...logs };
  for (let i = 0; i < series; i++) {
    const k = `${id}_${i}`;
    if (Array.isArray(logs?.[k])) v[k] = logs[k].filter((h) => esDelDia(h, dia, fechasPorDia));
  }
  return v;
}
// Marcar una serie de descarga (o desmarcarla, con `entrada` en null). Pisa sólo
// la de hoy: hasta el 24/12 borraba también las de otros días de la semana, y
// con un ejercicio en dos días se perdía la que ya habías hecho.
export function conSerieDeDescarga(historia, entrada, hoy, dia = null) {
  const quedan = (Array.isArray(historia) ? historia : []).filter((h) => !(h?.deload && h.date === hoy));
  return entrada ? [...quedan, { ...entrada, date: hoy, deload: true, ...(dia ? { dia } : {}) }] : quedan;
}
// La historia de una serie para esa copia: la de su día si está en dos.
export function historiaDeCopia(logs, copia, i, fechasPorDia) {
  const h = logs?.[`${copia.id}_${i}`];
  if (!Array.isArray(h)) return [];
  return copia.repetido ? h.filter((x) => esDelDia(x, copia.dayKey, fechasPorDia)) : h;
}
// Lo último de esa serie (sin descargas ni cardio): lo de su día o, si ese día
// todavía no la hizo, lo del ejercicio entero (como marcasDeLaSerie).
export function ultimaDeCopia(logs, copia, i, fechasPorDia) {
  const ultima = (lista) => lista.filter((h) => h?.date && !h.deload && h.reps > 0 && h.kg != null).reduce((a, b) => (!a || b.date > a.date ? b : a), null);
  return ultima(historiaDeCopia(logs, copia, i, fechasPorDia)) || ultima(Array.isArray(logs?.[`${copia.id}_${i}`]) ? logs[`${copia.id}_${i}`] : []);
}
// Los del catálogo que se hacen a peso corporal: sólo para cuando todavía no
// hay marcas (con marcas, manda lo que anotaste: 0 kg es a peso corporal).
export const suenaAPesoCorporal = (nombre) => /^(flexiones|dominadas|fondos|abdominales|plancha|crunch|supermans|remo invertido|rueda abdominal|dragon flag|burpees|elevación de (piernas|rodillas)|curl femoral nórdico|sentadilla (sissy|pistol))/i.test(nombre || "")
  && !/lastre|máquina|polea|mancuerna|barra|disco|asistid|con remo/i.test(nombre);
// LA VEZ PASADA DE UNA SERIE (21/12, "las marcas son sagradas"): lo último
// anotado antes de hoy, sin las series de descarga (livianas a propósito).
export function ultimaVezDe(historia, hoy) {
  let mejor = null;
  for (const h of historia || []) {
    if (!h?.date || h.date >= hoy || h.deload) continue;
    if (!(h.reps > 0) && !(h.minutes > 0)) continue;
    if (!mejor || h.date > mejor.date) mejor = h;
  }
  return mejor;
}
// De dónde salen las marcas de una serie: las de ESTE día; si este día no la
// tiene (el ejercicio está en dos días y es la primera vez en éste), las del
// ejercicio entero (`logsGenerales`). Antes de hoy y sin descargas: un día con
// sólo descargas también toma las del ejercicio entero (22/12).
export function historiaDeSerie(logs, logsGenerales, id, i, hoy) {
  const util = (fuente) => {
    const h = fuente?.[`${id}_${i}`];
    return Array.isArray(h) ? h.filter((x) => x?.date && x.date < hoy && !x.deload && (x.reps > 0 || x.minutes > 0)) : [];
  };
  const propia = util(logs);
  return propia.length || !logsGenerales ? propia : util(logsGenerales);
}
// Una serie nueva (sumaste una cuarta) o que siempre salteaste: la más cercana
// que tenga algo, primero las de arriba y después las de abajo.
const MAX_SERIES = 20;
function deLaMasCercana(i, buscar) {
  for (let j = i - 1; j >= 0; j--) { const m = buscar(j); if (m) return { ...m, deSerie: j + 1 }; }
  for (let j = i + 1; j < MAX_SERIES; j++) { const m = buscar(j); if (m) return { ...m, deSerie: j + 1 }; }
  return null;
}
// Con qué se escribe la serie y qué dice "antes": la última vez (ver
// historiaDeSerie) y, si esta serie no tiene ninguna, la de la más cercana,
// marcada con `deSerie`. Antes, en esos casos, la serie salía vacía y decía
// "primera vez" aunque el ejercicio tuviera meses de historia.
export function marcasDeLaSerie(logs, logsGenerales, id, i, hoy) {
  const de = (j) => ultimaVezDe(historiaDeSerie(logs, logsGenerales, id, j, hoy), hoy);
  return de(i) || deLaMasCercana(i, de);
}
// EL RÉCORD DE UNA SERIE, en un solo lugar (22/12): lo leen la copa de la serie
// y el aviso del descanso. Uno corregido a mano manda siempre; si no, el mejor
// por 1RM estimado entre la historia, el de fábrica (`pr`) y uno viejo guardado
// aparte. En cardio, la sesión más larga.
export function recordDeSerie(logs, logsGenerales, id, i, hoy, pr = null) {
  const aparte = logs?.[`${id}_${i}_pr_override`];
  if (aparte?.manual) return aparte;
  const valor = (m) => (m?.minutes > 0 ? m.minutes : prScore(m?.kg, m?.reps));
  const historia = historiaDeSerie(logs, logsGenerales, id, i, hoy);
  // En cardio lo guardado aparte lo escribía la app sola y quedaba pegado al
  // corregir una sesión mal anotada: vale sólo si no hay historia.
  const candidatos = [pr, ...historia, aparte?.minutes != null && historia.length ? null : aparte].filter((m) => valor(m) > 0);
  return candidatos.reduce((a, b) => (!a || valor(b) > valor(a) ? b : a), null);
}
// El récord para mostrar en una serie sin historia: el de la más cercana. No
// cuenta para la campana ni se corrige desde acá: es de otra serie.
export const recordPrestado = (logs, logsGenerales, id, i, hoy) => deLaMasCercana(i, (j) => recordDeSerie(logs, logsGenerales, id, j, hoy));
// LO ESCRITO, EN KILOS (22/12): en libras se muestra a 0,25 lb, así que un peso
// guardado en kilos no vuelve igual (57,5 kg se lee 126,75 lb y volvía como
// 57,493): hacer exactamente la meta no la cumplía en 35 de 73 pesos, y repetir
// una marca sonaba como récord en 26. Si lo escrito es lo que se lee de una
// marca o de la meta, es ese peso.
export function kgDeLoEscrito(valor, unit, marcas = []) {
  const iguales = marcas.filter((m) => m?.kg > 0 && kgToDisplay(m.kg, unit) === valor).map((m) => m.kg);
  return iguales.length ? Math.max(...iguales) : displayToKg(valor, unit);
}
// Una marca escrita corta: "8 × 80", "7/5 × 22,5" a un lado, "12 reps" a peso
// corporal, "25 min" en cardio. `peso` convierte los kilos a la unidad de la app.
export function textoDeMarca(m, peso = (k) => k) {
  if (!m) return "";
  if (m.minutes != null && !(m.reps > 0)) return `${m.minutes} min`;
  const reps = m.lados?.i > 0 && m.lados?.d > 0 ? `${m.lados.i}/${m.lados.d}` : `${m.reps}`;
  const kg = Number(m.kg) || 0;
  if (kg <= 0) return `${reps} reps`;
  return `${reps} × ${String(Math.round(peso(kg) * 100) / 100).replace(".", ",")}`;
}
export const porFecha = (a, b) => ((a?.date || "") < (b?.date || "") ? -1 : (a?.date || "") > (b?.date || "") ? 1 : 0);

// LOS DOS PUNTAJES DE LA SEMANA (26/11, pedido: "que en el resumen semanal te
// puntúe por un lado en asistencia y cumplimiento de la rutina y por otro en
// si estás en tu mejor versión en kg, siendo un 10 si estás en tu mejor
// versión"). Del 0 al 10, con un decimal.
const unDecimal = (x) => Math.round(x * 10) / 10;
// Asistencia y cumplimiento: los días que fuiste contra los que tu cronograma
// pide (60 %) y cuánto completaste de cada día (40 %). Ir más días de los
// planeados no suma más de 10.
export function puntajeAsistencia({ planeados = 0, sesiones = [] } = {}) {
  const porDia = new Map();
  sesiones.forEach((x) => {
    if (!x?.date) return;
    const pct = x.completionPct == null ? 100 : Math.max(0, Math.min(100, x.completionPct));
    porDia.set(x.date, Math.max(porDia.get(x.date) ?? 0, pct));
  });
  const dias = porDia.size;
  const meta = planeados > 0 ? planeados : Math.max(dias, 1);
  if (!dias) return { puntaje: 0, dias: 0, planeados: meta, cumplimiento: 0 };
  const asistencia = Math.min(1, dias / meta);
  const cumplimiento = [...porDia.values()].reduce((t, p) => t + p, 0) / dias / 100;
  return { puntaje: unDecimal(10 * (0.6 * asistencia + 0.4 * cumplimiento)), dias, planeados: meta, cumplimiento: Math.round(cumplimiento * 100) };
}
// Tu mejor versión: en cada ejercicio que hiciste en la semana, tu mejor serie
// de la semana (1RM estimado; a peso corporal, las reps) contra tu mejor serie
// de siempre hasta esa semana. Estar en tu mejor marca es 10; cada 1 % por
// debajo resta medio punto (al 10 % por debajo, un 5). El puntaje es el
// promedio de los ejercicios. `ids` dice el ejercicio de cada clave de logs.
export function puntajeMejorVersion(logs, desde, hasta) {
  const valor = (h) => (h.kg > 0 ? estimate1RM(h.kg, h.reps) : h.reps || 0);
  const ej = {};
  Object.entries(logs || {}).forEach(([clave, historial]) => {
    if (!Array.isArray(historial) || clave.endsWith("_pr_override")) return;
    const id = clave.replace(/_\d+$/, "");
    historial.forEach((h) => {
      if (!h?.date || h.deload || !(h.reps > 0) || h.minutes != null || h.date > hasta) return;
      const e = ej[id] || (ej[id] = { semana: 0, siempre: 0 });
      const v = valor(h);
      if (v > e.siempre) e.siempre = v;
      if (h.date >= desde && v > e.semana) e.semana = v;
    });
  });
  const filas = Object.entries(ej).filter(([, e]) => e.semana > 0 && e.siempre > 0).map(([id, e]) => {
    const ratio = Math.min(1, e.semana / e.siempre);
    return { id, ratio, puntaje: Math.max(0, Math.min(10, 10 - (1 - ratio) * 50)) };
  });
  if (!filas.length) return { puntaje: null, ejercicios: 0, enSuMejor: 0, filas: [] };
  return {
    puntaje: unDecimal(filas.reduce((t, f) => t + f.puntaje, 0) / filas.length),
    ejercicios: filas.length,
    enSuMejor: filas.filter((f) => f.ratio >= 0.999).length,
    filas: filas.sort((a, b) => a.ratio - b.ratio),
  };
}
// LAS OTRAS DOS NOTAS DE LA SEMANA (01/12, pedido: "en el de la semana
// jugaría más con las puntuaciones"). Carga de trabajo: lo que levantaste
// contra tu promedio de las semanas anteriores con entrenamiento (hacen falta
// dos); llegar al promedio es 10 y cada 10 % por debajo resta un punto.
export function puntajeCarga(volumen = 0, previos = []) {
  const con = previos.filter((v) => v > 0);
  if (con.length < 2) return { puntaje: null, promedio: 0, pct: null };
  const promedio = con.reduce((t, v) => t + v, 0) / con.length;
  const ratio = promedio > 0 ? volumen / promedio : 0;
  return { puntaje: unDecimal(Math.max(0, Math.min(10, 10 * ratio))), promedio: Math.round(promedio), pct: Math.round((ratio - 1) * 100) };
}
// Constancia: las semanas seguidas con entrenamiento, contando ésta. Cuatro
// seguidas o más es 10 (2,5 por semana).
export function puntajeConstancia(semanas = 0) {
  return { puntaje: unDecimal(Math.max(0, Math.min(10, semanas * 2.5))), semanas };
}
// La nota de la semana: el promedio de las notas que se pudieron calcular, y
// cuál es la más baja (para decir cómo subirla).
export function notaDeLaSemana(notas = {}) {
  const hay = Object.entries(notas).filter(([, v]) => typeof v === "number");
  if (!hay.length) return { nota: null, masBaja: null };
  const nota = unDecimal(hay.reduce((t, [, v]) => t + v, 0) / hay.length);
  const [masBaja, valor] = hay.reduce((m, x) => (x[1] < m[1] ? x : m), hay[0]);
  return { nota, masBaja: valor < 9.5 ? masBaja : null };
}
// LA FECHA DE "TU AÑO" (el Wrapped): la misma época que el de Spotify, que sale
// el primer miércoles desde el 29 de noviembre (2022: 30/11, 2023: 29/11,
// 2024: 4/12, 2025: 3/12).
export function fechaDelAnio(anio) {
  const d = new Date(anio, 10, 29, 12);
  while (d.getDay() !== 3) d.setDate(d.getDate() + 1);
  return localDateStr(d);
}

// LAS NOTAS DEL AÑO (18/12, la carta de Tu año; pedido: "el paquete como del
// FIFA, meterlo en el resumen anual"). Las mismas cuatro de la semana, medidas
// en el año:
// - Asistencia: las semanas con al menos una sesión, desde tu primera sesión
//   del año hasta el final (o hasta `hasta`); el 90 % de las semanas es 10.
// - Rendimiento: de los ejercicios que hiciste en el año y tenían marca de
//   antes (la de tus primeras seis semanas del año cuenta como "antes"), qué
//   parte terminó arriba de esa marca.
// - Carga: el promedio de volumen de tus últimos meses contra el de los
//   primeros (meses de calendario); mantener es 9 y un 10 % más, 10.
// - Constancia: tu mejor racha de semanas seguidas; doce seguidas es 10 (o
//   todas las que tuviste, si empezaste hace menos de doce, con un piso de 4).
// Con pocos datos (menos de 4 semanas, 3 ejercicios o 4 meses), esa nota no va.
// `filas` sale de resumenDeCiclo(logs, primera + 42 días, fin del año).
export function notasDelAnio({ fechas = [], hasta, volumenPorMes = [], filas = [], racha = 0 } = {}) {
  const lunes = (iso) => { const d = new Date(`${iso}T12:00:00`); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return localDateStr(d); };
  const ordenadas = [...new Set(fechas)].filter(Boolean).sort();
  let asistencia = null, posiblesSemanas = 0;
  if (ordenadas.length && hasta) {
    const desde = new Date(`${lunes(ordenadas[0])}T12:00:00`);
    const fin = new Date(`${hasta}T12:00:00`);
    const posibles = Math.max(1, Math.floor((fin - desde) / (7 * 86400000)) + 1);
    const activas = new Set(ordenadas.map(lunes)).size;
    posiblesSemanas = posibles;
    if (posibles >= 4) asistencia = unDecimal(Math.min(10, (activas / posibles / 0.9) * 10));
  }
  const conAntes = filas.filter((f) => f.antes);
  const rendimiento = conAntes.length >= 3 ? unDecimal(10 * conAntes.filter((f) => f.esRecord).length / conAntes.length) : null;
  // Los meses de calendario desde el primero con entrenamiento hasta el último
  // (un mes parado cuenta como cero). Mantener es 9; un 10 % más, 10. El mes en
  // curso no cuenta (23/12): Tu año sale a principios de diciembre, y dos días
  // de diciembre contra meses enteros bajaban la nota un tercio.
  const primero = volumenPorMes.findIndex((v) => v > 0);
  let ultimo = volumenPorMes.length - 1 - [...volumenPorMes].reverse().findIndex((v) => v > 0);
  if (hasta) {
    const [a, m, d] = hasta.split("-").map(Number);
    if (d < new Date(a, m, 0).getDate()) ultimo = Math.min(ultimo, m - 2);
  }
  const meses = primero < 0 ? [] : volumenPorMes.slice(primero, ultimo + 1);
  let carga = null;
  if (meses.length >= 4) {
    const n = Math.min(3, Math.floor(meses.length / 2));
    const prom = (xs) => xs.reduce((t, v) => t + v, 0) / xs.length;
    const ratio = prom(meses.slice(-n)) / prom(meses.slice(0, n));
    carga = unDecimal(Math.max(0, Math.min(10, (10 * ratio) / 1.1)));
  }
  // Doce semanas seguidas es 10; quien empezó hace menos, contra las que tuvo.
  const meta = Math.max(4, Math.min(12, posiblesSemanas || 12));
  const constancia = ordenadas.length ? unDecimal(Math.max(0, Math.min(10, (racha / meta) * 10))) : null;
  const notas = { asistencia, mejor: rendimiento, carga, constancia };
  return { notas, cuantas: Object.values(notas).filter((v) => v != null).length, ...notaDeLaSemana(notas), subieron: conAntes.filter((f) => f.esRecord).length, ejercicios: conAntes.length };
}

// LA CAMPANA, SERIE POR SERIE (22/12, pedido: si la primera es récord con 100 × 5
// y la segunda tenía 100 × 2, hacer 100 × 3 en la segunda también suena). La
// mejor marca de ESA serie antes de hoy, sin descargas: en 1RM estimado y, a
// peso corporal, en reps (son dos cuentas: 12 dominadas no le ganan a 5 con 20 kg).
// `manual`: el récord corregido a mano, que manda sobre el historial.
export function mejorMarcaDeSerie(historia, hoy, manual = null) {
  let rm = 0, reps = 0;
  const lista = manual ? [manual] : (historia || []).filter((h) => h && !h.deload && h.date !== hoy);
  lista.forEach((h) => {
    if (!(h.reps > 0) || h.kg == null) return;
    if (h.kg > 0) rm = Math.max(rm, prScore(h.kg, h.reps));
    else reps = Math.max(reps, h.reps);
  });
  return { rm, reps };
}
// ¿Esta marca supera a esa? Sin marca previa del mismo tipo, no hay récord.
export function superaMarca(marca, mejor) {
  if (!marca || !(marca.reps > 0) || !(marca.kg >= 0)) return false;
  return marca.kg > 0 ? mejor.rm > 0 && prScore(marca.kg, marca.reps) > mejor.rm : mejor.reps > 0 && marca.reps > mejor.reps;
}
// ¿Suena al guardar? Una vez por serie: si lo ya guardado hoy era récord, corregirlo
// no la hace sonar de nuevo. En la semana de adaptación no suena.
export function suenaLaCampana({ marca, mejor, guardadaHoy = null, adaptacion = false }) {
  return !adaptacion && !marca?.deload && superaMarca(marca, mejor) && !superaMarca(guardadaHoy, mejor);
}

// LA IA, DE A POCO (pedido: "debería ser de 1 rep cada tanto o, una vez que
// superes el rango, subirle el peso muy de a poco"). Lo que propone la IA
// (Planificar con IA y el Entrenador IA) pasa por acá antes de aplicarse.
// Cada semana repite la anterior o da UN paso de la doble progresión: una rep
// más con el mismo peso o, al tope del rango, un salto y las reps al piso. La
// IA decide cuándo sube y cuándo consolida (si su semana es más pesada que la
// anterior, sube un paso; si no, repite); el tamaño del paso lo pone la app.
// Antes la IA armaba olas que subían y bajaban varios kilos por semana. La
// primera semana no pasa de un paso sobre lo que hiciste la última vez en esa
// serie (`base`) ni baja más de un 10 %. Pesos en una misma unidad, la que se
// muestra; "más pesada" es más kilos o, con los mismos, más reps.
export function deAPoco(metas, { base = null, repRange = null, salto = 2.5 } = {}) {
  const r = rangoDeReps(repRange);
  const s = salto > 0 ? salto : 2.5;
  const paso = (p) => siguientePaso(p.kg, p.reps, repRange, s) || { kg: p.kg, reps: p.reps + 1 };
  const redondo = (x) => redondearAlSalto(x, s);
  const igual = (a, b) => Math.abs(a - b) < 0.01;
  const out = [];
  let prev = null, prevIA = null;
  metas.forEach((m) => {
    let kg = m.kg, reps = m.reps;
    if (prev) {
      const sube = m.kg > prevIA.kg + 0.01 || (igual(m.kg, prevIA.kg) && m.reps > prevIA.reps);
      ({ kg, reps } = sube ? paso(prev) : prev);
    } else if (base) {
      // En saltos enteros desde lo que hiciste.
      kg = redondo(base.kg + Math.round((kg - base.kg) / s) * s);
      const tope = paso(base);
      const piso = Math.max(0, redondo(base.kg - s * Math.ceil((base.kg * 0.1) / s)));
      if (kg > tope.kg + 0.01) { kg = tope.kg; reps = tope.reps; }
      else if (igual(kg, tope.kg)) reps = Math.min(reps, tope.reps);
      else if (igual(kg, base.kg)) reps = Math.min(reps, base.reps);
      else {
        if (kg < piso) kg = piso;
        reps = Math.min(reps, r ? r[1] : base.reps + 1);
      }
    } else {
      // Sin historia, el primer peso de la IA a lo que se puede cargar con el
      // salto del ejercicio (21/12: 42 kg en una máquina de 2,5 quedaba 42).
      if (kg > 0) kg = Math.max(s, Math.round(kg / s) * s);
      if (r) reps = Math.min(Math.max(reps, r[0]), r[1]);
    }
    const sig = { ...m, kg: redondo(kg), reps };
    out.push(sig);
    prev = sig;
    prevIA = m;
  });
  return out;
}
// La serie que sigue en una sesión, para el widget: { ex, i } o null si no queda
// ninguna. `grupos`, los ejercicios del día (una superserie es un grupo y se hace
// por vueltas); `hecha(ex, i)`, si esa serie ya está anotada hoy. Primero lo que
// quedó a medias; si no, el que falta más abajo del último hecho, y después los de arriba.
export function serieQueSigue(grupos, hecha) {
  const gs = (grupos || []).map((g) => {
    const vueltas = Math.max(0, ...g.map((ex) => ex.sets?.length || 0));
    let falta = null, van = 0;
    for (let i = 0; i < vueltas; i++) for (const ex of g) {
      if (!ex.sets?.[i]) continue;
      if (hecha(ex, i)) van++;
      else if (!falta) falta = { ex, i };
    }
    return { falta, van };
  });
  const aMedias = gs.filter((g) => g.van && g.falta).pop();
  if (aMedias) return aMedias.falta;
  const ultimo = gs.reduce((u, g, k) => (g.van ? k : u), -1);
  return (gs.slice(ultimo + 1).find((g) => g.falta) || gs.find((g) => g.falta))?.falta || null;
}
