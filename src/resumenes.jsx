// LOS RESÚMENES QUE CARGAN APARTE (18/12): la semana fichada y Tu año con su
// sobre y su carta. Viven acá, con su CSS, y App los carga con React.lazy al
// abrir uno: no suman al arranque.
import { useState, useEffect, useRef, useMemo } from "react";
import { createPortal } from "react-dom";
import { X, ChevronRight } from "lucide-react";
import { haptic, kgToDisplay, weightLabel, localDateStr, todayStr } from "./utils";
import { MUSCLE_GROUPS, EXERCISE_LIBRARY } from "./data";
import { resumenDeCiclo, notasDelAnio } from "./entrenamiento.js";
import { numeroDeSemana, rachaDeSemanas, pesoGrande } from "./resumen-datos.js";
import {
  ANTERIOR_POLY_ORDER, ANTERIOR_POLY_POINTS, POSTERIOR_POLY_ORDER, POSTERIOR_POLY_POINTS, MUJER_ANTERIOR_POLY_POINTS, MUJER_POSTERIOR_POLY_POINTS,
  BODY_HIGHLIGHTER_SLUG_MAP, MarcaPesa, NOMBRES_MES, capaDeVentanas, capitalizar, computePrefixRecap,
  conComa, numeroAR, loadActive, loadProfiles, lunesDe, useAndroidBack, useWeightUnit, letraEscalable, musculoPrincipal,
} from "./App.jsx";

