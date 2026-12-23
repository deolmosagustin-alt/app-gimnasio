// EL CICLO, sin React: en qué semana estás, de cuándo a cuándo fue cada ciclo y
// qué pasa al saltearte la descarga o al apagarla. Todo sale de una sola fecha,
// el inicio del ciclo (`cycleStart`); pruebas en ciclo.test.js.
// SIN DESCARGA NO HAY CICLO (22/12, pedido: "no tenés ciclos si no tenés
// descarga"): entrenás de corrido. La cuenta queda quieta en el ciclo en que la
// apagaste (`settings.sinCiclo`: { ciclo, desde }, el día en que empezó) y la
// semana sigue creciendo, así un plan no termina: pasada su última semana sigue
// de a poco (metaDeHoy). `continuo` lo dice; esa semana no se muestra.
import { localDateStr } from "./utils.js";

export const TRAIN_WEEKS = 7;
export const DELOAD_WEEKS = 1;
const masSemanas = (fecha, n) => { const d = new Date(fecha); d.setDate(d.getDate() + n * 7); return d; };

// Días y semanas de calendario, sin horas (el cambio de hora no corre nada).
const diaUTC = (f) => { const d = typeof f === "string" ? new Date(`${f.slice(0, 10)}T12:00:00`) : f; return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000; };
const semanasEntre = (a, b) => Math.floor((diaUTC(b) - diaUTC(a)) / 7);
const lunesDe = (f) => { const d = new Date(f.getFullYear(), f.getMonth(), f.getDate(), 12); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d; };

export function getWeekInfo(cycleStart, settings = {}, ahora = new Date()) {
  if (!cycleStart) return null;
  const { trainWeeks = TRAIN_WEEKS, deloadWeeks = DELOAD_WEEKS, deloadEnabled = true } = settings;
  // Un inicio en el futuro cuenta como hoy (daba "Semana 0", 2.19).
  const diffDays = Math.max(0, Math.floor((ahora - cycleStart) / 86400000));
  const totalWeek = Math.floor(diffDays / 7);
  if (deloadEnabled === false) {
    const sin = settings.sinCiclo;
    // Lo guardado antes del 22/12 no tiene `sinCiclo`: App lo anota al abrir
    // (ver apagarDescargas) con la vuelta de `trainWeeks` en la que iba.
    const conDesde = !!sin?.desde;
    return {
      totalWeek: totalWeek + 1, isDeload: false, continuo: true, cycleWeeks: trainWeeks, trainWeeks, deloadWeeks,
      weekInCycle: conDesde ? Math.max(0, semanasEntre(sin.desde, ahora)) + 1 : (totalWeek % trainWeeks) + 1,
      cycleNumber: conDesde ? sin.ciclo || 1 : Math.floor(totalWeek / trainWeeks) + 1,
    };
  }
  const cycleWeeks = trainWeeks + deloadWeeks;
  const weekInCycle = (totalWeek % cycleWeeks) + 1;
  const isDeload = weekInCycle > trainWeeks;
  return { totalWeek: totalWeek + 1, weekInCycle, isDeload, cycleNumber: Math.floor(totalWeek / cycleWeeks) + 1, cycleWeeks, trainWeeks, deloadWeeks };
}

