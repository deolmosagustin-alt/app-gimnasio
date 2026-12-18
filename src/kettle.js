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
import { estimate1RM, localDateStr } from "./utils";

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

// Una serie escrita como en la app: "8x80", "12" (a peso corporal), "20min".
export function serieCorta(h) {
  if (!h) return "";
  if (h.minutes != null && !(h.reps > 0)) return `${r1(h.minutes)}min${h.km ? ` ${r1(h.km)}km` : ""}`;
  const base = h.kg > 0 ? `${h.reps}x${r1(h.kg)}` : `${h.reps}`;
  if (h.lados && h.lados.i != null && h.lados.d != null) return `${h.lados.i}/${h.lados.d}x${r1(h.kg || 0)}`;
  return base;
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
      if (!h?.date || h.noSession && !(h.reps > 0)) return;
      ((out[exId] ||= {})[h.date] ||= []).push({ i, h });
    });
  });
  return out;
}

const mejor1RMDe = (filas, factor) => filas.reduce((m, { h }) => (h.deload || !(h.kg > 0) || !(h.reps > 0) ? m : Math.max(m, estimate1RM(h.kg * factor, h.reps))), 0);
const mejorRepsDe = (filas) => filas.reduce((m, { h }) => (h.deload ? m : Math.max(m, h.reps || 0)), 0);

// El análisis compacto. `info(exId)` → { nombre, grupo } (grupo: la clave del
// músculo); `factor(exId)` → 2 si se hace con dos mancuernas; `planeadosPorSemana`:
// cuántos días tiene el cronograma; `sesiones`: trainingSessions.
export function analisisParaKettle({ logs, sesiones = [], hoy, info = () => null, factor = () => 1, planeadosPorSemana = null, nombreGrupo = (g) => g, maxEjercicios = 18 } = {}) {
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
  const alertas = [];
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
      return `${corta(d)}: ${filas.map(({ h }) => serieCorta(h)).join(", ")}${rpes.length ? ` @${r1(Math.max(...rpes))}` : ""}${desc}`;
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
          mejorTxt = top ? serieCorta(top.h) : "";
        }
      });
      const ov = overrides[exId];
      if (!pesoCorporal && ov && ov.rm > mejorV) { fila.mejor = `${ov.reps}x${r1(ov.kg)} (corregida a mano)`; fila.e1rmMejor = r1(ov.rm); }
      else if (mejorD) { fila.mejor = `${mejorTxt} el ${corta(mejorD)}`; if (!pesoCorporal) fila.e1rmMejor = r1(mejorV); fila.semanasSinRecord = Math.floor(diasEntre(mejorD, hoy) / 7); }
      // El 1RM estimado (o las reps, a peso corporal) de cada una de las
      // últimas 8 semanas: null si no lo hizo esa semana.
      const porSemana = semanas.map((l) => {
        const v = fechas.filter((d) => lunesDe(d) === l).reduce((m, d) => Math.max(m, valor(porFecha[d])), 0);
        return v > 0 ? r1(v) : null;
      });
      if (porSemana.some((v) => v != null)) fila[pesoCorporal ? "repsPorSemana8" : "e1rmPorSemana8"] = porSemana;
      // La tendencia: lo mejor de las últimas tres sesiones contra las tres de antes.
      const vals = fechas.map((d) => valor(porFecha[d])).filter((v) => v > 0);
      if (vals.length >= 4) {
        const rec = Math.max(...vals.slice(-3));
        const prev = Math.max(...vals.slice(-6, -3));
        const delta = prev > 0 ? ((rec - prev) / prev) * 100 : 0;
        fila.tendencia = delta > 2 ? `subiendo +${r1(delta)}%` : delta < -2 ? `bajando ${r1(delta)}%` : "estancado";
        if (fila.tendencia === "estancado" && fila.semanasSinRecord >= 4 && fila.diasSinHacerlo <= 21) alertas.push(`${fila.n}: ${fila.semanasSinRecord} semanas sin récord (estancado)`);
        if (delta < -5 && fila.diasSinHacerlo <= 21) alertas.push(`${fila.n}: bajó ${r1(-delta)}% en sus últimas sesiones`);
      }
    }
    ejercicios.push(fila);
  });
  ejercicios.sort((a, b) => a.diasSinHacerlo - b.diasSinHacerlo || b.veces - a.veces);

  // Por músculo: series de las últimas 4 semanas (de la más vieja a esta) y
  // hace cuántos días no lo entrena.
  const musculos = {};
  Object.entries(seriesMusculo).forEach(([g, arr]) => {
    const ultimas = arr.slice(-4);
    if (!ultimas.some((x) => x > 0) && !(ultimaMusculo[g] && diasEntre(ultimaMusculo[g], hoy) <= 60)) return;
    musculos[nombreGrupo(g)] = { series4sem: ultimas, diasSin: ultimaMusculo[g] ? diasEntre(ultimaMusculo[g], hoy) : null };
  });
  Object.entries(ultimaMusculo).forEach(([g, d]) => {
    const n = diasEntre(d, hoy);
    if (n >= 14 && n <= 90) alertas.push(`${nombreGrupo(g)}: ${n} días sin entrenarlo`);
    if (!musculos[nombreGrupo(g)] && n <= 90) musculos[nombreGrupo(g)] = { series4sem: [0, 0, 0, 0], diasSin: n };
  });

  // Asistencia: días entrenados por semana (las últimas 6) contra el cronograma.
  const dias = new Set();
  Object.values(datos).forEach((pf) => Object.keys(pf).forEach((d) => dias.add(d)));
  (sesiones || []).forEach((s) => { if (s?.date) dias.add(s.date); });
  const porSemanaDias = semanas.slice(-6).map((l) => [...dias].filter((d) => lunesDe(d) === l).length);
  const asistencia = { diasPorSemana6: porSemanaDias, ...(planeadosPorSemana ? { planeadosPorSemana } : {}) };
  if (planeadosPorSemana) {
    const cerradas = porSemanaDias.slice(0, -1);
    const cumplidas = cerradas.filter((n) => n >= planeadosPorSemana).length;
    asistencia.semanasCompletas = `${cumplidas} de ${cerradas.length}`;
    const faltas = cerradas.reduce((s, n) => s + Math.max(0, planeadosPorSemana - n), 0);
    if (cerradas.length >= 3 && cumplidas <= cerradas.length / 2) alertas.push(`Asistencia: completó ${cumplidas} de ${cerradas.length} semanas (faltaron ${faltas} días)`);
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
  if (rpeAhora != null && rpeAntes != null && rpeAhora - rpeAntes >= 0.8) alertas.push(`Esfuerzo: el RPE promedio subió de ${rpeAntes} a ${rpeAhora}`);
  recuperacion.diasEntrenados7 = [...dias].filter((d) => d <= hoy && diasEntre(d, hoy) < 7).length;
  const ultimaDescarga = Object.values(datos).flatMap((pf) => Object.entries(pf).filter(([, filas]) => filas.some(({ h }) => h.deload)).map(([d]) => d)).sort().pop();
  if (ultimaDescarga) recuperacion.ultimaDescarga = `${corta(ultimaDescarga)} (hace ${Math.floor(diasEntre(ultimaDescarga, hoy) / 7)} semanas)`;
  const consecutivos = (() => { let n = 0; for (let k = 0; k < 14; k++) { if (dias.has(sumarDias(hoy, -k))) n++; else if (k > 0) break; } return n; })();
  if (consecutivos >= 5) alertas.push(`Recuperación: entrenó ${consecutivos} días seguidos`);

  return {
    hoy,
    ejercicios: ejercicios.slice(0, maxEjercicios),
    ...(ejercicios.length > maxEjercicios ? { otrosEjercicios: ejercicios.slice(maxEjercicios, maxEjercicios + 30).map((e) => e.n) } : {}),
    musculos,
    asistencia,
    recuperacion,
    alertas: alertas.slice(0, 10),
  };
}