const CSS_RESUMENES = letraEscalable(`
/* ===== LA SEMANA: el estadio, el sobre y la carta ===== */
/* El sobre que se rompe (04/12): foil grafito con la franja dorada, el
   borde dentado arriba y abajo, y la línea de corte. --p (0 a 1) es cuánto
   se rompió: lo pone el dedo. */
@property --p { syntax: "<number>"; inherits: true; initial-value: 0; }
/* EL SOBRE DE SUPLEMENTO (04/12, cuarta vuelta; pedido: "que tenga relieve y
   parezca un paquete", "que tenga una estética similar al resto de la app"):
   foil grafito mate con forma de almohada, el sellado prensado arriba y abajo,
   las muescas para abrirlo y una etiqueta de papel como la del ticket. */
.se-dorso.en-sobre { animation: seDorsoAparece .1s linear 1.1s both; }
@keyframes seDorsoAparece { from { opacity: 0; } }
@property --bx { syntax: "<percentage>"; inherits: true; initial-value: 34%; }
/* La entrada (04/12, pedido: "que se enfoque el muñeco de Progreso y haga la
   transición al paquete usando el muñeco como imagen central"): el muñeco
   grande, la luz que lo recorre de arriba abajo, se achica a su lugar y el
   sobre se arma alrededor. */
/* La pantalla arranca transparente (se ve la app de atrás, con el muñeco) y
   se oscurece mientras la cámara se acerca. */
/* El paquete dibujado. */
/* La etiqueta: papel como el del ticket, pegada al frente. */
/* La tira de arriba: el sello, la muesca y "abrir acá". */
/* La boca: lo que se ve adentro cuando se abre, oscuro y con la luz. */
/* Las chispas al terminar de abrirlo. */
/* Roto: la tira vuela, la carta sale, chispas, y el sobre cae. */
/* La salida: la luz del color de la carta, el polvo que sube y los tres datos */
@keyframes seVoltea { 0% { opacity: .2; transform: perspective(900px) rotateY(180deg) scale(.72); filter: brightness(2.2); } 55% { opacity: 1; } 100% { transform: perspective(900px) rotateY(0) scale(1); filter: none; } }
/* La carta (04/12, tercera vuelta): el escudo con hombros curvos, doble
   marco y la piedrita de la punta; tu cuerpo de la semana grabado en el
   metal; la media con relieve; el nombre entre dos filetes y las cuatro notas
   con su nombre entero. */
.se-carta-lugar { perspective: 1000px; }
.se-carta { --m1: #fff1c4; --m2: #e6c165; --m3: #a9792a; --tinta: #2b1f05; --borde: rgba(43,31,5,.42); --raya: rgba(120,80,10,.22); --l1: rgba(255,250,225,.6); --relieve: rgba(255,246,214,.55); container-type: inline-size; position: relative; width: min(66vw, 252px); aspect-ratio: 5 / 7.4; display: grid; grid-template-rows: minmax(0, 1fr) auto auto auto auto; padding: 11% 9% 13%; color: var(--tinta); transform: rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg)); transition: transform .35s cubic-bezier(.23, 1, .32, 1), filter .3s ease; filter: drop-shadow(0 26px 40px rgba(0,0,0,.55)); }
.se-carta.nivel-bronce { --m1: #ecbf98; --m2: #b97a4c; --m3: #6f3d1e; --tinta: #2a1307; --borde: rgba(42,19,7,.38); --raya: rgba(255,230,205,.13); --l1: rgba(255,214,182,.34); --relieve: rgba(255,222,196,.35); }
.se-carta.nivel-plata { --m1: #fdfeff; --m2: #c6ccd5; --m3: #858e9b; --tinta: #161a21; --borde: rgba(22,26,33,.34); --raya: rgba(255,255,255,.16); --l1: rgba(255,255,255,.62); --relieve: rgba(255,255,255,.6); }
.se-carta.nivel-especial { --m1: #34343a; --m2: #121215; --m3: #050506; --tinta: #f7d77e; --borde: #e3bb59; --raya: rgba(232,193,95,.2); --l1: rgba(247,215,126,.15); --relieve: rgba(0,0,0,.6); filter: drop-shadow(0 26px 40px rgba(0,0,0,.55)) drop-shadow(0 0 24px rgba(247,207,107,.3)); }
.se-carta.gris { filter: grayscale(.85) brightness(.72); opacity: .8; }
.se-carta-fondo { position: absolute; inset: 0; width: 100%; height: 100%; }
.se-carta-fondo .m1 { stop-color: var(--m1); } .se-carta-fondo .m2 { stop-color: var(--m2); } .se-carta-fondo .m3 { stop-color: var(--m3); }
.se-carta-fondo .l1 { stop-color: var(--l1); } .se-carta-fondo .l2 { stop-color: transparent; }
.se-carta-fondo .raya { fill: var(--raya); }
.se-carta-fondo .borde { fill: none; stroke: var(--borde); stroke-width: 1.1; vector-effect: non-scaling-stroke; }
.se-carta-fondo .borde.fino { stroke-width: .5; opacity: .7; }
.se-carta-fondo .piedra { fill: var(--borde); }
.se-carta.nivel-especial .se-carta-fondo .borde { stroke-width: 1.6; }
.se-carta-brillo { position: absolute; inset: 0; pointer-events: none; -webkit-mask: var(--escudo) 0 0 / 100% 100% no-repeat; mask: var(--escudo) 0 0 / 100% 100% no-repeat; background: linear-gradient(115deg, transparent 32%, rgba(255,255,255,.55) 46%, transparent 58%); background-size: 260% 100%; animation: seBrillo 3.8s ease-in-out 3; mix-blend-mode: overlay; }
.se-carta.nivel-especial .se-carta-brillo { background: linear-gradient(115deg, transparent 30%, rgba(255,120,200,.22) 40%, rgba(120,220,255,.28) 48%, rgba(255,230,140,.3) 56%, transparent 66%); background-size: 260% 100%; mix-blend-mode: screen; }
.se-carta.nivel-bronce .se-carta-brillo { opacity: .45; }
.se-carta-rayos { position: absolute; inset: 0; pointer-events: none; background: repeating-conic-gradient(from 0deg at 62% 30%, rgba(255,255,255,.18) 0 5deg, transparent 5deg 13deg); -webkit-mask: var(--escudo) 0 0 / 100% 100% no-repeat, radial-gradient(70% 50% at 62% 30%, #000, transparent); -webkit-mask-composite: source-in; mask: var(--escudo) 0 0 / 100% 100% no-repeat intersect, radial-gradient(70% 50% at 62% 30%, #000, transparent); mix-blend-mode: soft-light; }
.se-carta.nivel-especial .se-carta-rayos { background: repeating-conic-gradient(from 0deg at 62% 30%, rgba(247,215,126,.2) 0 4deg, transparent 4deg 12deg); mix-blend-mode: normal; }
.se-carta-chispas { position: absolute; inset: 0; pointer-events: none; }
.se-carta-chispas i { position: absolute; width: 10px; height: 10px; background: #ffe7a3; clip-path: polygon(50% 0, 60% 40%, 100% 50%, 60% 60%, 50% 100%, 40% 60%, 0 50%, 40% 40%); opacity: 0; animation: seChispa 2.6s ease-in-out infinite; }
.se-carta-chispas i:nth-child(1) { top: 14%; right: 16%; } .se-carta-chispas i:nth-child(2) { top: 42%; left: 9%; animation-delay: .7s; width: 7px; height: 7px; } .se-carta-chispas i:nth-child(3) { top: 52%; right: 10%; animation-delay: 1.3s; } .se-carta-chispas i:nth-child(4) { bottom: 16%; left: 22%; animation-delay: 1.9s; width: 6px; height: 6px; } .se-carta-chispas i:nth-child(5) { top: 7%; left: 30%; animation-delay: 2.2s; width: 6px; height: 6px; }
@keyframes seChispa { 0%, 100% { opacity: 0; transform: scale(.3) rotate(0); } 50% { opacity: 1; transform: scale(1) rotate(45deg); } }
.se-carta-arriba { position: relative; display: grid; grid-template-columns: 25% minmax(0, 1fr); min-height: 0; }
.se-carta-col { position: relative; z-index: 1; display: grid; justify-items: center; align-content: start; gap: 3px; padding-top: 7%; }
.se-carta-media { font-size: 20cqw; line-height: .8; font-weight: 900; font-stretch: 66%; letter-spacing: -0.04em; text-shadow: 0 1.5px 0 var(--relieve); }
.se-carta.nivel-especial .se-carta-media { background: linear-gradient(180deg, #fff2c0, #e9be55 60%, #b8892c); -webkit-background-clip: text; background-clip: text; color: transparent; text-shadow: none; filter: drop-shadow(0 0 8px rgba(247,207,107,.35)); }
.se-carta-pos { font-size: max(11px, 6.4cqw); font-weight: 850; line-height: 1; letter-spacing: .03em; padding-bottom: 5px; border-bottom: 1px solid color-mix(in oklab, currentColor 35%, transparent); }
.se-carta-escudo { position: relative; width: 10cqw; margin-top: 4px; display: grid; place-items: center; }
.se-carta-escudo svg { width: 100%; fill: color-mix(in oklab, var(--c) 66%, #6a6c72); stroke: rgba(255,255,255,.55); stroke-width: 1.4; filter: drop-shadow(0 1px 1.5px rgba(0,0,0,.3)); }
.se-carta-escudo b { position: absolute; top: 18%; font-size: max(11px, 5cqw); font-weight: 900; color: #fff; }
.se-carta-arte { position: relative; display: flex; align-items: flex-end; justify-content: center; min-height: 0; margin: 2% -4% 0 -2%; }
.se-cuerpo { height: 100%; width: 100%; display: flex; align-items: flex-end; justify-content: center; gap: 0; }
.se-cuerpo-vista { height: 100%; width: auto; max-width: 50%; flex: 0 1 auto; overflow: visible; }
/* Todo el cuerpo relleno, en el tono del metal; lo que entrenaste brilla en
   metal claro, más cuantas más series (04/12, pedido: "que esté todo relleno,
   como el muñeco"). */
.se-cuerpo .m { fill: currentColor; opacity: .58; }
.se-cuerpo .m.on { filter: drop-shadow(0 0 1.5px rgba(255,255,255,.5)); }
.se-carta.nivel-especial .se-cuerpo .m { opacity: .3; }
.se-carta.nivel-especial .se-cuerpo .m.on { filter: drop-shadow(0 0 3px rgba(247,207,107,.7)); }
.se-carta-sello { position: relative; margin: 4px 0 0; text-align: center; font-size: max(11px, 4.6cqw); font-weight: 850; letter-spacing: .04em; color: #f7d77e; }
.se-carta-nombre { position: relative; margin: 0; padding: 3% 0 2.5%; display: flex; align-items: center; gap: 6%; }
.se-carta-nombre::before, .se-carta-nombre::after { content: ""; flex: 1; height: 1px; background: linear-gradient(90deg, transparent, color-mix(in oklab, currentColor 45%, transparent)); }
.se-carta-nombre::after { background: linear-gradient(270deg, transparent, color-mix(in oklab, currentColor 45%, transparent)); }
.se-carta-nombre span { flex: none; max-width: 76%; overflow: hidden; font-size: 10.5cqw; line-height: 1; font-weight: 900; font-stretch: 64%; white-space: nowrap; text-shadow: 0 1px 0 var(--relieve); }
.se-carta-atributos { position: relative; margin: 0; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); row-gap: 1px; }
.se-carta-atributos > div { position: relative; display: flex; align-items: baseline; gap: 5%; padding: 4% 0 6% 7%; min-width: 0; }
.se-carta-atributos > div > i { position: absolute; left: 7%; right: 12%; bottom: 3px; height: 2px; border-radius: 2px; background: linear-gradient(90deg, currentColor calc(var(--f) * 100%), color-mix(in oklab, currentColor 18%, transparent) 0); opacity: .75; }
.se-carta-atributos > div:nth-child(even) { border-left: 1px solid color-mix(in oklab, currentColor 28%, transparent); }
.se-carta-atributos dd { order: -1; margin: 0; font-size: max(15px, 8.8cqw); line-height: .9; font-weight: 900; font-stretch: 70%; text-shadow: 0 1px 0 var(--relieve); }
.se-carta-atributos dt { font-size: max(11px, 4.5cqw); font-weight: 750; opacity: .82; white-space: nowrap; overflow: hidden; }
@container (max-width: 236px) {
  .se-carta-atributos > div { flex-direction: column; align-items: center; gap: 1px; padding: 3% 0 6%; }
  .se-carta-atributos > div > i { left: 22%; right: 22%; }
  .se-carta-atributos dd { font-size: max(15px, 9.4cqw); }
}
.se-carta-pie { position: relative; display: flex; align-items: center; justify-content: center; gap: 5px; padding-top: 3%; font-size: max(11px, 4.3cqw); font-weight: 750; opacity: .62; white-space: nowrap; }
.se-carta-pie svg { width: 5cqw; flex: none; }
.se-carta-lugar.chica .se-carta { width: min(56vw, 216px); }
.se-carta-lugar.mini .se-carta { width: 104px; padding: 15% 9% 17%; grid-template-rows: minmax(0, 1fr) auto; }
.se-carta-lugar.mini .se-carta-arriba { grid-template-columns: 1fr; }
.se-carta-lugar.mini .se-carta-col { padding-top: 14%; }
.se-carta-lugar.mini .se-carta-media { font-size: 34cqw; }
.se-carta-lugar.mini .se-carta-pos { font-size: 12px; border-bottom: 0; padding-bottom: 0; }
.se-carta-lugar.mini .se-carta-nombre span { font-size: 12px; font-stretch: 80%; font-weight: 800; }
.se-carta-lugar.mini .se-carta-nombre::before, .se-carta-lugar.mini .se-carta-nombre::after { display: none; }
.se-carta-lugar.mini .se-carta-nombre { justify-content: center; }
/* El dorso: la carta dada vuelta, con el borde y la pesa del color de su nivel. */
.se-dorso { --c: var(--luz-carta, var(--luz)); position: relative; width: min(66vw, 252px); aspect-ratio: 5 / 7.4; display: grid; place-items: center; filter: drop-shadow(0 0 26px color-mix(in oklab, var(--c) 45%, transparent)) drop-shadow(0 22px 34px rgba(0,0,0,.5)); }
.se-dorso .dorso-fondo { fill: #111216; }
.se-dorso .borde { fill: none; stroke: var(--c); stroke-width: 1.4; vector-effect: non-scaling-stroke; }
.se-dorso .borde.fino { stroke-width: .6; opacity: .6; }
.se-dorso-rayos { position: absolute; inset: 0; background: repeating-conic-gradient(from 0deg at 50% 46%, color-mix(in oklab, var(--c) 30%, transparent) 0 5deg, transparent 5deg 13deg); -webkit-mask: var(--escudo) 0 0 / 100% 100% no-repeat, radial-gradient(60% 45% at 50% 46%, #000, transparent); -webkit-mask-composite: source-in; mask: var(--escudo) 0 0 / 100% 100% no-repeat intersect, radial-gradient(60% 45% at 50% 46%, #000, transparent); }
.se-dorso-pesa { position: relative; width: 32%; color: var(--c); filter: drop-shadow(0 0 14px color-mix(in oklab, var(--c) 70%, transparent)); }
.se-dorso .se-carta-brillo { mix-blend-mode: screen; opacity: .5; }
.se-dorso.en-sobre { position: absolute; left: 8%; top: 7%; width: 84%; z-index: 0; }
.se-dorso.flotando { width: min(44vw, 176px); animation: seDorsoEntra .6s cubic-bezier(.23, 1, .32, 1) both, seFlota 3s ease-in-out .6s infinite; }
@keyframes seDorsoEntra { from { opacity: 0; transform: translateY(-30px) scale(.9); } }
/* La mejora: tu carta de la semana pasada contra ésta. */
/* Los atributos: tu media, de qué está hecha, y el detalle de cada nota. */
/* El final: la carta, la frase y lo que falta para subirla. */
@media (prefers-reduced-motion: reduce) {
  .se-intro, .se-intro-aro, .se-intro-scan, .se-dorso.en-sobre, .se-sobre-dedo, .se-polvo i, .se-carta-chispas i, .se-sobre.entero, .se-mejora-ahora, .se-delta { animation-duration: .01ms !important; animation-delay: 0ms !important; animation-iteration-count: 1 !important; }
}
`);

