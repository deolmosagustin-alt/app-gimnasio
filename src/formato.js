// FECHAS Y NÚMEROS ARMADOS A MANO (22/12). La primera llamada a Intl con
// opciones (toLocaleDateString, toLocaleTimeString, toLocaleString con
// decimales) carga los datos del idioma: con el procesador 4 veces más lento,
// 264 ms en la primera visita a Social (la hora de la planilla) y lo mismo en
// la pestaña que lo hiciera primero. Estas funciones dan exactamente lo mismo
// que es-AR (las pruebas de formato.test.js las comparan con Intl) sin tocarlo.

export const DIAS_LARGOS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
export const MESES_LARGOS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const MESES_CORTOS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sept", "oct", "nov", "dic"];

const aFecha = (x) => (x instanceof Date ? x : new Date(x));
const dos = (n) => String(n).padStart(2, "0");

// "18:30" (hour: "2-digit", minute: "2-digit", hour12: false).
export function horaAR(x) {
  const d = aFecha(x);
  if (isNaN(d)) return "Invalid Date";
  return `${dos(d.getHours())}:${dos(d.getMinutes())}`;
}
// "jueves, 22 de octubre" (weekday long, day numeric, month long).
export function fechaLargaAR(x) {
  const d = aFecha(x);
  if (isNaN(d)) return "Invalid Date";
  return `${DIAS_LARGOS[d.getDay()]}, ${d.getDate()} de ${MESES_LARGOS[d.getMonth()]}`;
}
// "22 de octubre" (day numeric, month long).
export function diaMesAR(x) {
  const d = aFecha(x);
  if (isNaN(d)) return "Invalid Date";
  return `${d.getDate()} de ${MESES_LARGOS[d.getMonth()]}`;
}
// "octubre de 2026" (month long, year numeric).
export function mesAnioAR(x) {
  const d = aFecha(x);
  if (isNaN(d)) return "Invalid Date";
  return `${MESES_LARGOS[d.getMonth()]} de ${d.getFullYear()}`;
}
// "22/10" (day numeric, month numeric).
export function diaMesNumAR(x) {
  const d = aFecha(x);
  if (isNaN(d)) return "Invalid Date";
  return `${d.getDate()}/${d.getMonth() + 1}`;
}
// "22 oct" (day numeric, month short).
export function diaMesCortoAR(x) {
  const d = aFecha(x);
  if (isNaN(d)) return "Invalid Date";
  return `${d.getDate()} ${MESES_CORTOS[d.getMonth()]}`;
}

// Un número como toLocaleString("es-AR", { minimumFractionDigits: min,
// maximumFractionDigits: max }): punto de miles, coma decimal, redondeo a la
// mitad hacia afuera sobre el decimal más corto que escribe JS (1.005 da
// "1,01", como Intl; toFixed daría "1,00") y "-0" para lo que queda en cero
// viniendo de abajo.
export function numeroEsAR(v, max = 3, min = 0) {
  const x = Number(v);
  const tope = Math.max(min, max);
  if (!isFinite(x) || Math.abs(x) >= 1e15) return x.toLocaleString("es-AR", { minimumFractionDigits: min, maximumFractionDigits: tope });
  const negativo = x < 0 || Object.is(x, -0);
  const abs = Math.abs(x);
  let entero, dec;
  if (abs < 1e-6) { entero = "0"; dec = "0".repeat(tope); } else {
    let [e, f = ""] = String(abs).split(".");
    if (f.length > tope) {
      const sube = f.charCodeAt(tope) >= 53; // "5"
      f = f.slice(0, tope);
      if (sube) {
        // Suma 1 en la última cifra que queda, con acarreo.
        const cifras = (e + f).split("").map(Number);
        let i = cifras.length - 1;
        while (i >= 0) { if (cifras[i] === 9) { cifras[i] = 0; i--; } else { cifras[i]++; break; } }
        if (i < 0) cifras.unshift(1);
        const todo = cifras.join("");
        e = todo.slice(0, todo.length - tope) || "0";
        f = todo.slice(todo.length - tope);
      }
    }
    entero = e; dec = f.padEnd(min, "0");
  }
  while (dec.length > min && dec.endsWith("0")) dec = dec.slice(0, -1);
  entero = entero.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${negativo ? "-" : ""}${entero}${dec ? "," + dec : ""}`;
}