// SALTEAR LA DESCARGA ES PASAR DE CICLO (22/12, pedido: "sería como para pasar
// al otro ciclo"): el ciclo nuevo arranca esta semana. Se corre el inicio para
// atrás las semanas de descarga que no hacés, y se anota cuántas fueron
// (`descargasSalteadas`), así las fechas de los ciclos que pasaron no se mueven
// (ver inicioDeCiclo). Devuelve null si ésta no es la semana de descarga.
const MAX_SALTEADAS = 12;
export function empezarProximoCiclo(cycleStart, settings = {}, ahora = new Date()) {
  const info = getWeekInfo(cycleStart, settings, ahora);
  if (!info?.isDeload) return null;
  const semanas = info.cycleWeeks - info.weekInCycle + 1;
  const previas = (Array.isArray(settings.descargasSalteadas) ? settings.descargasSalteadas : []).filter((s) => s?.ciclo < info.cycleNumber);
  return {
    ciclo: info.cycleNumber + 1,
    cycleStart: masSemanas(cycleStart, -semanas),
    settings: { descargaManual: null, descargaSalteada: null, descargasSalteadas: [...previas, { ciclo: info.cycleNumber, semanas }].slice(-MAX_SALTEADAS) },
  };
}
// Quien se la había salteado con la versión del 21/12 (`descargaSalteada`, el
// número de ese ciclo, sin mover la cuenta): si está en esa semana, pasa de
// ciclo ("empezar"); si la marcó de antes, se espera a que llegue; si ya pasó,
// se olvida ("limpiar") y nada se mueve.
export function salteoPendiente(cycleStart, settings = {}, ahora = new Date()) {
  const n = settings.descargaSalteada;
  const info = getWeekInfo(cycleStart, settings, ahora);
  if (n == null || !info) return null;
  if (n !== info.cycleNumber) return n < info.cycleNumber ? "limpiar" : null;
  return info.isDeload ? "empezar" : null;
}
// Cuándo empezó de verdad el ciclo n: cada descarga salteada corrió el inicio
// para atrás, así que los ciclos hasta ése empezaron más tarde de lo que da la
// cuenta.
// Con `semanas` negativo, el inicio se corrió para adelante: volviste a prender
// las descargas mucho después (ver prenderDescargas).
export function inicioDeCiclo(cycleStart, settings, n, info) {
  const corridas = (Array.isArray(settings?.descargasSalteadas) ? settings.descargasSalteadas : [])
    .filter((s) => s?.semanas && s.ciclo >= n && s.ciclo < info.cycleNumber).reduce((t, s) => t + s.semanas, 0);
  return masSemanas(cycleStart, (n - 1) * info.cycleWeeks + corridas);
}
// Las fechas del ciclo n (1 es el primero): desde su lunes hasta el inicio del siguiente.
export function fechasDeCiclo(cycleStart, settings, numero, ahora = new Date()) {
  const info = getWeekInfo(cycleStart, settings, ahora);
  if (!info) return null;
  const n = Math.max(1, Math.min(numero || info.cycleNumber, info.cycleNumber));
  return { numero: n, desde: localDateStr(inicioDeCiclo(cycleStart, settings, n, info)), hasta: localDateStr(inicioDeCiclo(cycleStart, settings, n + 1, info)), enCurso: n === info.cycleNumber && !info.isDeload, semanas: info.trainWeeks };
}
// "El ciclo actual empezó el día X": corre la cuenta los días de diferencia.
export function corregirInicio(cycleStart, settings, fecha, ahora = new Date()) {
  const actual = fechasDeCiclo(cycleStart, settings, null, ahora);
  if (!actual) return fecha;
  const d = new Date(cycleStart); d.setDate(d.getDate() + diaUTC(fecha) - diaUTC(actual.desde));
  return d;
}
// El día en que empezó la semana `n` del ciclo en curso (1 es la primera).
export const inicioDeSemana = (cycleStart, info, n) => masSemanas(cycleStart, (info.cycleNumber - 1) * info.cycleWeeks + n - 1);

// LA SEMANA DE ADAPTACIÓN (16/11, pedido: "hacé una semana de rampa al
// volver": los pesos normales con el 70-80 % de las series, a 2 del fallo, y
// recién la semana siguiente todo). Es la primera semana del ciclo, si en las
// dos anteriores marcaste series de descarga (quien se la salteó no la
// necesita: lo de descarga que haya anotado esta misma semana no cuenta). Se
// apaga en Perfil › Tu ciclo. Rutina recibe el día con las series recortadas
// (diaDeAdaptacion), así la barra, el dock y las tarjetas cuentan lo mismo; las
// series guardadas llevan `adapt: true`, que es la A de la gráfica de Evolución.
export function esSemanaDeAdaptacion(cycleStart, settings, logs, ahora = new Date()) {
  if (settings?.deloadEnabled === false || settings?.adaptacionTrasDescarga === false) return false;
  const info = getWeekInfo(cycleStart, settings, ahora);
  if (!info || info.isDeload || info.weekInCycle !== 1) return false;
  const primera = inicioDeSemana(cycleStart, info, 1), desde = localDateStr(masSemanas(primera, -2)), hasta = localDateStr(primera);
  for (const k in logs || {}) {
    const h = logs[k];
    if (Array.isArray(h) && h.some((e) => e?.deload && e.date >= desde && e.date < hasta)) return true;
  }
  return false;
}