// ===================== LA SEMANA: EL SOBRE Y TU CARTA =====================
// (04/12, segunda vuelta; pedido: "pulí la carta y el paquete, que sea
// literalmente como un paquete, inspirate en el FIFA; que con el dedo lo
// vayas abriendo de a poco: si freno el dedo, se deja de abrir; que se rompa
// como un sobre", "en la carta, en vez de una mancuerna, otra cosa", "que
// haya rangos: bronce si fue muy malo, plata, oro o una especial tipo TOTW").
// El sobre se rompe por la línea de arriba al deslizar el dedo; la carta es
// la de un jugador: tu foto (o la silueta), tu nombre, la media, la posición,
// el escudo de tu rutina y seis atributos en dos columnas.
const mediaDe = (nota) => (nota == null ? null : Math.max(1, Math.min(99, Math.round(nota * 10))));
const NIVELES_CARTA = {
  bronce: { k: "bronce", nombre: "Bronce", luz: "#e0a77c" },
  plata: { k: "plata", nombre: "Plata", luz: "#e4e8ef" },
  oro: { k: "oro", nombre: "Oro", luz: "#f3d68a" },
  especial: { k: "especial", nombre: "Equipo de la semana", luz: "#ffd36b" },
};
function nivelDeCarta(media) {
  if (media == null) return NIVELES_CARTA.bronce;
  if (media >= 90) return NIVELES_CARTA.especial;
  if (media >= 75) return NIVELES_CARTA.oro;
  if (media >= 60) return NIVELES_CARTA.plata;
  return NIVELES_CARTA.bronce;
}
// El escudo de la carta (el contorno de las cartas de fútbol), en un SVG
// que se estira al tamaño de la carta.
const ESCUDO = "M50 0 C55 3.2 62 4.6 70 4.6 L86 4.6 C90.5 4.6 93 6 94.6 9 L100 9 L100 80 C100 85 97.6 87.6 93.6 89.4 L57 98.4 C52.4 99.6 47.6 99.6 43 98.4 L6.4 89.4 C2.4 87.6 0 85 0 80 L0 9 L5.4 9 C7 6 9.5 4.6 14 4.6 L30 4.6 C38 4.6 45 3.2 50 0 Z";
// El mismo contorno como máscara de CSS (para el brillo y los rayos).
const ESCUDO_MASCARA = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' preserveAspectRatio='none'><path d='${ESCUDO}'/></svg>`)}")`;
// Tu nombre y tu sexo (para el muñeco de la carta).
function useFotoDelPerfil() {
  const perfil = (() => { try { return loadActive(); } catch { return null; } })();
  const p = (() => { try { return loadProfiles()[perfil] || null; } catch { return null; } })();
  const nombre = String(p?.name || perfil || "").trim().split(/\s+/)[0] || "";
  return { nombre, mujer: p?.sex === "F" };
}
// TU CUERPO DE LA SEMANA (la "foto" de la carta; 04/12, pedido: "pensemos qué
// poner en la foto de la carta"): el muñeco de facetas de la app, de frente y
// de espaldas, grabado en el metal; cada músculo que entrenaste, más marcado
// cuantas más series le diste. Con `silueta`, el muñeco entero en dorado (el
// sobre: todavía no sabés qué trabajaste).
let GRUPO_DE_MUSCULO = null;
function grupoDeMusculo(nombre) {
  if (!GRUPO_DE_MUSCULO) {
    GRUPO_DE_MUSCULO = {};
    MUSCLE_GROUPS.forEach((g) => { GRUPO_DE_MUSCULO[g.label] = g.key; });
    EXERCISE_LIBRARY.forEach((e) => { if (e.muscle && e.group && !GRUPO_DE_MUSCULO[e.muscle]) GRUPO_DE_MUSCULO[e.muscle] = e.group; });
  }
  return GRUPO_DE_MUSCULO[nombre] || null;
}
function CuerpoCarta({ musculos = [], mujer = false, silueta = false, id = "c" }) {
  const max = Math.max(1, ...musculos.map((m) => m.series || 0));
  const nivel = {};
  musculos.forEach((m) => {
    const slug = BODY_HIGHLIGHTER_SLUG_MAP[grupoDeMusculo(m.nombre)];
    if (slug) nivel[slug] = Math.max(nivel[slug] || 0, (m.series || 0) / max);
  });
  if (nivel.trapezius) nivel.neck = nivel.trapezius;
  if (nivel.calves) { nivel["left-soleus"] = nivel.calves; nivel["right-soleus"] = nivel.calves; }
  const vista = (orden, puntos, lado) => (
    <svg viewBox="0 0 100 200" className={`se-cuerpo-vista ${lado}`} aria-hidden="true">
      {!silueta && <defs><linearGradient id={`se-brillo-${id}-${lado}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffffff" /><stop offset=".45" stopColor="#d9dbe0" /><stop offset=".7" stopColor="#f7f7f5" /><stop offset="1" stopColor="#9da1a9" /></linearGradient></defs>}
      {silueta && <defs><linearGradient id={`se-oro-${id}-${lado}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f6f6f3" /><stop offset=".45" stopColor="#aeb2ba" /><stop offset=".7" stopColor="#e4e5e8" /><stop offset="1" stopColor="#767b84" /></linearGradient></defs>}
      {orden.map(([slug]) => (puntos[slug] || []).map((pts, i) => (
        <polygon key={`${slug}${i}`} points={pts}
          className={silueta ? "s" : nivel[slug] ? "m on" : "m"}
          fill={silueta ? `url(#se-oro-${id}-${lado})` : undefined}
          style={!silueta && nivel[slug] ? { fill: `url(#se-brillo-${id}-${lado})`, opacity: (0.55 + 0.45 * nivel[slug]).toFixed(2) } : undefined} />
      )))}
    </svg>
  );
  const ant = mujer ? MUJER_ANTERIOR_POLY_POINTS : ANTERIOR_POLY_POINTS;
  const post = mujer ? MUJER_POSTERIOR_POLY_POINTS : POSTERIOR_POLY_POINTS;
  return (
    <div className={`se-cuerpo ${silueta ? "silueta" : ""}`}>
      {vista(ANTERIOR_POLY_ORDER, ant, "frente")}
      {!silueta && vista(POSTERIOR_POLY_ORDER, post, "espalda")}
    </div>
  );
}
// El fondo de metal de la carta y del dorso: el escudo, el dibujo de su nivel,
// la luz de arriba, el marco de adentro y la piedrita de la punta.
function MetalCarta({ nivel, id }) {
  return (
    <svg className="se-carta-fondo" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id={`se-metal-${id}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" className="m1" /><stop offset=".42" className="m2" /><stop offset=".68" className="m3" /><stop offset="1" className="m2" /></linearGradient>
        <pattern id={`se-dibujo-${id}`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform={nivel.k === "bronce" ? "rotate(0)" : "rotate(-32)"}>
          {nivel.k === "bronce" && <rect width="6" height=".35" y="2" className="raya" />}
          {nivel.k === "plata" && <rect width="1.6" height="6" className="raya" />}
        </pattern>
        <radialGradient id={`se-luz-${id}`} cx=".55" cy=".3" r=".6"><stop offset="0" className="l1" /><stop offset="1" className="l2" /></radialGradient>
      </defs>
      <path d={ESCUDO} fill={`url(#se-metal-${id})`} />
      <path d={ESCUDO} fill={`url(#se-dibujo-${id})`} />
      <path d={ESCUDO} fill={`url(#se-luz-${id})`} />
      <path d={ESCUDO} className="borde" transform="translate(3.4 3.6) scale(.932)" />
      <path d={ESCUDO} className="borde fino" transform="translate(5.2 5.6) scale(.896)" />
      <path d="M50 1.6 L52.2 4.6 L50 7.6 L47.8 4.6 Z" className="piedra" />
    </svg>
  );
}
function CartaSemana({ sello = "Equipo de la semana", media, nivel, posicion, nombre, musculos = [], mujer = false, fechas = "", atributos, rutina, chica = false, mini = false, gris = false }) {
  const carta = useRef(null);
  const inclinar = (e) => {
    const el = carta.current;
    if (!el || chica || mini) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty("--rx", `${-y * 12}deg`); el.style.setProperty("--ry", `${x * 14}deg`);
  };
  const soltar = () => { const el = carta.current; if (!el) return; el.style.removeProperty("--rx"); el.style.removeProperty("--ry"); };
  const id = `${nivel.k}-${mini ? "m" : chica ? "c" : "g"}${gris ? "-g" : ""}`;
  return (
    <div className={`se-carta-lugar ${chica ? "chica" : ""} ${mini ? "mini" : ""}`}>
      <div ref={carta} className={`se-carta nivel-${nivel.k} ${gris ? "gris" : ""}`} style={{ "--escudo": ESCUDO_MASCARA }} onPointerMove={inclinar} onPointerLeave={soltar} onPointerUp={soltar}>
        <MetalCarta nivel={nivel} id={id} />
        {(nivel.k === "oro" || nivel.k === "especial") && <span className="se-carta-rayos" aria-hidden="true" />}
        <span className="se-carta-brillo" aria-hidden="true" />
        {nivel.k === "especial" && <span className="se-carta-chispas" aria-hidden="true"><i /><i /><i /><i /><i /></span>}
        <div className="se-carta-arriba">
          <div className="se-carta-col">
            <span className="se-carta-media num-display">{media ?? "–"}</span>
            <span className="se-carta-pos">{posicion}</span>
            {!mini && rutina && (
              <span className="se-carta-escudo" style={{ "--c": rutina.color || "#8a8c92" }} title={rutina.nombre} aria-hidden="true">
                <svg viewBox="0 0 24 28"><path d="M12 1 L22 4.5 V13 C22 20 17.5 24.6 12 27 C6.5 24.6 2 20 2 13 V4.5 Z" /></svg>
                <b>{rutina.nombre.slice(0, 1)}</b>
              </span>
            )}
          </div>
          {!mini && <div className="se-carta-arte" aria-hidden="true"><CuerpoCarta musculos={musculos} mujer={mujer} id={id} /></div>}
        </div>
        {nivel.k === "especial" && !mini && <p className="se-carta-sello">{sello}</p>}
        <p className="se-carta-nombre"><span>{nombre || "Vos"}</span></p>
        {!mini && (
          <dl className="se-carta-atributos">
            {atributos.map((a) => <div key={a.k} style={{ "--f": a.n == null ? 0 : Math.min(1, a.n / 10) }}><dt>{a.largo}</dt><dd className="num-display">{a.v}</dd><i aria-hidden="true" /></div>)}
          </dl>
        )}
        {!mini && <span className="se-carta-pie" aria-hidden="true"><MarcaPesa />{fechas && <span>{fechas}</span>}</span>}
      </div>
    </div>
  );
}
// El dorso: la carta dada vuelta, oscura, con el borde y la pesa del color de
// su nivel. Es lo que sale del sobre antes de darse vuelta.
function DorsoCarta({ nivel, className = "" }) {
  return (
    <div className={`se-dorso nivel-${nivel.k} ${className}`} style={{ "--escudo": ESCUDO_MASCARA }} aria-hidden="true">
      <svg className="se-carta-fondo" viewBox="0 0 100 100" preserveAspectRatio="none">
        <path d={ESCUDO} className="dorso-fondo" />
        <path d={ESCUDO} className="borde" transform="translate(3.4 3.6) scale(.932)" />
        <path d={ESCUDO} className="borde fino" transform="translate(5.2 5.6) scale(.896)" />
      </svg>
      <span className="se-dorso-rayos" />
      <MarcaPesa className="se-dorso-pesa" />
      <span className="se-carta-brillo" />
    </div>
  );
}
// ============ TU AÑO: EL SOBRE, LA CARTA DEL AÑO Y LAS HISTORIAS ============
// (18/12, pedido: "el paquete como del FIFA, meterlo en el resumen anual y que
// el semanal sea algo más simple"). El año abre con el sobre: lo rompés con el
// dedo y sale tu carta del año, con tu cuerpo del año grabado en el metal, las
// cuatro notas y su nivel. Después siguen las historias simples de siempre.
// Strava hace lo mismo en su Year in Sport 2026: cartas coleccionables, con
// ediciones Rare y Legendary para el 10 % y el 2 % de arriba (9to5Mac,
// 11/12/2026). Sin datos para la carta (muy pocas semanas), van las historias.
const POSICIONES = [["pecho", "Pec"], ["pectoral", "Pec"], ["espalda", "Esp"], ["dorsal", "Esp"], ["hombro", "Hom"], ["deltoid", "Hom"], ["cuadri", "Pie"], ["isquio", "Pie"], ["femoral", "Pie"], ["pierna", "Pie"], ["gemelo", "Pie"], ["pantorr", "Pie"], ["glute", "Glu"], ["bicep", "Bra"], ["tricep", "Bra"], ["antebrazo", "Bra"], ["abdom", "Cor"], ["core", "Cor"], ["trapecio", "Esp"]];
function posicionDe(musculo) {
  const m = String(musculo || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  return (POSICIONES.find(([k]) => m.includes(k)) || [null, "Gym"])[1];
}
function cartaDelAnio({ anio, data, logs, racha }) {
  if (!data) return null;
  const fechas = (data.diasVolumen || []).map((d) => d.date).sort();
  if (!fechas.length) return null;
  const volumenPorMes = Array.from({ length: 12 }, () => 0);
  (data.diasVolumen || []).forEach((d) => { volumenPorMes[Number(d.date.slice(5, 7)) - 1] += d.volumen || 0; });
  const primera = new Date(`${fechas[0]}T12:00:00`);
  primera.setDate(primera.getDate() + 42);
  const filas = resumenDeCiclo(logs || {}, localDateStr(primera), `${anio + 1}-01-01`).filas;
  const hoy = todayStr();
  const hasta = hoy.startsWith(String(anio)) ? hoy : `${anio}-12-31`;
  const r = notasDelAnio({ fechas, hasta, volumenPorMes, filas, racha });
  // Con dos notas (asistencia y constancia) cinco semanas daban un 99 y la carta
  // más alta: hacen falta tres.
  if (r.nota == null || r.cuantas < 3) return null;
  const v = (x) => (x == null ? "–" : Math.min(99, Math.round(x * 10)));
  const activas = new Set(fechas.map((f) => localDateStr(lunesDe(new Date(`${f}T12:00:00`))))).size;
  return {
    ...r, racha, activas,
    media: mediaDe(r.nota),
    atributos: [
      { k: "asistencia", largo: "Asistencia", n: r.notas.asistencia, v: v(r.notas.asistencia), dato: `${activas} ${activas === 1 ? "semana" : "semanas"} con entrenamiento` },
      { k: "mejor", largo: "Rendimiento", n: r.notas.mejor, v: v(r.notas.mejor), dato: `${r.subieron} de ${r.ejercicios} ejercicios superaron su marca` },
      { k: "carga", largo: "Carga", n: r.notas.carga, v: v(r.notas.carga), dato: "Tus últimos meses contra los primeros" },
      { k: "constancia", largo: "Constancia", n: r.notas.constancia, v: v(r.notas.constancia), dato: `${racha} ${racha === 1 ? "semana seguida" : "semanas seguidas"}, tu mejor racha` },
    ],
  };
}

// ============================ LA SEGUNDA VUELTA (18/12) ============================
// Pedido: "el resumen semanal, con ese sketch como de escrito, abandonarlo lo
// más posible; cambiar el formato del calendario; se ve saturado", "que el
// anual sea como el de Spotify, pero que una de las secciones sea el sobre",
// "innová más, no te pegues a lo que ya está hecho". Las dos piezas comparten
// lo mismo: pantalla entera en grafito, una idea por pantalla, números enormes
// en Mona Sans (angosta para el número, ancha para el nombre) y el color sólo
// donde está el dato. La semana es el dial y el año, la letra cinética (elegidos
// el 21/12; el pulso, los discos y la barra del año se descartaron).
// Un número que sube de 0 a `hasta` (el contador del Wrapped).
function useCuenta(hasta, activo = true, dura = 1100) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!activo) return undefined;
    let raf = 0;
    const t0 = performance.now();
    const quieto = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const paso = (t) => { const k = quieto ? 1 : Math.min(1, (t - t0) / dura); setV(hasta * (1 - (1 - k) ** 3)); if (k < 1) raf = requestAnimationFrame(paso); };
    raf = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(raf);
  }, [hasta, activo, dura]);
  return v;
}
const LETRAS = ["L", "M", "M", "J", "V", "S", "D"];
const NOMBRES_DIA = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];
const pastel = (c) => `color-mix(in oklab, ${c || "#8a8c92"} 78%, white)`;
// Un número enorme que entra siempre: la letra se achica según cuántos
// caracteres tiene (--n), y se mide con el valor final para que no salte.
const enormeEstilo = (texto) => ({ "--n": Math.max(3, String(texto).length) });
const veces = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
const marcaEnTexto = (m, unit) => (m.kg > 0 ? `${m.reps} × ${conComa(Math.round(kgToDisplay(m.kg, unit) * 10) / 10)} ${weightLabel(unit)}` : `${m.reps} reps`);
// Las flechas del teclado pasan las pantallas, y el foco entra a la ventana.
function useVentana(ref, irA) {
  const ir = useRef(irA);
  useEffect(() => { ir.current = irA; });
  useEffect(() => {
    const antes = document.activeElement;
    ref.current?.focus({ preventScroll: true });
    const tecla = (e) => { if (e.key === "ArrowRight") ir.current(1); else if (e.key === "ArrowLeft") ir.current(-1); };
    window.addEventListener("keydown", tecla);
    return () => { window.removeEventListener("keydown", tecla); if (antes?.isConnected) antes.focus?.({ preventScroll: true }); };
  }, [ref]);
}

