// EL NOMBRE GRABADO EN CADA PESA del rack (Rutinas): entran unas nueve letras,
// así que un nombre largo se acorta sin que dos días distintos queden iguales.

// Cortar por letras de verdad (un emoji son dos unidades de .slice).
const letras = (t) => Array.from(t);
const cortar = (t, n) => letras(t).slice(0, n).join("");
const conMayuscula = (t) => { const [a = "", ...resto] = letras(t); return a.toUpperCase() + resto.join(""); };
// Lo que no distingue un día de otro: "Día 1 Pecho" es "Pecho".
const SOBRA = /^(d[ií]a|rutina|entreno|sesi[oó]n|y|de|con|\d+)$/i;

// Las formas de grabar un nombre, de la mejor a la peor.
function formas(label) {
  const entero = String(label ?? "").trim().normalize("NFC");
  if (letras(entero).length <= 10) return [entero];
  const todas = entero.split(/[\s/·:,\-–—()]+/).filter(Boolean);
  // Los emojis se saltean si hay palabras: "🔥 Piernas 🔥" es "Piernas".
  const conLetras = todas.filter((p) => /[\p{L}\p{N}]/u.test(p));
  const palabras = conLetras.length ? conLetras : todas;
  if (!palabras.length) return [cortar(entero, 3)];
  const utiles = palabras.filter((p) => !SOBRA.test(p));
  const ps = utiles.length ? utiles : palabras;
  const primera = ps[0], ultima = palabras[palabras.length - 1];
  const numero = palabras.find((p) => /^\d{1,2}$/.test(p));
  const out = [];
  // "Pierna pesada A" y "Pierna pesada B": la primera palabra y esa letra.
  if (palabras.length > 1 && letras(ultima).length <= 2) out.push(`${cortar(primera, 7)} ${ultima}`);
  out.push(cortar(primera, 9), cortar(ps[ps.length - 1], 9));
  if (numero) out.push(`${cortar(primera, 7)} ${numero}`);
  return out.map(conMayuscula);
}

export const nombreParaGrabar = (label) => formas(label)[0];

// Los nombres de una semana: { nombre del día → lo que se graba }. Los que
// quedarían iguales prueban, todos juntos, la forma siguiente ("Pecho y
// espalda" y "Pecho y brazos" son "Espalda" y "Brazos"; "Día 1 - Pecho" y
// "Día 2 - Pecho", "Pecho 1" y "Pecho 2"); si ninguna alcanza, se numeran.
export function grabadosDeLaSemana(labels) {
  const distintos = [...new Set(labels.filter((l) => String(l ?? "").trim()))];
  const out = new Map(distintos.map((l) => [l, nombreParaGrabar(l)]));
  const grupos = new Map();
  for (const [l, g] of out) grupos.set(g.toLowerCase(), [...(grupos.get(g.toLowerCase()) || []), l]);
  for (const grupo of grupos.values()) {
    if (grupo.length < 2) continue;
    const deOtros = new Set([...out].filter(([l]) => !grupo.includes(l)).map(([, g]) => g.toLowerCase()));
    const sirve = (gs) => new Set(gs.map((g) => g.toLowerCase())).size === gs.length && gs.every((g) => !deOtros.has(g.toLowerCase()));
    const opciones = grupo.map(formas);
    const largo = Math.max(...opciones.map((o) => o.length));
    let elegidos = null;
    for (let k = 1; k < largo && !elegidos; k++) {
      const gs = opciones.map((o) => o[Math.min(k, o.length - 1)]);
      if (sirve(gs)) elegidos = gs;
    }
    elegidos ||= grupo.map((l, i) => `${cortar(nombreParaGrabar(l), 7).trim()} ${i + 1}`);
    grupo.forEach((l, i) => out.set(l, elegidos[i]));
  }
  return out;
}