// APAGAR LAS DESCARGAS: el ciclo deja de existir y el plan sigue. `cycleStart`
// no se mueve. Prenderlas y apagarlas la misma semana (te equivocaste) deja todo
// como estaba (`cicloPrevio`). Sirve también para lo guardado antes del 22/12.
export function apagarDescargas(cycleStart, settings = {}, ahora = new Date()) {
  const previo = settings.cicloPrevio;
  if (previo?.inicio && previo.sinCiclo?.desde && previo.semana === localDateStr(lunesDe(ahora))) {
    return { ciclo: previo.sinCiclo.ciclo, cycleStart: new Date(previo.inicio), settings: { sinCiclo: previo.sinCiclo, descargasSalteadas: previo.salteadas || null, cicloPrevio: null } };
  }
  const inicio = cycleStart || lunesDe(ahora);
  const info = getWeekInfo(inicio, settings, ahora);
  const largo = settings.deloadEnabled === false ? info.trainWeeks : info.cycleWeeks;
  return {
    ciclo: info.cycleNumber, cycleStart: inicio,
    settings: { sinCiclo: { ciclo: info.cycleNumber, desde: localDateStr(masSemanas(inicio, (info.cycleNumber - 1) * largo)) }, descargaManual: null, descargaSalteada: null, cicloPrevio: null },
  };
}
// PRENDERLAS: si el ciclo en que las apagaste todavía no se habría terminado,
// seguís donde ibas; si no, esta semana es la 1 de uno nuevo. Los ciclos de
// antes conservan sus fechas (`descargasSalteadas`).
export function prenderDescargas(cycleStart, settings = {}, ahora = new Date()) {
  const sin = settings.sinCiclo;
  const largo = (settings.trainWeeks || TRAIN_WEEKS) + (settings.deloadWeeks || DELOAD_WEEKS);
  const base = cycleStart || new Date(`${sin.desde}T12:00:00`);
  const van = Math.max(0, semanasEntre(sin.desde, ahora));
  const sigue = van < largo;
  const ciclo = sigue ? sin.ciclo : sin.ciclo + 1;
  // Cuántas semanas hay de `base` al primer día del ciclo que queda en curso.
  const corre = Math.round((diaUTC(sin.desde) - diaUTC(base)) / 7) + (sigue ? 0 : van) - (ciclo - 1) * largo;
  const previas = Array.isArray(settings.descargasSalteadas) ? settings.descargasSalteadas : [];
  return {
    ciclo, sigue, cycleStart: masSemanas(base, corre),
    settings: {
      sinCiclo: null, descargaManual: null,
      descargasSalteadas: corre && ciclo > 1 ? [...previas, { ciclo: ciclo - 1, semanas: -corre }].slice(-MAX_SALTEADAS) : settings.descargasSalteadas ?? null,
      cicloPrevio: sigue ? null : { semana: localDateStr(lunesDe(ahora)), inicio: base.toISOString(), sinCiclo: { ciclo: sin.ciclo, desde: sin.desde }, salteadas: settings.descargasSalteadas ?? null },
    },
  };
}
// Lo que hay que cambiar cuando los ajustes prenden o apagan las descargas (el
// interruptor de Perfil, la bienvenida y Kettle pasan por acá). null si no cambia.
export function cambioDeDescargas(cycleStart, antes = {}, despues = {}, ahora = new Date()) {
  const habia = antes.deloadEnabled !== false, hay = despues.deloadEnabled !== false;
  if (habia === hay) return null;
  if (!hay) return apagarDescargas(cycleStart, antes, ahora);
  // Sin fecha y sin nada anotado (la bienvenida), la elige la persona.
  if (!cycleStart && !antes.sinCiclo?.desde) return null;
  const sinCiclo = antes.sinCiclo?.desde ? antes.sinCiclo : apagarDescargas(cycleStart, { ...antes, cicloPrevio: null }, ahora).settings.sinCiclo;
  return prenderDescargas(cycleStart, { ...antes, sinCiclo, trainWeeks: despues.trainWeeks, deloadWeeks: despues.deloadWeeks }, ahora);
}