// DIAL: la semana es la esfera del reloj de pared, en siete gajos; los días
// que fuiste se encienden en orden con su color.
// "Espalda baja" no se parte al cambiar de renglón.
const pegado = (t) => t.replace(/ /g, "\u00a0");
function SemanaDial({ dias, centro, sub }) {
  const R = 92, C = 2 * Math.PI * R, hueco = 10, largo = C / 7 - hueco;
  return (
    <div className="ws-dial" role="img" aria-label={`Fuiste ${dias.filter((d) => d.series).map((d) => d.nombre).join(", ") || "ningún día"}`}>
      <svg viewBox="0 0 240 240" aria-hidden="true">
        {dias.map((d, i) => (
          <circle key={i} cx="120" cy="120" r={R} className={d.series ? "gajo on" : "gajo"} style={{ "--c": pastel(d.color), "--i": i, strokeDasharray: `${largo} ${C - largo}`, strokeDashoffset: -(i * (C / 7)) + C / 4 - hueco / 2 }} />
        ))}
        {dias.map((d, i) => { const a = ((i + 0.5) / 7) * 2 * Math.PI - Math.PI / 2; return <text key={i} x={120 + 116 * Math.cos(a)} y={120 + 116 * Math.sin(a) + 4} className={d.series ? "letra on" : "letra"}>{d.l}</text>; })}
      </svg>
      <div className="ws-dial-centro"><b className="ws-num">{centro}</b><small>{sub}</small></div>
    </div>
  );
}

