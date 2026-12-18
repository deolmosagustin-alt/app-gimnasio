// LOS RESÚMENES QUE CARGAN APARTE (18/12): la semana fichada y Tu año con su
// sobre y su carta. Viven acá, con su CSS, y App los carga con React.lazy al
// abrir uno: no suman al arranque.
import { useState, useEffect, useLayoutEffect, useRef, useMemo } from "react";
import { createPortal } from "react-dom";
import { X, ChevronRight } from "lucide-react";
import { haptic, kgToDisplay, weightLabel, localDateStr, todayStr } from "./utils";
import { MUSCLE_GROUPS, EXERCISE_LIBRARY } from "./data";
import { resumenDeCiclo, notasDelAnio } from "./entrenamiento.js";
import {
  ANTERIOR_POLY_ORDER, ANTERIOR_POLY_POINTS, POSTERIOR_POLY_ORDER, POSTERIOR_POLY_POINTS, MUJER_ANTERIOR_POLY_POINTS, MUJER_POSTERIOR_POLY_POINTS,
  BODY_HIGHLIGHTER_SLUG_MAP, MarcaPesa, MarcasTiza, MedallaMes, NOMBRES_MES, capaDeVentanas, capitalizar, computePrefixRecap,
  conComa, numeroAR, loadActive, loadProfiles, lunesDe, useAndroidBack, useWeightUnit, letraEscalable, TarjetaSemana, musculoPrincipal,
} from "./App.jsx";

