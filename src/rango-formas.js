/* LAS FORMAS DEL RANGO (23/12): caras planas con luz calculada, en la misma
   lengua de facetas que el muñeco. Sin React y sin filtros: cada cara es un
   polígono con su color, así el material se ve en relieve y dibujarlo es
   barato. Devuelve listas de [puntos, color]. */

// De la sombra a la luz. Un material se reconoce por cómo salta entre tonos:
// el bronce es parejo y cálido, la plata contrasta, las gemas brillan.
export const MATERIALES = {
  Bronce: { tonos: ["#2a160b", "#6a3c1e", "#a4643a", "#cf9063", "#f0c49c"], canto: ["#1f110a", "#4d2b16", "#7d4a2a", "#a87047", "#d39e74"] },
  Plata: { tonos: ["#23282d", "#69727b", "#a9b2ba", "#dde3e8", "#ffffff"], canto: ["#15181b", "#3c434a", "#6d767f", "#aab3bb", "#eef2f5"] },
  Oro: { tonos: ["#3f2604", "#92610d", "#d39f2c", "#f5d267", "#fff5cc"], canto: ["#2e1b03", "#6e4708", "#b07f1c", "#e8bf4b", "#fff0b8"] },
  Esmeralda: { tonos: ["#02271b", "#0a6443", "#1ca469", "#70e2a7", "#e6fff2"], canto: ["#101614", "#39443f", "#72807a", "#b4c1bb", "#f2f8f5"] },
  Diamante: { tonos: ["#0b2c55", "#2f76c2", "#79b9ef", "#c6e6fd", "#ffffff"], canto: ["#1a2836", "#4b6379", "#8ca6bc", "#cbdce9", "#ffffff"] },
  Maestro: { tonos: ["#2b0309", "#7c0f1e", "#c51f31", "#f4675f", "#ffdcd0"], canto: ["#3f2604", "#92610d", "#d39f2c", "#f5d267", "#fff5cc"] },
};
export const ORDEN = ["Bronce", "Plata", "Oro", "Esmeralda", "Diamante", "Maestro"];
export const nivelDe = (sub) => ({ I: 1, II: 2, III: 3 })[sub] || 1;

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export function tono(tonos, t) {
  const x = Math.max(0, Math.min(1, t)) * (tonos.length - 1), i = Math.min(tonos.length - 2, Math.floor(x)), f = x - i;
  const a = rgb(tonos[i]), b = rgb(tonos[i + 1]);
  return `#${a.map((v, k) => Math.round(v + (b[k] - v) * f).toString(16).padStart(2, "0")).join("")}`;
}
const LUZ = [-0.5, -0.866];
export const centro = (p) => p.reduce((a, [x, y]) => [a[0] + x / p.length, a[1] + y / p.length], [0, 0]);
export const escalar = (p, k, c = [0, 0]) => p.map(([x, y]) => [c[0] + (x - c[0]) * k, c[1] + (y - c[1]) * k]);
const espejo = (p) => p.map(([x, y]) => [-x, y]);
export const texto = (p) => p.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(" ");
// Cuánta luz recibe el borde a-b visto desde el centro c.
function luzDe(a, b, c) {
  let nx = b[1] - a[1], ny = a[0] - b[0];
  const l = Math.hypot(nx, ny) || 1, mx = (a[0] + b[0]) / 2 - c[0], my = (a[1] + b[1]) / 2 - c[1];
  if (nx * mx + ny * my < 0) { nx = -nx; ny = -ny; }
  return (nx * LUZ[0] + ny * LUZ[1]) / l;
}
// Una placa biselada: los cantos con su luz y la cara de arriba.
export function placa(p, k, tonos, { cara = 0.5, base = 0.46, fuerza = 0.42, c = centro(p), hueco = false } = {}) {
  const adentro = escalar(p, k, c), s = hueco ? -1 : 1;
  const out = p.map((a, i) => { const j = (i + 1) % p.length; return [texto([a, p[j], adentro[j], adentro[i]]), tono(tonos, base + s * fuerza * luzDe(a, p[j], c))]; });
  if (cara != null) out.push([texto(adentro), tono(tonos, cara)]);
  return out;
}
// Una gema: dos vueltas de facetas en triángulos y la mesa.
export function gema(p, tonos, { k = 0.72, mesa = 0.42, c = centro(p) } = {}) {
  const n = p.length, medio = p.map((a, i) => { const b = p[(i + 1) % n]; return escalar([[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]], k, c)[0]; });
  const tabla = escalar(p, mesa, c), out = [];
  p.forEach((a, i) => {
    const j = (i + 1) % n, h = (i + n - 1) % n, l = luzDe(a, p[j], c), v = luzDe(medio[h], medio[i], c);
    out.push([texto([a, p[j], medio[i]]), tono(tonos, 0.5 + 0.4 * l)]);
    out.push([texto([a, medio[i], tabla[i], medio[h]]), tono(tonos, 0.44 - 0.36 * v + (i % 2 ? 0.1 : -0.05))]);
    out.push([texto([medio[i], tabla[j], tabla[i]]), tono(tonos, 0.6 + 0.34 * l)]);
  });
  // La mesa, partida en dos por la luz.
  out.push([texto(tabla), tono(tonos, 0.52)]);
  out.push([texto(tabla.filter(([x]) => x <= c[0] + 0.01)), tono(tonos, 0.66)]);
  return out;
}

