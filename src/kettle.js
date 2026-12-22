// LO QUE KETTLE SABE DE TU ENTRENAMIENTO (18/12/2026, pedido: "que esté
// conectada a la aplicación al máximo posible, que tenga todos los datos, que
// dé recomendaciones… que haga más análisis, que sea más rápida").
//
// Antes el chat mandaba los registros crudos de cada serie más un análisis
// largo, y como las instrucciones fijas ya pesaban 22 KB, el recorte para no
// pasar el tope soltaba el análisis entero y dejaba una sola marca por serie:
// Kettle contestaba casi a ciegas. Acá la app hace las cuentas y le manda las
// conclusiones en pocas líneas: por ejercicio, las últimas veces serie por
// serie, la mejor marca y su 1RM estimado semana por semana; por músculo, las
// series de las últimas cuatro semanas; la asistencia contra lo planeado; el
// esfuerzo y la recuperación; y las alertas ya detectadas, con números.
// Cuando hace falta más (una marca vieja, todo el historial de un ejercicio),
// Kettle lo pide con ###CONSULTA### y la app se lo contesta (consultaKettle).
//
// Sin React ni catálogo adentro: lo que depende de la app (el nombre de un
// ejercicio, su músculo, si se hace con dos mancuernas) llega como función.
// Pruebas: src/kettle.test.js.
import { estimate1RM, kgToDisplay, localDateStr } from "./utils";
import { leerBloque } from "./kettle-acciones.js";

const DIA_MS = 86400000;
const r1 = (n) => Math.round(n * 10) / 10;
const fecha = (d) => new Date(`${d}T12:00:00`);
const diasEntre = (a, b) => Math.round((fecha(b) - fecha(a)) / DIA_MS);
// El lunes de la semana de una fecha (AAAA-MM-DD).
export function lunesDe(d) {
  const f = fecha(d);
  f.setDate(f.getDate() - ((f.getDay() + 6) % 7));
  return localDateStr(f);
}
const sumarDias = (d, n) => { const f = fecha(d); f.setDate(f.getDate() + n); return localDateStr(f); };
const corta = (d) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;

const esFecha = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(fecha(d).getTime());
// Los pesos, en la unidad de la persona: en libras, la IA los convertía sola y
// 100 lb le llegaban como 45,4 kg (22/12).
const enUnidad = (unidad) => (kg) => r1(kgToDisplay(kg, unidad));

// Una serie escrita como en la app: "8x80", "12" (a peso corporal), "20min".
export function serieCorta(h, peso = r1) {
  if (!h) return "";
  if (h.minutes != null && !(h.reps > 0)) return `${r1(h.minutes)}min${h.km ? ` ${r1(h.km)}km` : ""}`;
  const reps = h.lados && h.lados.i != null && h.lados.d != null ? `${h.lados.i}/${h.lados.d}` : `${h.reps}`;
  return h.kg > 0 ? `${reps}x${peso(h.kg)}` : reps;
}

// Junta los registros por ejercicio y fecha: { exId: { fecha: [{ i, h }] } }.
function porEjercicioYFecha(logs) {
  const out = {};
  Object.entries(logs || {}).forEach(([key, val]) => {
    if (key.endsWith("_pr_override") || !Array.isArray(val)) return;
    const idx = key.lastIndexOf("_");
    if (idx < 0) return;
    const exId = key.slice(0, idx);
    const i = parseInt(key.slice(idx + 1), 10) || 0;
    val.forEach((h) => {
      const d = String(h?.date || "").slice(0, 10);
      if (!esFecha(d) || (!(h.reps > 0) && !(h.minutes > 0))) return;
      ((out[exId] ||= {})[d] ||= []).push({ i, h });
    });
  });
  return out;
}

const mejor1RMDe = (filas, factor) => filas.reduce((m, { h }) => (h.deload || !(h.kg > 0) || !(h.reps > 0) ? m : Math.max(m, estimate1RM(h.kg * factor, h.reps))), 0);
const mejorRepsDe = (filas) => filas.reduce((m, { h }) => (h.deload ? m : Math.max(m, h.reps || 0)), 0);