const CSS_RESUMENES = letraEscalable(`
/* ===== LA SEMANA: el estadio, el sobre y la carta ===== */
.se-pantalla { position: fixed; inset: 0; z-index: 150; display: grid; grid-template-rows: auto 1fr auto; overflow: hidden; color: #fff; background: radial-gradient(120% 55% at 50% 108%, color-mix(in oklab, var(--luz) 20%, #0c0d12), #07080b 68%); padding: env(safe-area-inset-top, 0px) max(16px, env(safe-area-inset-right, 0px)) calc(env(safe-area-inset-bottom, 0px) + 6px) max(16px, env(safe-area-inset-left, 0px)); }
.se-estadio { position: absolute; inset: 0; pointer-events: none; }
.se-estadio i { position: absolute; top: -14%; width: 46%; height: 95%; background: linear-gradient(180deg, rgba(255,255,255,.2), transparent 78%); clip-path: polygon(45% 0, 55% 0, 100% 100%, 0 100%); filter: blur(8px); transform-origin: 50% 0; animation: seReflector 6s ease-in-out infinite alternate; }
.se-estadio i:nth-child(1) { left: -12%; transform: rotate(-22deg); }
.se-estadio i:nth-child(2) { right: -12%; transform: rotate(22deg); animation-delay: -3s; }
.se-estadio span { position: absolute; left: 10%; right: 10%; bottom: -18%; height: 40%; border-radius: 50%; background: radial-gradient(closest-side, color-mix(in oklab, var(--luz) 26%, transparent), transparent); filter: blur(10px); }
@keyframes seReflector { from { opacity: .3; } to { opacity: .65; } }
.paso-salida .se-estadio i { opacity: .1 !important; animation: none; }
/* El sobre que se rompe (04/12): foil grafito con la franja dorada, el
   borde dentado arriba y abajo, y la línea de corte. --p (0 a 1) es cuánto
   se rompió: lo pone el dedo. */
@property --p { syntax: "<number>"; inherits: true; initial-value: 0; }
.se-sobre-escena { display: grid; justify-items: center; gap: 22px; }
.se-sobre-titulos { display: grid; justify-items: center; gap: 6px; padding: 0 12px; }
.se-sobre-explica { margin: 0; max-width: 30ch; font-size: 14px; line-height: 1.35; font-weight: 600; text-align: center; text-wrap: balance; color: rgba(255,255,255,.62); animation: spSube .6s cubic-bezier(.23, 1, .32, 1) .3s both; }
.se-pantalla.paso-sobre .se-sobre-explica { animation-delay: 2.1s; }
.se-sobre-mano { position: relative; perspective: 900px; }
/* EL SOBRE DE SUPLEMENTO (04/12, cuarta vuelta; pedido: "que tenga relieve y
   parezca un paquete", "que tenga una estética similar al resto de la app"):
   foil grafito mate con forma de almohada, el sellado prensado arriba y abajo,
   las muescas para abrirlo y una etiqueta de papel como la del ticket. */
.se-sobre { --p: 0; --corte: 15%; --sello: 9%; container-type: inline-size; position: relative; z-index: 1; display: block; width: min(58vw, 224px); aspect-ratio: 3 / 4.6; padding: 0; border: 0; background: none; color: #17181d; touch-action: none; user-select: none; -webkit-user-select: none; cursor: grab; transform-style: preserve-3d; filter: drop-shadow(0 30px 30px rgba(0,0,0,.55)) drop-shadow(0 4px 6px rgba(0,0,0,.4)); }
.se-sobre.entero { animation: seSobreArma .75s cubic-bezier(.2, 1.1, .35, 1) 1.05s both, seMece 5s ease-in-out 1.8s infinite; }
@keyframes seSobreArma { from { opacity: 0; transform: scale(1.12); filter: blur(6px) drop-shadow(0 30px 30px rgba(0,0,0,.55)); } }
.se-dorso.en-sobre { animation: seDorsoAparece .1s linear 1.1s both; }
@keyframes seDorsoAparece { from { opacity: 0; } }
.se-sobre.rompiendo { cursor: grabbing; transform: rotateY(calc((var(--p) - .5) * -14deg)) rotateX(4deg) scale(1.03); transition: transform .25s cubic-bezier(.23, 1, .32, 1); }
.se-sobre.pista { animation: seSobrePista .9s cubic-bezier(.23, 1, .32, 1); }
@keyframes seSobreLlega { from { opacity: 0; transform: translateY(70px) rotateX(30deg) rotate(-6deg) scale(.88); } }
@keyframes seMece { 0%, 100% { transform: rotateY(-8deg) rotateX(3deg) translateY(0); } 50% { transform: rotateY(8deg) rotateX(-1deg) translateY(-6px); } }
@keyframes seFlota { 0%, 100% { translate: 0 0; rotate: 0deg; } 50% { translate: 0 -8px; rotate: .7deg; } }
@keyframes seSobrePista { 0%, 100% { --p: 0; } 35% { --p: .14; } 60% { --p: .1; } }
.se-sobre:focus-visible { outline: 2px solid #fff; outline-offset: 6px; border-radius: 6px; }
.se-sobre-brillo { position: absolute; inset: 0; z-index: 3; pointer-events: none; background: radial-gradient(38% 46% at var(--bx, 34%) 42%, rgba(255,255,255,.2), transparent 70%), linear-gradient(100deg, transparent calc(var(--bx, 34%) - 14%), rgba(255,255,255,.1) var(--bx, 34%), transparent calc(var(--bx, 34%) + 14%)); mix-blend-mode: screen; animation: seBrilloMece 5s ease-in-out 1.1s 3; }
.se-sobre.rompiendo .se-sobre-brillo { animation: none; --bx: calc(20% + var(--p) * 60%); }
@property --bx { syntax: "<percentage>"; inherits: true; initial-value: 34%; }
@keyframes seBrilloMece { 0%, 100% { --bx: 26%; } 50% { --bx: 70%; } }
.se-sobre-abanico { position: absolute; inset: 0; z-index: 2; background: repeating-conic-gradient(from 0deg at 50% 36%, rgba(255,255,255,.06) 0 5deg, transparent 5deg 13deg); -webkit-mask: radial-gradient(42% 26% at 50% 36%, #000, transparent); mask: radial-gradient(42% 26% at 50% 36%, #000, transparent); }
.se-sobre-figura { position: absolute; z-index: 2; left: 50%; top: 18%; height: 33%; translate: -50% 0; filter: drop-shadow(0 5px 8px rgba(0,0,0,.55)); }
.se-sobre-figura .se-cuerpo, .se-intro .se-cuerpo { height: 100%; }
.se-sobre-figura .se-cuerpo-vista, .se-intro .se-cuerpo-vista { max-width: none; }
/* La entrada (04/12, pedido: "que se enfoque el muñeco de Progreso y haga la
   transición al paquete usando el muñeco como imagen central"): el muñeco
   grande, la luz que lo recorre de arriba abajo, se achica a su lugar y el
   sobre se arma alrededor. */
.se-intro { position: absolute; z-index: 4; left: 50%; top: 18%; height: 33%; translate: -50% 0; pointer-events: none; transform-origin: 50% 50%; opacity: 0; filter: drop-shadow(0 0 18px rgba(255,255,255,.2)); }
.se-intro-scan { position: absolute; left: -20%; right: -20%; top: 0; height: 2px; border-radius: 2px; background: linear-gradient(90deg, transparent, rgba(255,255,255,.9), transparent); box-shadow: 0 0 12px 2px rgba(255,255,255,.4); opacity: 0; animation: seIntroScan .55s ease-in-out 1.15s both; }
.se-sobre-mano.con-intro .se-sobre.entero { animation: seMece 5s ease-in-out 2.4s infinite; }
.se-sobre-mano.con-intro .se-dorso.en-sobre { animation: seDorsoAparece .1s linear 2.3s both; }
.se-sobre-mano.en-intro .se-sobre { pointer-events: none; }
.se-sobre-mano.con-intro .se-sobre-dedo { animation-delay: 3s; }
/* La pantalla arranca transparente (se ve la app de atrás, con el muñeco) y
   se oscurece mientras la cámara se acerca. */
.se-pantalla.paso-sobre { background: transparent; }
.se-pantalla.paso-sobre::before { content: ""; position: absolute; inset: 0; background: radial-gradient(120% 55% at 50% 108%, color-mix(in oklab, var(--luz) 20%, #0c0d12), #07080b 68%); animation: seOscurece .9s ease .1s both; }
@keyframes seOscurece { from { opacity: 0; } }
.se-pantalla.paso-sobre .se-estadio, .se-pantalla.paso-sobre .sp-arriba, .se-pantalla.paso-sobre .sp-abajo { animation: seOscurece .6s ease 1s both; }
.se-pantalla.paso-sobre .se-sobre-titulos > .sp-frase, .se-pantalla.paso-sobre .se-sobre-escena > .sp-ayuda { animation-delay: 2s; }
/* El paquete dibujado. */
.se-paquete { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
.se-paquete .pq-arrugas path { fill: none; vector-effect: non-scaling-stroke; stroke-linecap: round; }
.se-paquete .pq-arrugas .luz { stroke: rgba(255,255,255,.22); stroke-width: .8; }
.se-paquete .pq-arrugas .sombra { stroke: rgba(0,0,0,.5); stroke-width: .9; }
.se-paquete .pq-arrugas .canto { stroke: rgba(255,255,255,.14); stroke-width: 1; }
.se-paquete .filo { fill: none; stroke: rgba(0,0,0,.6); stroke-width: 1.2; vector-effect: non-scaling-stroke; }
.se-sobre-tapa.rota .se-paquete { filter: brightness(1.25); }
@keyframes seIntroScan { 0% { opacity: 0; top: 0; } 15%, 85% { opacity: 1; } 100% { opacity: 0; top: 100%; } }
.se-sobre-cuerpo { position: absolute; inset: 0; clip-path: inset(var(--corte) 0 0 0); -webkit-mask: linear-gradient(#000 0 0) top / 100% calc(100% - 6px) no-repeat, conic-gradient(from -45deg at 50% 100%, #0000 0 0, #000 0 90deg, #0000 0) bottom / 8px 6px repeat-x; mask: linear-gradient(#000 0 0) top / 100% calc(100% - 6px) no-repeat, conic-gradient(from -45deg at 50% 100%, #0000 0 0, #000 0 90deg, #0000 0) bottom / 8px 6px repeat-x; }
/* La etiqueta: papel como el del ticket, pegada al frente. */
.se-sobre-etiqueta { position: absolute; z-index: 2; left: 11%; right: 11%; top: 54%; display: grid; gap: 3px; padding: 8px 9px 5px; border-radius: 6px; background: #ece6d8; color: #17181d; background-image: linear-gradient(90deg, rgba(0,0,0,.12), transparent 18%, transparent 78%, rgba(0,0,0,.16)); box-shadow: 0 1px 0 rgba(255,255,255,.4) inset, 0 6px 14px rgba(0,0,0,.35); }
.se-etq-marca { display: flex; align-items: center; gap: 5px; white-space: nowrap; font-size: 11px; font-weight: 800; letter-spacing: .06em; color: #5d6068; }
.se-etq-marca svg { width: 11px; color: #17181d; }
.se-etq-marca em { margin-left: auto; font-style: normal; letter-spacing: 0; color: #17181d; }
.se-sobre-etiqueta > * { min-width: 0; }
.se-etq-titulo { white-space: nowrap; font-size: clamp(22px, 15cqw, 30px); line-height: .86; font-weight: 900; font-stretch: 62%; letter-spacing: -0.01em; }
.se-etq-fechas { white-space: nowrap; font-size: 11px; font-weight: 700; color: #4b4e55; }
.se-etq-tabla { display: grid; margin-top: 2px; border-top: 2.5px solid #17181d; }
.se-etq-tabla span { display: flex; justify-content: space-between; gap: 8px; padding: 3px 0 1px; font-size: 11px; font-weight: 700; white-space: nowrap; }
.se-etq-tabla b { font-weight: 900; }
/* La tira de arriba: el sello, la muesca y "abrir acá". */
.se-sobre-tapa { position: absolute; inset: 0; z-index: 3; -webkit-mask: linear-gradient(#000 0 0) bottom / 100% calc(100% - 6px) no-repeat, conic-gradient(from 135deg at 50% 0, #0000 0 0, #000 0 90deg, #0000 0) top / 8px 6px repeat-x; mask: linear-gradient(#000 0 0) bottom / 100% calc(100% - 6px) no-repeat, conic-gradient(from 135deg at 50% 0, #0000 0 0, #000 0 90deg, #0000 0) top / 8px 6px repeat-x; }
.se-sobre-tapa.entera { clip-path: inset(0 0 calc(100% - var(--corte)) calc(var(--p) * 100%)); }
.se-sobre-tapa.rota { clip-path: inset(0 calc(100% - var(--p) * 100%) calc(100% - var(--corte)) 0); transform-origin: calc(var(--p) * 100%) var(--corte); transform: translateY(calc(var(--p) * -10px)) rotate(calc(var(--p) * -12deg)); }
.se-sobre-linea { position: absolute; z-index: 4; left: 9px; right: 9px; top: var(--corte); height: 1.5px; translate: 0 -50%; background: repeating-linear-gradient(90deg, rgba(236,230,216,.4) 0 4px, transparent 4px 8px); opacity: calc(1 - var(--p)); }
/* La boca: lo que se ve adentro cuando se abre, oscuro y con la luz. */
.se-sobre-grieta { position: absolute; z-index: 4; left: 0; top: var(--corte); width: calc(var(--p) * 100%); height: 3px; translate: 0 -50%; border-radius: 3px; background: color-mix(in oklab, var(--luz-carta) 40%, white); box-shadow: 0 0 10px 3px var(--luz-carta), 0 0 34px 10px color-mix(in oklab, var(--luz-carta) 60%, transparent); opacity: min(1, calc(var(--p) * 8)); }
.se-sobre-rayos { position: absolute; z-index: 2; left: -12%; right: -12%; bottom: calc(100% - var(--corte)); height: 80%; -webkit-mask: radial-gradient(closest-side, #000 40%, transparent); mask: radial-gradient(closest-side, #000 40%, transparent); pointer-events: none; transform-origin: 50% 100%; transform: scaleY(calc(.2 + var(--p) * .8)); opacity: calc(var(--p) * .85); background: radial-gradient(55% 90% at calc(10% + var(--p) * 40%) 100%, color-mix(in oklab, var(--luz-carta) 75%, white), transparent 70%); filter: blur(8px); mix-blend-mode: screen; }
.se-sobre-dedo { position: absolute; z-index: 5; left: 6%; top: calc(15% - 22px); width: 44px; height: 44px; pointer-events: none; animation: seDedo 2.2s cubic-bezier(.45, 0, .2, 1) 2.3s infinite; opacity: 0; }
.se-sobre-dedo i { position: absolute; inset: 10px; border-radius: 999px; background: rgba(255,255,255,.85); box-shadow: 0 0 0 6px rgba(255,255,255,.18), 0 4px 14px rgba(0,0,0,.4); }
/* Las chispas al terminar de abrirlo. */
.se-sobre-chispas { position: absolute; z-index: 6; left: 50%; top: 14%; width: 0; height: 0; pointer-events: none; }
.se-sobre-chispas i { position: absolute; left: 0; top: 0; width: 3px; height: 26px; margin-left: -1.5px; border-radius: 3px; background: linear-gradient(180deg, color-mix(in oklab, var(--luz-carta) 30%, white), transparent); transform-origin: 50% 0; transform: rotate(var(--a)) translateY(10px) scaleY(.2); opacity: 0; animation: seChispaSale .7s cubic-bezier(.2, .8, .3, 1) .15s forwards; }
@keyframes seChispaSale { 0% { opacity: 1; } 100% { opacity: 0; transform: rotate(var(--a)) translateY(120px) scaleY(1); } }
@keyframes seDedo { 0% { opacity: 0; transform: translateX(0) scale(.8); } 12% { opacity: 1; transform: translateX(0) scale(1); } 70% { opacity: 1; transform: translateX(min(42vw, 160px)); } 85%, 100% { opacity: 0; transform: translateX(min(42vw, 160px)) scale(.8); } }
/* Roto: la tira vuela, la carta sale, chispas, y el sobre cae. */
.se-sobre.roto { animation: seSobreBaja .65s cubic-bezier(.55, 0, .75, .2) 1.05s forwards; }
.se-sobre.roto .se-sobre-tapa { animation: seTapaVuela .55s cubic-bezier(.2, .7, .3, 1) forwards; }
.se-sobre.roto .se-sobre-grieta { animation: seGrietaAbre .5s ease-out forwards; }
.se-sobre.roto .se-sobre-rayos { animation: seRayosAbre .8s ease-out forwards; }
@keyframes seTapaVuela { to { transform: translate(-60px, -190px) rotate(-38deg); opacity: 0; } }
@keyframes seSobreBaja { to { transform: translateY(110%) scale(.92); opacity: 0; } }
@keyframes seGrietaAbre { to { height: 26px; box-shadow: 0 0 40px 18px var(--luz-carta), 0 0 120px 50px color-mix(in oklab, var(--luz-carta) 60%, transparent); } }
@keyframes seRayosAbre { to { transform: scaleY(1.8); opacity: 1; } }
/* La salida: la luz del color de la carta, el polvo que sube y los tres datos */
.se-salida { position: relative; width: 100%; height: 100%; display: grid; place-items: center; }
.se-haz { position: absolute; left: 50%; bottom: -12%; width: 78%; height: 135%; translate: -50% 0; background: linear-gradient(0deg, color-mix(in oklab, var(--luz) 85%, white), color-mix(in oklab, var(--luz) 38%, transparent) 46%, transparent 86%); clip-path: polygon(38% 0, 62% 0, 100% 100%, 0 100%); filter: blur(16px); opacity: 0; transform-origin: bottom; animation: seHaz 1.1s cubic-bezier(.23, 1, .32, 1) .05s forwards; }
@keyframes seHaz { from { opacity: 0; transform: scaleY(.15); } to { opacity: .6; transform: scaleY(1); } }
.se-polvo { position: absolute; inset: 0; pointer-events: none; overflow: hidden; }
.se-polvo i { position: absolute; bottom: -10px; left: calc(30% + var(--i) * 3%); width: 3px; height: 3px; border-radius: 999px; background: color-mix(in oklab, var(--luz) 60%, white); box-shadow: 0 0 8px var(--luz); opacity: 0; animation: sePolvo 3.4s linear calc(var(--i) * 230ms) infinite; }
.se-polvo i:nth-child(3n) { width: 2px; height: 2px; animation-duration: 4.2s; }
.se-polvo i:nth-child(4n) { left: calc(38% + var(--i) * 2%); }
@keyframes sePolvo { 0% { opacity: 0; transform: translateY(0); } 15% { opacity: .9; } 100% { opacity: 0; transform: translateY(-78vh) translateX(10px); } }
.se-dato { position: relative; display: grid; justify-items: center; gap: 10px; text-align: center; animation: seDato 1.25s cubic-bezier(.23, 1, .32, 1) both; }
@keyframes seDato { 0% { opacity: 0; transform: scale(1.35); filter: blur(10px); } 22%, 78% { opacity: 1; transform: scale(1); filter: blur(0); } 100% { opacity: 0; transform: scale(.94); filter: blur(4px); } }
.se-dato-icono { width: 64px; height: 64px; display: grid; place-items: center; color: var(--luz); }
.se-dato-icono svg { filter: drop-shadow(0 0 14px color-mix(in oklab, var(--luz) 70%, transparent)); }
.se-dato-icono > svg { width: 40px; height: 40px; }
.se-dato-escudo { position: relative; width: 46px; display: grid; place-items: center; }
.se-dato-escudo svg { width: 100%; fill: color-mix(in oklab, var(--c) 66%, #6a6c72); stroke: rgba(255,255,255,.55); stroke-width: 1.2; }
.se-dato-escudo b { position: absolute; font-size: 22px; font-weight: 900; color: #fff; }
.se-dato-pos { font-size: 36px; font-weight: 900; font-stretch: 66%; color: var(--luz); }
.se-dato small { font-size: 15px; font-weight: 750; color: rgba(255,255,255,.75); }
.se-dato b { font-size: clamp(52px, 17vw, 70px); line-height: .9; font-weight: 900; font-stretch: 64%; text-shadow: 0 0 46px color-mix(in oklab, var(--luz) 70%, transparent); }
.se-dato .se-dato-icono b { font-size: 36px; text-shadow: none; }
.se-dato .se-dato-escudo b { font-size: 22px; }
.se-aparece { position: relative; display: grid; justify-items: center; gap: 12px; animation: seVoltea .9s cubic-bezier(.2, 1.15, .35, 1) both; }
@keyframes seVoltea { 0% { opacity: .2; transform: perspective(900px) rotateY(180deg) scale(.72); filter: brightness(2.2); } 55% { opacity: 1; } 100% { transform: perspective(900px) rotateY(0) scale(1); filter: none; } }
.se-revela { position: relative; display: grid; justify-items: center; gap: 16px; }
.se-revela-dato { min-height: 168px; display: grid; place-items: end center; }
.se-nivel { margin: 0; display: grid; justify-items: center; gap: 2px; font-size: 15px; font-weight: 800; color: var(--luz); animation: spSube .5s ease .9s both; }
.se-nivel small { font-size: 12px; font-weight: 650; color: rgba(255,255,255,.6); }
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
.se-sobre-mano.roto .se-dorso.en-sobre { animation: seDorsoSube 1s cubic-bezier(.2, .8, .3, 1) .3s forwards; }
@keyframes seDorsoSube { to { transform: translateY(-62%) scale(1.04); } }
.se-dorso.flotando { width: min(44vw, 176px); animation: seDorsoEntra .6s cubic-bezier(.23, 1, .32, 1) both, seFlota 3s ease-in-out .6s infinite; }
@keyframes seDorsoEntra { from { opacity: 0; transform: translateY(-30px) scale(.9); } }
/* La mejora: tu carta de la semana pasada contra ésta. */
.se-mejora { display: grid; justify-items: center; gap: 20px; }
.se-mejora-fila { display: flex; align-items: center; gap: 12px; }
.se-mejora-antes { animation: spSube .5s ease both; }
.se-mejora-ahora { animation: seMejoraEntra .9s cubic-bezier(.2, 1.4, .4, 1) .4s both; }
.se-mejora-ahora .se-carta { width: 132px; }
@keyframes seMejoraEntra { from { opacity: 0; transform: scale(.7) rotate(6deg); } }
.se-flecha { color: rgba(255,255,255,.5); animation: spSube .5s ease .3s both; }
.se-flecha.sube { color: #8fe0a8; } .se-flecha.baja { color: #ffa395; }
.se-delta { margin: 0; padding: 4px 22px; border-radius: 999px; font-size: 44px; line-height: 1.1; font-weight: 900; font-stretch: 70%; color: rgba(255,255,255,.85); background: rgba(255,255,255,.07); animation: spGolpe .8s cubic-bezier(.2, 1.4, .4, 1) 1.1s both; }
.se-delta.sube { color: #8fe0a8; background: rgba(143,224,168,.12); }
.se-delta.baja { color: #ffa395; background: rgba(255,163,149,.12); }
.se-cambio { margin: 0; font-size: 16px; font-weight: 650; color: rgba(255,255,255,.72); animation-delay: 1.3s; }
.se-cambio b { color: var(--luz); }
/* Los atributos: tu media, de qué está hecha, y el detalle de cada nota. */
.se-atributos { display: grid; justify-items: center; gap: 14px; width: 100%; }
.se-media { display: flex; align-items: center; gap: 16px; width: 100%; max-width: 340px; animation: spSube .5s cubic-bezier(.23, 1, .32, 1) both; }
.se-media .se-carta-lugar.mini .se-carta { width: 92px; }
.se-media-texto { display: grid; gap: 4px; }
.se-media-titulo { margin: 0; font-size: 26px; line-height: 1; font-weight: 900; font-stretch: 72%; color: var(--luz); }
.se-media-cuenta { margin: 0; font-size: 14px; line-height: 1.35; font-weight: 600; color: rgba(255,255,255,.72); text-wrap: balance; }
.se-notas { display: grid; gap: 6px; width: 100%; max-width: 340px; }
.se-notas button { display: grid; grid-template-columns: minmax(0, 1fr) minmax(48px, 30%) 2.2em; align-items: center; gap: 12px; min-height: 48px; padding: 0 14px; border-radius: 14px; text-align: left; color: #fff; background: rgba(255,255,255,.045); box-shadow: inset 0 0 0 1px rgba(255,255,255,.07); transition: background-color .2s ease, box-shadow .2s ease, transform .12s cubic-bezier(.23, 1, .32, 1); animation: spSube .45s cubic-bezier(.23, 1, .32, 1) var(--d) both; }
.se-notas button:active { transform: scale(.98); }
.se-notas button.on { background: rgba(255,255,255,.1); box-shadow: inset 0 0 0 1.5px color-mix(in oklab, var(--luz) 75%, transparent); }
.se-notas button:disabled { opacity: .45; }
.se-notas span { font-size: 15px; font-weight: 750; }
.se-notas i { height: 6px; border-radius: 3px; background: linear-gradient(90deg, var(--luz) calc(var(--f) * 100%), rgba(255,255,255,.12) 0); }
.se-notas b { font-size: 24px; line-height: 1; font-weight: 900; font-stretch: 72%; text-align: right; }
.se-notas button.on b { color: var(--luz); }
.se-detalle { display: grid; justify-items: center; gap: 12px; width: 100%; max-width: 340px; padding: 14px 16px 16px; border-radius: 20px; background: rgba(255,255,255,.04); box-shadow: inset 0 0 0 1px rgba(255,255,255,.08); animation: spSube .4s cubic-bezier(.23, 1, .32, 1) both; }
.se-detalle-que { margin: 0; font-size: 14px; line-height: 1.4; font-weight: 600; text-align: center; color: rgba(255,255,255,.8); text-wrap: pretty; }
.se-detalle-pie { margin: 0; font-size: 14px; font-weight: 700; text-align: center; color: var(--luz); }
.se-extras { margin: 0; font-size: 14px; font-weight: 650; color: rgba(255,255,255,.66); animation: spSube .5s ease 1s both; }
.se-tildes { width: 100%; max-width: 290px; display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 6px; }
.se-tildes span { display: grid; justify-items: center; gap: 4px; min-width: 0; font-size: 11px; font-weight: 750; color: rgba(255,255,255,.55); }
.se-tildes span > svg { width: 100%; max-width: 34px; height: auto; aspect-ratio: 1; padding: 8px; border-radius: 999px; color: #101114; background: var(--luz); animation: seDisco .45s cubic-bezier(.2, 1.5, .4, 1) var(--d) both; }
.se-tildes span:not(.fue)::before { content: ""; width: 100%; max-width: 34px; aspect-ratio: 1; border-radius: 999px; box-shadow: inset 0 0 0 1.5px rgba(255,255,255,.2); }
@keyframes seDisco { from { opacity: 0; transform: scaleY(.3); } }
.se-marcas { list-style: none; margin: 0; padding: 0; width: 100%; display: grid; gap: 9px; }
.se-marcas li { display: grid; grid-template-columns: minmax(0, 1fr) 70px auto; align-items: center; gap: 10px; font-size: 13px; font-weight: 650; animation: spSube .4s ease var(--d) both; }
.se-marcas span { line-height: 1.2; }
.se-marcas i { height: 6px; border-radius: 3px; background: linear-gradient(90deg, var(--luz) calc(var(--f) * 100%), rgba(255,255,255,.14) 0); }
.se-marcas b { font-size: 12px; color: rgba(255,255,255,.72); white-space: nowrap; }
.se-columnas { display: grid; grid-template-columns: repeat(8, minmax(0, 1fr)); align-items: end; gap: 7px; width: 100%; height: 90px; }
.se-columnas span { display: flex; align-items: end; height: 100%; }
.se-columnas i { width: 100%; height: calc(4px + var(--f) * 84px); border-radius: 7px 7px 3px 3px; background: rgba(255,255,255,.16); transform-origin: bottom; animation: seDisco .6s cubic-bezier(.23, 1, .32, 1) var(--d) both; }
.se-columnas .actual i { background: var(--luz); }
.se-detalle .marcas-tiza { color: #ecebe4; }
/* El final: la carta, la frase y lo que falta para subirla. */
.se-fin { display: grid; justify-items: center; gap: 16px; width: 100%; }
.se-objetivo { display: grid; gap: 6px; width: 100%; max-width: 330px; padding: 14px 16px; border-radius: 20px; background: rgba(255,255,255,.055); box-shadow: inset 0 0 0 1px color-mix(in oklab, var(--luz) 32%, transparent); animation-delay: .35s; }
.se-objetivo small { font-size: 12px; font-weight: 800; color: var(--luz); }
.se-objetivo p { margin: 0; font-size: 15px; font-weight: 650; line-height: 1.35; }
.se-objetivo-nivel { color: rgba(255,255,255,.7); font-size: 14px !important; }
.se-objetivo-nivel b { color: #fff; }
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
// EL PAQUETE, DIBUJADO (04/12, quinta vuelta; pedido: "el paquete está raro,
// no parece un paquete"): un SVG que se estira al tamaño del sobre. Foil
// metálico grafito con reflejos en franjas (como el papel metalizado de un
// sobre de cartas), los costados que se pellizcan junto a los sellos (el
// sobre inflado), las arrugas que salen de las esquinas, la sombra arriba y
// abajo del bulto y los sellos prensados con estrías.
const PAQUETE_CUERPO = "M0 11 C3.4 14 1.6 24 1.3 34 L1 122 C1.6 132 3.4 142 0 145 L100 145 C96.6 142 98.4 132 99 122 L98.7 34 C98.4 24 96.6 14 100 11 Z";
function ArtePaquete({ id }) {
  const u = (n) => `url(#pq-${n}-${id})`;
  return (
    <svg className="se-paquete" viewBox="0 0 100 156" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id={`pq-foil-${id}`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#0f1013" /><stop offset=".08" stopColor="#30333a" /><stop offset=".2" stopColor="#5d626c" /><stop offset=".29" stopColor="#2b2e35" />
          <stop offset=".52" stopColor="#1b1d22" /><stop offset=".7" stopColor="#2d3037" /><stop offset=".84" stopColor="#4f545e" /><stop offset=".94" stopColor="#25282e" /><stop offset="1" stopColor="#0e0f12" />
        </linearGradient>
        <linearGradient id={`pq-sombra-${id}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset=".07" stopColor="#000" stopOpacity=".65" /><stop offset=".19" stopColor="#000" stopOpacity="0" /><stop offset=".82" stopColor="#000" stopOpacity="0" /><stop offset=".93" stopColor="#000" stopOpacity=".7" />
        </linearGradient>
        <linearGradient id={`pq-sello-${id}`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#1d1f24" /><stop offset=".2" stopColor="#5a5e68" /><stop offset=".35" stopColor="#30333a" /><stop offset=".7" stopColor="#3a3e46" /><stop offset=".86" stopColor="#585d67" /><stop offset="1" stopColor="#1a1c20" />
        </linearGradient>
        <pattern id={`pq-estria-${id}`} width="2.4" height="12" patternUnits="userSpaceOnUse">
          <rect width="1.1" height="12" fill="#000" opacity=".4" /><rect x="1.3" width=".5" height="12" fill="#fff" opacity=".14" />
        </pattern>
        <radialGradient id={`pq-luz-${id}`}><stop offset="0" stopColor="#fff" stopOpacity=".55" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
      </defs>
      <path d={PAQUETE_CUERPO} fill={u("foil")} />
      <ellipse cx="22" cy="78" rx="6" ry="54" fill={u("luz")} opacity=".5" />
      <ellipse cx="81" cy="82" rx="3.6" ry="46" fill={u("luz")} opacity=".32" />
      <path d={PAQUETE_CUERPO} fill={u("sombra")} />
      <g className="pq-arrugas">
        <path d="M2 11.6 Q10 16 13.5 25 M7.5 11.6 Q14 15 18.5 19.5 M98 11.6 Q90 16 86.5 25 M92.5 11.6 Q86 15 81.5 19.5 M2 144.4 Q10 140 13.5 131 M7.5 144.4 Q14 141 18.5 136.5 M98 144.4 Q90 140 86.5 131 M92.5 144.4 Q86 141 81.5 136.5" className="luz" />
        <path d="M2.6 12.4 Q10.6 16.8 14.1 25.8 M98.6 12.4 Q90.6 16.8 87.1 25.8 M2.6 143.6 Q10.6 139.2 14.1 130.2 M98.6 143.6 Q90.6 139.2 87.1 130.2" className="sombra" />
        <path d="M1.4 34 L1.2 122 M98.6 34 L98.8 122" className="canto" />
      </g>
      <rect x="0" y="0" width="100" height="11" fill={u("sello")} />
      <rect x="0" y="0" width="100" height="11" fill={u("estria")} />
      <rect x="0" y="145" width="100" height="11" fill={u("sello")} />
      <rect x="0" y="145" width="100" height="11" fill={u("estria")} />
      <path d="M0 11 H100 M0 145 H100" className="filo" />
    </svg>
  );
}
// EL SOBRE QUE SE ROMPE: deslizás el dedo por la línea de arriba y la tira se
// va despegando hasta donde llegó el dedo (si frenás, frena); por la
// rajadura sale la luz del nivel. Roto, la carta (dada vuelta) sube y sale del
// sobre, que cae. Con el teclado, Enter lo abre solo; un toque sin deslizar
// muestra cómo.
function SobreRompible({ titulo, dias, series = 0, fechas = "", nivel, onAbierto }) {
  const sobre = useRef(null);
  const p = useRef(0);
  const desde = useRef(null);
  const ultimoTic = useRef(0);
  const movio = useRef(false);
  const roto = useRef(false);
  const [estado, setEstado] = useState("entero"); // entero | rompiendo | roto
  const [pista, setPista] = useState(false);
  // LA TRANSICIÓN (04/12, pedido: "como un video: que se enfoque en el muñeco
  // y que ese muñeco se vaya transformando en el paquete"): si el muñeco de
  // Progreso está en pantalla, una copia suya viaja al centro y crece mientras
  // todo se oscurece; se funde en la silueta plateada, y el sobre crece a
  // partir de ella mientras la silueta vuelve a su lugar en el frente. Si no
  // está a la vista, la silueta aparece en el centro y sigue igual.
  const silueta = useRef(null);
  const mano = useRef(null);
  const [conIntro] = useState(() => typeof window !== "undefined" && !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches && typeof Element !== "undefined" && !!Element.prototype.animate);
  const [intro, setIntro] = useState(conIntro);
  useLayoutEffect(() => {
    if (!intro) return undefined;
    const sil = silueta.current, paquete = sobre.current;
    if (!sil || !paquete) return undefined;
    const vw = window.innerWidth, vh = window.innerHeight;
    const lugar = sil.getBoundingClientRect(), caja = paquete.getBoundingClientRect();
    const alto = Math.min(vh * 0.5, 420);
    const cx = vw / 2, cy = vh * 0.46;
    const foco = `translate(${cx - (lugar.left + lugar.width / 2)}px, ${cy - (lugar.top + lugar.height / 2)}px) scale(${alto / lugar.height})`;
    const curva = "cubic-bezier(.65, 0, .25, 1)";
    const animaciones = [];
    const fuente = [...document.querySelectorAll(".rango-escena svg")].find((el) => {
      const r = el.getBoundingClientRect();
      return r.width > 30 && r.height > 60 && r.bottom > 0 && r.top < vh && r.right > 0 && r.left < vw;
    });
    let copia = null;
    if (fuente) {
      const r = fuente.getBoundingClientRect();
      copia = fuente.cloneNode(true);
      copia.removeAttribute("id");
      copia.setAttribute("aria-hidden", "true");
      Object.assign(copia.style, { position: "fixed", left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`, margin: "0", zIndex: "160", pointerEvents: "none", transformOrigin: "50% 50%" });
      document.body.appendChild(copia);
      const llega = `translate(${cx - (r.left + r.width / 2)}px, ${cy - (r.top + r.height / 2)}px) scale(${alto / r.height})`;
      animaciones.push(copia.animate([
        { transform: "none", opacity: 1, filter: "none" },
        { transform: llega, opacity: 1, filter: "none", offset: 0.5 },
        { transform: llega, opacity: 1, filter: "brightness(1.6) grayscale(1)", offset: 0.66 },
        { transform: llega, opacity: 0, filter: "brightness(2.2) grayscale(1)" },
      ], { duration: 1500, easing: curva, fill: "forwards" }));
    }
    const desde = fuente ? 0.6 : 0.12;
    animaciones.push(sil.animate([
      { transform: `${foco} scale(${fuente ? 1 : 0.7})`, opacity: 0, filter: "blur(6px)" },
      { transform: foco, opacity: 0, filter: "blur(6px)", offset: desde - 0.08 },
      { transform: foco, opacity: 1, filter: "blur(0)", offset: desde },
      { transform: foco, opacity: 1, filter: "blur(0)", offset: 0.72 },
      { transform: "none", opacity: 1, filter: "blur(0)" },
    ], { duration: 2300, easing: curva, fill: "forwards" }));
    const de = (n) => `${Math.max(0, Math.min(100, n)).toFixed(1)}%`;
    const recorte = `inset(${de(((lugar.top - caja.top) / caja.height) * 100)} ${de(((caja.right - lugar.right) / caja.width) * 100)} ${de(((caja.bottom - lugar.bottom) / caja.height) * 100)} ${de(((lugar.left - caja.left) / caja.width) * 100)} round 40%)`;
    animaciones.push(paquete.animate([
      { clipPath: recorte, opacity: 0 },
      { clipPath: recorte, opacity: 0, offset: 0.7 },
      { clipPath: recorte, opacity: 1, offset: 0.74 },
      { clipPath: "inset(-10% -10% -10% -10% round 0%)", opacity: 1 },
    ], { duration: 2300, easing: curva }));
    const fin = setTimeout(() => { copia?.remove(); setIntro(false); }, 2350);
    return () => { clearTimeout(fin); animaciones.forEach((a) => a.cancel()); copia?.remove(); };
    // Corre una sola vez, al abrir.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const pintar = (v) => { p.current = v; sobre.current?.style.setProperty("--p", v.toFixed(4)); };
  const terminar = () => {
    if (roto.current) return;
    roto.current = true;
    pintar(1); setEstado("roto");
    haptic([0, 30, 40, 60, 120, 20]);
    setTimeout(onAbierto, 1750);
  };
  const autoAbrir = () => {
    const t0 = performance.now(), p0 = p.current;
    const paso = (t) => { const k = Math.min(1, (t - t0) / 700); pintar(p0 + (1 - p0) * (1 - (1 - k) ** 3)); if (k < 1) requestAnimationFrame(paso); else terminar(); };
    requestAnimationFrame(paso);
  };
  const bajar = (e) => {
    if (roto.current) return;
    desde.current = { x: e.clientX, p: p.current, ancho: sobre.current?.getBoundingClientRect().width || 200 };
    movio.current = false;
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* sin captura */ }
  };
  const mover = (e) => {
    const d = desde.current;
    if (!d || roto.current) return;
    const dx = e.clientX - d.x;
    if (Math.abs(dx) > 6) movio.current = true;
    const v = Math.max(p.current, Math.min(1, d.p + Math.max(0, dx) / (d.ancho * 0.92)));
    if (v === p.current) return;
    if (estado === "entero") { setEstado("rompiendo"); setPista(false); }
    pintar(v);
    if (v - ultimoTic.current >= 0.08) { ultimoTic.current = v; haptic(5); }
    if (v >= 0.97) { desde.current = null; terminar(); }
  };
  const soltar = () => {
    desde.current = null;
    if (!roto.current && p.current >= 0.86) autoAbrir();
  };
  const tocar = (e) => {
    if (roto.current) return;
    if (e.detail === 0) { autoAbrir(); return; }
    if (!movio.current && p.current < 0.05) { setPista(false); requestAnimationFrame(() => setPista(true)); haptic(10); }
  };
  return (
    <div className="se-sobre-escena">
      <div className="se-sobre-titulos">
        <p className="sp-frase sp-entra">Llegó tu sobre del año</p>
        <p className="se-sobre-explica">Adentro está tu carta: no es suerte, es tu año puntuado.</p>
      </div>
      <div ref={mano} className={`se-sobre-mano ${estado} ${conIntro ? "con-intro" : ""} ${intro ? "en-intro" : ""}`} style={{ "--luz-carta": nivel.luz }}>
        <DorsoCarta nivel={nivel} className="en-sobre" />
        {intro && <span ref={silueta} className="se-intro" aria-hidden="true"><CuerpoCarta silueta id="intro" /><span className="se-intro-scan" /></span>}
        <button ref={sobre} type="button" className={`se-sobre ${estado} ${pista ? "pista" : ""}`}
          onPointerDown={bajar} onPointerMove={mover} onPointerUp={soltar} onPointerCancel={soltar} onClick={tocar}
          aria-label="Abrir el sobre: deslizá el dedo por la línea de arriba, o tocá Enter">
          <span className="se-sobre-cuerpo">
            <ArtePaquete id="c" />
            <span className="se-sobre-abanico" aria-hidden="true" />
            <span className="se-sobre-figura" aria-hidden="true"><CuerpoCarta silueta id="sobre" /></span>
            <span className="se-sobre-etiqueta" aria-hidden="true">
              <span className="se-etq-marca"><MarcaPesa />Modus Fit<em>Carta del año</em></span>
              <b className="se-etq-titulo">{titulo}</b>
              {fechas && <small className="se-etq-fechas">{fechas}</small>}
              <span className="se-etq-tabla"><span>{dias} {dias === 1 ? "día" : "días"}<b>{series} series</b></span></span>
            </span>
                        <span className="se-sobre-brillo" aria-hidden="true" />
          </span>
          <span className="se-sobre-tapa entera" aria-hidden="true"><ArtePaquete id="te" /></span>
          <span className="se-sobre-tapa rota" aria-hidden="true"><ArtePaquete id="tr" /></span>
          <span className="se-sobre-linea" aria-hidden="true" />
          <span className="se-sobre-grieta" aria-hidden="true" />
          <span className="se-sobre-rayos" aria-hidden="true" />
        </button>
        {estado === "entero" && <span className="se-sobre-dedo" aria-hidden="true"><i /></span>}
        {estado === "roto" && <span className="se-sobre-chispas" aria-hidden="true">{Array.from({ length: 14 }, (_, i) => <i key={i} style={{ "--a": `${-90 + i * (180 / 13)}deg` }} />)}</span>}
      </div>
      <p className="sp-ayuda">{estado === "roto" ? "" : pista ? "Deslizá el dedo por la línea de arriba" : "Deslizá para abrir"}</p>
    </div>
  );
}

