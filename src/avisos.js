// LOS CARTELES DEL TELÉFONO (23/12/2026, plugin v17): lo que dice y lo que
// dibuja cada notificación con diseño. Acá se arma el dato; el dibujo está en
// AvisoDibujo.java y quien lo publica o lo programa, en Avisos.java.
import { pesoGrande } from "./resumen-datos.js";
import { MESES_LARGOS, numeroEsAR } from "./formato.js";

// Qué sale con diseño. Se cambia acá, sin un APK nuevo: lo que está en false
// sale como siempre, por LocalNotifications.
//   descanso     la notificación del descanso (23/12: "que quede así")
//   chip         en Android 16, cuándo va el formato del sistema, que con el teléfono bloqueado queda
//                primero y con el reloj: "afuera" (al salir de la app o bloquear), "siempre" o "nunca"
//   barra        en ese formato, un tramo por serie debajo del texto
//                Ojo, Samsung (One UI 8 y 8.5): sólo destaca las de apps que aprobó; a las demás, con
//                "Notificaciones en vivo para todas las apps" en las opciones de desarrollador
//                (forum.developer.samsung.com, id=18223, 19/10/2026). El reloj grande del sistema
//                (Notification.MetricStyle) es de Android 17.
//   social, recordatorio, resumenes   los carteles
export const DISENO_AVISOS = { descanso: true, chip: "afuera", barra: true, social: true, recordatorio: true, resumenes: true };

// EL CHIP SEGÚN EL TELÉFONO (28/12, "a veces aparece como una versión anterior"): al
// salir de la app el descanso pasaba al formato del sistema. En un Samsung eso no lo
// pone primero (sólo destaca las apps de su lista) y se perdía el diseño: ahí va siempre
// la placa. Sin saber el modelo (el navegador puede decir "K"), también.
export function chipSegunModelo(modelo, pedido = DISENO_AVISOS.chip) {
  const m = String(modelo || "").trim();
  return !m || m === "K" || /^(SM-|SC-|SCG|SCV|samsung|galaxy)/i.test(m) ? "nunca" : pedido;
}
export async function modeloDelTelefono(nav = globalThis.navigator) {
  try { const r = await nav.userAgentData.getHighEntropyValues(["model"]); if (r?.model) return r.model; } catch { /* sin ese dato, el texto del navegador */ }
  return /Android [\d.]+; ([^;)]+?)(?: Build\/|;|\))/.exec(nav?.userAgent || "")?.[1] || "";
}

const AZUL = "#6C93E6", VIOLETA = "#9A7BE8", TURQUESA = "#14B8A6";
const HORA = 3600000;

// "#rrggbb" al entero con signo de Android.
export function colorAndroid(hex, defecto = TURQUESA) {
  const h = /^#[0-9a-f]{6}$/i.test(hex || "") ? hex : defecto;
  return (0xff000000 | parseInt(h.slice(1), 16)) | 0;
}
const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
const primero = (nombre) => String(nombre || "").trim().replace(/^Un amigo$/, "").split(/\s+/)[0] || "Un amigo";
const finDelDia = (ms) => { const d = new Date(ms); d.setHours(23, 59, 59, 0); return d.getTime(); };

export function cartelRecordatorio({ id, cuando, dia, color, ejercicios = 0, minutos = 0, hace = null, dayKey }) {
  const cuanto = ejercicios ? `${plural(ejercicios, "ejercicio", "ejercicios")}${minutos ? `, unos ${minutos} min` : ""}` : "Tu rutina te espera";
  return {
    id, cuando, caduca: finDelDia(cuando), canal: "modusfit-reminder-v1", tipo: "recordatorio", color: colorAndroid(color),
    titulo: `Hoy toca ${dia}`, corto: cuanto, arriba: "Hoy toca", grande: dia,
    abajo: `${cuanto}.${hace == null ? "" : ` Lo hiciste ${hace <= 1 ? "ayer" : `hace ${hace} días`}.`}`,
    n: ejercicios || 1, boton: "Iniciar sesión", accion: "iniciar", ir: "rutina", dayKey,
  };
}