/* ── DIRECCIÓN A: EL EMBLEMA ─────────────────────────────────────────────── */
const simetrica = (der) => [...der, ...espejo(der).reverse().filter(([x]) => Math.abs(x) > 0.01)];
// Cada rango, su silueta: se tiene que reconocer aunque no se vea el color.
const NUCLEO = {
  Bronce: simetrica([[0, -62], [54, -31], [54, 31], [0, 62]]),
  Plata: simetrica([[0, -52], [44, -56], [55, -20], [44, 29], [0, 64]]),
  Oro: simetrica([[0, -58], [22, -44], [50, -48], [46, 8], [28, 40], [0, 62]]),
  Esmeralda: simetrica([[0, -58], [26, -58], [48, -34], [48, 22], [24, 52], [0, 64]]),
  Diamante: simetrica([[0, -66], [30, -42], [50, -10], [34, 34], [0, 70]]),
  Maestro: simetrica([[0, -56], [30, -50], [56, -56], [50, 6], [32, 42], [0, 72]]),
};
// Las hojas del ala: [ángulo, largo, ancho, de dónde sale].
const HOJAS = {
  Bronce: [],
  Plata: [[-26, 52, 26, [30, -8]], [4, 40, 22, [30, 12]]],
  Oro: [[-40, 72, 27, [28, -14]], [-12, 62, 25, [32, 2]], [16, 44, 20, [30, 18]]],
  Esmeralda: [[-52, 80, 26, [26, -20]], [-28, 82, 27, [32, -8]], [-4, 66, 25, [32, 8]], [22, 46, 20, [28, 22]]],
  Diamante: [[-64, 84, 24, [22, -26]], [-43, 90, 26, [28, -16]], [-21, 86, 26, [32, -4]], [2, 68, 24, [30, 10]], [26, 48, 19, [26, 24]]],
  Maestro: [[-66, 88, 25, [28, -30]], [-48, 98, 27, [32, -22]], [-29, 98, 28, [36, -10]], [-9, 86, 27, [36, 2]], [11, 68, 24, [34, 14]], [32, 50, 20, [28, 28]]],
};
const CORONA = {
  Diamante: [[[-9, -66], [0, -104], [9, -66], [0, -54]]],
  Maestro: [[[-46, -58], [-40, -88], [-27, -60]], [[-27, -58], [-19, -100], [-8, -60]], [[-11, -56], [0, -114], [11, -56]], [[8, -60], [19, -100], [27, -58]], [[27, -60], [40, -88], [46, -58]]],
};
function hoja([ang, largo, ancho, [x, y]], m) {
  const a = (ang * Math.PI) / 180, u = [Math.cos(a), Math.sin(a)], v = [-u[1], u[0]], en = (d, l) => [x + u[0] * d + v[0] * l, y + u[1] * d + v[1] * l];
  const punta = en(largo, -ancho * 0.34), filo = en(largo * 0.66, -ancho / 2), panza = en(largo * 0.72, ancho / 2.3), r1 = en(0, -ancho / 2), r2 = en(0, ancho / 2), n1 = en(0, 0);
  return [[texto([r1, filo, punta, n1]), tono(m, 0.84)], [texto([n1, punta, panza, r2]), tono(m, 0.4)], [texto([n1, en(largo * 0.5, ancho * 0.12), r2]), tono(m, 0.2)]];
}
export function emblema(tier, sub) {
  const m = MATERIALES[tier] || MATERIALES.Bronce, p = NUCLEO[tier] || NUCLEO.Bronce, c = [0, 0], piedra = ["Esmeralda", "Diamante"].includes(tier);
  const adentro = escalar(p, 0.84), cara = [];
  cara.push(...placa(p, 0.93, m.canto, { c, cara: null, base: 0.5, fuerza: 0.46 }), ...placa(escalar(p, 0.93), 0.9, m.canto, { c, cara: 0.12, hueco: true }));
  if (piedra) cara.push(...gema(adentro, m.tonos, { k: 0.8, mesa: 0.62, c }));
  else {
    cara.push(...placa(adentro, 0.84, m.tonos, { c, cara: tier === "Maestro" ? 0.3 : 0.44, base: 0.5, fuerza: 0.4 }));
    // Un solo reflejo en diagonal: el pulido del metal.
    const q = escalar(adentro, 0.84), izq = q.filter(([x]) => x <= 0.01);
    if (tier !== "Bronce") cara.push([texto(izq), tono(m.tonos, tier === "Maestro" ? 0.4 : 0.6)]);
    else [[-31, -18], [31, -18], [-31, 18], [31, 18], [0, -36], [0, 36]].forEach(([x, y]) => cara.push(...placa([[x - 4, y], [x, y - 4], [x + 4, y], [x, y + 4]], 0.4, m.canto, { cara: 0.85 })));
  }
  // El nivel, en columnas de relieve: I, II o III.
  const n = nivelDe(sub), ancho = 11, paso = 17, y0 = -24, y1 = 24;
  const oscuro = tier === "Plata" || tier === "Diamante", [baja, luz, media] = oscuro ? [0.95, 0.06, 0.2] : [0.04, 0.97, 0.78], num = oscuro || tier === "Bronce" ? m.tonos : m.canto;
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * paso, w = ancho / 2, col = [[x - w - 2, y0], [x + w + 2, y0], [x + w + 2, y0 + 5], [x + w, y0 + 7], [x + w, y1 - 7], [x + w + 2, y1 - 5], [x + w + 2, y1], [x - w - 2, y1], [x - w - 2, y1 - 5], [x - w, y1 - 7], [x - w, y0 + 7], [x - w - 2, y0 + 5]];
    cara.push([texto(col.map(([a, b]) => [a + 1.6, b + (oscuro ? 1.6 : 2.2)])), tono(m.tonos, baja)]);
    cara.push([texto(col), tono(num, luz)], [texto([[x, y0], [x + w + 2, y0], [x + w + 2, y0 + 5], [x + w, y0 + 7], [x + w, y1 - 7], [x + w + 2, y1 - 5], [x + w + 2, y1], [x, y1]]), tono(num, media)]);
  }
  const alaTonos = tier === "Maestro" || piedra ? m.canto : m.tonos;
  const ala = [...HOJAS[tier]].reverse().flatMap((h, i, l) => (piedra && i === l.length - 1) || (tier === "Maestro" && i % 2) ? hoja(h, m.tonos) : hoja(h, alaTonos));
  const corona = (CORONA[tier] || []).flatMap((q) => gema(q, tier === "Diamante" ? m.tonos : m.canto, { k: 0.5, mesa: 0.12 }));
  return { cara, ala, corona, contorno: texto(p) };
}