function rachaDeSemanasDelAnio(sesiones, anio) {
  const semanas = new Set((sesiones || []).filter((x) => String(x?.date || "").startsWith(String(anio))).map((x) => localDateStr(lunesDe(new Date(`${x.date}T12:00:00`)))));
  let mejor = 0, actual = 0;
  const d = lunesDe(new Date(anio, 0, 1, 12));
  for (let k = 0; k < 54; k++) {
    if (semanas.has(localDateStr(d))) { actual++; mejor = Math.max(mejor, actual); } else actual = 0;
    d.setDate(d.getDate() + 7);
  }
  return mejor;
}
// ROMPER LA TAPA (Tu año): tres toques y el año sale con un estallido. Cada
// toque raja un poco más el vidrio.
// TU AÑO, LA VERSIÓN SIMPLE (10/12, pedido: "la app se tiene que sentir
// fluida; el anual, pero de manera más simple"): siete historias quietas, sin
// juegos, sin luces que se mueven de fondo y sin pedir los datos de tus
// amigos. Sale una sola vez, cuando le toca (ver App).
function HistoriasDelAnio({ anio, logs, trainingSessions, nombre = "", onClose }) {
  useAndroidBack(onClose);
  const unit = useWeightUnit();
  const data = useMemo(() => computePrefixRecap(logs || {}, trainingSessions || [], String(anio)), [anio, logs, trainingSessions]);
  const racha = useMemo(() => rachaDeSemanasDelAnio(trainingSessions, anio), [trainingSessions, anio]);
  const [i, setI] = useState(0);
  const [pausa, setPausa] = useState(false);
  const top5 = (data?.topEjercicios || []).slice(0, 5);
  const mesTop = data?.meses ? data.meses.reduce((m, x) => (x.dias > m.dias ? x : m), data.meses[0]) : null;
  const toneladas = (data?.volumen || 0) / 1000;
  const elefantes = toneladas / 6;
  const PARES = [["#c9b8ff", "#6f5cff"], ["#8fe0cf", "#2f8f7d"], ["#f3a99b", "#c2453a"], ["#f1d58e", "#c08a1e"], ["#a9c8ff", "#3e63d6"], ["#f3a9c8", "#b9437a"], ["#c6e58f", "#5f8f2a"]];
  const pantallas = data ? [
    { k: "tapa" },
    { k: "dias" },
    { k: "kilos" },
    ...(mesTop?.dias ? [{ k: "mes" }] : []),
    ...(top5.length >= 3 ? [{ k: "top" }] : []),
    ...(racha >= 2 ? [{ k: "racha" }] : []),
    { k: "final" },
  ].map((p, n) => ({ ...p, luz: PARES[n % PARES.length][0], luz2: PARES[n % PARES.length][1] })) : [];
  const ultima = i === pantallas.length - 1;
  useEffect(() => {
    if (pausa || ultima || !pantallas.length) return undefined;
    const t = setTimeout(() => setI((n) => Math.min(n + 1, pantallas.length - 1)), 6800);
    return () => clearTimeout(t);
  }, [i, pausa, ultima, pantallas.length]);
  if (!data || typeof document === "undefined") return null;
  const p = pantallas[i];
  const tocar = (e) => {
    if (e.target.closest("button, a")) return;
    const r = e.currentTarget.getBoundingClientRect();
    if (e.clientX - r.left < r.width * 0.3) setI((n) => Math.max(0, n - 1));
    else if (!ultima) setI((n) => n + 1);
  };
  const nombreMes = (m) => capitalizar(NOMBRES_MES[m]);
  const kgDe = (e) => (e?.mejor?.kg ? `${e.mejor.reps} × ${conComa(Math.round(kgToDisplay(e.mejor.kg, unit) * 10) / 10)}` : null);
  return createPortal(
    <div className="ya ya-simple" role="dialog" aria-modal="true" aria-label={`Tu ${anio} en el gimnasio`} style={{ "--luz": p.luz, "--luz2": p.luz2 }}>
      <div className="ya-barras" aria-hidden="true">
        {pantallas.map((x, k) => <span key={x.k} className={k < i ? "llena" : k === i ? (pausa ? "corre pausa" : "corre") : ""} />)}
      </div>
      <div className="sp-arriba ya-arriba">
        <span className="sp-chip">Tu {anio}</span>
        <button onClick={onClose} aria-label="Cerrar" className="sp-redondo"><X size={18} /></button>
      </div>
      <div className="ya-escena" onClick={tocar} onPointerDown={(e) => { if (!e.target.closest("button")) setPausa(true); }} onPointerUp={() => setPausa(false)} onPointerLeave={() => setPausa(false)}>
        <div key={p.k} className={`ya-historia de-${p.k}`} aria-live="polite">
          {p.k === "tapa" && (<>
            <p className="sp-frase">{nombre ? `${nombre}, este fue` : "Este fue"}</p>
            <p className="ya-anio num-display">{anio}</p>
            <p className="sp-sub">tu año en el gimnasio</p>
          </>)}
          {p.k === "dias" && (<>
            <p className="sp-frase">Fuiste</p>
            <p className="sp-enorme num-display">{numeroAR(data.dias)}</p>
            <p className="sp-sub">{data.dias === 1 ? "día" : "días"} al gimnasio{data.minutos ? `, ${numeroAR(Math.round(data.minutos / 60))} horas` : ""}</p>
          </>)}
          {p.k === "kilos" && (<>
            <p className="sp-frase">Levantaste</p>
            <p className="sp-enorme num-display">{numeroAR(Math.round(toneladas))}</p>
            <p className="sp-sub">toneladas</p>
            {elefantes >= 1 && <p className="ya-nota">Como {numeroAR(Math.round(elefantes))} {Math.round(elefantes) === 1 ? "elefante" : "elefantes"}</p>}
          </>)}
          {p.k === "mes" && (<>
            <p className="sp-frase">Tu mes más fuerte</p>
            <div className="ya-medalla"><MedallaMes prefijo={mesTop.prefijo} numero={mesTop.dias} /></div>
            <p className="ya-grande">{nombreMes(mesTop.mes)}</p>
            <p className="sp-sub">{mesTop.dias} días</p>
          </>)}
          {p.k === "top" && (<>
            <p className="sp-frase">Tus ejercicios del año</p>
            <ol className="ya-top">
              {top5.map((e, k) => (
                <li key={e.nombre} className={k === 0 ? "uno" : ""}>
                  <b className="num-display">{k + 1}</b>
                  <span className="ya-tapa" aria-hidden="true">{e.nombre.slice(0, 1)}</span>
                  <span className="ya-top-txt"><strong>{e.nombre}</strong><small>{e.dias} días{kgDe(e) ? ` · ${kgDe(e)}` : ""}</small></span>
                </li>
              ))}
            </ol>
          </>)}
          {p.k === "racha" && (<>
            <p className="sp-frase">Tu mejor racha</p>
            <p className="sp-enorme num-display">{racha}</p>
            <p className="sp-sub">semanas seguidas</p>
            <MarcasTiza dias={Math.min(25, racha)} max={25} alto={26} />
          </>)}
          {p.k === "final" && (
            <div className="ya-tarjeta">
              <div className="ya-tarjeta-cab">
                <span className="ya-tarjeta-marca"><MarcaPesa />Modus Fit</span>
                <b className="num-display">{anio}</b>
              </div>
              {nombre && <p className="ya-tarjeta-nombre">{nombre}</p>}
              <div className="ya-tarjeta-cols">
                <div><small>Tus ejercicios</small><ol>{top5.slice(0, 3).map((e) => <li key={e.nombre}>{e.nombre}</li>)}</ol></div>
                <div><small>Tus meses</small><ol>{[...(data.meses || [])].sort((a, b) => b.dias - a.dias).filter((m) => m.dias).slice(0, 3).map((m) => <li key={m.mes}>{nombreMes(m.mes)}</li>)}</ol></div>
              </div>
              <div className="ya-tarjeta-numeros">
                <span><b className="num-display">{data.dias}</b><small>días</small></span>
                <span><b className="num-display">{numeroAR(Math.round(toneladas))}</b><small>toneladas</small></span>
                <span><b className="num-display">{numeroAR(data.records || 0)}</b><small>récords</small></span>
              </div>
            </div>
          )}
        </div>
      </div>
      <div className="sp-abajo ya-abajo">
        {ultima ? <button onClick={onClose} className="sp-pildora">Vamos por {anio + 1}</button>
          : <button onClick={() => setI((n) => n + 1)} className="sp-siguiente" aria-label="Siguiente"><ChevronRight size={20} /></button>}
      </div>
    </div>,
    capaDeVentanas()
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
function cartaDelAnio({ anio, data, logs, trainingSessions }) {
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
  const racha = rachaDeSemanasDelAnio(trainingSessions, anio);
  const r = notasDelAnio({ fechas, hasta, volumenPorMes, filas, racha });
  if (r.nota == null) return null;
  const v = (x) => (x == null ? "–" : Math.min(99, Math.round(x * 10)));
  const activas = new Set(fechas.map((f) => localDateStr(lunesDe(new Date(`${f}T12:00:00`))))).size;
  return {
    ...r, racha, activas,
    media: mediaDe(r.nota),
    atributos: [
      { k: "asistencia", largo: "Asistencia", n: r.notas.asistencia, v: v(r.notas.asistencia), dato: `${activas} semanas con entrenamiento` },
      { k: "mejor", largo: "Rendimiento", n: r.notas.mejor, v: v(r.notas.mejor), dato: `${r.subieron} de ${r.ejercicios} ejercicios superaron su marca` },
      { k: "carga", largo: "Carga", n: r.notas.carga, v: v(r.notas.carga), dato: "Tus últimos meses contra los primeros" },
      { k: "constancia", largo: "Constancia", n: r.notas.constancia, v: v(r.notas.constancia), dato: `${racha} ${racha === 1 ? "semana seguida" : "semanas seguidas"}, tu mejor racha` },
    ],
  };
}
function TuAnio(props) {
  const { anio, logs, trainingSessions, onClose } = props;
  useAndroidBack(onClose);
  const { nombre: nombrePerfil, mujer } = useFotoDelPerfil();
  const data = useMemo(() => computePrefixRecap(logs || {}, trainingSessions || [], String(anio)), [anio, logs, trainingSessions]);
  const carta = useMemo(() => cartaDelAnio({ anio, data, logs, trainingSessions }), [anio, data, logs, trainingSessions]);
  const [fase, setFase] = useState(carta ? "sobre" : "historias");
  if (!data || typeof document === "undefined") return null;
  if (fase === "historias" || !carta) return <HistoriasDelAnio {...props} />;
  const nivel = nivelDeCarta(carta.media);
  const nombre = props.nombre || nombrePerfil;
  const musculo = data.topMusculo?.nombre ? musculoPrincipal(data.topMusculo.nombre) : null;
  const toneladas = Math.round((data.volumen || 0) / 1000);
  const nombreNivel = nivel.k === "especial" ? "Equipo del año" : `Carta de ${nivel.nombre.toLowerCase()}`;
  return createPortal(
    <div className={`se-pantalla nivel-${nivel.k} paso-${fase === "sobre" ? "sobre" : "salida"}`} style={{ "--luz": fase === "sobre" ? "#cfd3dc" : nivel.luz }} role="dialog" aria-modal="true" aria-label={`Tu ${anio}: tu carta del año`}>
      <div className="se-estadio" aria-hidden="true"><i /><i /><span /></div>
      <div className="sp-arriba">
        <span className="sp-chip">Tu {anio}</span>
        <button onClick={onClose} aria-label="Cerrar" className="sp-redondo"><X size={18} /></button>
      </div>
      <div key={fase} className="sp-escena">
        {fase === "sobre" && <SobreRompible titulo={`Tu ${anio}`} dias={data.dias} series={data.series || 0} fechas={MESES_DEL_ANIO(data) === 1 ? "1 mes en el gimnasio" : `${MESES_DEL_ANIO(data)} meses en el gimnasio`} nivel={nivel} onAbierto={() => setFase("carta")} />}
        {fase === "carta" && (
          <div className="se-salida">
            <span className="se-haz" aria-hidden="true" />
            <div className="se-aparece">
              <p className="se-nivel">{nombreNivel}<small>Tu puntuación del año</small></p>
              <CartaSemana sello="Equipo del año" media={carta.media} nivel={nivel} posicion={posicionDe(musculo)} nombre={nombre} musculos={data.musculos || []} mujer={mujer} fechas={String(anio)} atributos={carta.atributos} />
              <p className="se-extras">{data.dias} {data.dias === 1 ? "día" : "días"} · {numeroAR(toneladas, 0)} toneladas · {data.records || 0} {data.records === 1 ? "récord" : "récords"}</p>
              <ul className="ya-notas" aria-label="De qué está hecha tu media">
                {carta.atributos.filter((a) => a.n != null).map((a) => <li key={a.k}><b>{a.largo}</b><span>{a.dato}</span></li>)}
              </ul>
            </div>
          </div>
        )}
      </div>
      <div className="sp-abajo">
        <span className="sp-hueco" />
        {fase === "carta" ? <button onClick={() => { haptic(10); setFase("historias"); }} className="sp-pildora">Ver tu año</button> : <span className="sp-hueco" />}
      </div>
    </div>,
    capaDeVentanas()
  );
}
const MESES_DEL_ANIO = (data) => (data.meses || []).filter((m) => m.dias > 0).length;

// ===================== LA SEMANA, FICHADA =====================
// (18/12, pedido: "que el resumen semanal sea algo un poco más simple, que
// vaya de la mano con la estética de la app"). Una sola hoja: la tarjeta de
// asistencia de cartón con los siete días, tres números contra la semana
// pasada, tus récords y, como cierre, el sello de goma que la da por fichada
// (el momento fuerte y el final, la regla del pico y el final). Se ve en
// diez segundos, como el resumen semanal de Strava o el de Apple Fitness:
// números, contra la semana pasada, y nada que haya que destrabar.
function numeroDeSemana(lunes) {
  const jueves = new Date(lunes); jueves.setDate(lunes.getDate() + 3);
  return Math.ceil(((jueves - new Date(jueves.getFullYear(), 0, 1)) / 86400000 + 1) / 7);
}
function SemanaFichada({ data, onClose, enCurso = false }) {
  useAndroidBack(onClose);
  const unit = useWeightUnit();
  const u = weightLabel(unit);
  const { nombre } = useFotoDelPerfil();
  const [sellada, setSellada] = useState(false);
  // La hoja va por un portal, afuera del contenedor que lleva el tema.
  const [claro] = useState(() => typeof document !== "undefined" && !!document.querySelector("#root .light-mode"));
  useEffect(() => {
    const t = setTimeout(() => { setSellada(true); haptic([0, 35]); }, 900);
    return () => clearTimeout(t);
  }, []);
  if (!data || typeof document === "undefined") return null;
  const lunes = data.lunes ? new Date(`${data.lunes}T12:00:00`) : lunesDe(new Date());
  const domingo = new Date(lunes); domingo.setDate(lunes.getDate() + 6);
  const fechas = lunes.getMonth() === domingo.getMonth()
    ? `${lunes.getDate()} al ${domingo.getDate()} de ${NOMBRES_MES[domingo.getMonth()]}`
    : `${lunes.getDate()} de ${NOMBRES_MES[lunes.getMonth()]} al ${domingo.getDate()} de ${NOMBRES_MES[domingo.getMonth()]}`;
  const asis = data.puntajes?.asistencia || {};
  const planeados = asis.planeados || 0;
  const ant = data.anterior || null;
  const cambio = (ahora, antes) => {
    if (!ant || antes == null) return null;
    const d = ahora - antes;
    return d === 0 ? { t: "igual que la pasada", c: "" } : { t: `${d > 0 ? "+" : "−"}${numeroAR(Math.abs(d), 0)} que la pasada`, c: d > 0 ? "sube" : "" };
  };
  const vol = Math.round(kgToDisplay(data.volumen || 0, unit));
  const volAntes = ant ? Math.round(kgToDisplay(ant.volumen || 0, unit)) : null;
  const filas = [
    { k: "dias", rotulo: "Días", valor: planeados ? `${data.dias} de ${planeados}` : String(data.dias), cambio: cambio(data.dias, ant?.dias) },
    { k: "series", rotulo: "Series", valor: numeroAR(data.series || 0, 0), cambio: cambio(data.series || 0, ant?.series) },
    { k: "volumen", rotulo: "Volumen", valor: <>{vol >= 10000 ? `${numeroAR(vol / 1000, 1)} mil` : numeroAR(vol, 0)}<small> {u}</small></>, cambio: typeof data.vsAnterior === "number" ? { t: `${data.vsAnterior >= 0 ? "+" : "−"}${Math.abs(data.vsAnterior)} % que la pasada`, c: data.vsAnterior > 0 ? "sube" : "" } : (volAntes != null ? cambio(vol, volAntes) : null) },
  ];
  const marcas = (data.marcas || []).slice(0, 3);
  const sigue = planeados && data.dias < planeados
    ? `La que viene: ${planeados} ${planeados === 1 ? "día" : "días"}, como tu cronograma.`
    : planeados ? "Cumpliste tu cronograma. La que viene, lo mismo." : null;
  return createPortal(
    <div className={`sf-fondo modal-bg-in ${claro ? "light-mode" : ""}`} onClick={onClose}>
      <div className="sf-hoja" role="dialog" aria-modal="true" aria-label={`Tu semana ${numeroDeSemana(lunes)}`} onClick={(e) => e.stopPropagation()}>
        <button onClick={onClose} aria-label="Cerrar" className="boton-redondo sf-cerrar"><X size={18} /></button>
        <article className="sf-tarjeta light-mode">
          <header className="sf-cab">
            <span className="sf-marca"><MarcaPesa />Modus Fit</span>
            <span>Tarjeta de asistencia</span>
          </header>
          <div className="sf-titulo">
            <h2>Semana {numeroDeSemana(lunes)}</h2>
            <p>{fechas}{nombre ? <> · <span className="a-mano">{nombre}</span></> : null}</p>
          </div>
          <TarjetaSemana data={data} />
          <dl className="sf-totales">
            {filas.map((f) => (
              <div key={f.k}>
                <dt>{f.rotulo}</dt>
                <dd className="num-display">{f.valor}</dd>
                {f.cambio && <dd className={`sf-cambio ${f.cambio.c}`}>{f.cambio.t}</dd>}
              </div>
            ))}
          </dl>
          {marcas.length > 0 && (
            <div className="sf-records">
              <p className="sf-rotulo">{data.records === 1 ? "Récord de la semana" : `Récords de la semana · ${data.records}`}</p>
              <ul>
                {marcas.map((m) => <li key={m.exercise}><span>{m.exercise}</span><b className="num-display">{m.reps} × {conComa(Math.round(kgToDisplay(m.kg, unit) * 10) / 10)} {u}</b></li>)}
              </ul>
            </div>
          )}
          <footer className="sf-pie">
            <p className="sf-sigue">{sigue || "Semana anotada."}</p>
            <span className={`sf-sello ${sellada ? "puesto" : ""}`} aria-hidden={!sellada}>
              {enCurso ? "Hasta hoy" : "Fichada"}<small>{`${domingo.getDate()}/${domingo.getMonth() + 1}/${String(domingo.getFullYear()).slice(2)}`}</small>
            </span>
          </footer>
        </article>
        <button onClick={onClose} className="boton-pildora w-full">Listo</button>
      </div>
    </div>,
    capaDeVentanas()
  );
}

const CSS_SEMANA = letraEscalable(`
.sf-fondo { position: fixed; inset: 0; z-index: 150; display: flex; align-items: flex-end; justify-content: center; background: var(--velo-fuerte, rgba(0,0,0,.6)); }
.sf-hoja { position: relative; width: min(100%, 460px); max-height: 100dvh; overflow-y: auto; display: grid; gap: 14px; padding: 18px 16px calc(env(safe-area-inset-bottom, 0px) + 16px); border-radius: 26px 26px 0 0; background: var(--app-bg); box-shadow: 0 -1px 0 var(--hairline); animation: sfSube var(--dur-pantalla, 420ms) var(--sale, cubic-bezier(.23, 1, .32, 1)) both; }
@keyframes sfSube { from { transform: translateY(40px); opacity: 0; } }
.sf-cerrar { position: absolute; top: 12px; right: 12px; z-index: 2; }
.sf-tarjeta { position: relative; display: grid; gap: 12px; margin-top: 30px; padding: 16px 14px 18px; border-radius: 10px; color: #2c2924; background: linear-gradient(180deg, #efe7d3, #e6dcc3); box-shadow: inset 0 0 0 1px rgba(80,68,50,.28), 0 10px 24px rgba(0,0,0,.18); overflow: hidden; }
.sf-tarjeta::before { content: ""; position: absolute; top: 0; left: 50%; width: 46px; height: 12px; translate: -50% -50%; border-radius: 999px; background: var(--app-bg); box-shadow: inset 0 0 0 1px rgba(80,68,50,.3); }
.sf-cab { display: flex; justify-content: space-between; align-items: center; gap: 8px; font-size: 12px; font-weight: 750; color: #6f6553; border-bottom: 1.5px solid rgba(80,68,50,.3); padding-bottom: 8px; }
.sf-marca { display: inline-flex; align-items: center; gap: 5px; color: #2c2924; }
.sf-marca svg { width: 14px; height: 15px; }
.sf-titulo h2 { margin: 0; font-size: 36px; line-height: 1; font-weight: 800; font-stretch: 80%; letter-spacing: -.01em; }
.sf-titulo p { margin: 4px 0 0; font-size: 13px; font-weight: 600; color: #6f6553; }
.sf-titulo .a-mano { font-size: 20px; color: #2f4b8f; }
.sf-tarjeta .semana-tarjeta { padding: 0; background: none; box-shadow: none; }
.sf-tarjeta .semana-tarjeta-rotulo { display: none; }
.sf-totales { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); margin: 0; border-top: 1.5px solid rgba(80,68,50,.3); border-bottom: 1.5px solid rgba(80,68,50,.3); }
.sf-totales > div { display: grid; align-content: start; gap: 2px; padding: 10px 8px; }
.sf-totales > div + div { border-left: 1px dashed rgba(80,68,50,.35); }
.sf-totales dt { font-size: 12px; font-weight: 700; color: #6f6553; }
.sf-totales dd { margin: 0; white-space: nowrap; font-size: clamp(19px, 5.8vw, 24px); line-height: 1.05; font-weight: 800; font-stretch: 80%; }
.sf-totales dd small { font-size: 12px; font-weight: 700; font-stretch: 100%; color: #6f6553; }
.sf-totales dd.sf-cambio { white-space: normal; font-size: 11px; line-height: 1.25; font-weight: 650; font-stretch: 100%; color: #7d735f; }
.sf-totales dd.sf-cambio.sube { color: #2f7a4b; }
.sf-rotulo { margin: 0 0 4px; font-size: 12px; font-weight: 750; color: #6f6553; }
.sf-records ul { margin: 0; padding: 0; list-style: none; display: grid; }
.sf-records li { display: flex; justify-content: space-between; gap: 10px; padding: 6px 0; font-size: 14px; font-weight: 650; border-bottom: 1px dotted rgba(80,68,50,.35); }
.sf-records li:last-child { border-bottom: 0; }
.sf-records li b { font-size: 15px; font-weight: 800; color: #8a5a00; white-space: nowrap; }
.sf-pie { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding-top: 2px; }
.sf-sello { flex: none; display: grid; justify-items: center; padding: 6px 12px 5px; border: 3px solid currentColor; border-radius: 8px; color: rgba(178, 38, 38, .82); font-size: 20px; font-weight: 850; letter-spacing: .04em; line-height: 1; rotate: -11deg; opacity: 0; mix-blend-mode: multiply; pointer-events: none; }
.sf-sello small { font-size: 11px; font-weight: 750; letter-spacing: .08em; margin-top: 2px; }
.sf-sello.puesto { animation: sfSello .42s cubic-bezier(.2, 1.6, .4, 1) both; }
@keyframes sfSello { 0% { opacity: 0; transform: scale(1.9); } 55% { opacity: .95; transform: scale(.94); } 100% { opacity: .9; transform: scale(1); } }
.sf-sigue { margin: 0; font-size: 13px; font-weight: 650; line-height: 1.35; color: #6f6553; }
.ya-notas { width: min(100%, 300px); margin: 6px auto 0; padding: 0; list-style: none; display: grid; gap: 4px; }
.ya-notas li { display: flex; justify-content: space-between; gap: 10px; font-size: 12px; color: rgba(255,255,255,.72); }
.ya-notas b { font-weight: 750; color: #fff; }
@media (prefers-reduced-motion: reduce) { .sf-hoja, .sf-sello.puesto { animation: none; } .sf-sello.puesto { opacity: .9; } }
`);

const HOJA_RESUMENES = { __html: CSS_RESUMENES + CSS_SEMANA };
// tipo: "semana" o "anio".
export default function Resumen({ tipo, ...props }) {
  return (
    <>
      <style dangerouslySetInnerHTML={HOJA_RESUMENES} />
      {tipo === "anio" ? <TuAnio {...props} /> : <SemanaFichada {...props} />}
    </>
  );
}