// LAS SEMANAS DEL CICLO, para los cajones: cada una con su tipo ("adaptacion",
// "entrenamiento" o "descarga"), si ya pasó y, con `dias` (un Set de fechas), las
// veces que fuiste. La de adaptación es la primera si venías de una descarga; una
// descarga a pedido se ve en su semana.
export function semanasDelCiclo(cycleStart, settings, { logs = null, dias = null, ahora = new Date() } = {}) {
  const info = getWeekInfo(cycleStart, settings, ahora);
  if (!info || info.continuo) return [];
  const primera = inicioDeSemana(cycleStart, info, 1);
  const adapta = esSemanaDeAdaptacion(cycleStart, settings, logs, primera);
  return Array.from({ length: info.cycleWeeks }, (_, i) => {
    const n = i + 1, actual = n === info.weekInCycle;
    const descarga = n > info.trainWeeks || (actual && settings?.descargaManual === info.totalWeek);
    return {
      n, descarga, tipo: descarga ? "descarga" : n === 1 && adapta ? "adaptacion" : "entrenamiento",
      estado: n < info.weekInCycle ? "pasada" : actual ? "actual" : "futura",
      ...(dias ? { sesiones: diasEntre(dias, inicioDeSemana(cycleStart, info, n)) } : {}),
    };
  });
}
function diasEntre(dias, desde) {
  let n = 0;
  for (let i = 0; i < 7; i++) { const d = new Date(desde); d.setDate(d.getDate() + i); if (dias.has(localDateStr(d))) n++; }
  return n;
}
// SIN DESCARGA, TUS ÚLTIMAS SEMANAS contra lo que te propusiste (los días de tu
// cronograma): ocho, de lunes a domingo, y la última es ésta. A quien empezó hace
// menos le quedan lugares por delante, no semanas vacías detrás. `antes` es la
// suma de las que ya cerraron: ésta todavía no terminó. Un día de más no tapa la
// falta de otra semana (nunca "23 de 21").
export const SEMANAS_A_LA_VISTA = 8;
export function ultimasSemanas(dias, meta = null, ahora = new Date(), cuantas = SEMANAS_A_LA_VISTA) {
  const lunes = lunesDe(ahora);
  let primera = null;
  dias.forEach((d) => { if (!primera || d < primera) primera = d; });
  const pasaron = Math.max(0, Math.min(cuantas - 1, primera ? semanasEntre(lunesDe(new Date(`${primera}T12:00:00`)), lunes) : 0));
  const semanas = Array.from({ length: cuantas }, (_, i) => {
    const desde = masSemanas(lunes, i - pasaron);
    const estado = i < pasaron ? "pasada" : i === pasaron ? "actual" : "futura";
    const sesiones = estado === "futura" ? 0 : diasEntre(dias, desde);
    return { desde: localDateStr(desde), estado, sesiones, cumplida: !!meta && sesiones >= meta };
  });
  const cerradas = semanas.filter((s) => s.estado === "pasada");
  return {
    semanas, esta: semanas[pasaron].sesiones, desde: semanas[0].desde, hasta: localDateStr(masSemanas(lunes, 1)),
    antes: cerradas.length ? { semanas: cerradas.length, fuiste: cerradas.reduce((t, s) => t + (meta ? Math.min(meta, s.sesiones) : s.sesiones), 0), planeados: meta ? meta * cerradas.length : null } : null,
  };
}

// EL CICLO EN DATOS, para Kettle: lo mismo que se ve en la app. Sin descarga no
// hay número de ciclo ni de semana, y para planificar la semana 1 es ésta.
export function cicloEnDatos(cycleStart, settings, logs, ahora = new Date()) {
  if (settings?.deloadEnabled === false) return { ciclo: "no tiene: entrena de corrido, sin semanas de descarga", planificar: "la semana 1 es esta semana; el plan no termina, después de la última sigue de a poco" };
  const info = getWeekInfo(cycleStart, settings, ahora);
  if (!info) return {};
  const descarga = info.isDeload || settings?.descargaManual === info.totalWeek;
  return {
    ciclo: info.cycleNumber, semanaDelCiclo: `${info.weekInCycle} de ${info.cycleWeeks}`,
    esSemanaDeDescarga: descarga, ...(!descarga && esSemanaDeAdaptacion(cycleStart, settings, logs, ahora) ? { esSemanaDeAdaptacion: true } : {}),
    ...(!info.isDeload ? { semanasHastaLaDescarga: Math.max(0, info.trainWeeks - info.weekInCycle + 1) } : {}),
  };
}
