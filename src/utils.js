import { diaMesAR } from "./formato.js";
// Helpers puros y sin dependencias de estado de la app — primer paso de
// separar App.jsx (que concentraba todo el código de la app en un único
// archivo) en módulos más chicos. Estas funciones no usan React ni tocan
// ROUTINE/DAY_ORDER/perfil — son las más seguras de mover primero.

export const yt = (q) => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;

export function mkSets(n, repRange) { return Array.from({ length: n }, () => ({ repRange })); }

// Mezcla un color hexadecimal hacia gris para obtener una versión más tenue
// (menos saturada) — se usa en las iniciales de día (P/P/P/H, etc.) tanto en
// Rutinas como en las etiquetas de día del Historial de Progreso, para que
// no griten tanto.
export function muteHexColor(hex, towardsGray = 0.45) {
  try {
    const h = hex.replace("#", "");
    const r = parseInt(h.substring(0, 2), 16), g = parseInt(h.substring(2, 4), 16), b = parseInt(h.substring(4, 6), 16);
    const gray = (r + g + b) / 3;
    const mr = Math.round(r + (gray - r) * towardsGray);
    const mg = Math.round(g + (gray - g) * towardsGray);
    const mb = Math.round(b + (gray - b) * towardsGray);
    return `#${mr.toString(16).padStart(2, "0")}${mg.toString(16).padStart(2, "0")}${mb.toString(16).padStart(2, "0")}`;
  } catch { return hex; }
}

export function cloneRoutineDef(def) { return JSON.parse(JSON.stringify(def)); }

// Clave de comparación para "sugerir amigos de mis contactos" — sin saber
// el país de cada número (ni el tuyo ni el de tus contactos), no hay forma
// de armar un E.164 real y confiable. En vez de eso, nos quedamos con los
// últimos 9 dígitos: alcanza para no confundir números distintos (dos
// celulares casi nunca comparten los últimos 9), pero tolera diferencias de
// código de país, "0" o "9" inicial y separadores, que son la variación más
// común entre "cómo lo guardaste vos" y "cómo lo guardó la otra persona".
// null = no hay suficientes dígitos como para ser un número real (evita
// matchear cosas cortas tipo "123" contra sí mismas).
export function normalizePhoneForMatching(raw) {
  const digits = String(raw || "").replace(/\D/g, "");
  if (digits.length < 7) return null;
  return digits.slice(-9);
}