// LA CONSULTA (cuando Kettle necesita más que el resumen): todo el historial
// de un ejercicio, sesión por sesión, o lo que hizo en un rango de fechas.
// `buscar(nombre)` → exId del catálogo (o null).
export function consultaKettle(pedido, { logs, info = () => null, buscar = () => null, hoy, max = 60 } = {}) {
  const datos = porEjercicioYFecha(logs);
  const tipo = pedido?.tipo;
  if (tipo === "historial") {
    const exId = buscar(String(pedido.ejercicio || "")) || null;
    const pf = exId && datos[exId];
    if (!pf) return `No hay registros de "${pedido.ejercicio}".`;
    const nombre = info(exId)?.nombre || exId;
    const filas = Object.keys(pf).sort().slice(-max).map((d) => `${d}: ${pf[d].slice().sort((a, b) => a.i - b.i).map(({ h }) => `${serieCorta(h)}${h.rpe != null ? `@${h.rpe}` : ""}${h.deload ? " (descarga)" : ""}`).join(", ")}`);
    return `Historial de ${nombre} (${filas.length} sesiones, kg por lado si es con mancuernas):\n${filas.join("\n")}`;
  }
  if (tipo === "periodo") {
    const desde = String(pedido.desde || sumarDias(hoy, -13)).slice(0, 10);
    const hasta = String(pedido.hasta || hoy).slice(0, 10);
    const porDia = {};
    Object.entries(datos).forEach(([exId, pf]) => Object.entries(pf).forEach(([d, filas]) => {
      if (d < desde || d > hasta) return;
      (porDia[d] ||= []).push(`${info(exId)?.nombre || exId} ${filas.slice().sort((a, b) => a.i - b.i).map(({ h }) => serieCorta(h)).join(", ")}`);
    }));
    const dias = Object.keys(porDia).sort();
    if (!dias.length) return `No entrenó entre ${desde} y ${hasta}.`;
    return `Lo que hizo entre ${desde} y ${hasta}:\n${dias.slice(-31).map((d) => `${d}: ${porDia[d].join(" · ")}`).join("\n")}`;
  }
  return "Consulta desconocida.";
}

// El bloque ###CONSULTA### de una respuesta: { text, consulta }.
export function leerConsulta(texto) {
  const m = String(texto || "").match(/###CONSULTA###([\s\S]*?)###FIN###/);
  if (!m) return { text: texto, consulta: null };
  const text = texto.replace(m[0], "").trim();
  try {
    const c = JSON.parse(m[1].trim());
    return { text, consulta: c && (c.tipo === "historial" || c.tipo === "periodo") ? c : null };
  } catch {
    return { text, consulta: null };
  }
}