// recap: computeWeekRecap o computePrefixRecap, o null si no hubo nada.
function loQueLevantaste(recap, unidad) {
  const p = pesoGrande(recap.volumen || 0, unidad);
  const partes = [recap.volumen > 0 ? `${numeroEsAR(p.valor, p.dec)} ${p.corta}` : plural(recap.series || 0, "serie", "series")];
  if (recap.records > 0) partes.push(plural(recap.records, "récord", "récords"));
  return partes;
}

export function cartelSemana({ id, cuando, recap, unidad = "kg" }) {
  if (!recap?.dias) return null;
  const dias = [0, 0, 0, 0, 0, 0, 0];
  (recap.diasDetalle || []).forEach((d) => { dias[(new Date(`${d.date}T12:00:00`).getDay() + 6) % 7] = colorAndroid(d.color, AZUL); });
  const cuantos = recap.planeados >= recap.dias ? `${recap.dias} de ${plural(recap.planeados, "día", "días")}` : plural(recap.dias, "día", "días");
  const partes = loQueLevantaste(recap, unidad);
  return {
    id, cuando, caduca: cuando + 36 * HORA, canal: "modusfit-recap-v1", tipo: "semana", color: colorAndroid(AZUL),
    titulo: "Cerró tu semana", corto: [cuantos, ...partes.slice(1)].join(", "), arriba: "Cerró tu semana", grande: cuantos,
    abajo: partes.join(", "), n: recap.dias, dias, boton: "Ver la semana", ir: "resumen",
  };
}

export function cartelMes({ id, cuando, recap, anio, mes, unidad = "kg" }) {
  if (!recap?.dias) return null;
  const nombre = MESES_LARGOS[mes], partes = [plural(recap.dias, "día", "días"), ...loQueLevantaste(recap, unidad)];
  return {
    id, cuando, caduca: cuando + 72 * HORA, canal: "modusfit-recap-v1", tipo: "mes", color: colorAndroid(AZUL),
    titulo: `Cerró ${nombre}`, corto: [partes[0], ...partes.slice(2)].join(", "), arriba: "Cerró", grande: nombre[0].toUpperCase() + nombre.slice(1),
    abajo: partes.join(", "), n: recap.dias, primero: (new Date(anio, mes, 1).getDay() + 6) % 7, total: new Date(anio, mes + 1, 0).getDate(),
    mes: (recap.diasDetalle || []).map((d) => Number(d.date.slice(8))), boton: "Ver el mes", ir: "resumen",
  };
}

const social = (d) => ({ canal: "modusfit-social-v1", color: colorAndroid(VIOLETA), ir: "social", ...d });
export function cartelLlego({ id, nombre, dia, hora }) {
  const quien = primero(nombre), abajo = `${dia ? `${dia}, desde` : "Desde"} las ${hora}`;
  return social({ id, tipo: "llego", titulo: `${quien} empezó a entrenar`, corto: abajo, arriba: "Empezó a entrenar", grande: quien, abajo, quien, boton: "Mandarle un aplauso" });
}
export function cartelReto({ id, nombre, marca, ejercicio }) {
  const quien = primero(nombre);
  return social({ id, tipo: "reto", titulo: `${quien} te retó`, corto: `Superá ${marca} en ${ejercicio}`, arriba: `${quien} te retó`, grande: marca, abajo: `En ${ejercicio}, antes del domingo`, quien, boton: "Ver el reto" });
}
export function cartelPaso({ id, nombre, musculo, suyo, tuyo }) {
  const quien = primero(nombre), m = String(musculo), abajo = tuyo ? `${suyo} contra tu ${tuyo}` : `${suyo}. Todavía no tenés rango ahí`;
  return social({ id, tipo: "paso", titulo: `${quien} te pasó en ${m.toLowerCase()}`, corto: abajo, arriba: `${quien} te pasó en`, grande: m, abajo, quien, boton: "Ver qué te falta" });
}