// El análisis compacto. `info(exId)` → { nombre, grupo } (grupo: la clave del
// músculo); `factor(exId)` → 2 si se hace con dos mancuernas; `planeadosPorSemana`:
// cuántos días tiene el cronograma; `sesiones`: trainingSessions; `diaDe(exId,
// fecha, registro)`: el nombre del día de la rutina, sólo para un ejercicio que
// está en más de uno (sin eso, sus dos días se leían como subas y bajas).
export function analisisParaKettle({ logs, sesiones = [], hoy, info = () => null, factor = () => 1, planeadosPorSemana = null, nombreGrupo = (g) => g, maxEjercicios = 18, unidad = "kg", diaDe = () => null, conTendencias = true } = {}) {
  const peso = enUnidad(unidad);
  const lunesHoy = lunesDe(hoy);
  const semanas = Array.from({ length: 8 }, (_, k) => sumarDias(lunesHoy, -7 * (7 - k))); // de la más vieja a esta
  const datos = porEjercicioYFecha(logs);
  const overrides = {};
  Object.entries(logs || {}).forEach(([k, v]) => {
    if (!k.endsWith("_pr_override") || !v?.kg || !v?.reps) return;
    const exId = k.replace(/_\d+_pr_override$/, "");
    const rm = estimate1RM(v.kg * factor(exId), v.reps);
    if (!overrides[exId] || rm > overrides[exId].rm) overrides[exId] = { rm, kg: v.kg, reps: v.reps };
  });

  const ejercicios = [];
  const seriesMusculo = {}; // grupo → [8 semanas]
  const ultimaMusculo = {};
  const alertas = [], generales = [];
  Object.entries(datos).forEach(([exId, porFecha]) => {
    const meta = info(exId) || {};
    const f = factor(exId) || 1;
    const fechas = Object.keys(porFecha).sort();
    if (!fechas.length) return;
    const grupo = meta.grupo || null;
    fechas.forEach((d) => {
      const filas = porFecha[d];
      if (grupo) {
        if (!ultimaMusculo[grupo] || d > ultimaMusculo[grupo]) ultimaMusculo[grupo] = d;
        const w = semanas.indexOf(lunesDe(d));
        if (w >= 0) { const arr = (seriesMusculo[grupo] ||= Array(8).fill(0)); arr[w] += filas.filter(({ h }) => !h.deload).length; }
      }
    });
    const cardio = fechas.every((d) => porFecha[d].every(({ h }) => !(h.kg > 0) && h.minutes != null));
    const pesoCorporal = !cardio && fechas.every((d) => porFecha[d].every(({ h }) => !(h.kg > 0)));
    const valor = (filas) => (pesoCorporal ? mejorRepsDe(filas) : mejor1RMDe(filas, f));
    // Las últimas tres veces, serie por serie.
    const ult = fechas.slice(-3).reverse().map((d) => {
      const filas = porFecha[d].slice().sort((a, b) => a.i - b.i);
      const rpes = filas.map(({ h }) => h.rpe).filter((x) => x != null);
      const desc = filas.some(({ h }) => h.deload) ? " descarga" : "";
      const dia = diaDe(exId, d, filas[0]?.h);
      return `${corta(d)}${dia ? ` (${dia})` : ""}: ${filas.map(({ h }) => serieCorta(h, peso)).join(", ")}${rpes.length ? ` @${r1(Math.max(...rpes))}` : ""}${desc}`;
    });
    const fila = { n: meta.nombre || exId, ...(grupo ? { m: nombreGrupo(grupo) } : {}), ult, veces: fechas.length, diasSinHacerlo: diasEntre(fechas[fechas.length - 1], hoy) };
    if (f === 2) fila.dosMancuernas = true;
    if (!cardio) {
      // La mejor marca (la corregida a mano manda si es mayor) y su fecha.
      let mejorD = null, mejorV = 0, mejorTxt = "";
      fechas.forEach((d) => {
        const v = valor(porFecha[d]);
        if (v > mejorV) {
          mejorV = v; mejorD = d;
          const top = porFecha[d].filter(({ h }) => !h.deload).reduce((b, x) => (!b || (pesoCorporal ? x.h.reps > b.h.reps : estimate1RM(x.h.kg, x.h.reps) > estimate1RM(b.h.kg, b.h.reps)) ? x : b), null);
          mejorTxt = top ? serieCorta(top.h, peso) : "";
        }
      });
      const ov = overrides[exId];
      if (!pesoCorporal && ov && ov.rm > mejorV) { fila.mejor = `${ov.reps}x${peso(ov.kg)} (corregida a mano)`; fila.e1rmMejor = peso(ov.rm); }
      else if (mejorD) { fila.mejor = `${mejorTxt} el ${corta(mejorD)}`; if (!pesoCorporal) fila.e1rmMejor = peso(mejorV); fila.semanasSinRecord = Math.floor(diasEntre(mejorD, hoy) / 7); }
      // El 1RM estimado (o las reps, a peso corporal) de cada una de las
      // últimas 8 semanas: null si no lo hizo esa semana.
      const porSemana = semanas.map((l) => {
        const v = fechas.filter((d) => lunesDe(d) === l).reduce((m, d) => Math.max(m, valor(porFecha[d])), 0);
        return v > 0 ? (pesoCorporal ? v : peso(v)) : null;
      });
      if (porSemana.some((v) => v != null)) fila[pesoCorporal ? "repsPorSemana8" : "e1rmPorSemana8"] = porSemana;
      // La tendencia: lo mejor de las últimas tres sesiones contra las tres de antes.
      const vals = fechas.map((d) => valor(porFecha[d])).filter((v) => v > 0);
      if (vals.length >= 4) {
        const rec = Math.max(...vals.slice(-3));
        const prev = Math.max(...vals.slice(-6, -3));
        const delta = prev > 0 ? ((rec - prev) / prev) * 100 : 0;
        fila.tendencia = delta > 2 ? `subiendo +${r1(delta)}%` : delta < -2 ? `bajando ${r1(delta)}%` : "estancado";
        if (conTendencias && fila.tendencia === "estancado" && fila.semanasSinRecord >= 4 && fila.diasSinHacerlo <= 21) alertas.push(`${fila.n}: ${fila.semanasSinRecord} semanas sin récord (estancado)`);
        if (conTendencias && delta < -5 && fila.diasSinHacerlo <= 21) alertas.push(`${fila.n}: bajó ${r1(-delta)}% en sus últimas sesiones`);
      }
    }
    ejercicios.push(fila);
  });
  ejercicios.sort((a, b) => a.diasSinHacerlo - b.diasSinHacerlo || b.veces - a.veces);

  // Por músculo: series de las últimas 4 semanas (de la más vieja a esta) y
  // hace cuántos días no lo entrena.
  const musculos = {}, olvidados = [];
  const porMusculo = (series, n) => `${series.join(", ")}${n != null ? ` (hace ${n} días)` : ""}`;
  Object.entries(seriesMusculo).forEach(([g, arr]) => {
    const ultimas = arr.slice(-4);
    if (!ultimas.some((x) => x > 0) && !(ultimaMusculo[g] && diasEntre(ultimaMusculo[g], hoy) <= 60)) return;
    musculos[nombreGrupo(g)] = porMusculo(ultimas, ultimaMusculo[g] ? diasEntre(ultimaMusculo[g], hoy) : null);
  });
  Object.entries(ultimaMusculo).forEach(([g, d]) => {
    const n = diasEntre(d, hoy);
    if (n >= 14 && n <= 90) olvidados.push({ g, n });
    if (!musculos[nombreGrupo(g)] && n <= 90) musculos[nombreGrupo(g)] = porMusculo([0, 0, 0, 0], n);
  });
  // Uno solo para todos los músculos (22/12): iba uno por cada uno y, después
  // de dos semanas sin ir, tapaban a los demás avisos.
  if (olvidados.length) {
    const enPie = Object.values(ultimaMusculo).filter((d) => diasEntre(d, hoy) < 14).length;
    olvidados.sort((a, b) => b.n - a.n);
    if (enPie) alertas.unshift(`Sin entrenar hace dos semanas o más: ${olvidados.map(({ g, n }) => `${nombreGrupo(g)} (${n} días)`).join(", ")}`);
    else generales.push(`Lleva ${olvidados[olvidados.length - 1].n} días sin entrenar nada: volver con lo de la última vez, sin sumar`);
  }

  // Asistencia: días entrenados por semana (las últimas 6) contra el cronograma.
  const dias = new Set();
  Object.values(datos).forEach((pf) => Object.keys(pf).forEach((d) => dias.add(d)));
  (sesiones || []).forEach((s) => { if (esFecha(String(s?.date || "").slice(0, 10))) dias.add(String(s.date).slice(0, 10)); });
  const porSemanaDias = semanas.slice(-6).map((l) => [...dias].filter((d) => lunesDe(d) === l).length);
  const asistencia = { diasPorSemana6: porSemanaDias, ...(planeadosPorSemana ? { planeadosPorSemana } : {}) };
  if (planeadosPorSemana) {
    // Desde la primera semana entera que entrenó (22/12: a quien recién empezaba
    // le contaba como faltadas las semanas de antes de usar la app).
    const primer = [...dias].sort()[0] || null;
    const cerradas = porSemanaDias.slice(0, -1).filter((_, k) => primer && semanas.slice(-6)[k] >= primer);
    const cumplidas = cerradas.filter((n) => n >= planeadosPorSemana).length;
    if (cerradas.length) asistencia.semanasCompletas = `${cumplidas} de ${cerradas.length}`;
    const faltas = cerradas.reduce((s, n) => s + Math.max(0, planeadosPorSemana - n), 0);
    if (cerradas.length >= 3 && cumplidas <= cerradas.length / 2) generales.push(`Asistencia: completó ${cumplidas} de ${cerradas.length} semanas (faltaron ${faltas} días)`);
  }

  // Esfuerzo y recuperación: RPE de las últimas dos semanas contra las dos de
  // antes, sesiones y su duración, la última descarga.
  const rpes = (desde, hasta) => {
    const xs = [];
    Object.values(datos).forEach((pf) => Object.entries(pf).forEach(([d, filas]) => { if (d >= desde && d <= hasta) filas.forEach(({ h }) => { if (h.rpe != null && !h.deload) xs.push(Number(h.rpe)); }); }));
    return xs.length >= 2 ? r1(xs.reduce((a, b) => a + b, 0) / xs.length) : null;
  };
  const recuperacion = {};
  const rpeAhora = rpes(sumarDias(hoy, -13), hoy), rpeAntes = rpes(sumarDias(hoy, -27), sumarDias(hoy, -14));
  if (rpeAhora != null) recuperacion.rpe2sem = rpeAhora;
  if (rpeAntes != null) recuperacion.rpe2semAntes = rpeAntes;
  if (rpeAhora != null && rpeAntes != null && rpeAhora - rpeAntes >= 0.8) generales.push(`Esfuerzo: el RPE promedio subió de ${rpeAntes} a ${rpeAhora}`);
  recuperacion.diasEntrenados7 = [...dias].filter((d) => d <= hoy && diasEntre(d, hoy) < 7).length;
  const ultimaDescarga = Object.values(datos).flatMap((pf) => Object.entries(pf).filter(([, filas]) => filas.some(({ h }) => h.deload)).map(([d]) => d)).sort().pop();
  if (ultimaDescarga) recuperacion.ultimaDescarga = `${corta(ultimaDescarga)} (hace ${Math.floor(diasEntre(ultimaDescarga, hoy) / 7)} semanas)`;
  const consecutivos = (() => { let n = 0; for (let k = 0; k < 14; k++) { if (dias.has(sumarDias(hoy, -k))) n++; else if (k > 0) break; } return n; })();
  if (consecutivos >= 5) generales.push(`Recuperación: entrenó ${consecutivos} días seguidos`);

  return {
    hoy,
    ejercicios: ejercicios.slice(0, maxEjercicios),
    ...(ejercicios.length > maxEjercicios ? { otrosEjercicios: ejercicios.slice(maxEjercicios, maxEjercicios + 30).map((e) => e.n) } : {}),
    musculos,
    asistencia,
    recuperacion,
    // Las de asistencia, esfuerzo y recuperación primero: explican las otras, y
    // con muchos ejercicios quedaban afuera del tope.
    alertas: [...generales, ...alertas].slice(0, 10),
  };
}

