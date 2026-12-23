// QUIÉN PUEDE USAR LA IA (23/12/2026, decisión de Agustín: desde los 18). Los
// términos de Gemini no dejan usarla en apps a las que puedan entrar menores
// (aistudio.google.com/docs/terms, "Age Requirements"). La edad se calcula acá,
// en el teléfono: al servidor le llega sólo `adulto: true`, nunca la fecha.
// Qué IA toca según el país lo decide el servidor (api/_region.js).
import { edadDe } from "./utils.js";

export const EDAD_MINIMA_IA = 18;

// "si", "menor" o "falta". La edad cargada antes a mano, sin fecha, alcanza si ya
// era mayor (los años no bajan); si decía menos, pudo haber crecido: se pregunta.
export function permisoDeIA(perfil) {
  const edad = Number(edadDe(perfil)) || 0;
  if (edad >= EDAD_MINIMA_IA) return "si";
  return perfil?.birthDate && edadDe({ birthDate: perfil.birthDate }) != null ? "menor" : "falta";
}

// Un cumpleaños que se puede creer: una fecha que existe, entre 5 y 110 años.
export function cumpleValido(f) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f || "")) return false;
  const [a, m, d] = f.split("-").map(Number);
  const fecha = new Date(a, m - 1, d);
  if (fecha.getMonth() !== m - 1 || fecha.getDate() !== d) return false;
  const edad = edadDe({ birthDate: f });
  return edad != null && edad >= 5 && edad <= 110;
}

// Qué decir en cada lugar, siempre con lo que sí puede hacer.
const EN_SU_LUGAR = {
  chat: "Igual te contesto al momento tu récord en un ejercicio, la última vez que lo hiciste o qué te toca hoy.",
  plan: "Lo armamos con la regla del entrenador, desde tu última vez.",
  importar: "Pegá el texto de la rutina, con un ejercicio por renglón (Press banca 3x8-10), y la leemos sin IA.",
  rutina: "Elegí una de las rutinas armadas y cambiale lo que quieras, o creala vos.",
  calentamiento: "Elegí los ejercicios de la lista, o dejá los que te propone la app.",
};
export function textoSinIA(motivo, lugar = "chat") {
  const que = EN_SU_LUGAR[lugar] || EN_SU_LUGAR.chat;
  return motivo === "menor" ? `La IA es para mayores de ${EDAD_MINIMA_IA}. ${que}` : `Sin tu cumpleaños no podemos usar la IA. ${que}`;
}

// El perfil abierto y la ventana que pide la fecha los pone App (EdadParaIA).
let perfilAbierto = null;
let preguntar = null;
let pregunta = null;
export function conectarPermiso(perfil, abrir) {
  perfilAbierto = perfil;
  preguntar = abrir;
}
function errorDeEdad(motivo, lugar) {
  const e = new Error(textoSinIA(motivo, lugar), { cause: "server" }); // un motivo claro: se muestra tal cual y no se reintenta
  e.sinEdad = motivo;
  return e;
}
// Antes de cualquier pedido a la IA: si puede, sigue; si falta la fecha, la pide
// una vez y espera; si no, lanza un error con el texto para mostrar.
export async function permisoIA(lugar = "chat") {
  let estado = permisoDeIA(perfilAbierto);
  if (estado === "falta" && preguntar) {
    pregunta ||= Promise.resolve(preguntar()).finally(() => { pregunta = null; });
    const fecha = await pregunta;
    if (fecha) { perfilAbierto = { ...perfilAbierto, birthDate: fecha }; estado = permisoDeIA(perfilAbierto); }
  }
  if (estado !== "si") throw errorDeEdad(estado, lugar);
}