// ---------- LA SEMANA ----------
// Tres pantallas, una idea por pantalla: la semana (el formato elegido), lo
// que levantaste contra la semana pasada y tu mejor marca. Se pasa con un
// toque a la derecha; a la izquierda vuelve.
function SemanaNueva({ data, onClose }) {
  useAndroidBack(onClose);
  const unit = useWeightUnit();
  const u = weightLabel(unit);
  const [i, setI] = useState(0);
  const vol = Math.round(kgToDisplay(data?.volumen || 0, unit));
  const caja = useRef(null);
  const marca = (data?.marcas || [])[0];
  // Sin kilos (peso corporal o cardio) no hay "Levantaste 0": van las series o los minutos.
  const { mujer } = useFotoDelPerfil();
  // 28/12 (pedido: "es muy simple, le falta"): cuatro pantallas con cuerpo. Los
  // días con su nombre, lo que trabajaste en el muñeco, los kilos contra las
  // otras semanas y lo mejor de la semana, haya récord o no.
  const vistos = [...new Set((data?.musculos || []).filter((m) => grupoDeMusculo(m.nombre)).map((m) => musculoPrincipal(m.nombre)))].slice(0, 3);
  const mejor = marca ? null : (data?.topEjercicios || []).filter((e) => e.mejor?.reps > 0).sort((a, b) => (b.volumen || 0) - (a.volumen || 0))[0];
  const pantallas = ["semana", ...(vistos.length ? ["cuerpo"] : []), ...(vol > 0 ? ["volumen"] : ["series"]), ...(marca ? ["marca"] : mejor ? ["mejor"] : [])];
  const cuenta = useCuenta(vol, pantallas[i] === "volumen");
  const ultima = i === pantallas.length - 1;
  const mover = (n) => setI((k) => Math.max(0, Math.min(pantallas.length - 1, k + n)));
  useVentana(caja, mover);
  if (!data || typeof document === "undefined") return null;
  const lunes = data.lunes ? new Date(`${data.lunes}T12:00:00`) : lunesDe(new Date());
  const porFecha = Object.fromEntries((data.diasDetalle || []).map((d) => [d.date, d]));
  const dias = LETRAS.map((l, k) => { const d = new Date(lunes); d.setDate(lunes.getDate() + k); const f = localDateStr(d); return { l, f, nombre: NOMBRES_DIA[k], ...(porFecha[f] || {}) }; });
  const planeados = data.planeados || 0;
  const deMas = planeados > 0 ? data.dias - planeados : 0;
  const subDial = !planeados ? (data.dias === 1 ? "día" : "días") : deMas > 0 ? `días, ${deMas} de más` : `de ${planeados} ${planeados === 1 ? "día" : "días"}`;
  const soloCardio = data.series > 0 && data.seriesCardio === data.series && data.minutosCardio > 0;
  const contra = data.anterior?.soloDescarga ? "la semana de descarga" : "la semana pasada";
  const historia = data.historia || [];
  const maxH = Math.max(1, ...historia.map((h) => h.volumen));
  const domingo = new Date(lunes); domingo.setDate(lunes.getDate() + 6);
  const fechas = `${lunes.getDate()}/${lunes.getMonth() + 1} al ${domingo.getDate()}/${domingo.getMonth() + 1}`;
  const tocar = (e) => {
    if (e.target.closest("button")) return;
    const r = e.currentTarget.getBoundingClientRect();
    if (e.clientX - r.left < r.width * 0.3) mover(-1);
    else if (!ultima) { haptic(6); mover(1); }
  };
  const p = pantallas[i];
  const tono = pastel(dias.find((d) => d.series)?.color || "#7aa2ff");
  return createPortal(
    <div ref={caja} tabIndex={-1} className="ws" role="dialog" aria-modal="true" aria-label={`Tu semana ${numeroDeSemana(lunes)}`} style={{ "--tono": tono, "--luz": { semana: tono, cuerpo: "#8fe0c4", volumen: "#8fb4ff", series: "#8fb4ff", marca: "#e8c56f", mejor: "#c7a6ff" }[p] }}>
      <span className="ws-luz" aria-hidden="true" />
      <div className="ws-arriba">
        <span className="ws-chip">Semana {numeroDeSemana(lunes)} · {fechas}</span>
        <button onClick={onClose} aria-label="Cerrar" className="ws-redondo"><X size={18} /></button>
      </div>
      <div className="ws-escena" onClick={tocar}>
        <div key={p} className={`ws-pantalla de-${p}`} aria-live="polite">
          {p === "semana" && (<>
            <p className="ws-frase">Tu semana</p>
            <SemanaDial dias={dias} centro={data.dias} sub={subDial} />
            <ul className="ws-dias">{dias.filter((d) => d.series).map((d) => <li key={d.f} style={{ "--c": pastel(d.color) }}><i aria-hidden="true" />{capitalizar(d.nombre)}{d.etiqueta ? <b>{d.etiqueta}</b> : null}</li>)}</ul>
            {data.rachaSemanas >= 2 && <p className="ws-pildora">{data.rachaSemanas >= 8 ? "8 semanas seguidas o más" : `${data.rachaSemanas} semanas seguidas`}</p>}
          </>)}
          {p === "cuerpo" && (<>
            <p className="ws-frase">Trabajaste</p>
            <div className="ws-cuerpo" role="img" aria-label={`Lo que más trabajaste: ${vistos.join(", ")}`}><CuerpoCarta musculos={data.musculos} mujer={mujer} id="sem" /></div>
            <p className="ws-nombre chico">{vistos.length > 1 ? `${vistos.slice(0, -1).map(pegado).join(", ")} y ${pegado(vistos.at(-1).toLowerCase())}` : vistos[0]}</p>
            <p className="ws-sub">{data.series} {data.series === 1 ? "serie" : "series"} en total</p>
          </>)}
          {p === "mejor" && (<>
            <p className="ws-frase">Lo más fuerte de la semana</p>
            <p className="ws-nombre">{mejor.nombre}</p>
            {mejor.mejor.kg > 0
              ? <p className="ws-enorme" style={enormeEstilo(`${mejor.mejor.reps}×${conComa(Math.round(kgToDisplay(mejor.mejor.kg, unit) * 10) / 10)}`)}>{mejor.mejor.reps}<span>×</span>{conComa(Math.round(kgToDisplay(mejor.mejor.kg, unit) * 10) / 10)}<small>{u}</small></p>
              : <p className="ws-enorme">{mejor.mejor.reps}<small>reps</small></p>}
            <p className="ws-sub">{data.soloDescarga ? "En semana de descarga" : "Tu mejor serie"}</p>
          </>)}
          {p === "volumen" && (<>
            <p className="ws-frase">Levantaste</p>
            <p className="ws-enorme" style={enormeEstilo(numeroAR(vol, 0))}><span className="sr-only">{numeroAR(vol, 0)} {u}</span><b aria-hidden="true">{numeroAR(Math.round(cuenta), 0)}</b><small aria-hidden="true">{u}</small></p>
            {data.soloDescarga ? <p className="ws-pildora">Semana de descarga: menos, a propósito</p>
              : typeof data.vsAnterior === "number" && <p className={`ws-pildora ${data.vsAnterior > 0 ? "sube" : ""}`}>{data.vsAnterior === 0 ? `Igual que ${contra}` : `${Math.abs(data.vsAnterior)} % ${data.vsAnterior > 0 ? "más" : "menos"} que ${contra}`}</p>}
            {historia.length > 1 && (
              <div className="ws-historia" aria-hidden="true">
                {historia.map((h, k) => <span key={k} className={h.actual ? "actual" : ""}><i style={{ "--f": h.volumen / maxH, "--i": k }} /><small>{h.actual ? "Ésta" : h.etiqueta}</small></span>)}
              </div>
            )}
          </>)}
          {p === "marca" && (<>
            <p className="ws-frase">Tu mejor marca</p>
            <p className="ws-nombre">{marca.exercise}</p>
            {marca.kg > 0
              ? <p className="ws-enorme oro" style={enormeEstilo(`${marca.reps}×${conComa(Math.round(kgToDisplay(marca.kg, unit) * 10) / 10)}`)}>{marca.reps}<span>×</span>{conComa(Math.round(kgToDisplay(marca.kg, unit) * 10) / 10)}<small>{u}</small></p>
              : <p className="ws-enorme oro">{marca.reps}<small>reps</small></p>}
            {data.records > 1 && <p className="ws-sub">y {data.records - 1} {data.records === 2 ? "récord más" : "récords más"} esta semana</p>}
          </>)}
          {p === "series" && (<>
            <p className="ws-frase">Hiciste</p>
            <p className="ws-enorme">{soloCardio ? data.minutosCardio : data.series || 0}<small>{soloCardio ? "min de cardio" : data.series === 1 ? "serie" : "series"}</small></p>
            {!marca && !soloCardio && <p className="ws-sub">{data.soloDescarga ? "Descargaste: la que viene, con todo." : data.primera ? "Son tus primeras marcas: desde acá se compara." : "Sin récords esta semana: la que viene, por uno."}</p>}
          </>)}
        </div>
      </div>
      <div className="ws-abajo">
        <span className="ws-puntos" aria-hidden="true">{pantallas.map((x, k) => <i key={x} className={k === i ? "on" : ""} />)}</span>
        {ultima ? <button onClick={onClose} className="ws-boton">Listo</button>
          : <button onClick={() => { haptic(6); mover(1); }} className="ws-redondo blanco" aria-label="Siguiente"><ChevronRight size={20} /></button>}
      </div>
    </div>,
    capaDeVentanas()
  );
}