// LA CONSULTA (cuando Kettle necesita más que el resumen): todo el historial
// de un ejercicio, sesión por sesión, o lo que hizo en un rango de fechas.
// `buscar(nombre)` → exId del catálogo (o null).
export function consultaKettle(pedido, { logs, info = () => null, buscar = () => null, hoy, max = 60, unidad = "kg" } = {}) {
  const peso = enUnidad(unidad);
  const datos = porEjercicioYFecha(logs);
  const tipo = pedido?.tipo;
  if (tipo === "historial") {
    const exId = buscar(String(pedido.ejercicio || "")) || null;
    const pf = exId && datos[exId];
    if (!pf) {
      const nombres = Object.keys(datos).map((id) => info(id)?.nombre || id).slice(0, 25);
      return `No hay registros de "${pedido.ejercicio}".${nombres.length ? ` Tiene registros de: ${nombres.join(", ")}.` : " Todavía no anotó ninguna serie."}`;
    }
    const nombre = info(exId)?.nombre || exId;
    const filas = Object.keys(pf).sort().slice(-max).map((d) => `${d}: ${pf[d].slice().sort((a, b) => a.i - b.i).map(({ h }) => `${serieCorta(h, peso)}${h.rpe != null ? `@${h.rpe}` : ""}${h.deload ? " (descarga)" : ""}`).join(", ")}`);
    return `Historial de ${nombre} (${filas.length} sesiones, reps x ${unidad === "lbs" ? "lb" : "kg"}; con dos mancuernas, el peso de cada una):\n${filas.join("\n")}`;
  }
  if (tipo === "periodo") {
    const dado = (v, otra) => { const d = String(v || "").slice(0, 10); return esFecha(d) ? d : otra; };
    let desde = dado(pedido.desde, sumarDias(hoy, -13)), hasta = dado(pedido.hasta, hoy);
    if (desde > hasta) [desde, hasta] = [hasta, desde];
    const porDia = {};
    Object.entries(datos).forEach(([exId, pf]) => Object.entries(pf).forEach(([d, filas]) => {
      if (d < desde || d > hasta) return;
      (porDia[d] ||= []).push(`${info(exId)?.nombre || exId} ${filas.slice().sort((a, b) => a.i - b.i).map(({ h }) => serieCorta(h, peso)).join(", ")}`);
    }));
    const dias = Object.keys(porDia).sort();
    if (!dias.length) return `No entrenó entre ${desde} y ${hasta}.`;
    return `Lo que hizo entre ${desde} y ${hasta}:\n${dias.slice(-31).map((d) => `${d}: ${porDia[d].join(" · ")}`).join("\n")}`;
  }
  return "Consulta desconocida.";
}

// El bloque ###CONSULTA### de una respuesta: { text, consulta }.
export function leerConsulta(texto) {
  const { text, datos } = leerBloque(texto, "CONSULTA");
  return { text, consulta: datos?.tipo === "historial" || datos?.tipo === "periodo" ? datos : null };
}