/* ── DIRECCIÓN B: EL MÚSCULO FUNDIDO ─────────────────────────────────────── */
const vuelta = (n, radio, giro = -90) => Array.from({ length: n }, (_, i) => { const a = ((giro + (i * 360) / n) * Math.PI) / 180, r = typeof radio === "function" ? radio(i) : radio; return [Math.cos(a) * r, Math.sin(a) * r]; });
export const RADIO_MEDALLA = 78;
// El marco: del aro liso del bronce al sol de puntas del Maestro.
export function marco(tier) {
  const m = MATERIALES[tier] || MATERIALES.Bronce, c = [0, 0], out = [];
  const puntas = (n, largo, ancho, tonos, giro = -90) => vuelta(n, 1, giro).forEach((u, i) => {
    const v = [-u[1], u[0]], l = typeof largo === "function" ? largo(i) : largo, b1 = [u[0] * 98 + v[0] * ancho, u[1] * 98 + v[1] * ancho], b2 = [u[0] * 98 - v[0] * ancho, u[1] * 98 - v[1] * ancho], t = [u[0] * l, u[1] * l], r = [u[0] * 94, u[1] * 94];
    out.push([texto([b1, t, r]), tono(tonos, 0.5 + 0.4 * (v[0] * LUZ[0] + v[1] * LUZ[1]))], [texto([b2, t, r]), tono(tonos, 0.5 - 0.4 * (v[0] * LUZ[0] + v[1] * LUZ[1]))]);
  });
  if (tier === "Oro") puntas(24, (i) => (i % 2 ? 114 : 122), 12, m.tonos);
  if (tier === "Esmeralda") puntas(8, 128, 26, m.canto, -90);
  if (tier === "Diamante") { puntas(16, 116, 17, m.canto, -78.75); puntas(8, 130, 20, m.tonos); }
  if (tier === "Maestro") { puntas(18, 118, 16, m.tonos, -80); puntas(18, (i) => (i % 3 ? 118 : 134), 13, m.canto); }
  const n = { Bronce: 40, Plata: 40, Oro: 40, Esmeralda: 8, Diamante: 16, Maestro: 36 }[tier] || 40, giro = tier === "Esmeralda" ? -67.5 : -90, R = tier === "Esmeralda" ? 110 : 104;
  const aro = (a, b, tonos, op) => out.push(...placa(vuelta(n, a, giro), b / a, tonos, { c, cara: null, ...op }));
  aro(R, R - 8, m.canto, { base: 0.5, fuerza: 0.46 });
  aro(R - 8, 88, tier === "Plata" ? m.canto : m.tonos, { base: tier === "Bronce" ? 0.42 : 0.5, fuerza: 0.22 });
  // Los remaches del bronce y las muescas de la plata: su único adorno.
  if (tier === "Bronce") vuelta(8, 92).forEach(([x, y]) => out.push(...placa([[x - 3.4, y], [x, y - 3.4], [x + 3.4, y], [x, y + 3.4]], 0.4, m.canto, { cara: 0.9 })));
  if (tier === "Plata") vuelta(24, 1).forEach(([x, y]) => out.push([texto([[x * 89 - y * 1.6, y * 89 + x * 1.6], [x * 95 - y * 1.6, y * 95 + x * 1.6], [x * 95 + y * 1.6, y * 95 - x * 1.6], [x * 89 + y * 1.6, y * 89 - x * 1.6]]), tono(m.tonos, 0.9)]));
  aro(88, tier === "Esmeralda" ? 84 : 77, m.canto, { base: 0.4, fuerza: -0.36 });
  return out;
}
const leer = (t) => { const n = t.trim().split(/[\s,]+/).map(Number), p = []; for (let i = 0; i + 1 < n.length; i += 2) p.push([n[i], n[i + 1]]); return p; };
const DE_UN_LADO = new Set(["biceps", "triceps", "antebrazos"]);
// La figura, en gris, con el músculo en su material y el recorte que lo centra.
export function figura({ cuerpo, es, musculo, tier }) {
  const m = MATERIALES[tier] || MATERIALES.Bronce, gris = ["#0c0d0f", "#1d1f22", "#2e3135", "#454950", "#6b7078"], detras = [], delante = [], caja = [];
  cuerpo.forEach(([slug, t]) => {
    const p = leer(t);
    if (es(slug)) { delante.push(...gema(p, m.tonos, { k: 0.74, mesa: 0.36 })); caja.push(p); } else detras.push(...placa(p, 0.78, gris, { cara: 0.42, base: 0.42, fuerza: 0.3 }));
  });
  const lado = DE_UN_LADO.has(musculo) ? caja.filter((p) => centro(p)[0] > 50) : caja, q = (lado.length ? lado : caja).flat();
  const xs = q.map((a) => a[0]), ys = q.map((a) => a[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const zoom = Math.min(4.6, (RADIO_MEDALLA * 2 * (DE_UN_LADO.has(musculo) ? 0.74 : 0.86)) / Math.hypot(x1 - x0, y1 - y0));
  return { detras, delante, zoom, x: (x0 + x1) / 2, y: (y0 + y1) / 2 };
}