// ---------- LA FUNDA: tu carta del año, una historia más ----------
// (pedido: "que una de las secciones sea esto del sobre, reducido; no tomes
// los conceptos iguales"). En vez del sobre que se rompe, una funda de
// grafito con la carta adentro: la subís con el dedo (o tocás) y sale, gira
// en 3D y queda de frente (el giro de carta del Wrapped 2026).
function FundaCarta({ carta, nivel, data, nombre, mujer, anio, yaFuera, onFuera }) {
  const [estado, setEstado] = useState(yaFuera ? "fuera" : "adentro"); // adentro | tirando | fuera
  const [y, setY] = useState(0);
  const desde = useRef(null);
  const afuera = useRef(!!yaFuera);
  const sacar = () => { if (afuera.current) return; afuera.current = true; haptic([0, 25, 40, 50]); setEstado("fuera"); setY(0); onFuera?.(); };
  const bajar = (e) => { if (estado === "fuera") return; desde.current = e.clientY; try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* sin captura */ } };
  const mover = (e) => {
    if (desde.current == null || estado === "fuera") return;
    const d = Math.max(0, desde.current - e.clientY);
    setY(d); setEstado("tirando");
    if (d > 120) { desde.current = null; sacar(); }
  };
  const soltar = () => { if (desde.current == null) return; desde.current = null; if (y > 50) sacar(); else { setY(0); setEstado("adentro"); } };
  const musculo = data.topMusculo?.nombre ? musculoPrincipal(data.topMusculo.nombre) : null;
  return (
    <div className={`wr-funda-escena ${estado}`}>
      <div className="wr-carta-giro" style={{ "--y": `${-y}px` }}>
        <div className="wr-cara dorso"><DorsoCarta nivel={nivel} /></div>
        <div className="wr-cara frente"><CartaSemana sello="Equipo del año" media={carta.media} nivel={nivel} posicion={posicionDe(musculo)} nombre={nombre} musculos={data.musculos || []} mujer={mujer} fechas={String(anio)} atributos={carta.atributos} chica /></div>
      </div>
      <button type="button" className="wr-funda" tabIndex={estado === "fuera" ? -1 : 0} aria-hidden={estado === "fuera"} onPointerDown={bajar} onPointerMove={mover} onPointerUp={soltar} onPointerCancel={soltar} onClick={() => { if (y < 6) sacar(); }} aria-label="Sacar tu carta del año">
        <span className="wr-funda-ranura" aria-hidden="true" />
        <span className="wr-funda-marca"><MarcaPesa />Carta del año</span>
        <b className="wr-funda-anio">{anio}</b>
      </button>
    </div>
  );
}

// ---------- TU AÑO ----------
// Historias a pantalla entera, como el Wrapped, en letra cinética: una frase
// corta, un número enorme que se estira o cuenta y el movimiento que dice el dato.
const leyendoOQuieto = () => typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
const LUCES = { tapa: "#c9ccd4", dias: "#8fb4ff", kilos: "#f2b36b", carta: "#e8c56f", ejercicio: "#8fe0c4", mes: "#c7a6ff", racha: "#ff9b8a", final: "#e9eaee" };
function TuAnioNuevo({ anio, logs, trainingSessions, nombre: nombreProp = "", onClose }) {
  useAndroidBack(onClose);
  const unit = useWeightUnit();
  const { nombre: nombrePerfil, mujer } = useFotoDelPerfil();
  const data = useMemo(() => computePrefixRecap(logs || {}, trainingSessions || [], String(anio)), [anio, logs, trainingSessions]);
  const racha = useMemo(() => rachaDeSemanas((data?.diasVolumen || []).map((d) => d.date)), [data]);
  const carta = useMemo(() => cartaDelAnio({ anio, data, logs, racha }), [anio, data, logs, racha]);
  const [i, setI] = useState(0);
  const [pausa, setPausa] = useState(false);
  const [cartaFuera, setCartaFuera] = useState(false);
  const peso = pesoGrande(data?.volumen || 0, unit);
  const elefantes = Math.round((data?.volumen || 0) / 6000);
  const caja = useRef(null);
  const apreto = useRef(0);
  const top = (data?.topEjercicios || [])[0];
  const meses = data?.meses || [];
  const mesTop = meses.length ? meses.reduce((m, x) => (x.dias > m.dias ? x : m), meses[0]) : null;
  const pantallas = data ? ["tapa", "dias", ...(data.volumen > 0 ? ["kilos"] : []), ...(carta ? ["carta"] : []), ...(top ? ["ejercicio"] : []), ...(mesTop?.dias ? ["mes"] : []), ...(racha >= 2 ? ["racha"] : []), "final"] : [];
  const p = pantallas[i];
  const ultima = i === pantallas.length - 1;
  const espera = p === "carta" && !cartaFuera;
  const diasCuenta = useCuenta(data?.dias || 0, p === "dias", 1300);
  const tonCuenta = useCuenta(peso.valor, p === "kilos", 1300);
  // Con "reducir movimiento" no pasan solas: las pasás vos.
  const [solas] = useState(() => !leyendoOQuieto());
  const mover = (n) => { if (n > 0 && espera) return; setPausa(false); setI((k) => Math.max(0, Math.min(pantallas.length - 1, k + n))); };
  useVentana(caja, mover);
  if (!data || typeof document === "undefined") return null;
  const nivel = carta ? nivelDeCarta(carta.media) : null;
  const nombre = nombreProp || nombrePerfil;
  const tocar = (e) => {
    if (e.target.closest("button, .wr-funda-escena")) return;
    // Mantener apretado es para frenar y leer: al soltar no pasa de historia.
    if (performance.now() - apreto.current > 350) return;
    const r = e.currentTarget.getBoundingClientRect();
    mover(e.clientX - r.left < r.width * 0.3 ? -1 : 1);
  };
  const nombreMes = (m) => capitalizar(NOMBRES_MES[m]);
  const maxMes = Math.max(1, ...meses.map((m) => m.dias));
  const puntos = Math.min(366, data.dias || 0);
  return createPortal(
    <div ref={caja} tabIndex={-1} className="wr" role="dialog" aria-modal="true" aria-label={`Tu ${anio} en el gimnasio`} style={{ "--luz": LUCES[p] || "#c9ccd4" }}>
      <span className="wr-luz" aria-hidden="true" />
      <div className="wr-barras" aria-hidden="true">
        {pantallas.map((x, k) => <span key={x} onAnimationEnd={() => { if (k === i && !ultima && !espera) mover(1); }} className={k < i || (k === i && (ultima || !solas)) ? "llena" : k === i ? (pausa || espera ? "corre pausa" : "corre") : ""} style={k === i ? { animationDuration: p === "carta" ? "7s" : "5.2s" } : undefined} />)}
      </div>
      <div className="wr-arriba">
        <span className="ws-chip">Tu {anio}</span>
        <button onClick={onClose} aria-label="Cerrar" className="ws-redondo"><X size={18} /></button>
      </div>
      <div className="wr-escena" onClick={tocar} onPointerDown={(e) => { if (!e.target.closest("button, .wr-funda-escena")) { apreto.current = performance.now(); setPausa(true); } }} onPointerCancel={() => setPausa(false)} onPointerUp={() => setPausa(false)} onPointerLeave={() => setPausa(false)}>
        <div key={p} className={`wr-historia de-${p}`} aria-live="polite">
          {p === "tapa" && (<>
            <p className="wr-frase">{nombre ? `${nombre}, esto fue` : "Esto fue"}</p>
            <p className="wr-anio" aria-label={String(anio)}>{String(anio).split("").map((c, k) => <span key={k} style={{ "--i": k }}>{c}</span>)}</p>
            <p className="wr-sub">en el gimnasio</p>
          </>)}
          {p === "dias" && (<>
            <p className="wr-frase">Fuiste</p>
            <p className="wr-enorme"><span className="sr-only">{data.dias}</span><b aria-hidden="true">{Math.round(diasCuenta)}</b></p>
            <p className="wr-sub">{data.dias === 1 ? "día" : "días"}</p>
            <div className={`wr-lluvia ${puntos > 160 ? "tupida" : ""}`} aria-hidden="true">{Array.from({ length: puntos }, (_, k) => <i key={k} style={{ "--d": `${Math.round(k * (1400 / Math.max(1, puntos)))}ms` }} />)}</div>
          </>)}
          {p === "kilos" && (<>
            <p className="wr-frase">Levantaste</p>
            <p className="wr-enorme" style={enormeEstilo(numeroAR(peso.valor, peso.dec))}><span className="sr-only">{numeroAR(peso.valor, peso.dec)}</span><b aria-hidden="true">{numeroAR(tonCuenta, peso.dec)}</b></p>
            <p className="wr-sub">{peso.unidad}</p>
            {data.volumen >= 6000 && <p className="wr-nota">Como {numeroAR(elefantes, 0)} {elefantes === 1 ? "elefante" : "elefantes"}, de a una serie</p>}
          </>)}
          {p === "carta" && (<>
            <p className="wr-frase">{cartaFuera ? (nivel.k === "especial" ? "Equipo del año" : `Carta de ${nivel.nombre.toLowerCase()}`) : "Tu año, en una carta"}</p>
            <FundaCarta carta={carta} nivel={nivel} data={data} nombre={nombre} mujer={mujer} anio={anio} yaFuera={cartaFuera} onFuera={() => setCartaFuera(true)} />
            <p className="wr-ayuda">{cartaFuera ? `Media ${carta.media}: asistencia, rendimiento, carga y constancia` : "Subila con el dedo"}</p>
          </>)}
          {p === "ejercicio" && (<>
            <p className="wr-frase">Tu ejercicio</p>
            <p className="wr-ejercicio">{top.nombre}</p>
            <p className="wr-sub">{veces(top.dias, "día", "días")}{top.mejor?.kg ? ` · mejor ${marcaEnTexto(top.mejor, unit)}` : ""}</p>
            <ol className="wr-lista">{(data.topEjercicios || []).slice(1, 5).map((e, k) => <li key={e.nombre} style={{ "--i": k }}><b>{k + 2}</b>{e.nombre}</li>)}</ol>
          </>)}
          {p === "mes" && (<>
            <p className="wr-frase">El mes que más fuiste</p>
            <p className="wr-ejercicio">{nombreMes(mesTop.mes)}</p>
            <div className="wr-meses" aria-hidden="true">{meses.map((m, k) => <span key={k} className={m === mesTop ? "top" : ""} style={{ "--f": m.dias / maxMes, "--i": k }}><i /><small>{NOMBRES_MES[m.mes].slice(0, 1).toUpperCase()}</small></span>)}</div>
            <p className="wr-sub">{veces(mesTop.dias, "día", "días")}</p>
          </>)}
          {p === "racha" && (<>
            <p className="wr-frase">Tu mejor racha</p>
            <p className="wr-enorme">{racha}</p>
            <p className="wr-sub">semanas seguidas</p>
            <div className="wr-semanas" aria-hidden="true">{Array.from({ length: Math.min(52, racha) }, (_, k) => <i key={k} style={{ "--i": k }} />)}</div>
          </>)}
          {p === "final" && (
            <div className="wr-final">
              <span className="wr-final-marca"><MarcaPesa />Modus Fit · {anio}</span>
              {nombre && <b className="wr-final-nombre">{nombre}</b>}
              <dl>
                <div><dt>Días</dt><dd>{data.dias}</dd></div>
                {data.volumen > 0 ? <div><dt>{capitalizar(peso.unidad)}</dt><dd>{numeroAR(peso.valor, peso.dec)}</dd></div> : <div><dt>Series</dt><dd>{numeroAR(data.series, 0)}</dd></div>}
                <div><dt>Récords</dt><dd>{data.records || 0}</dd></div>
                {carta && <div><dt>Tu carta</dt><dd>{carta.media}</dd></div>}
              </dl>
              {top && <p className="wr-final-pie">Tu ejercicio: {top.nombre}</p>}
            </div>
          )}
        </div>
      </div>
      <div className="wr-abajo">
        <span />
        {ultima ? <button onClick={onClose} className="ws-boton">Vamos por {anio + 1}</button>
          : espera ? <span /> : <button onClick={() => mover(1)} className="ws-redondo blanco" aria-label="Siguiente"><ChevronRight size={20} /></button>}
      </div>
    </div>,
    capaDeVentanas()
  );
}