// La clave de arriba son 9 dígitos reales de un teléfono — antes de mandarla
// a un documento público de Firestore (phoneIndex) la hasheamos, así el ID
// del documento no queda como una serie de dígitos reconocible. Sigue
// siendo determinística (mismo teléfono → mismo hash), que es lo único que
// hace falta para que el matching funcione.
export async function hashPhoneKey(normalizedKey) {
  const bytes = new TextEncoder().encode(normalizedKey);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

// Debounce util — devuelve una versión de la función que se llama como
// máximo una vez cada `ms` ms, ignorando las llamadas intermedias.
export function debounce(fn, ms) {
  let t; return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
}

// Conversión de peso: en la app todo se guarda en kg (los logs, los récords),
// pero si el usuario eligió "lbs" mostramos los valores convertidos.
// kgToDisplay: convierte kg → unidad del usuario para MOSTRAR en pantalla.
// displayToKg: convierte lo que escribe el usuario → kg para GUARDAR.
export const KG_TO_LBS = 2.20462;
// En libras, a 0,25; en kilos, a dos decimales: un peso anotado en libras se
// guarda con tres (100 lb son 45,359 kg) y el visor los mostraba todos (22/12).
export function kgToDisplay(kg, unit) {
  if (unit === "lbs") return Math.round(kg * KG_TO_LBS * 4) / 4;
  return typeof kg === "number" ? Math.round(kg * 100) / 100 : kg;
}
// En kilos con 3 decimales (21/12): redondeado a 0,25 kg, 30 de las 55 cargas
// de 45 a 315 lb volvían distintas (100 lb se guardaba como 45,25 kg y se
// mostraba 99,75 lb), y las metas del plan en libras no eran cargables.
export function displayToKg(val, unit) { return unit === "lbs" ? Math.round((val / KG_TO_LBS) * 1000) / 1000 : val; }
export function weightLabel(unit) { return unit === "lbs" ? "lbs" : "kg"; }

export function rpeColor(v) {
  if (v == null) return "#50555a";
  if (v >= 9) return "#F43F5E";
  if (v >= 8) return "#F59E0B";
  if (v >= 7) return "#14B8A6";
  return "#3B82F6";
}

export function haptic(pattern = 25) {
  try { if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(pattern); } catch { /* ignorado a propósito */ }
}

// Todas las fechas de calendario de la app deben pasar por acá (nunca por
// toISOString(), que corre en UTC y puede correr un día para adelante/atrás
// según la zona horaria del dispositivo).
export function localDateStr(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
export function todayStr() { return localDateStr(new Date()); }
export function formatTime(s) { return `${Math.floor(s / 60).toString().padStart(2, "0")}:${(s % 60).toString().padStart(2, "0")}`; }
export function vol(kg, reps) { return (!kg || !reps) ? 0 : kg * reps; }
export function estimate1RM(kg, reps) { return (!kg || !reps) ? 0 : Math.round(kg * (1 + reps / 30) * 10) / 10; }
// Puntaje para decidir "cuál serie es mejor" a fines de récord/comparación —
// NO es el 1RM estimado en kg (para eso seguí usando estimate1RM, pensada
// para mostrarse en pantalla). A peso corporal (kg=0) estimate1RM siempre da
// 0 porque necesita un peso como base, así que nunca detectaría una mejora
// entre dos series a peso corporal por más reps que hagas de una a otra.
// Ahí el criterio pasa a ser directamente las repeticiones.
export function prScore(kg, reps) { if (!reps) return 0; return kg ? estimate1RM(kg, reps) : reps; }
export function repRangeTop(repRange) { const parts = String(repRange).split("-"); return parseInt(parts[parts.length - 1], 10); }
// Detecta series de fuerza automáticamente: si el techo del rango de
// repeticiones es 6 o menos, se la considera "FUERZA" — sin que nadie tenga
// que marcarla a mano al crear la rutina.
export function isHeavyRepRange(repRange) { const top = repRangeTop(repRange); return !isNaN(top) && top <= 6; }

// ── TINTES DE COLOR SEGÚN TEMA ───────────────────────────────────────────
// Toda la app arma sus "badges"/íconos/bordes con el patrón `accent + "NN"`
// (un color hex + un sufijo de 2 dígitos de alfa, ej. "#14B8A6" + "18" =
// ~9% de opacidad). Ese nivel de transparencia se pensó para leerse como un
// brillo suave sobre fondo casi negro — sobre blanco, el mismo 9% de un
// color se percibe como un lavado casi imperceptible, porque alfa-blending
// con blanco da un resultado mucho más parecido al blanco que alfa-blending
// con negro. No hay forma de arreglar esto por CSS (el color final es un
// valor calculado en JS, embebido como estilo inline; ninguna regla de
// hoja de estilos puede "adivinar" a qué color debe ganarle sin romper la
// diferenciación entre accents distintos). tint() intensifica el alfa en
// modo claro con una curva raíz cuadrada — sube mucho los valores bajos
// (los que más se lavaban) y cada vez menos a medida que el original ya
// era bastante visible — y deja el modo oscuro sin tocar.
let IS_LIGHT_THEME = false;
export function setThemeMode(isLight) { IS_LIGHT_THEME = !!isLight; }

// Lo que pasa por tint() —fondos y bordes translúcidos con el color de un
// día o de una pestaña— sale más sobrio que el color puro: la mitad del
// color y la mitad gris. Es un toque, no una mancha.
function apagar(hex) {
  const largo = hex.length === 4 ? `#${[...hex.slice(1)].map((c) => c + c).join("")}` : hex;
  const n = parseInt(largo.slice(1), 16);
  if (isNaN(n)) return hex;
  const gris = IS_LIGHT_THEME ? [136, 138, 143] : [150, 152, 158];
  const mezcla = (c, g) => Math.round(c * 0.55 + g * 0.45);
  const r = mezcla((n >> 16) & 255, gris[0]), v = mezcla((n >> 8) & 255, gris[1]), a = mezcla(n & 255, gris[2]);
  return `#${((1 << 24) | (r << 16) | (v << 8) | a).toString(16).slice(1)}`;
}
// ¿Está en modo claro? Para lo que sale por un portal, afuera de .light-mode.
export const temaClaro = () => !!IS_LIGHT_THEME;

export function tint(hex, alphaHex) {
  if (typeof hex !== "string" || !hex.startsWith("#") || (hex.length !== 7 && hex.length !== 4)) return hex + alphaHex;
  const base = apagar(hex);
  if (!IS_LIGHT_THEME) return base + alphaHex;
  const a = parseInt(alphaHex, 16);
  if (isNaN(a)) return base + alphaHex;
  const boosted = Math.round(Math.sqrt(a / 255) * 255);
  return base + boosted.toString(16).padStart(2, "0");
}

// LA EDAD, DESDE EL CUMPLEAÑOS (pedido: "en edad poner el cumpleaños"): con
// la fecha cargada (birthDate, AAAA-MM-DD) se calcula hoy, así cambia sola el
// día del cumpleaños; sin ella, la edad que se cargó antes a mano (age).
export function edadDe(p) {
  const f = p?.birthDate;
  if (typeof f === "string" && /^\d{4}-\d{2}-\d{2}$/.test(f)) {
    const [a, m, d] = f.split("-").map(Number);
    const hoy = new Date();
    let edad = hoy.getFullYear() - a;
    if (hoy.getMonth() + 1 < m || (hoy.getMonth() + 1 === m && hoy.getDate() < d)) edad--;
    return edad >= 0 && edad < 120 ? edad : null;
  }
  return p?.age || null;
}
// "12 de marzo": el cumpleaños como se dice.
export function cumpleanosEscrito(f) {
  if (typeof f !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(f)) return null;
  return diaMesAR(`${f}T12:00:00`);
}