const CSS_NUEVO = letraEscalable(`
.ws, .wr { --fondo: #0c0d10; --tinta: #f2f2ee; --suave: rgba(242,242,238,.62); --tenue: rgba(242,242,238,.14); position: fixed; inset: 0; z-index: 150; display: grid; grid-template-rows: auto 1fr auto; overflow: hidden; color: var(--tinta); background: var(--fondo); padding: env(safe-area-inset-top, 0px) max(16px, env(safe-area-inset-right, 0px)) calc(env(safe-area-inset-bottom, 0px) + 10px) max(16px, env(safe-area-inset-left, 0px)); animation: wsEntra .32s ease both; }
.wr { grid-template-rows: auto auto 1fr auto; }
@keyframes wsEntra { from { opacity: 0; } }
.ws-arriba, .wr-arriba, .ws-abajo, .wr-abajo { position: relative; z-index: 3; display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 60px; }
.ws-chip { padding: 7px 12px; border-radius: 999px; font-size: 13px; font-weight: 700; background: var(--tenue); }
.ws-redondo { display: grid; place-items: center; width: 44px; height: 44px; border: 0; border-radius: 999px; color: var(--tinta); background: var(--tenue); }
.ws-redondo.blanco { color: #0c0d10; background: var(--tinta); }
.ws-boton { min-height: 48px; padding: 0 26px; border: 0; border-radius: 999px; font-size: 16px; font-weight: 800; color: #0c0d10; background: var(--tinta); }
.ws-puntos { display: flex; gap: 6px; }
.ws-puntos i { width: 7px; height: 7px; border-radius: 999px; background: var(--tenue); transition: width .3s ease, background .3s ease; }
.ws-puntos i.on { width: 22px; background: var(--tinta); }
.ws-escena, .wr-escena { position: relative; z-index: 2; display: grid; min-height: 0; }
.ws-pantalla, .wr-historia { display: grid; align-content: center; justify-items: center; gap: 14px; text-align: center; }
.ws-pantalla > *, .wr-historia > * { animation: wsSube .6s cubic-bezier(.23, 1, .32, 1) both; }
.ws-pantalla > :nth-child(2), .wr-historia > :nth-child(2) { animation-delay: .12s; }
.ws-pantalla > :nth-child(3), .wr-historia > :nth-child(3) { animation-delay: .24s; }
.ws-pantalla > :nth-child(4), .wr-historia > :nth-child(4) { animation-delay: .36s; }
@keyframes wsSube { from { opacity: 0; transform: translateY(16px); filter: blur(6px); } }
.ws-frase, .wr-frase { margin: 0; font-size: 22px; font-weight: 750; color: var(--suave); }
.ws-num { font-size: 88px; line-height: .9; font-weight: 850; font-stretch: 75%; color: var(--tinta); }
.ws-enorme, .wr-enorme { margin: 0; display: flex; align-items: baseline; justify-content: center; gap: 6px; font-size: min(150px, 30vw, calc(150vw / var(--n, 3))); line-height: .85; font-weight: 900; font-stretch: 75%; letter-spacing: -.02em; font-variant-numeric: tabular-nums; }
.ws-enorme b, .wr-enorme b { font-weight: inherit; }
.ws:focus, .wr:focus { outline: none; }
.ws-enorme small { font-size: 22px; font-weight: 750; font-stretch: 100%; letter-spacing: 0; color: var(--suave); }
.ws-enorme > span:not(.sr-only) { font-size: .5em; color: var(--suave); }
.ws-enorme.oro { color: #f0cd78; }
.ws-nombre, .wr-ejercicio { margin: 0; max-width: 92%; font-size: clamp(30px, 10vw, 52px); line-height: .95; font-weight: 850; font-stretch: 125%; text-wrap: balance; }
.ws-sub, .wr-sub { margin: 0; font-size: 17px; font-weight: 650; color: var(--suave); }
.ws-pildora { margin: 4px 0 0; padding: 8px 14px; border-radius: 999px; font-size: 14px; font-weight: 750; background: var(--tenue); color: var(--suave); }
.ws-pildora.sube { color: #0c0d10; background: #8fe0a6; }
.ws-luz { position: absolute; inset: auto -30% -34% -30%; height: 80%; border-radius: 50%; background: radial-gradient(closest-side, color-mix(in oklab, var(--luz) 42%, transparent), transparent); pointer-events: none; }
.ws-dias { display: grid; gap: 8px; margin: 6px 0 0; padding: 0; list-style: none; }
.ws-dias li { display: flex; align-items: center; gap: 10px; font-size: 17px; font-weight: 600; color: var(--suave); }
.ws-dias i { width: 10px; height: 10px; border-radius: 999px; background: var(--c); }
.ws-dias b { font-weight: 800; color: var(--tinta); overflow-wrap: anywhere; }
.ws-cuerpo { width: min(84vw, 340px); height: min(46vh, 380px); color: #5b5e66; }
.ws-cuerpo .se-cuerpo .m { opacity: .55; }
.ws-cuerpo .se-cuerpo .m.on { fill: var(--luz) !important; filter: none; }
.ws-nombre.chico { font-size: clamp(24px, 7.4vw, 34px); line-height: 1.05; }
.ws-historia { display: flex; align-items: flex-end; gap: 7px; width: min(86vw, 330px); height: 170px; margin-top: 14px; }
.ws-historia span { flex: 1; min-width: 0; height: 100%; display: flex; flex-direction: column; justify-content: flex-end; align-items: center; gap: 7px; }
.ws-historia small { font-size: 11px; font-weight: 700; color: var(--suave); white-space: nowrap; }
.ws-historia .actual small { color: var(--tinta); }
.ws-historia i { width: 100%; height: calc(8px + 135px * var(--f)); border-radius: 7px; background: rgba(242,242,238,.22); transform-origin: bottom; animation: wsColumna .6s cubic-bezier(.23, 1, .32, 1) both; animation-delay: calc(.35s + var(--i) * 50ms); }
.ws-historia .actual i { background: var(--luz); }
@keyframes wsColumna { from { transform: scaleY(0); } }
.ws-dial { position: relative; width: min(78vw, 300px); aspect-ratio: 1; }
.ws-dial svg { width: 100%; height: 100%; overflow: visible; }
.ws-dial .gajo { fill: none; stroke: var(--tenue); stroke-width: 22; }
.ws-dial .gajo.on { stroke: var(--c); animation: wsGajo .5s cubic-bezier(.23, 1, .32, 1) both; animation-delay: calc(.3s + var(--i) * 110ms); }
@keyframes wsGajo { from { stroke: rgba(242,242,238,.14); stroke-width: 10; } }
.ws-dial .letra { font-weight: 700; font-size: 13px; fill: var(--suave); text-anchor: middle; }
.ws-dial .letra.on { fill: var(--tinta); }
.ws-dial-centro { position: absolute; inset: 0; display: grid; place-content: center; justify-items: center; gap: 2px; }
.ws-dial-centro small { font-size: 15px; font-weight: 700; color: var(--suave); }
.wr-luz { position: absolute; inset: auto -30% -40% -30%; height: 75%; border-radius: 50%; background: radial-gradient(closest-side, color-mix(in oklab, var(--luz) 40%, transparent), transparent); pointer-events: none; }
.wr-barras { position: relative; z-index: 3; display: flex; gap: 4px; padding-top: 10px; }
.wr-barras span { flex: 1; height: 3px; border-radius: 3px; background: var(--tenue); overflow: hidden; }
.wr-barras span.llena { background: var(--tinta); }
.wr-barras span.corre { background: linear-gradient(90deg, var(--tinta) 50%, var(--tenue) 50%) 100% 0 / 200% 100% no-repeat; animation: wrCorre linear both; }
.wr-barras span.pausa { animation-play-state: paused; }
@keyframes wrCorre { to { background-position: 0 0; } }
.wr-anio { margin: 0; display: flex; font-size: clamp(110px, 36vw, 190px); line-height: .85; font-weight: 900; letter-spacing: -.03em; }
.wr-anio span { display: inline-block; font-stretch: 75%; animation: wrEstira 1.1s cubic-bezier(.23, 1, .32, 1) both; animation-delay: calc(.2s + var(--i) * 120ms); }
@keyframes wrEstira { from { font-stretch: 125%; opacity: 0; transform: translateY(30%) scaleY(.6); } 60% { font-stretch: 75%; } }
.wr-lluvia { display: grid; grid-template-columns: repeat(20, 8px); gap: 4px; justify-content: center; max-width: 92%; margin-top: 8px; }
.wr-lluvia i { width: 8px; height: 8px; border-radius: 999px; background: var(--luz); animation: wrCae .7s cubic-bezier(.34, 1.3, .64, 1) both; animation-delay: calc(.4s + var(--d)); }
.wr-lluvia.tupida { grid-template-columns: repeat(26, 6px); gap: 3px; }
.wr-lluvia.tupida i { width: 6px; height: 6px; }
@keyframes wrCae { from { opacity: 0; transform: translateY(-46vh); } }
.wr-nota, .wr-ayuda { margin: 0; font-size: 15px; font-weight: 650; color: var(--suave); }
.wr-lista { margin: 8px 0 0; padding: 0; list-style: none; display: grid; gap: 8px; }
.wr-lista li { text-align: left; display: flex; gap: 10px; align-items: baseline; justify-content: start; font-size: 17px; font-weight: 700; color: var(--suave); animation: wsSube .5s ease both; animation-delay: calc(.5s + var(--i) * 90ms); }
.wr-lista b { font-stretch: 75%; color: var(--luz); }
.wr-meses { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 5px; width: min(92%, 340px); height: 150px; align-items: end; }
.wr-meses span { display: grid; grid-template-rows: 1fr auto; gap: 6px; height: 100%; }
.wr-meses i { align-self: end; height: max(4px, calc(100% * var(--f))); border-radius: 5px; background: var(--tenue); transform-origin: bottom; animation: wsColumna .6s ease both; animation-delay: calc(.3s + var(--i) * 50ms); }
.wr-meses span.top i { background: var(--luz); }
.wr-meses small { font-size: 11px; font-weight: 700; color: var(--suave); }
.wr-semanas { display: flex; flex-wrap: wrap; justify-content: center; gap: 5px; max-width: 88%; }
.wr-semanas i { width: 14px; height: 22px; border-radius: 4px; background: var(--luz); animation: wsColumna .4s ease both; animation-delay: calc(.4s + var(--i) * 40ms); }
.wr-final { display: grid; gap: 14px; width: min(88%, 330px); padding: 22px; border-radius: 22px; text-align: left; background: linear-gradient(160deg, #1c1e24, #121317); box-shadow: inset 0 0 0 1px rgba(255,255,255,.09), 0 30px 60px rgba(0,0,0,.5); }
.wr-final-marca { display: flex; align-items: center; gap: 6px; font-size: 13px; font-weight: 750; color: var(--suave); }
.wr-final-marca svg { width: 14px; height: 15px; }
.wr-final-nombre { overflow-wrap: anywhere; font-size: 40px; line-height: 1; font-weight: 850; font-stretch: 125%; }
.wr-final dl { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; margin: 0; }
.wr-final dt { font-size: 12px; font-weight: 700; color: var(--suave); }
.wr-final dd { margin: 0; font-size: 40px; line-height: 1; font-weight: 900; font-stretch: 75%; }
.wr-final-pie { margin: 0; font-size: 14px; font-weight: 650; color: var(--suave); }
.wr-funda-escena { position: relative; display: grid; place-items: center; width: 100%; height: min(58vh, 430px); perspective: 1100px; touch-action: none; }
.wr-carta-giro { position: absolute; top: 4%; width: min(56vw, 216px); aspect-ratio: 5 / 7.4; transform-style: preserve-3d; transform: translateY(calc(34% + var(--y))) rotateY(180deg); transition: transform .25s ease; }
.wr-funda-escena.tirando .wr-carta-giro { transition: none; }
.wr-funda-escena.fuera .wr-carta-giro { transform: translateY(0) rotateY(0deg); transition: transform 1s cubic-bezier(.34, 1.25, .64, 1); }
.wr-cara { position: absolute; inset: 0; backface-visibility: hidden; display: grid; place-items: center; }
.wr-cara.dorso { transform: rotateY(180deg); }
.wr-cara .se-carta-lugar { width: 100%; display: grid; place-items: center; }
.wr-cara .se-carta-lugar.chica .se-carta, .wr-cara .se-dorso { width: 100%; }
.wr-funda { position: absolute; bottom: 0; z-index: 2; display: grid; justify-items: center; align-content: end; gap: 4px; width: min(64vw, 250px); height: 58%; padding: 0 0 20px; border: 0; border-radius: 18px 18px 22px 22px; color: var(--tinta); background: linear-gradient(170deg, #2a2c33, #15161a 70%); box-shadow: inset 0 1px 0 rgba(255,255,255,.12), inset 0 0 0 1px rgba(255,255,255,.06), 0 24px 40px rgba(0,0,0,.55); touch-action: none; cursor: grab; transition: transform .7s cubic-bezier(.5, 0, .75, 0), opacity .5s ease .2s; }
.wr-funda-ranura { position: absolute; top: 0; left: 50%; width: 64px; height: 16px; translate: -50% -40%; border-radius: 0 0 999px 999px; background: var(--fondo); }
.wr-funda-marca { display: flex; align-items: center; gap: 6px; font-size: 13px; font-weight: 750; color: var(--suave); }
.wr-funda-marca svg { width: 13px; height: 14px; }
.wr-funda-anio { font-size: 56px; line-height: .9; font-weight: 900; font-stretch: 75%; }
.wr-funda-escena.fuera .wr-funda { transform: translateY(120%); opacity: 0; pointer-events: none; }
.wr-funda-escena.adentro .wr-carta-giro { animation: wrAsoma 1.8s ease-in-out .8s 2; }
@keyframes wrAsoma { 50% { transform: translateY(calc(28% + var(--y))) rotateY(180deg); } }
@media (prefers-reduced-motion: reduce) {
  .ws, .ws *, .wr, .wr * { animation-duration: .01ms !important; animation-delay: 0s !important; transition-duration: .01ms !important; }
}
`);

const HOJA_RESUMENES = { __html: CSS_RESUMENES + CSS_NUEVO };
// tipo: "semana" o "anio".
export default function Resumen({ tipo, ...props }) {
  return (
    <>
      <style dangerouslySetInnerHTML={HOJA_RESUMENES} />
      {tipo === "anio" ? <TuAnioNuevo {...props} /> : <SemanaNueva {...props} />}
    </>
  );
}
